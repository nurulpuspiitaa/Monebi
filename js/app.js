
/* Monetra — Main Application */

import { data, persist } from "./data.js";
import {
  initCategoryDropdowns,
  refreshIncomeCategories,
  resetTransactionDropdowns
} from "./home/form.js";

import { renderInsight } from "./insight.js";

import {
  initFinancialTrend,
  renderFinancialTrend
} from "./charts/financial-trend.js";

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
import {
  initDistribution,
  renderDistribution
} from "./charts/income-distribution.js";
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

    if ([...select.options].some(option => option.value === current)) {
      select.value = current;
    }
  }

  const allCategories = [
    ...new Set([
      ...data.categories.expense,
      ...data.categories.income
    ])
  ];

  populate(historySelect, allCategories, "All categories");
  populate(trendSelect, data.categories.expense, "All categories");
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
      (sum, transaction) => sum + Number(transaction.amount || 0),
      0
    );

  const expenses = data.transactions
    .filter(transaction =>
      transaction.type === "expense" &&
      transaction.category !== "Saving"
    )
    .reduce(
      (sum, transaction) => sum + Number(transaction.amount || 0),
      0
    );

  const savings = getSavingsBreakdown().total;

  return {
    incomes,
    expenses,
    savings,
    balance: incomes - expenses - savings
  };
}

// -------------------------
// SAVINGS BREAKDOWN
// -------------------------

function getSavingsBreakdown() {
  const breakdown = {
    total: 0,
    unassigned: 0,
    goals: {}
  };

  data.goals.forEach(goal => {
    breakdown.goals[goal.id] = 0;
  });

  data.transactions.forEach(transaction => {
    let amount = 0;
    let destinationId = "";

    // New savings transactions
    if (transaction.type === "savings") {
      amount = Number(transaction.amount || 0);
      destinationId = transaction.destinationId || "unassigned";
    }

    // Legacy allocation transactions
    else if (transaction.type === "allocation") {
      amount = Number(transaction.amount || 0);
      destinationId = transaction.goalId || "unassigned";
    }

    // Legacy Saving expense transactions
    else if (
      transaction.type === "expense" &&
      transaction.category === "Saving"
    ) {
      amount = Number(transaction.amount || 0);
      destinationId = transaction.goalId || "unassigned";
    }

    if (amount <= 0) return;

    breakdown.total += amount;

    if (destinationId === "unassigned") {
      breakdown.unassigned += amount;
    } else if (Object.hasOwn(breakdown.goals, destinationId)) {
      breakdown.goals[destinationId] += amount;
    } else {
      // Destination no longer exists: preserve it as unassigned.
      breakdown.unassigned += amount;
    }
  });

  return breakdown;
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
  const formIds = {
    expense: "expenseForm",
    income: "incomeForm",
    savings: "savingsForm"
  };

  const form = byId(formIds[type]);
  if (!form) return;

  const amountInput = byId(`${type}Amount`);
  if (!amountInput) return;

const amount = Number(
  amountInput.value.replace(/\D/g, "")
);

  if (!amount || amount <= 0) {
    amountInput.focus();
    alert("Please enter a valid amount.");
    return;
  }

  let transaction;

// EXPENSE
if (type === "expense") {
  const categoryInput = byId("expenseCategory1");
  const category2Input = byId("expenseCategory2");
  const paymentInput = byId("expensePaymentMethod");

  const category = categoryInput?.value || "";

  if (!category) {
    alert("Please choose an expense category.");
    return;
  }

  if (!paymentInput?.value) {
    alert("Please choose a payment method.");
    return;
  }

  transaction = {
    id: uid(),
    type: "expense",
    amount,
    category,
    budgetId: category2Input?.value || "",
    name: byId("expenseName")?.value.trim() || "",
    date: byId("expenseDate")?.value || today(),
    notes: byId("expenseNotes")?.value.trim() || "",
    paymentMethod: paymentInput.value,
    createdAt: Date.now()
  };
}

// INCOME
else if (type === "income") {
  const categoryInput = byId("incomeCategory");

  const category = categoryInput?.value || "";

  if (!category) {
    alert("Please choose an income category.");
    return;
  }

  transaction = {
    id: uid(),
    type: "income",
    amount,
    category,
    budgetId: "",
    name: byId("incomeName")?.value.trim() || "",
    date: byId("incomeDate")?.value || today(),
    notes: byId("incomeNotes")?.value.trim() || "",
    paymentMethod: "",
    createdAt: Date.now()
  };
}

  // SAVINGS
  else if (type === "savings") {
    const destinationInput = byId("savingsDestination");

    if (!destinationInput?.value) {
      alert("Please choose a savings destination.");
      return;
    }

    transaction = {
      id: uid(),
      type: "savings",
      amount,
      category: "Savings",
      destinationId: destinationInput.value,
      name: "",
      date: byId("savingsDate")?.value || today(),
      notes: byId("savingsNotes")?.value.trim() || "",
      paymentMethod: "",
      createdAt: Date.now()
    };
  } else {
    return;
  }

data.transactions.push(transaction);
persist();

form.reset();
resetTransactionDropdowns();

// Refresh Payment Method pills after form reset.
const paymentInput = byId("expensePaymentMethod");

if (paymentInput) {
  paymentInput.dispatchEvent(
    new Event("change", { bubbles: true })
  );
}

  const dateInput = byId(`${type}Date`);
  if (dateInput) {
    dateInput.value = today();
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

    const isSavings =
      transaction.type === "savings" ||
      transaction.type === "allocation" ||
      (
        transaction.type === "expense" &&
        transaction.category === "Saving"
      );

    const typeLabel = isIncome
      ? "Income"
      : isSavings
      ? "Savings"
      : "Expense";

    const amountSign = isIncome ? "+" : "−";

    const icon = isSavings
      ? "💰"
      : icons[transaction.category] || "💳";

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

        <div class="transaction-amount ${escapeHTML(transaction.type)}">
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
            (
              transaction.type === "savings" &&
              transaction.destinationId === goal.id
            ) ||
            (
              transaction.type === "expense" &&
              transaction.category === "Saving" &&
              transaction.goalId === goal.id
            ) ||
            (
              transaction.type === "allocation" &&
              transaction.goalId === goal.id
            )
          )
          .reduce(
            (sum, transaction) =>
              sum + Number(transaction.amount || 0),
            0
          );

        const percentage = goal.target
          ? Math.min(100, (saved / goal.target) * 100)
          : 0;

        return `
          <div class="goal-card">
            <strong>${escapeHTML(goal.name)}</strong>

            <div>
              ${money(saved)} / ${money(goal.target)}
            </div>

            <progress
              max="100"
              value="${percentage}"
            ></progress>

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
  renderInsight();
  renderHistory();
  renderCharts();
  renderGoals();
}


// -------------------------
// TRANSACTION SLIDE
// -------------------------

function switchSlide(slide) {
  currentSlide = slide;

  const slides = {
    expense: byId("expenseSlide"),
    income: byId("incomeSlide"),
    savings: byId("savingsSlide")
  };

  Object.entries(slides).forEach(([key, element]) => {
    if (element) {
      element.classList.toggle("active", key === slide);
      element.hidden = key !== slide;
    }
  });

  $$(".transaction-tab").forEach(button => {
    const isActive = button.dataset.slide === slide;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-selected", String(isActive));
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
    const isActive = element.dataset.pageContent === page;

    element.classList.toggle("active", isActive);
    element.hidden = !isActive;
  });

  $$(".nav-item[data-page]").forEach(element => {
    const isActive = element.dataset.page === page;

    element.classList.toggle("active", isActive);

    if (isActive) {
      element.setAttribute("aria-current", "page");
    } else {
      element.removeAttribute("aria-current");
    }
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



// -------------------------
// OPEN CATEGORY MODAL
// -------------------------

function openCategoryModal(type = "expense") {
  const modal = byId("categoryModal");
  if (!modal) return;

  byId("newCategoryType").value = type;
  byId("newCategoryName").value = "";
  byId("categoryIcon").value = "tag";
  byId("categoryFeedback").textContent = "";

  modal.showModal();
  byId("newCategoryName").focus();
}


// -------------------------
// CLOSE CATEGORY MODAL
// -------------------------

function closeCategoryModal() {
  const modal = byId("categoryModal");
  if (modal) modal.close();
}


// -------------------------
// SAVE CUSTOM CATEGORY
// -------------------------

function saveCustomCategory() {
  const name = byId("newCategoryName")?.value.trim();
  const type = byId("newCategoryType")?.value || "expense";
  const selectedIcon = byId("categoryIcon")?.value || "tag";
  const feedback = byId("categoryFeedback");

  if (!name) {
    if (feedback) {
      feedback.textContent = "Please enter a category name.";
    }

    byId("newCategoryName")?.focus();
    return;
  }

  if (!data.categories[type]) {
    return;
  }

  const alreadyExists = data.categories[type].some(
    category => category.toLowerCase() === name.toLowerCase()
  );

  if (alreadyExists) {
    if (feedback) {
      feedback.textContent = "Category already exists.";
    }
    return;
  }

  data.categories[type].push(name);

  icons[name] = selectedIcon;

  persist();
  closeCategoryModal();
  render();
}

// -------------------------
// MENU DRAWER
// -------------------------

function initMenuDrawer() {
  const menuButton = byId("menuButton");
  const closeButton = byId("closeMenuButton");
  const drawer = byId("menuDrawer");
  const overlay = byId("menuOverlay");

  if (!menuButton || !closeButton || !drawer || !overlay) {
    return;
  }

  function openMenu() {
    overlay.hidden = false;

    drawer.inert = false;
    drawer.setAttribute("aria-hidden", "false");

    menuButton.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");

    requestAnimationFrame(() => {
      drawer.classList.add("is-open");
      overlay.classList.add("is-open");
    });

    closeButton.focus();
  }

  function closeMenu() {
    drawer.classList.remove("is-open");
    overlay.classList.remove("is-open");

    menuButton.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");

    drawer.setAttribute("aria-hidden", "true");
    drawer.inert = true;

    menuButton.focus();
  }

  menuButton.addEventListener("click", openMenu);
  closeButton.addEventListener("click", closeMenu);
  overlay.addEventListener("click", closeMenu);

  // Hide overlay after fade-out finishes.
  overlay.addEventListener("transitionend", event => {
    if (
      event.propertyName === "opacity" &&
      !overlay.classList.contains("is-open")
    ) {
      overlay.hidden = true;
    }
  });

  // Close with Escape key.
  document.addEventListener("keydown", event => {
    if (
      event.key === "Escape" &&
      menuButton.getAttribute("aria-expanded") === "true"
    ) {
      closeMenu();
    }
  });
}

// -------------------------
// EVENT BINDINGS
// TRANSACTION FORMS & MODALS
// -------------------------

function bind() {

// Expense form
byId("expenseForm")?.addEventListener("submit", event => {
  event.preventDefault();
  addTransaction("expense");
});

// Income form
byId("incomeForm")?.addEventListener("submit", event => {
  event.preventDefault();
  addTransaction("income");
});

// Savings form
byId("savingsForm")?.addEventListener("submit", event => {
  event.preventDefault();
  addTransaction("savings");
});

  // Open transaction modal
  byId("openTransactionModal")?.addEventListener("click", () => {
    byId("transactionModal")?.showModal();
    switchSlide("expense");
  });

  // Close transaction modal with reset
  byId("closeTransactionModal")?.addEventListener("click", () => {
    // Reset all transaction forms
    ["expenseForm", "incomeForm", "savingsForm"].forEach(id => {
      byId(id)?.reset();
    });

    // Reset custom dropdown selections
    resetTransactionDropdowns();

    // Reset dates
    ["expenseDate", "incomeDate", "savingsDate"].forEach(id => {
      const input = byId(id);
      if (input) input.value = today();
    });

    // Refresh payment method buttons
    byId("expensePaymentMethod")?.dispatchEvent(
      new Event("change", { bubbles: true })
    );

    // Close modal
    byId("transactionModal")?.close();
  });

  // Close transaction modal when clicking backdrop
  byId("transactionModal")?.addEventListener("click", event => {
    if (event.target === event.currentTarget) {
      event.currentTarget.close();
    }
  });

  // Transaction tabs
  $$(".transaction-tab").forEach(button => {
    button.addEventListener("click", () => {
      switchSlide(button.dataset.slide);
    });
  });

  // Category modal triggers
  $$(".add-category-trigger").forEach(button => {
    button.addEventListener("click", () => {
      openCategoryModal(button.dataset.categoryType);
    });
  });

  // Category form submission
  byId("categoryForm")?.addEventListener("submit", event => {
    event.preventDefault();
    saveCustomCategory();
  });

  // Close category modal
  byId("closeCategoryModal")?.addEventListener(
    "click",
    closeCategoryModal
  );

  // Close category modal when clicking backdrop
  byId("categoryModal")?.addEventListener("click", event => {
    if (event.target === event.currentTarget) {
      closeCategoryModal();
    }
  });


// -------------------------
// SPENDING BREAKDOWN
// -------------------------

$$("#breakdownTabs .breakdown-tab").forEach(button => {
  button.addEventListener("click", () => {
    $$("#breakdownTabs .breakdown-tab").forEach(tab => {
      tab.classList.remove("active");
    });

    button.classList.add("active");
    renderBreakdown();
  });
});

byId("breakdownPeriod")?.addEventListener("change", renderBreakdown);
byId("breakdownStartDate")?.addEventListener("change", renderBreakdown);
byId("breakdownEndDate")?.addEventListener("change", renderBreakdown);


// -------------------------
// INCOME VS EXPENSES
// -------------------------

byId("comparisonPeriod")?.addEventListener("change", renderComparison);
byId("comparisonStartDate")?.addEventListener("change", renderComparison);
byId("comparisonEndDate")?.addEventListener("change", renderComparison);


// -------------------------
// FINANCIAL TREND
// -------------------------

byId("financialTrendPeriod")?.addEventListener("change", renderFinancialTrend);
byId("financialTrendStartDate")?.addEventListener("change", renderFinancialTrend);
byId("financialTrendEndDate")?.addEventListener("change", renderFinancialTrend);


// -------------------------
// TOP SPENDER
// -------------------------

byId("topSpenderPeriod")?.addEventListener("change", renderTopSpender);
byId("topSpenderStartDate")?.addEventListener("change", renderTopSpender);
byId("topSpenderEndDate")?.addEventListener("change", renderTopSpender);


// -------------------------
// TRANSACTION FILTERS
// -------------------------

byId("transactionCategoryFilter")?.addEventListener(
  "change",
  renderHistory
);

byId("transactionTypeFilter")?.addEventListener(
  "change",
  renderHistory
);

// Transaction sort
byId("sortSelect")?.addEventListener("change", event => {
  sortOrder = event.target.value;
  renderHistory();
});


// -------------------------
// DELETE TRANSACTION
// -------------------------

byId("transactionList")?.addEventListener("click", event => {
  const button = event.target.closest("[data-delete]");

  if (!button) return;

  if (!confirm("Delete this transaction?")) return;

  data.transactions = data.transactions.filter(
    transaction => transaction.id !== button.dataset.delete
  );

  persist();
  render();
});

// -------------------------
// DELETE SAVINGS GOAL
// -------------------------

byId("goalList")?.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-goal]");

  if (!button) return;

  const goalId = button.dataset.deleteGoal;

  const goal = data.goals.find(item => item.id === goalId);

  if (!goal) return;

  if (!confirm(`Delete "${goal.name}"? Its savings will be moved to Unassigned Savings.`)) {
    return;
  }

  // Move savings from this goal to Unassigned Savings.
  data.transactions.forEach(transaction => {
    if (
      transaction.type === "savings" &&
      transaction.destinationId === goalId
    ) {
      transaction.destinationId = "unassigned";
    }

    // Preserve old transaction records.
    if (
      (transaction.type === "allocation" ||
       transaction.type === "expense") &&
      transaction.goalId === goalId
    ) {
      transaction.goalId = "";
    }
  });

  data.goals = data.goals.filter(item => item.id !== goalId);

  persist();
  render();
});


// -------------------------
// PAGE NAVIGATION
// -------------------------

$$(".nav-item[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    nav(button.dataset.page);
  });
});

}

// -------------------------
// INITIALIZE APP
// -------------------------

function init() {
  updateTodayLabel();
  initCategoryDropdowns();
  initMenuDrawer();
  bind();
  initSwipe();
  initDistribution();
  initFinancialTrend();
  render();
}

init();