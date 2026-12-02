
/* Monetra — Income vs Expenses */

import { data } from "../data.js";
import { money } from "../utils.js";

let comparisonChart = null;

// Get date range based on selected period
function getPeriodDates(period, startDate, endDate) {
  const today = new Date();

  const format = date => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  let start;
  let end = new Date(today);

  if (period === "week") {
    start = new Date(today);
    start.setDate(today.getDate() - 6);

  } else if (period === "year") {
    start = new Date(today.getFullYear(), 0, 1);

  } else if (period === "custom") {
    return {
      start: startDate || format(today),
      end: endDate || format(today)
    };

  } else {
    // Default: current month
    start = new Date(
      today.getFullYear(),
      today.getMonth(),
      1
    );
  }

  return {
    start: format(start),
    end: format(end)
  };
}

// Filter transactions by date
function filterByDate(transactions, start, end) {
  return transactions.filter(transaction =>
    transaction.date >= start &&
    transaction.date <= end
  );
}

// Render Income vs Expenses chart
export function renderComparison() {
  const canvas = document.getElementById("comparisonChart");
  const emptyElement = document.getElementById("comparisonChartEmpty");

  if (!canvas) return;

  const period =
    document.getElementById("comparisonPeriod")?.value || "month";

  const startDate =
    document.getElementById("comparisonStartDate")?.value || "";

  const endDate =
    document.getElementById("comparisonEndDate")?.value || "";

  const customContainer =
    document.getElementById("comparisonCustomPeriod");

  if (customContainer) {
    customContainer.hidden = period !== "custom";
  }

  const { start, end } = getPeriodDates(
    period,
    startDate,
    endDate
  );

  const transactions = filterByDate(
    data.transactions,
    start,
    end
  );

  // Calculate totals
  const income = transactions
    .filter(t => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const expenses = transactions
    .filter(t =>
      t.type === "expense" &&
      t.category !== "Saving"
    )
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  // Legacy savings transactions
  const legacySavings = transactions
    .filter(t =>
      t.type === "expense" &&
      t.category === "Saving"
    )
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const allocations = transactions
    .filter(t => t.type === "allocation")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const totalAllocation = allocations + legacySavings;
  const remaining = income - expenses - totalAllocation;

  const hasData =
    income > 0 ||
    expenses > 0 ||
    totalAllocation > 0;

  // Empty state
  if (emptyElement) {
    emptyElement.style.display = hasData ? "none" : "block";
  }

  canvas.style.display = hasData ? "block" : "none";

  // Destroy previous chart
  if (comparisonChart) {
    comparisonChart.destroy();
    comparisonChart = null;
  }

  if (!hasData || !window.Chart) return;

  // Create chart
  comparisonChart = new window.Chart(canvas, {
    type: "bar",

    data: {
      labels: ["Financial Overview"],

      datasets: [
        {
          label: "Income",
          data: [income],
          backgroundColor: "#8DA5EE",
          borderRadius: 5
        },
        {
          label: "Expenses",
          data: [expenses],
          backgroundColor: "#F28DA8",
          borderRadius: 5
        },
        {
          label: "Allocation",
          data: [totalAllocation],
          backgroundColor: "#B9A1E8",
          borderRadius: 5
        },
        {
          label: "Remaining",
          data: [remaining],
          backgroundColor: "#65BFA1",
          borderRadius: 5
        }
      ]
    },

    options: {
      responsive: true,
      maintainAspectRatio: false,

      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: value => money(value)
          }
        }
      },

      plugins: {
        legend: {
          display: true,
          position: "bottom"
        },

        tooltip: {
          callbacks: {
            label: context =>
              `${context.dataset.label}: ${money(context.raw)}`
          }
        }
      }
    }
  });
}
