
/* Monetra — Spending Breakdown */

import { data } from "../data.js";
import { money, escapeHTML } from "../utils.js";

let categoryChart = null;

// Filter transactions by date range
function filterByDate(transactions, start, end) {
  return transactions.filter(transaction =>
    transaction.date >= start &&
    transaction.date <= end
  );
}

// Generate consistent category colors
export function getCategoryColor(category) {
  const name = String(category || "Other")
    .trim()
    .toLowerCase();

  const palette = [
    "#8DA5EE",
    "#65B99A",
    "#E59A9A",
    "#F3C878",
    "#B69AE8",
    "#79BBD2",
    "#E6A77C",
    "#A5C88A",
    "#D18EB4",
    "#A0A0C8"
  ];

  let hash = 0;

  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  return palette[Math.abs(hash) % palette.length];
}

// Render Spending Breakdown chart
export function renderBreakdown() {
  const canvas = document.getElementById("breakdownChart");
  const legend = document.getElementById("breakdownLegend");
  const totalContainer = document.querySelector(".breakdown-total");
  const totalElement = document.getElementById("breakdownTotal");
  const totalLabel = document.getElementById("breakdownTotalLabel");
  const emptyElement = document.getElementById("breakdownChartEmpty");

  if (!canvas) return;

  const activeTab =
    document.querySelector(".breakdown-tab.active")
      ?.dataset.breakdown || "expense";

  const period =
    document.getElementById("breakdownPeriod")?.value || "month";

  const startDate =
    document.getElementById("breakdownStartDate")?.value || "";

  const endDate =
    document.getElementById("breakdownEndDate")?.value || "";

  // Calculate selected period
  let range = { start: "", end: "" };

  const currentDate = new Date();

  const formatDate = date => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  if (period === "weekly") {
    const monday = new Date(currentDate);
    const day = currentDate.getDay();
    const diff = day === 0 ? -6 : 1 - day;

    monday.setDate(currentDate.getDate() + diff);

    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);

    range.start = formatDate(monday);
    range.end = formatDate(sunday);

  } else if (period === "month") {
    const firstDay = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1
    );

    const lastDay = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
      0
    );

    range.start = formatDate(firstDay);
    range.end = formatDate(lastDay);

  } else if (period === "annual") {
    range.start = `${currentDate.getFullYear()}-01-01`;
    range.end = `${currentDate.getFullYear()}-12-31`;

  } else if (period === "custom") {
    range.start = startDate;
    range.end = endDate;
  }

  // Custom date visibility
  const customContainer =
    document.getElementById("breakdownCustomPeriod");

  if (customContainer) {
    customContainer.style.display =
      period === "custom" ? "flex" : "none";
  }

  // Filter by active tab
  let transactions = data.transactions.filter(transaction => {
    if (activeTab === "expense") {
      return transaction.type === "expense" &&
        transaction.category !== "Saving";
    }

    if (activeTab === "income") {
      return transaction.type === "income";
    }

    if (activeTab === "allocation") {
      return transaction.type === "allocation";
    }

    return false;
  });

  // Apply date range
  transactions = filterByDate(
    transactions,
    range.start,
    range.end
  );

  // Group transaction amounts
  const grouped = {};

  transactions.forEach(transaction => {
    let label = transaction.category;

    if (activeTab === "allocation") {
      label = transaction.name || "General Allocation";
    }

    grouped[label] = (grouped[label] || 0) +
      Number(transaction.amount || 0);
  });

  const labels = Object.keys(grouped);
  const values = Object.values(grouped);

  const total = values.reduce(
    (sum, value) => sum + value,
    0
  );

  if (totalElement) {
    totalElement.textContent = money(total);
  }

  if (totalLabel) {
    totalLabel.textContent =
      activeTab === "expense" ? "Total Expenses" :
      activeTab === "income" ? "Total Income" :
      "Total Allocation";
  }

  // Empty state
  const hasData = labels.length > 0;

  if (emptyElement) {
    emptyElement.style.display = hasData ? "none" : "block";
  }

  canvas.style.display = hasData ? "block" : "none";

  if (totalContainer) {
    totalContainer.style.display = hasData ? "block" : "none";
  }

  // Destroy previous chart
  if (categoryChart) {
    categoryChart.destroy();
    categoryChart = null;
  }

  // Create chart
  if (hasData && window.Chart) {
    categoryChart = new window.Chart(canvas, {
      type: "doughnut",

      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: labels.map(label =>
            getCategoryColor(label)
          ),
          borderWidth: 2,
          borderColor: "#ffffff",
          hoverOffset: 5
        }]
      },

      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "65%",

        plugins: {
          legend: {
            display: false
          },

          tooltip: {
            callbacks: {
              label: context => {
                const chartTotal = context.dataset.data.reduce(
                  (sum, value) => sum + Number(value || 0),
                  0
                );

                const value = Number(context.raw || 0);

                const percentage = chartTotal
                  ? (value / chartTotal * 100).toFixed(1)
                  : 0;

                return [
                  money(value),
                  `${percentage}%`
                ];
              }
            }
          }
        }
      }
    });
  }

  // Render legend using the same colors as the chart
  if (legend) {
    legend.innerHTML = hasData
      ? labels.map(label => {
          const color = getCategoryColor(label);

          return `
            <div class="chart-legend-item">
              <div class="chart-legend-info">
                <span
                  class="chart-legend-dot"
                  style="background-color: ${color}">
                </span>

                <strong>${escapeHTML(label)}</strong>
              </div>
            </div>
          `;
        }).join("")
      : "";
  }
}
