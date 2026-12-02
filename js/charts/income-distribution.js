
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

// Get distribution periods
function getDistributionPeriods(period, customUnit, anchorDate) {
  const anchor = anchorDate
    ? new Date(`${anchorDate}T12:00:00`)
    : new Date();

  const format = date => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Last 3 calendar weeks
  if (period === "week") {
    const current = new Date(anchor);
    const day = current.getDay();
    const mondayOffset = (day + 6) % 7;

    const currentMonday = new Date(current);
    currentMonday.setDate(current.getDate() - mondayOffset);

    return [0, 1, 2].map(offset => {
      const start = new Date(currentMonday);
      start.setDate(currentMonday.getDate() - (offset * 7));

      const end = new Date(start);

      if (offset === 0) {
        end.setDate(current.getDate());
      } else {
        end.setDate(start.getDate() + 6);
      }

      return {
        start: format(start),
        end: format(end),
        label: `${format(start)} – ${format(end)}`
      };
    });
  }

  // Last 3 calendar months
  if (period === "month") {
    return [0, 1, 2].map(offset => {
      const start = new Date(
        anchor.getFullYear(),
        anchor.getMonth() - offset,
        1
      );

      const end = offset === 0
        ? new Date(anchor)
        : new Date(
            start.getFullYear(),
            start.getMonth() + 1,
            0
          );

      return {
        start: format(start),
        end: format(end),
        label: start.toLocaleDateString("en-US", {
          month: "short",
          year: "numeric"
        })
      };
    });
  }

  // Custom rolling periods
  const periods = [];

  for (let offset = 0; offset < 3; offset++) {
    const end = new Date(anchor);
    const start = new Date(anchor);

    if (customUnit === "week") {
      end.setDate(anchor.getDate() - (offset * 7));
      start.setDate(end.getDate() - 6);

    } else {
      const endMonth = new Date(
        anchor.getFullYear(),
        anchor.getMonth() - offset,
        1
      );

      const lastDay = new Date(
        endMonth.getFullYear(),
        endMonth.getMonth() + 1,
        0
      ).getDate();

      const endDay = Math.min(anchor.getDate(), lastDay);

      end.setFullYear(
        endMonth.getFullYear(),
        endMonth.getMonth(),
        endDay
      );

      const previousMonth = new Date(
        end.getFullYear(),
        end.getMonth() - 1,
        1
      );

      const previousLastDay = new Date(
        previousMonth.getFullYear(),
        previousMonth.getMonth() + 1,
        0
      ).getDate();

      const previousDay = Math.min(end.getDate(), previousLastDay);

      start.setFullYear(
        previousMonth.getFullYear(),
        previousMonth.getMonth(),
        previousDay + 1
      );
    }

    periods.push({
      start: format(start),
      end: format(end),
      label: `${format(start)} – ${format(end)}`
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

  const period =
    document.getElementById("distributionPeriod")?.value || "month";

  const customUnit =
    document.getElementById("distributionCustomUnit")?.value || "month";

  const anchorDate =
    document.getElementById("distributionEndDate")?.value || "";

  const customContainer =
    document.getElementById("distributionCustomPeriod");

  if (customContainer) {
    customContainer.hidden = period !== "custom";
  }

  const periods = getDistributionPeriods(
    period,
    customUnit,
    anchorDate
  );

  const colors = {
    income: "#65B99A",
    expense: "#E59A9A",
    allocation: "#8DA5EE"
  };

  const series = {
    income: [],
    expense: [],
    allocation: []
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

    series.allocation.push(
      transactions
        .filter(t => t.type === "allocation")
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
            label: "Allocation",
            data: series.allocation,
            backgroundColor: colors.allocation,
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
        allocation: series.allocation.reduce((a, b) => a + b, 0)
      };

      legend.innerHTML = `
        <div class="chart-legend-item">
          <div class="chart-legend-info">
            <strong>Income</strong>
          </div>
          <span class="chart-legend-value">${money(totals.income)}</span>
        </div>

        <div class="chart-legend-item">
          <div class="chart-legend-info">
            <strong>Expenses</strong>
          </div>
          <span class="chart-legend-value">${money(totals.expense)}</span>
        </div>

        <div class="chart-legend-item">
          <div class="chart-legend-info">
            <strong>Allocation</strong>
          </div>
          <span class="chart-legend-value">${money(totals.allocation)}</span>
        </div>
      `;
    }
  }
}
