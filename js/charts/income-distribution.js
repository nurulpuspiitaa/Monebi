
/* Monetra — Income Distribution */

import { data } from "../data.js";
import { money } from "../utils.js";

let distributionChart = null;

// Filter transactions by date range
function filterByDate(transactions, start, end) {
  return transactions.filter(transaction =>
    transaction.date >= start &&
    transaction.date <= end
  );
}

// Get last 3 or 6 calendar months
function getDistributionPeriods(monthCount) {
  const anchor = new Date();
  const periods = [];

  const format = date => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  for (let offset = monthCount - 1; offset >= 0; offset--) {
    const start = new Date(
      anchor.getFullYear(),
      anchor.getMonth() - offset,
      1
    );

    const end = offset === 0
      ? anchor
      : new Date(
          start.getFullYear(),
          start.getMonth() + 1,
          0
        );

    periods.push({
      start: format(start),
      end: format(end),
      label: start.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric"
      })
    });
  }

  return periods;
}

// Render Income Distribution chart
export function renderDistribution() {
  const canvas = document.getElementById("distributionChart");
  const legend = document.getElementById("distributionLegend");
  const emptyElement = document.getElementById("distributionChartEmpty");

  if (!canvas) return;

  const periodContainer = document.getElementById("distributionPeriod");
  const activePill = periodContainer?.querySelector(".period-pill.active");
  const monthCount = Number(activePill?.dataset.period) || 3;

  const periods = getDistributionPeriods(monthCount);

  const colors = {
    income: "#65B99A",
    expense: "#E59A9A",
    savings: "#8DA5EE"
  };

  const series = {
    income: [],
    expense: [],
    savings: []
  };

  const labels = [];

  // Calculate each period
  periods.forEach(item => {
    labels.push(item.label);

    const transactions = filterByDate(
      data.transactions,
      item.start,
      item.end
    );

    series.income.push(
      transactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + Number(t.amount || 0), 0)
    );

    series.expense.push(
      transactions
        .filter(t =>
          t.type === "expense" &&
          t.category !== "Saving"
        )
        .reduce((sum, t) => sum + Number(t.amount || 0), 0)
    );

    series.savings.push(
      transactions
        .filter(t => t.type === "savings")
        .reduce((sum, t) => sum + Number(t.amount || 0), 0)
    );
  });

  const hasData = Object.values(series).some(values =>
    values.some(value => value > 0)
  );

  // Empty state
  if (emptyElement) {
    emptyElement.style.display = hasData ? "none" : "block";
  }

  canvas.style.display = hasData ? "block" : "none";

  // Destroy previous chart
  if (distributionChart) {
    distributionChart.destroy();
    distributionChart = null;
  }

  // Create chart
  if (hasData && window.Chart) {
    distributionChart = new window.Chart(canvas, {
      type: "bar",

      data: {
        labels,

        datasets: [
          {
            label: "Income",
            data: series.income,
            backgroundColor: colors.income,
            borderRadius: 4
          },
          {
            label: "Expenses",
            data: series.expense,
            backgroundColor: colors.expense,
            borderRadius: 4
          },
          {
            label: "Savings",
            data: series.savings,
            backgroundColor: colors.savings,
            borderRadius: 4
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
            beginAtZero: true
          },

          y: {
            stacked: true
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

  // Render summary legend
  if (legend) {
    legend.innerHTML = "";

    if (hasData) {
      const totals = {
        income: series.income.reduce((a, b) => a + b, 0),
        expense: series.expense.reduce((a, b) => a + b, 0),
        savings: series.savings.reduce((a, b) => a + b, 0)
      };

      const getPercentage = value =>
        totals.income > 0
          ? ((value / totals.income) * 100).toFixed(1)
          : "0.0";

      legend.innerHTML = `
        <div class="chart-legend-item">
          <div class="chart-legend-info">
            <strong>Income</strong>
          </div>
          <span class="chart-legend-value">
            ${money(totals.income)} · 100%
          </span>
        </div>

        <div class="chart-legend-item">
          <div class="chart-legend-info">
            <strong>Expenses</strong>
          </div>
          <span class="chart-legend-value">
            ${money(totals.expense)} · ${getPercentage(totals.expense)}%
          </span>
        </div>

        <div class="chart-legend-item">
          <div class="chart-legend-info">
            <strong>Savings</strong>
          </div>
          <span class="chart-legend-value">
            ${money(totals.savings)} · ${getPercentage(totals.savings)}%
          </span>
        </div>
      `;
    }
  }
}

// Initialize period pill interactions
export function initDistributionPeriod() {
  const container = document.getElementById("distributionPeriod");

  if (!container || container.dataset.initialized === "true") return;

  container.dataset.initialized = "true";

  container.addEventListener("click", event => {
    const pill = event.target.closest(".period-pill");

    if (!pill || !container.contains(pill)) return;

    container.querySelectorAll(".period-pill").forEach(button => {
      const isActive = button === pill;

      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    renderDistribution();
  });
}
