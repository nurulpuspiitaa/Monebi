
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
