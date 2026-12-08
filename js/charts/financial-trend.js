
/* Monetra — Financial Trend */

import { data } from "../data.js";
import { money } from "../utils.js";

let trendChart = null;

let selectedType = "expense";
let selectedRange = "7d";

const TYPE_CONFIG = {
  expense: {
    label: "Expense",
    color: "#E98B9A"
  },
  income: {
    label: "Income",
    color: "#6D8FE8"
  },
  savings: {
    label: "Savings",
    color: "#A78BDB"
  }
};

// Format date as YYYY-MM-DD
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Get selected date range
function getDateRange(range) {
  const today = new Date();
  today.setHours(23, 59, 59, 999);

  const end = formatDate(today);

  if (range === "all") {
    return {
      start: null,
      end
    };
  }

  const start = new Date(today);
  start.setHours(0, 0, 0, 0);

  switch (range) {
    case "7d":
      start.setDate(start.getDate() - 6);
      break;

    case "1m":
      start.setMonth(start.getMonth() - 1);
      break;

    case "3m":
      start.setMonth(start.getMonth() - 3);
      break;

    case "6m":
      start.setMonth(start.getMonth() - 6);
      break;

    case "1y":
      start.setFullYear(start.getFullYear() - 1);
      break;
  }

  return {
    start: formatDate(start),
    end
  };
}

// Get transaction timestamp.
// Use the selected transaction date and the entry time from createdAt.
function getTransactionTimestamp(transaction) {
  if (!transaction.date) return null;

  const date = transaction.date.slice(0, 10);
  const createdAt = Number(transaction.createdAt);

  if (Number.isFinite(createdAt) && createdAt > 0) {
    const entryDate = new Date(createdAt);

    const timestamp = new Date(
      `${date}T${String(entryDate.getHours()).padStart(2, "0")}:${String(entryDate.getMinutes()).padStart(2, "0")}:${String(entryDate.getSeconds()).padStart(2, "0")}.${String(entryDate.getMilliseconds()).padStart(3, "0")}`
    );

    return timestamp.getTime();
  }

  // Fallback for older transactions without createdAt
  return new Date(`${date}T12:00:00`).getTime();
}

// Get relevant transactions
function getTransactions(range) {
  const { start, end } = getDateRange(range);

  return data.transactions
    .filter(transaction => {
      if (transaction.type !== selectedType) return false;
      if (!transaction.date) return false;

      const date = transaction.date.slice(0, 10);

      if (start && date < start) return false;
      if (date > end) return false;

      return true;
    })
    .map(transaction => ({
      ...transaction,
      timestamp: getTransactionTimestamp(transaction),
      amount: Number(transaction.amount || 0)
    }))
    .filter(transaction =>
      Number.isFinite(transaction.timestamp) &&
      transaction.amount > 0
    )
    .sort((a, b) => a.timestamp - b.timestamp);
}

// Create a separate line for each day.
// This prevents the accumulated value from one day
// connecting directly to the next day's value.
function buildDailyDatasets(transactions, color) {
  const dailyGroups = new Map();

  transactions.forEach(transaction => {
    const date = transaction.date.slice(0, 10);

    if (!dailyGroups.has(date)) {
      dailyGroups.set(date, []);
    }

    dailyGroups.get(date).push(transaction);
  });

  return Array.from(dailyGroups.entries()).map(([date, items]) => {
    let accumulated = 0;

    const points = items.map(transaction => {
      const previous = accumulated;

      accumulated += transaction.amount;

      return {
        x: transaction.timestamp,
        y: accumulated,
        change: transaction.amount,
        previous,
        date
      };
    });

    return {
      label: date,
      data: points,
      borderColor: color,
      backgroundColor: color,
      borderWidth: 2,
      tension: 0.25,
      fill: false,
      pointRadius: 3,
      pointHoverRadius: 5,
      pointHitRadius: 12
    };
  });
}

// Format X-axis date labels
function formatAxisDate(timestamp) {
  return new Date(timestamp).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short"
  });
}

// Render Financial Trend chart
export function renderFinancialTrend() {
  const canvas = document.getElementById("financialTrendChart");
  const legend = document.getElementById("financialTrendLegend");
  const emptyElement = document.getElementById("financialTrendChartEmpty");

  if (!canvas) return;

  const transactions = getTransactions(selectedRange);
  const config = TYPE_CONFIG[selectedType];

  if (trendChart) {
    trendChart.destroy();
    trendChart = null;
  }

  if (!transactions.length) {
    canvas.style.display = "none";

    if (emptyElement) {
      emptyElement.style.display = "block";
    }

    if (legend) {
      legend.innerHTML = "";
    }

    return;
  }

  canvas.style.display = "block";

  if (emptyElement) {
    emptyElement.style.display = "none";
  }

  const datasets = buildDailyDatasets(
    transactions,
    config.color
  );

  if (window.Chart) {
    trendChart = new window.Chart(canvas, {
      type: "line",

      data: {
        datasets
      },

      options: {
        responsive: true,
        maintainAspectRatio: false,

        parsing: false,

        interaction: {
          intersect: false,
          mode: "nearest",
          axis: "x"
        },

        plugins: {
          legend: {
            display: false
          },

          tooltip: {
            displayColors: false,

            callbacks: {
              title: context => {
                const point = context[0]?.raw;

                if (!point) return "";

                return new Date(point.x).toLocaleDateString("en-GB", {
                  weekday: "short",
                  day: "numeric",
                  month: "short"
                });
              },

              label: context => {
                const point = context.raw;

                return `${money(point.y)} (+${money(point.change)})`;
              }
            }
          }
        },

        scales: {
          x: {
            type: "linear",

            grid: {
              display: false
            },

            ticks: {
              maxTicksLimit: selectedRange === "7d" ? 7 : 6,

              callback: value => formatAxisDate(value)
            }
          },

          y: {
            beginAtZero: true,

            ticks: {
              callback: value => money(value)
            }
          }
        }
      }
    });
  }

  // Render selected type legend
  if (legend) {
    legend.innerHTML = `
      <div class="chart-legend-item">
        <div class="chart-legend-info">
          <strong>
            <span style="color:${config.color}">●</span>
            ${config.label}
          </strong>
        </div>
      </div>
    `;
  }
}

// Update active pill button
function updateActiveButton(container, selector, attribute, value) {
  if (!container) return;

  container.querySelectorAll(selector).forEach(button => {
    const isActive = button.dataset[attribute] === value;

    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

// Initialize Financial Trend controls
export function initFinancialTrend() {
  const typeContainer = document.getElementById("financialTrendTypes");
  const rangeContainer = document.getElementById("financialTrendRanges");

  typeContainer?.addEventListener("click", event => {
    const button = event.target.closest("[data-type]");

    if (!button || !typeContainer.contains(button)) return;

    selectedType = button.dataset.type;

    updateActiveButton(
      typeContainer,
      "[data-type]",
      "type",
      selectedType
    );

    renderFinancialTrend();
  });

  rangeContainer?.addEventListener("click", event => {
    const button = event.target.closest("[data-range]");

    if (!button || !rangeContainer.contains(button)) return;

    selectedRange = button.dataset.range;

    updateActiveButton(
      rangeContainer,
      "[data-range]",
      "range",
      selectedRange
    );

    renderFinancialTrend();
  });

  renderFinancialTrend();
}
