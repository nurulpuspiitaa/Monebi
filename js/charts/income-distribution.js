
/* Monebi — Income Distribution */

import { data } from "../data.js";
import { money } from "../utils.js";

let distributionChart = null;

/* =====================================
   DATE HELPERS
===================================== */

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDistributionPeriods(monthCount) {
  const today = new Date();
  const periods = [];

  // Newest month first
  for (let offset = 0; offset < monthCount; offset++) {
    const start = new Date(
      today.getFullYear(),
      today.getMonth() - offset,
      1
    );

    const end = new Date(
      today.getFullYear(),
      today.getMonth() - offset + 1,
      0
    );

    // Current month ends today
    if (offset === 0) {
      end.setDate(today.getDate());
    }

    periods.push({
      start: formatDate(start),
      end: formatDate(end),
      label: start.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric"
      })
    });
  }

  return periods;
}

/* =====================================
   TRANSACTION HELPERS
===================================== */

function getMonthTransactions(start, end) {
  return (data.transactions || []).filter(transaction =>
    transaction.date >= start &&
    transaction.date <= end
  );
}

function sumTransactions(transactions, type) {
  return transactions
    .filter(transaction => transaction.type === type)
    .reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0
    );
}

/* =====================================
   MONTHLY DISTRIBUTION
===================================== */

function calculateDistribution(period) {
  const transactions = getMonthTransactions(
    period.start,
    period.end
  );

  const income = sumTransactions(transactions, "income");

  const expenses = sumTransactions(
    transactions.filter(transaction =>
      transaction.category !== "Saving"
    ),
    "expense"
  );

  const savings = sumTransactions(transactions, "savings");

  const remaining = income - expenses - savings;

  const expensePercent = income > 0
    ? (expenses / income) * 100
    : 0;

  const savingsPercent = income > 0
    ? (savings / income) * 100
    : 0;

  const remainingPercent = income > 0
    ? (Math.max(remaining, 0) / income) * 100
    : 0;

  return {
    label: period.label,
    income,
    expenses,
    savings,
    remaining,
    expensePercent,
    savingsPercent,
    remainingPercent
  };
}

/* =====================================
   PERIOD FILTER
===================================== */

function initDistributionPeriod() {
  const container = document.getElementById("distributionPeriod");

  if (!container || container.dataset.initialized === "true") {
    return;
  }

  container.dataset.initialized = "true";

  container.addEventListener("click", event => {
    const button = event.target.closest(".breakdown-period-type");

    if (!button || !container.contains(button)) {
      return;
    }

    container.querySelectorAll(".breakdown-period-type").forEach(item => {
      const isActive = item === button;

      item.classList.toggle("active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });

    renderDistribution();
  });
}

/* =====================================
   LEGEND
===================================== */

function renderDistributionLegend(months) {
  const legend = document.getElementById("distributionLegend");

  if (!legend) return;

  legend.innerHTML = "";

  const totals = months.reduce(
    (result, month) => {
      result.income += month.income;
      result.expenses += month.expenses;
      result.savings += month.savings;
      result.remaining += month.remaining;

      return result;
    },
    {
      income: 0,
      expenses: 0,
      savings: 0,
      remaining: 0
    }
  );

  if (totals.income <= 0) return;

  const items = [
    {
      label: "Expenses",
      amount: totals.expenses,
      color: "#E59A9A"
    },
    {
      label: "Savings",
      amount: totals.savings,
      color: "#8DA5EE"
    },
    {
      label: "Remaining",
      amount: Math.max(totals.remaining, 0),
      color: "#65B99A"
    }
  ];

  items.forEach(item => {
    const percentage = (item.amount / totals.income) * 100;

    const element = document.createElement("div");
    element.className = "legend-item";

    element.innerHTML = `
      <div class="legend-label">
        <span
          class="legend-color"
          style="background-color: ${item.color}"
        ></span>
        <span>${item.label}</span>
      </div>

      <span class="legend-value">
        ${money(item.amount)} · ${percentage.toFixed(1)}%
      </span>
    `;

    legend.appendChild(element);
  });

  if (totals.remaining < 0) {
    const deficit = document.createElement("div");
    deficit.className = "legend-item";

    deficit.innerHTML = `
      <div class="legend-label">
        <span>Deficit</span>
      </div>
      <span class="legend-value">
        ${money(Math.abs(totals.remaining))}
      </span>
    `;

    legend.appendChild(deficit);
  }
}

/* =====================================
   RENDER CHART
===================================== */

export function renderDistribution() {
  const canvas = document.getElementById("distributionChart");
  const emptyElement = document.getElementById("distributionChartEmpty");
  const legend = document.getElementById("distributionLegend");
  const periodContainer = document.getElementById("distributionPeriod");

  if (!canvas || !periodContainer) return;

  const activeButton = periodContainer.querySelector(
    ".breakdown-period-type.active"
  );

  const monthCount = Number(activeButton?.dataset.period || 3);

  const periods = getDistributionPeriods(monthCount);

  const months = periods.map(calculateDistribution);

  const hasData = months.some(month => month.income > 0);

  if (distributionChart) {
    distributionChart.destroy();
    distributionChart = null;
  }

  if (legend) {
    legend.innerHTML = "";
  }

  canvas.style.display = hasData ? "block" : "none";

  if (emptyElement) {
    emptyElement.style.display = hasData ? "none" : "block";
  }

  if (!hasData || !window.Chart) return;

  const chartMonths = months.filter(month => month.income > 0);

  distributionChart = new window.Chart(canvas, {
    type: "bar",

    data: {
      labels: chartMonths.map(month => month.label),

      datasets: [
        {
          label: "Expenses",
          data: chartMonths.map(month => month.expensePercent),
          backgroundColor: "#E59A9A",
          borderRadius: 4,
          stack: "distribution"
        },
        {
          label: "Savings",
          data: chartMonths.map(month => month.savingsPercent),
          backgroundColor: "#8DA5EE",
          borderRadius: 4,
          stack: "distribution"
        },
        {
          label: "Remaining",
          data: chartMonths.map(month => month.remainingPercent),
          backgroundColor: "#65B99A",
          borderRadius: 4,
          stack: "distribution"
        }
      ]
    },

    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,

      scales: {
        x: {
          stacked: true,
          beginAtZero: true,
          ticks: {
            callback: value => `${value}%`
          },
          title: {
            display: true,
            text: "Percentage of Income"
          }
        },

        y: {
          stacked: true
        }
      },

      plugins: {
        legend: {
          display: false
        },

        tooltip: {
          callbacks: {
            label(context) {
              const month = chartMonths[context.dataIndex];
              const dataset = context.dataset.label;

              let amount = 0;

              if (dataset === "Expenses") {
                amount = month.expenses;
              } else if (dataset === "Savings") {
                amount = month.savings;
              } else {
                amount = Math.max(month.remaining, 0);
              }

              return `${dataset}: ${money(amount)} (${context.raw.toFixed(1)}%)`;
            },

            afterBody(items) {
              const month = chartMonths[items[0].dataIndex];

              return [
                `Income: ${money(month.income)}`,
                `Remaining: ${money(month.remaining)}`
              ];
            }
          }
        }
      }
    }
  });

  renderDistributionLegend(chartMonths);
}

/* =====================================
   INITIALIZATION
===================================== */

export function initDistribution() {
  initDistributionPeriod();
  renderDistribution();
}
