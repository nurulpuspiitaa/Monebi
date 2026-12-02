
/* Monetra — Top Spender */

import { data } from "../data.js";
import { money, escapeHTML } from "../utils.js";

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

// Render Top Spender
export function renderTopSpender() {
  const container = document.getElementById("topSpenderList");

  if (!container) return;

  const period =
    document.getElementById("topSpenderPeriod")?.value || "month";

  const startDate =
    document.getElementById("topSpenderStartDate")?.value || "";

  const endDate =
    document.getElementById("topSpenderEndDate")?.value || "";

  const range = getPeriodDates(
    period,
    startDate,
    endDate
  );

  const customContainer =
    document.getElementById("topSpenderCustomPeriod");

  if (customContainer) {
    customContainer.style.display =
      period === "custom" ? "flex" : "none";
  }

  const transactions = filterByDate(
    data.transactions.filter(transaction =>
      transaction.type === "expense" &&
      transaction.category !== "Saving"
    ),
    range.start,
    range.end
  );

  // Group expenses by category
  const grouped = {};

  transactions.forEach(transaction => {
    const category = transaction.category || "Other";

    grouped[category] =
      (grouped[category] || 0) +
      Number(transaction.amount || 0);
  });

  // Sort from highest to lowest
  const ranking = Object.entries(grouped)
    .sort((a, b) => b[1] - a[1]);

  if (ranking.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <strong>No spending data yet</strong>
        <p>Your spending ranking will appear here.</p>
      </div>
    `;

    return;
  }

  const highestAmount = ranking[0][1];

  container.innerHTML = ranking.map(
    ([category, amount], index) => {
      const percentage = highestAmount
        ? (amount / highestAmount) * 100
        : 0;

      return `
        <div class="top-spender-item">
          <div class="top-spender-info">

            <span class="top-spender-rank">
              ${index + 1}
            </span>

            <div class="top-spender-details">
              <strong>${escapeHTML(category)}</strong>

              <div class="top-spender-bar">
                <span style="width:${percentage}%"></span>
              </div>
            </div>

            <span class="top-spender-amount">
              ${money(amount)}
            </span>

          </div>
        </div>
      `;
    }
  ).join("");
}
