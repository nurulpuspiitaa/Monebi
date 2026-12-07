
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

  // Generate oldest to newest for balance calculation
  for (let offset = monthCount - 1; offset >= 0; offset--) {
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

function calculateNetBalance(transactions) {
  const income = sumTransactions(transactions, "income");

  const expenses = transactions
    .filter(transaction =>
      transaction.type === "expense" &&
      transaction.category !== "Saving"
    )
    .reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0
    );

  const savings = sumTransactions(transactions, "savings");

  return income - expenses - savings;
}

/* =====================================
   MONTHLY DISTRIBUTION
===================================== */

function calculateDistribution(period, startingBalance) {
  const transactions = getMonthTransactions(
    period.start,
    period.end
  );

  const income = sumTransactions(transactions, "income");

  const expenses = transactions
    .filter(transaction =>
      transaction.type === "expense" &&
      transaction.category !== "Saving"
    )
    .reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0
    );

  const savings = sumTransactions(transactions, "savings");

  const totalAvailable = startingBalance + income;

  const remaining = totalAvailable - expenses - savings;

  const expensePercent = totalAvailable > 0
    ? (expenses / totalAvailable) * 100
    : 0;

  const savingsPercent = totalAvailable > 0
    ? (savings / totalAvailable) * 100
    : 0;

  const remainingPercent = totalAvailable > 0
    ? (Math.max(remaining, 0) / totalAvailable) * 100
    : 0;

  return {
    label: period.label,
    startingBalance,
    income,
    totalAvailable,
    expenses,
    savings,
    remaining,
    expensePercent,
    savingsPercent,
    remainingPercent
  };
}

/* =====================================
   CALCULATE CARRY OVER
===================================== */

function calculateDistributionMonths(periods) {
  if (!periods.length) return [];

  const firstPeriodStart = periods[0].start;

  // All transactions before the displayed period
  const previousTransactions = (data.transactions || []).filter(
    transaction => transaction.date < firstPeriodStart
  );

  // No earlier transactions means starting balance is zero
  let startingBalance = calculateNetBalance(previousTransactions);

  const months = periods.map(period => {
    const month = calculateDistribution(period, startingBalance);

    // Carry this month's remaining balance into next month
    startingBalance = month.remaining;

    return month;
  });

  // Display newest month first
  return months.reverse();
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
   LEGEND — LATEST MONTH ONLY
===================================== */

function renderDistributionLegend(months) {
  const legend = document.getElementById("distributionLegend");

  if (!legend) return;

  legend.innerHTML = "";

  if (!months.length) return;

  // Months are already ordered newest first
  const month = months[0];

  const percentage = amount =>
    month.totalAvailable > 0
      ? `${((amount / month.totalAvailable) * 100).toFixed(1)}%`
      : "—";

  const items = [
    {
      label: "Expenses",
      amount: month.expenses,
      color: "#E59A9A"
    },
    {
      label: "Savings",
      amount: month.savings,
      color: "#8DA5EE"
    },
    {
      label: "Remaining Balance",
      amount: month.remaining,
      color: "#65B99A"
    }
  ];

  // Legend heading
  const heading = document.createElement("div");
  heading.className = "legend-month-heading";
  heading.textContent = `Monthly Summary — ${month.label}`;
  legend.appendChild(heading);

  // Monthly breakdown
  items.forEach(item => {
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
        ${money(item.amount)} · ${percentage(item.amount)}
      </span>
    `;

    legend.appendChild(element);
  });

  // Available funds
  const totalElement = document.createElement("div");
  totalElement.className = "legend-item";

  totalElement.innerHTML = `
    <div class="legend-label">
      <span>Total Available Funds</span>
    </div>

    <span class="legend-value">
      ${money(month.totalAvailable)}
    </span>
  `;

  legend.appendChild(totalElement);
}


/* =====================================
   RENDER CHART
===================================== */

export function renderDistribution() {
  const canvas = document.getElementById("distributionChart");
  const emptyElement = document.getElementById("distributionChartEmpty");
  const periodContainer = document.getElementById("distributionPeriod");

  if (!canvas || !periodContainer) return;

  const activeButton = periodContainer.querySelector(
    ".breakdown-period-type.active"
  );

  const monthCount = Number(activeButton?.dataset.period || 3);

  const periods = getDistributionPeriods(monthCount);
  const months = calculateDistributionMonths(periods);

  const hasData = months.some(month =>
    month.totalAvailable !== 0 ||
    month.expenses > 0 ||
    month.savings > 0 ||
    month.income > 0
  );

  if (distributionChart) {
    distributionChart.destroy();
    distributionChart = null;
  }

  canvas.style.display = hasData ? "block" : "none";

  if (emptyElement) {
    emptyElement.style.display = hasData ? "none" : "block";
  }

  if (!hasData || !window.Chart) {
    const legend = document.getElementById("distributionLegend");
    if (legend) legend.innerHTML = "";
    return;
  }

  const chartMonths = months.filter(month =>
    month.totalAvailable > 0 ||
    month.expenses > 0 ||
    month.savings > 0
  );

  if (!chartMonths.length) {
    canvas.style.display = "none";

    if (emptyElement) {
      emptyElement.style.display = "block";
    }

    return;
  }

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
          label: "Remaining Balance",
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
            text: "Percentage of Total Available Funds"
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
                `Starting Balance: ${money(month.startingBalance)}`,
                `Income: ${money(month.income)}`,
                `Total Available Funds: ${money(month.totalAvailable)}`,
                `Remaining Balance: ${money(month.remaining)}`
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
