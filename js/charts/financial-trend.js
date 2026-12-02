
/* Monetra — Financial Trend */

import { data } from "../data.js";
import { money } from "../utils.js";

let trendChart = null;

// Filter transactions by date range
function filterByDate(transactions, start, end) {
  return transactions.filter(transaction =>
    transaction.date >= start &&
    transaction.date <= end
  );
}

// Render Financial Trend chart
export function renderFinancialTrend() {
  const canvas = document.getElementById("financialTrendChart");
  const legend = document.getElementById("financialTrendLegend");
  const emptyElement = document.getElementById("financialTrendChartEmpty");

  if (!canvas) return;

  const period =
    document.getElementById("financialTrendPeriod")?.value || "month";

  const startDate =
    document.getElementById("financialTrendStartDate")?.value || "";

  const endDate =
    document.getElementById("financialTrendEndDate")?.value || "";

  // Determine date range
  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");

  let range = {
    start: "",
    end: ""
  };

  if (period === "custom") {
    range.start = startDate || today;
    range.end = endDate || today;

  } else if (period === "week") {
    const start = new Date(now);
    start.setDate(now.getDate() - 6);

    range.start = formatDate(start);
    range.end = today;

  } else if (period === "year") {
    range.start = `${now.getFullYear()}-01-01`;
    range.end = `${now.getFullYear()}-12-31`;

  } else {
    range.start =
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;

    range.end = today;
  }

  // Custom date visibility
  const customContainer =
    document.getElementById("financialTrendCustomPeriod");

  if (customContainer) {
    customContainer.style.display =
      period === "custom" ? "flex" : "none";
  }

  // Filter relevant transactions
  const transactions = filterByDate(
    data.transactions.filter(transaction =>
      ["income", "expense", "allocation"].includes(transaction.type)
    ),
    range.start,
    range.end
  );

  // Validate date range
  const start = new Date(`${range.start}T00:00:00`);
  const end = new Date(`${range.end}T00:00:00`);

  if (
    isNaN(start.getTime()) ||
    isNaN(end.getTime()) ||
    start > end
  ) {
    if (emptyElement) {
      emptyElement.style.display = "block";
    }

    canvas.style.display = "none";

    if (legend) {
      legend.innerHTML = "";
    }

    if (trendChart) {
      trendChart.destroy();
      trendChart = null;
    }

    return;
  }

  // Determine chart intervals
  const days = Math.floor(
    (end - start) / 86400000
  ) + 1;

  const useMonthlyIntervals =
    period === "year" ||
    (period === "custom" && days > 31);

  const labels = [];
  const buckets = {};

  // Generate monthly intervals
  if (useMonthlyIntervals) {
    let current = new Date(
      start.getFullYear(),
      start.getMonth(),
      1
    );

    while (current <= end) {
      const key =
        `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}`;

      buckets[key] = {
        income: 0,
        expense: 0,
        allocation: 0
      };

      labels.push(
        current.toLocaleDateString("en-US", {
          month: "short",
          year: "numeric"
        })
      );

      current.setMonth(current.getMonth() + 1);
    }

  } else {
    // Generate daily intervals
    const current = new Date(start);

    while (current <= end) {
      const key = formatDate(current);

      buckets[key] = {
        income: 0,
        expense: 0,
        allocation: 0
      };

      labels.push(
        current.toLocaleDateString("en-US", {
          day: "numeric",
          month: "short"
        })
      );

      current.setDate(current.getDate() + 1);
    }
  }

  // Group transaction amounts
  transactions.forEach(transaction => {
    const date = transaction.date;

    if (!date) return;

    const key = useMonthlyIntervals
      ? date.slice(0, 7)
      : date.slice(0, 10);

    if (!buckets[key]) return;

    const amount = Number(transaction.amount || 0);

    if (transaction.type === "income") {
      buckets[key].income += amount;
    }

    if (
      transaction.type === "expense" &&
      transaction.category !== "Saving"
    ) {
      buckets[key].expense += amount;
    }

    if (transaction.type === "allocation") {
      buckets[key].allocation += amount;
    }
  });

  const incomeValues = [];
  const expenseValues = [];
  const allocationValues = [];

  Object.values(buckets).forEach(bucket => {
    incomeValues.push(bucket.income);
    expenseValues.push(bucket.expense);
    allocationValues.push(bucket.allocation);
  });

  // Empty state
  const hasData = transactions.length > 0;

  if (emptyElement) {
    emptyElement.style.display =
      hasData ? "none" : "block";
  }

  canvas.style.display =
    hasData ? "block" : "none";

  // Destroy previous chart
  if (trendChart) {
    trendChart.destroy();
    trendChart = null;
  }

  // Create chart
  if (hasData && window.Chart) {
    trendChart = new window.Chart(canvas, {
      type: "line",

      data: {
        labels,

        datasets: [
          {
            label: "Income",
            data: incomeValues,
            borderColor: "#6D8FE8",
            backgroundColor: "#6D8FE8",
            tension: 0.35
          },
          {
            label: "Expenses",
            data: expenseValues,
            borderColor: "#E98B9A",
            backgroundColor: "#E98B9A",
            tension: 0.35
          },
          {
            label: "Allocation",
            data: allocationValues,
            borderColor: "#A78BDB",
            backgroundColor: "#A78BDB",
            tension: 0.35
          }
        ]
      },

      options: {
        responsive: true,
        maintainAspectRatio: false,

        interaction: {
          intersect: false,
          mode: "index"
        },

        plugins: {
          legend: {
            display: false
          },

          tooltip: {
            callbacks: {
              label: context =>
                `${context.dataset.label}: ${money(context.raw)}`
            }
          }
        },

        scales: {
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

  // Render legend
  if (legend) {
    const items = [
      { label: "Income", color: "#6D8FE8" },
      { label: "Expenses", color: "#E98B9A" },
      { label: "Allocation", color: "#A78BDB" }
    ];

    legend.innerHTML = items.map(item => `
      <div class="chart-legend-item">
        <div class="chart-legend-info">
          <strong>
            <span style="color:${item.color}">●</span>
            ${item.label}
          </strong>
        </div>
      </div>
    `).join("");
  }
}

// Format date as YYYY-MM-DD
function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
