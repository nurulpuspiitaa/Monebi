
/* Monetra — Monthly Balance Insight */

import { data } from "./data.js";
import { money } from "./utils.js";

const $ = (selector) => document.querySelector(selector);

// -------------------------
// DATE HELPERS
// -------------------------

function getCurrentMonth() {
  const now = new Date();

  return {
    year: now.getFullYear(),
    month: now.getMonth(),
    start: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`
  };
}

function getTransactionMonth(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return null;
  }

  return date.slice(0, 7);
}

function getSavingsAmount(transaction) {
  if (
    transaction.type === "savings" ||
    transaction.type === "allocation"
  ) {
    return Number(transaction.amount || 0);
  }

  if (
    transaction.type === "expense" &&
    transaction.category === "Saving"
  ) {
    return Number(transaction.amount || 0);
  }

  return 0;
}

// -------------------------
// BALANCE CALCULATION
// -------------------------

function calculateMonthlyBalance() {
  const current = getCurrentMonth();
  const currentMonthKey = current.start.slice(0, 7);

  let startingBalance = 0;
  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  let monthlySavings = 0;
  let hasIncome = false;

  data.transactions.forEach(transaction => {
    const amount = Number(transaction.amount || 0);
    const date = transaction.date;

    if (!Number.isFinite(amount) || amount <= 0 || !date) {
      return;
    }

    const transactionMonth = getTransactionMonth(date);

    if (!transactionMonth) return;

    const isSavingExpense =
      transaction.type === "expense" &&
      transaction.category === "Saving";

    const savingsAmount = getSavingsAmount(transaction);

    // Transactions before the current month
    // determine the starting balance.
    if (date < current.start) {
      if (transaction.type === "income") {
        startingBalance += amount;
      } else if (
        transaction.type === "expense" &&
        !isSavingExpense
      ) {
        startingBalance -= amount;
      } else if (savingsAmount > 0) {
        startingBalance -= savingsAmount;
      }

      return;
    }

    // Only current-month transactions are included below.
    if (transactionMonth !== currentMonthKey) return;

    if (transaction.type === "income") {
      monthlyIncome += amount;
      hasIncome = true;
    } else if (
      transaction.type === "expense" &&
      !isSavingExpense
    ) {
      monthlyExpenses += amount;
    } else if (savingsAmount > 0) {
      monthlySavings += savingsAmount;
    }
  });

  const totalAvailableFunds = startingBalance + monthlyIncome;

  const remainingBalance =
    totalAvailableFunds - monthlyExpenses - monthlySavings;

  const percentage = totalAvailableFunds > 0
    ? (remainingBalance / totalAvailableFunds) * 100
    : 0;

  return {
    startingBalance,
    monthlyIncome,
    monthlyExpenses,
    monthlySavings,
    totalAvailableFunds,
    remainingBalance,
    percentage,
    hasIncome,
    hasFinancialActivity:
      startingBalance !== 0 ||
      monthlyIncome > 0 ||
      monthlyExpenses > 0 ||
      monthlySavings > 0
  };
}

// -------------------------
// INSIGHT STATUS
// -------------------------

function getInsightStatus(percentage, balance) {
  if (balance <= 0) {
    return {
      label: "Depleted",
      className: "depleted",
      message:
        "Your available balance has been fully used. Consider reviewing your expenses and planning your next source of income."
    };
  }

  if (percentage < 10) {
    return {
      label: "Low Balance",
      className: "low",
      message:
        "Your available balance is running low. It may be helpful to reduce non-essential spending and plan your next source of income."
    };
  }

  if (percentage <= 30) {
    return {
      label: "Needs Attention",
      className: "attention",
      message:
        "Your available balance is getting lower. Consider prioritizing essential expenses."
    };
  }

  return {
    label: "Healthy",
    className: "healthy",
    message:
      "Your available balance is in a good position. Keep maintaining your spending habits wisely."
  };
}

// -------------------------
// RENDER INSIGHT
// -------------------------

export function renderInsight() {
  const container = $("#insightContent");

  if (!container) return;

  const result = calculateMonthlyBalance();

  if (!result.hasFinancialActivity) {
    container.innerHTML = `
      <div class="insight-empty">
        <p>No financial activity to analyze yet.</p>
        <small>Start by recording your income and expenses.</small>
      </div>
    `;
    return;
  }

  const {
    startingBalance,
    monthlyIncome,
    monthlyExpenses,
    monthlySavings,
    totalAvailableFunds,
    remainingBalance,
    percentage
  } = result;

  const status = getInsightStatus(
    percentage,
    remainingBalance
  );

  const displayedPercentage = Math.max(
    0,
    percentage
  );

  const progressWidth = Math.min(
    100,
    displayedPercentage
  );

  const monthLabel = new Date().toLocaleDateString(
    "en-US",
    {
      month: "long",
      year: "numeric"
    }
  );

  container.innerHTML = `
    <div class="insight-card ${status.className}">

      <div class="insight-top">
        <div>
          <span class="insight-period">${monthLabel}</span>
          <span class="insight-status">${status.label}</span>
        </div>

        <strong class="insight-percentage">
          ${displayedPercentage.toFixed(1)}%
        </strong>
      </div>

      <div class="insight-progress">
        <div
          class="insight-progress-fill"
          style="width: ${progressWidth}%"
        ></div>
      </div>

      <div class="insight-balance">
        <span>Remaining Balance</span>
        <strong>${money(remainingBalance)}</strong>
      </div>

      <p class="insight-message">
        ${status.message}
      </p>

      <div class="insight-details">
        <div>
          <span>Starting Balance</span>
          <strong>${money(startingBalance)}</strong>
        </div>

        <div>
          <span>Income</span>
          <strong>${money(monthlyIncome)}</strong>
        </div>

        <div>
          <span>Expenses</span>
          <strong>${money(monthlyExpenses)}</strong>
        </div>

        <div>
          <span>Savings</span>
          <strong>${money(monthlySavings)}</strong>
        </div>

        <div>
          <span>Total Available Funds</span>
          <strong>${money(totalAvailableFunds)}</strong>
        </div>
      </div>

    </div>
  `;
}
