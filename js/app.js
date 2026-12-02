
/* Monetra — Main Application */

import { data, persist } from "./data.js";

import {
  uid,
  money,
  dateString,
  today,
  byId,
  setText,
  escapeHTML,
  updateTodayLabel
} from "./utils.js";

// Chart modules
import { renderBreakdown } from "./charts/spending-breakdown.js";
import { renderFinancialTrend } from "./charts/financial-trend.js";
import { renderDistribution } from "./charts/income-distribution.js";
import { renderComparison } from "./charts/income-vs-expenses.js";
import { renderTopSpender } from "./charts/top-spender.js";

// -------------------------
// APP CONSTANTS
// -------------------------

const $ = (selector, root = document) =>
  root.querySelector(selector);

const $$ = (selector, root = document) =>
  [...root.querySelectorAll(selector)];

const icons = {
  "Food & Drinks": "🍜",
  "Food & Drink": "🍜",
  "Transportation": "🚗",
  "Shopping": "🛍️",
  "Bills": "🧾",
  "Health": "💊",
  "Education": "📚",
  "Entertainment": "🎬",
  "Other": "📦",
  "Salary": "💼",
  "Business": "🏪",
  "Freelance": "💻",
  "Gift": "🎁",
  "Saving": "💰",
  "Allocation": "🎯"
};

// -------------------------
// APP STATE
// -------------------------

let sortOrder = "newest";
let currentSlide = "expense";



// -------------------------
// CATEGORY MANAGEMENT
// -------------------------

function ensureCategoryLists() {
  const expenseSelect = byId("expenseCategory");
  const incomeSelect = byId("incomeCategory");
  const historySelect = byId("transactionCategoryFilter");
  const trendSelect = byId("trendCategory");

  function populate(select, categories, label) {
    if (!select) return;

    const current = select.value;

    select.innerHTML = `<option value="">${label}</option>`;

    categories.forEach(category => {
      select.insertAdjacentHTML(
        "beforeend",
        `<option value="${escapeHTML(category)}">
          ${escapeHTML(category)}
        </option>`
      );
    });

    if (
      [...select.options].some(option => option.value === current)
    ) {
      select.value = current;
    }
  }

  populate(
    expenseSelect,
    data.categories.expense,
    "Choose category"
  );

  populate(
    incomeSelect,
    data.categories.income,
    "Choose category"
  );

  const allCategories = [
    ...new Set([
      ...data.categories.expense,
      ...data.categories.income
    ])
  ];

  populate(
    historySelect,
    allCategories,
    "All categories"
  );

  populate(
    trendSelect,
    data.categories.expense,
    "All categories"
  );
}


// -------------------------
// GOAL OPTIONS
// -------------------------

function fillGoalOptions() {
  // Support both the current HTML ID and the old JS ID
  const select =
    byId("allocationGoal") || byId("savingGoal");

  if (!select) return;

  const current = select.value;

  select.innerHTML = `
    <option value="">General saving</option>
  `;

  data.goals.forEach(goal => {
    select.insertAdjacentHTML(
      "beforeend",
      `<option value="${escapeHTML(goal.id)}">
        ${escapeHTML(goal.name)}
      </option>`
    );
  });

  if (
    [...select.options].some(option => option.value === current)
  ) {
    select.value = current;
  }
}


// -------------------------
// FINANCIAL TOTALS
// -------------------------

function totals() {
  const incomes = data.transactions
    .filter(transaction => transaction.type === "income")
    .reduce(
      (sum, transaction) =>
        sum + Number(transaction.amount || 0),
      0
    );

  const expenses = data.transactions
    .filter(transaction =>
      transaction.type === "expense" &&
      transaction.category !== "Saving"
    )
    .reduce(
      (sum, transaction) =>
        sum + Number(transaction.amount || 0),
      0
    );

  const savings = data.transactions
    .filter(transaction =>
      transaction.type === "expense" &&
      transaction.category === "Saving"
    )
    .reduce(
      (sum, transaction) =>
        sum + Number(transaction.amount || 0),
      0
    );

  const allocations = data.transactions
    .filter(transaction => transaction.type === "allocation")
    .reduce(
      (sum, transaction) =>
        sum + Number(transaction.amount || 0),
      0
    );

  return {
    incomes,
    expenses,
    savings,
    allocations,
    balance: incomes - expenses - savings - allocations
  };
}


// -------------------------
// SUMMARY
// -------------------------

function updateSummary() {
  const financialTotals = totals();

  setText(
    "#availableBalance",
    money(financialTotals.balance)
  );

  setText(
    "#totalIncome",
    money(financialTotals.incomes)
  );

  setText(
    "#totalExpenses",
    money(financialTotals.expenses)
  );
}



// -------------------------
// ADD TRANSACTION
// -------------------------

function addTransaction(type) {
  const formId = {
    expense: "expenseForm",
    income: "incomeForm",
    allocation: "allocationForm"
  };

  const form = byId(formId[type]);
  if (!form) return;

  const amountInput = byId(
    type === "expense" ? "expenseAmount" :
    type === "income" ? "incomeAmount" :
    "allocationAmount"
  );

  if (!amountInput) return;

  const amount = Number(amountInput.value);

  if (!amount || amount <= 0) {
    amountInput.focus();
    alert("Please enter a valid amount.");
    return;
  }

  let transaction;

  if (type === "allocation") {
    const goalInput = byId("allocationGoal");
    const nameInput = byId("allocationName");
    const dateInput = byId("allocationDate");
    const notesInput = byId("allocationNotes");

    transaction = {
      id: uid(),
      type: "allocation",
      amount,
      category: "Allocation",
      goalId: goalInput?.value || "",
      name: nameInput?.value.trim() || "",
      date: dateInput?.value || today(),
      notes: notesInput?.value.trim() || "",
      paymentMethod: "",
      createdAt: Date.now()
    };
  } else {
    const categoryInput = byId(
      type === "expense" ? "expenseCategory" : "incomeCategory"
    );

    const dateInput = byId(
      type === "expense" ? "expenseDate" : "incomeDate"
    );

    const nameInput = byId(
      type === "expense" ? "expenseName" : "incomeName"
    );

    const notesInput = byId(
      type === "expense" ? "expenseNotes" : "incomeNotes"
    );

    if (!categoryInput?.value) {
      categoryInput?.focus();
      alert("Please choose a category.");
      return;
    }

    transaction = {
      id: uid(),
      type,
      amount,
      category: categoryInput.value,
      date: dateInput?.value || today(),
      name: nameInput?.value.trim() || "",
      notes: notesInput?.value.trim() || "",

      paymentMethod: type === "expense"
        ? (byId("expensePaymentMethod")?.value || "")
        : "",

      goalId:
        type === "expense" &&
        categoryInput.value === "Saving"
          ? (byId("savingGoal")?.value || "")
          : "",

      createdAt: Date.now()
    };
  }

  data.transactions.push(transaction);
  persist();
  form.reset();

  const dateField = byId(
    type === "expense" ? "expenseDate" :
    type === "income" ? "incomeDate" :
    "allocationDate"
  );

  if (dateField) {
    dateField.value = today();
  }

  render();
  switchSlide(type);
  byId("transactionModal")?.close();
}


// -------------------------
// TRANSACTION HISTORY
// -------------------------

function renderHistory() {
  const list = byId("transactionList");
  if (!list) return;

  const categoryFilter =
    byId("transactionCategoryFilter")?.value || "";

  const typeFilter =
    byId("transactionTypeFilter")?.value || "all";

  const selectedSort =
    byId("sortSelect")?.value || sortOrder;

  sortOrder = selectedSort;

  let transactions = [...data.transactions];

  if (categoryFilter) {
    transactions = transactions.filter(
      transaction => transaction.category === categoryFilter
    );
  }

  if (typeFilter && typeFilter !== "all") {
    transactions = transactions.filter(
      transaction => transaction.type === typeFilter
    );
  }

  transactions.sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();

    return sortOrder === "newest"
      ? dateB - dateA
      : dateA - dateB;
  });

  if (!transactions.length) {
    list.innerHTML = `
      <div class="empty-state">
        No transactions found.
      </div>
    `;
    return;
  }

  list.innerHTML = transactions.map(transaction => {
    const isIncome = transaction.type === "income";
    const isAllocation = transaction.type === "allocation";

    const typeLabel = isIncome
      ? "Income"
      : isAllocation
      ? "Allocation"
      : "Expense";

    const amountSign = isIncome ? "+" : "−";

    const icon = icons[transaction.category] ||
      (isAllocation ? "🎯" : "💳");

    return `
      <article
        class="transaction-item"
        data-id="${escapeHTML(transaction.id)}"
      >
        <div class="transaction-icon">
          ${icon}
        </div>

        <div class="transaction-info">
          <strong>
            ${escapeHTML(
              transaction.name || transaction.category
            )}
          </strong>

          <small>
            ${escapeHTML(typeLabel)}
            · ${escapeHTML(transaction.date)}
            ${
              transaction.notes
                ? ` · ${escapeHTML(transaction.notes)}`
                : ""
            }
          </small>
        </div>

        <div class="transaction-amount ${transaction.type}">
          ${amountSign}${money(transaction.amount)}

          <button
            class="delete-transaction"
            data-delete="${escapeHTML(transaction.id)}"
            aria-label="Delete transaction"
            type="button"
          >
            ×
          </button>
        </div>
      </article>
    `;
  }).join("");
}


 // -------------------------
// RENDER GOALS
// -------------------------

function renderGoals() {
  const goalList = byId("goalList") || $(".goal-list");
  if (!goalList) return;

  goalList.innerHTML = data.goals.length
    ? data.goals.map(goal => {
        const saved = data.transactions
          .filter(transaction =>
            transaction.category === "Saving" &&
            transaction.goalId === goal.id
          )
          .reduce(
            (sum, transaction) => sum + Number(transaction.amount || 0),
            0
          );

        const percentage = goal.target
          ? Math.min(100, saved / goal.target * 100)
          : 0;

        return `
          <div class="goal-card">
            <strong>${escapeHTML(goal.name)}</strong>
            <div>${money(saved)} / ${money(goal.target)}</div>
            <progress max="100" value="${percentage}"></progress>
            <button
              type="button"
              data-delete-goal="${escapeHTML(goal.id)}"
            >
              Delete
            </button>
          </div>
        `;
      }).join("")
    : '<p class="empty-state">No goals created yet.</p>';
}


// -------------------------
// RENDER CHARTS
// -------------------------

function renderCharts() {
  renderBreakdown();
  renderComparison();
  renderDistribution();
  renderFinancialTrend();
  renderTopSpender();
}


// -------------------------
// MAIN RENDER
// -------------------------

function render() {
  ensureCategoryLists();
  fillGoalOptions();
  updateSummary();
  renderHistory();
  renderCharts();
  renderGoals();
}


// -------------------------
// TRANSACTION SLIDE
// -------------------------

function switchSlide(slide) {
  currentSlide = slide;

  const expense = byId("expenseSlide");
  const income = byId("incomeSlide");
  const allocation = byId("allocationSlide");

  if (expense) {
    expense.classList.toggle("active", slide === "expense");
  }

  if (income) {
    income.classList.toggle("active", slide === "income");
  }

  if (allocation) {
    allocation.classList.toggle("active", slide === "allocation");
  }

  $$(".transaction-tab").forEach(button => {
    const isActive = button.dataset.slide === slide;
    button.classList.toggle("active", isActive);
  });
}


// -------------------------
// SWIPE INITIALIZATION
// -------------------------

function initSwipe() {
  // Swipe gesture will be implemented later.
}


// -------------------------
// PAGE NAVIGATION
// -------------------------

function nav(page) {
  $$(".page-section").forEach(element => {
    element.classList.toggle(
      "active",
      element.dataset.page === page
    );
  });

  $$(".nav-item").forEach(element => {
    element.classList.toggle(
      "active",
      element.dataset.page === page
    );
  });
}


// -------------------------
// CREATE SAVING GOAL
// -------------------------

function createGoal() {
  const name = byId("goalName")?.value.trim();
  const target = Number(byId("goalTarget")?.value);

  if (!name || !target || target <= 0) {
    alert("Please enter a goal name and target amount.");
    return;
  }

  data.goals.push({
    id: uid(),
    name,
    target
  });

  persist();

  if (byId("goalName")) {
    byId("goalName").value = "";
  }

  if (byId("goalTarget")) {
    byId("goalTarget").value = "";
  }

  render();
}

