
/* Monetra — Spending Breakdown */

import { data } from "../data.js";
import { money, escapeHTML } from "../utils.js";

let categoryChart = null;
let periodEventsInitialized = false;

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

function parseDate(value) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  // Reject invalid calendar dates.
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatShortDate(dateString) {
  const date = parseDate(dateString);

  if (!date) return dateString;

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC"
  }).format(date);
}

function getToday() {
  const now = new Date();

  return new Date(Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ));
}

function getMonday(date) {
  const result = new Date(date);
  const day = result.getUTCDay();
  const difference = day === 0 ? -6 : 1 - day;

  result.setUTCDate(result.getUTCDate() + difference);

  return result;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function addMonths(date, months) {
  return new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth() + months,
    1
  ));
}

function getISOWeekInfo(date) {
  const thursday = new Date(date);
  const day = thursday.getUTCDay() || 7;

  thursday.setUTCDate(thursday.getUTCDate() + 4 - day);

  const year = thursday.getUTCFullYear();
  const firstDayOfYear = new Date(Date.UTC(year, 0, 1));

  const week = Math.ceil(
    (((thursday - firstDayOfYear) / 86400000) + 1) / 7
  );

  return { year, week };
}

// --------------------------------------------------
// PERIOD GENERATION
// --------------------------------------------------

function getFirstTransactionDate() {
  const dates = data.transactions
    .map(transaction => parseDate(transaction.date))
    .filter(Boolean);

  if (!dates.length) return null;

  return dates.reduce((earliest, current) =>
    current < earliest ? current : earliest
  );
}

function getPeriodOptions(periodType) {
  const firstTransaction = getFirstTransactionDate();

  if (!firstTransaction) return [];

  const today = getToday();
  const options = [];

  if (periodType === "week") {
    let current = getMonday(today);
    const earliest = getMonday(firstTransaction);

    while (current >= earliest) {
      const end = addDays(current, 6);
      const info = getISOWeekInfo(current);

      const startString = formatDate(current);
      const endString = formatDate(end);

      options.push({
        value: startString,
        label:
          `Week ${info.week} — ` +
          `${formatShortDate(startString)} – ${formatShortDate(endString)}`
      });

      current = addDays(current, -7);
    }

  } else if (periodType === "month") {
    let current = new Date(Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      1
    ));

    const earliest = new Date(Date.UTC(
      firstTransaction.getUTCFullYear(),
      firstTransaction.getUTCMonth(),
      1
    ));

    while (current >= earliest) {
      const year = current.getUTCFullYear();
      const month = String(current.getUTCMonth() + 1).padStart(2, "0");

      options.push({
        value: `${year}-${month}`,
        label: `${year}.${month}`
      });

      current = addMonths(current, -1);
    }

  } else if (periodType === "year") {
    let currentYear = today.getUTCFullYear();
    const earliestYear = firstTransaction.getUTCFullYear();

    while (currentYear >= earliestYear) {
      options.push({
        value: String(currentYear),
        label: String(currentYear)
      });

      currentYear--;
    }
  }

  return options;
}

// --------------------------------------------------
// PERIOD CONTROL
// --------------------------------------------------


function updatePeriodDropdown() {
  const activeButton = document.querySelector(
    "#breakdownPeriod .breakdown-period-type.active"
  );

  const valueSelect = document.getElementById("breakdownPeriodValue");
  const customContainer = document.getElementById("breakdownCustomPeriod");
const valueWrapper = document.querySelector(".breakdown-period-value");
const periodLabel = document.querySelector('label[for="breakdownPeriodValue"]');

  if (!activeButton || !valueSelect) return;

  const periodType = activeButton.dataset.period;
  const isCustom = periodType === "custom";

if (valueWrapper) {
  valueWrapper.style.display = isCustom ? "none" : "flex";
}

valueSelect.hidden = isCustom;
valueSelect.style.display = isCustom ? "none" : "";

if (customContainer) {
  customContainer.hidden = !isCustom;
  customContainer.style.display = isCustom ? "flex" : "none";
}

  if (isCustom) return;

  const previousValue = valueSelect.value;
  const options = getPeriodOptions(periodType);

  valueSelect.innerHTML = "";

  if (!options.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No transaction history";

    valueSelect.appendChild(option);
    valueSelect.disabled = true;
    return;
  }

  valueSelect.disabled = false;

  options.forEach(item => {
    const option = document.createElement("option");

    option.value = item.value;
    option.textContent = item.label;

    valueSelect.appendChild(option);
  });

  const previousExists = options.some(
    item => item.value === previousValue
  );

  valueSelect.value = previousExists
    ? previousValue
    : options[0].value;
}



function initializePeriodEvents() {
  if (periodEventsInitialized) return;

  const periodContainer = document.getElementById("breakdownPeriod");
  const valueSelect = document.getElementById("breakdownPeriodValue");
  const startInput = document.getElementById("breakdownStartDate");
  const endInput = document.getElementById("breakdownEndDate");

  if (!periodContainer || !valueSelect) return;

  periodContainer.addEventListener("click", event => {
    const button = event.target.closest(".breakdown-period-type");

    if (!button || !periodContainer.contains(button)) return;

    const periodType = button.dataset.period;

    if (!["week", "month", "year", "custom"].includes(periodType)) {
      return;
    }

    periodContainer.querySelectorAll(".breakdown-period-type")
      .forEach(item => {
        const isActive = item === button;

        item.classList.toggle("active", isActive);
        item.setAttribute("aria-pressed", String(isActive));
      });

    updatePeriodDropdown();
    renderBreakdown();
  });

  valueSelect.addEventListener("change", renderBreakdown);

  startInput?.addEventListener("change", renderBreakdown);
  endInput?.addEventListener("change", renderBreakdown);

document.querySelectorAll(".date-picker-trigger").forEach(button => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.dateTarget);

    if (!input) return;

    if (typeof input.showPicker === "function") {
      input.showPicker();
    } else {
      input.focus();
      input.click();
    }
  });
});

  periodEventsInitialized = true;
}


// --------------------------------------------------
// DATE FILTERING
// --------------------------------------------------

function getSelectedRange() {
  const periodType =
    document.querySelector(
      "#breakdownPeriod .breakdown-period-type.active"
    )?.dataset.period || "week";

  if (periodType === "custom") {
    return {
      start: document.getElementById("breakdownStartDate")?.value || "",
      end: document.getElementById("breakdownEndDate")?.value || ""
    };
  }

  const selectedValue =
    document.getElementById("breakdownPeriodValue")?.value || "";

  if (!selectedValue) {
    return { start: "", end: "" };
  }

  if (periodType === "week") {
    const start = parseDate(selectedValue);

    if (!start) return { start: "", end: "" };

    return {
      start: formatDate(start),
      end: formatDate(addDays(start, 6))
    };
  }

  if (periodType === "month") {
    const [year, month] = selectedValue.split("-").map(Number);

    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 0));

    return {
      start: formatDate(start),
      end: formatDate(end)
    };
  }

  if (periodType === "year") {
    return {
      start: `${selectedValue}-01-01`,
      end: `${selectedValue}-12-31`
    };
  }

  return { start: "", end: "" };
}

function filterByDate(transactions, start, end) {
  if (!start || !end || start > end) return [];

  return transactions.filter(transaction => {
    const date = transaction.date;

    return date && date >= start && date <= end;
  });
}


// --------------------------------------------------
// CATEGORY COLORS
// --------------------------------------------------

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

// --------------------------------------------------
// RENDER SPENDING BREAKDOWN
// --------------------------------------------------

export function renderBreakdown() {
  const canvas = document.getElementById("breakdownChart");
  const legend = document.getElementById("breakdownLegend");
  const totalContainer = document.querySelector(".breakdown-total");
  const totalElement = document.getElementById("breakdownTotal");
  const totalLabel = document.getElementById("breakdownTotalLabel");
  const emptyElement = document.getElementById("breakdownChartEmpty");

  if (!canvas) return;

  initializePeriodEvents();
  updatePeriodDropdown();

  const activeTab =
    document.querySelector(".breakdown-tab.active")
      ?.dataset.breakdown || "expense";

  const range = getSelectedRange();

  let transactions = data.transactions.filter(transaction => {
    if (activeTab === "expense") {
      return transaction.type === "expense" &&
        transaction.category !== "Saving";
    }

    if (activeTab === "income") {
      return transaction.type === "income";
    }

    return false;
  });

  transactions = filterByDate(
    transactions,
    range.start,
    range.end
  );

  // Group transaction amounts by category.
  const grouped = {};

  transactions.forEach(transaction => {
    const label = transaction.category || "Others";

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
      activeTab === "expense" ? "Total Expenses" : "Total Income";
  }

  const hasData = labels.length > 0;

  if (emptyElement) {
    emptyElement.style.display = hasData ? "none" : "block";
    emptyElement.textContent = hasData
      ? ""
      : "No transactions found for this period.";
  }

  canvas.style.display = hasData ? "block" : "none";

  if (totalContainer) {
    totalContainer.style.display = hasData ? "block" : "none";
  }

  // Destroy previous chart.
  if (categoryChart) {
    categoryChart.destroy();
    categoryChart = null;
  }

  // Create doughnut chart.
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

  // Render legend.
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
