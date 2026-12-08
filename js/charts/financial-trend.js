
/* Monetra — Financial Trend */

import { data } from "../data.js";
import { money } from "../utils.js";

let trendChart = null;

const activeTypes = new Set([
  "expense",
  "income",
  "savings"
]);

let selectedRange = "7d";

const TYPE_CONFIG = {
  expense: {
    label: "Expenses",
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
    const dates = data.transactions
      .map(transaction => transaction.date?.slice(0, 10))
      .filter(Boolean)
      .sort();

    return {
      start: dates[0] || end,
      end
    };
  }

  const start = new Date();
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

// Get timestamp using transaction date and entry time
function getTransactionTimestamp(transaction) {
  if (!transaction.date) return null;

  const date = transaction.date.slice(0, 10);
  const createdAt = Number(transaction.createdAt);

  if (Number.isFinite(createdAt) && createdAt > 0) {
    const entryDate = new Date(createdAt);

    const hours = String(entryDate.getHours()).padStart(2, "0");
    const minutes = String(entryDate.getMinutes()).padStart(2, "0");
    const seconds = String(entryDate.getSeconds()).padStart(2, "0");
    const milliseconds = String(entryDate.getMilliseconds()).padStart(3, "0");

    return new Date(
      `${date}T${hours}:${minutes}:${seconds}.${milliseconds}`
    ).getTime();
  }

  // Fallback for older transactions without createdAt
  return new Date(`${date}T12:00:00`).getTime();
}

// Get transactions for selected range
function getTransactions(range) {
  const { start, end } = getDateRange(range);

  return data.transactions
    .filter(transaction => {
      if (!activeTypes.has(transaction.type)) return false;
      if (!transaction.date) return false;

      const date = transaction.date.slice(0, 10);

      return date >= start && date <= end;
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

// Build separate daily lines for each transaction type
function buildDatasets(transactions) {
  const groups = new Map();

  transactions.forEach(transaction => {
    const date = transaction.date.slice(0, 10);
    const key = `${transaction.type}_${date}`;

    if (!groups.has(key)) {
      groups.set(key, {
        type: transaction.type,
        date,
        transactions: []
      });
    }

    groups.get(key).transactions.push(transaction);
  });

  return Array.from(groups.values()).map(group => {
    let accumulated = 0;

    const points = group.transactions.map(transaction => {
      accumulated += transaction.amount;

      return {
        x: transaction.timestamp,
        y: accumulated,
        change: transaction.amount,
        date: group.date
      };
    });

    const config = TYPE_CONFIG[group.type];

    return {
      label: config.label,
      data: points,
      borderColor: config.color,
      backgroundColor: config.color,
      borderWidth: 2,
      tension: 0.25,
      fill: false,
      pointRadius: 3,
      pointHoverRadius: 5,
      pointHitRadius: 12
    };
  });
}

// Format date for X-axis
function formatAxisDate(timestamp) {
  return new Date(timestamp).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short"
  });
}

// Render legend
function renderLegend() {
  const legend = document.getElementById("financialTrendLegend");

  if (!legend) return;

  legend.innerHTML = Object.entries(TYPE_CONFIG)
    .map(([type, config]) => `
      <div class="chart-legend-item">
        <div class="chart-legend-info">
          <strong>
            <span style="color:${config.color}">●</span>
            ${config.label}
          </strong>
        </div>
      </div>
    `)
    .join("");
}

// Render Financial Trend
export function renderFinancialTrend() {
  const canvas = document.getElementById("financialTrendChart");
  const emptyElement = document.getElementById("financialTrendChartEmpty");

  if (!canvas) return;

  if (trendChart) {
    trendChart.destroy();
    trendChart = null;
  }

  const transactions = getTransactions(selectedRange);

  if (!transactions.length) {
    canvas.style.display = "none";

    if (emptyElement) {
      emptyElement.style.display = "block";
    }

    renderLegend();
    return;
  }

  canvas.style.display = "block";

  if (emptyElement) {
    emptyElement.style.display = "none";
  }

  const datasets = buildDatasets(transactions);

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

  renderLegend();
}

// Update toggle button appearance
function updateTypeButtons() {
  const container = document.getElementById("financialTrendTypes");

  if (!container) return;

  container.querySelectorAll("[data-type]").forEach(button => {
    const isActive = activeTypes.has(button.dataset.type);

    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

// Update range button appearance
function updateRangeButtons() {
  const container = document.getElementById("financialTrendRanges");

  if (!container) return;

  container.querySelectorAll("[data-range]").forEach(button => {
    const isActive = button.dataset.range === selectedRange;

    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

// Initialize controls
export function initFinancialTrend() {
  const typeContainer = document.getElementById("financialTrendTypes");
  const rangeContainer = document.getElementById("financialTrendRanges");

  typeContainer?.addEventListener("click", event => {
    const button = event.target.closest("[data-type]");

    if (!button || !typeContainer.contains(button)) return;

    const type = button.dataset.type;

    // Keep at least one transaction type active
    if (activeTypes.has(type) && activeTypes.size === 1) {
      return;
    }

    if (activeTypes.has(type)) {
      activeTypes.delete(type);
    } else {
      activeTypes.add(type);
    }

    updateTypeButtons();
    renderFinancialTrend();
  });

  rangeContainer?.addEventListener("click", event => {
    const button = event.target.closest("[data-range]");

    if (!button || !rangeContainer.contains(button)) return;

    selectedRange = button.dataset.range;

    updateRangeButtons();
    renderFinancialTrend();
  });

  updateTypeButtons();
  updateRangeButtons();
  renderFinancialTrend();
}
