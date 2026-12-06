
/* =========================================
   MONETRA — INCOME VS EXPENSES
========================================= */

import { data } from "../data.js";
import { money } from "../utils.js";

let comparisonChart = null;
let periodEventsInitialized = false;


/* =========================================
   1. DATE HELPERS
========================================= */

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getMonthValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}


/* =========================================
   2. PERIOD HELPERS
========================================= */

function getActivePeriod() {
  const activeButton = document.querySelector(
    "#comparisonPeriod .breakdown-period-type.active"
  );

  return activeButton?.dataset.period || "month";
}


/* =========================================
   3. PERIOD DROPDOWN
========================================= */


function updatePeriodDropdown() {
  const period = getActivePeriod();

  const valueSelect = document.getElementById(
    "comparisonPeriodValue"
  );

  const customContainer = document.getElementById(
    "comparisonCustomPeriod"
  );

  if (!valueSelect || !customContainer) return;

  const valueContainer = valueSelect.closest(
    ".breakdown-period-value"
  );

  customContainer.hidden = period !== "custom";

  if (valueContainer) {
    valueContainer.hidden = period === "custom";
  }

  if (period === "custom") return;

  const today = new Date();
  const currentValue = valueSelect.value;

  valueSelect.innerHTML = "";

  // Find the earliest transaction date
  const transactionDates = (data.transactions || [])
    .map(transaction => transaction.date)
    .filter(date =>
      typeof date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(date)
    )
    .sort();

  const earliestDate = transactionDates.length
    ? new Date(`${transactionDates[0]}T00:00:00`)
    : today;

  if (period === "month") {
    // Generate every month from the earliest transaction
    // until the current month
    const start = new Date(
      earliestDate.getFullYear(),
      earliestDate.getMonth(),
      1
    );

    const end = new Date(
      today.getFullYear(),
      today.getMonth(),
      1
    );

    const totalMonths =
      (end.getFullYear() - start.getFullYear()) * 12 +
      (end.getMonth() - start.getMonth());

    for (let i = totalMonths; i >= 0; i--) {
      const date = new Date(
        end.getFullYear(),
        end.getMonth() - (totalMonths - i),
        1
      );

      const value = getMonthValue(date);

      const label = date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric"
      });

      valueSelect.appendChild(
        new Option(label, value)
      );
    }

  } else if (period === "year") {
    // Generate every year from the earliest transaction
    // until the current year
    for (
      let year = today.getFullYear();
      year >= earliestDate.getFullYear();
      year--
    ) {
      valueSelect.appendChild(
        new Option(String(year), String(year))
      );
    }
  }

  // Preserve selection if still available
  const existingOption = Array.from(valueSelect.options)
    .find(option => option.value === currentValue);

  if (existingOption) {
    valueSelect.value = currentValue;
  } else {
    valueSelect.selectedIndex = 0;
  }
}


/* =========================================
   4. GET SELECTED DATE RANGE
========================================= */

function getPeriodDates(period, selectedValue, startDate, endDate) {
  const today = new Date();

  if (period === "custom") {
    return {
      start: startDate || formatDate(today),
      end: endDate || formatDate(today)
    };
  }

  if (period === "year") {
    const year = Number(selectedValue) || today.getFullYear();

    return {
      start: `${year}-01-01`,
      end: `${year}-12-31`
    };
  }

  // Monthly: calendar month
  const value = selectedValue || getMonthValue(today);
  const [year, month] = value.split("-").map(Number);

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 0);

  return {
    start: formatDate(start),
    end: formatDate(end)
  };
}


/* =========================================
   5. FILTER TRANSACTIONS
========================================= */

function filterByDate(transactions, start, end) {
  return transactions.filter(transaction =>
    transaction.date >= start &&
    transaction.date <= end
  );
}


/* =========================================
   6. PERIOD EVENT LISTENERS
========================================= */

function initializePeriodEvents() {
  if (periodEventsInitialized) return;

  const periodContainer = document.getElementById(
    "comparisonPeriod"
  );

  const valueSelect = document.getElementById(
    "comparisonPeriodValue"
  );

  const startInput = document.getElementById(
    "comparisonStartDate"
  );

  const endInput = document.getElementById(
    "comparisonEndDate"
  );

  if (!periodContainer || !valueSelect) return;

  // Period type buttons
  periodContainer.addEventListener("click", event => {
    const button = event.target.closest(
      ".breakdown-period-type"
    );

    if (!button || !periodContainer.contains(button)) return;

    const period = button.dataset.period;

    if (!["month", "year", "custom"].includes(period)) return;

    periodContainer
      .querySelectorAll(".breakdown-period-type")
      .forEach(item => {
        const isActive = item === button;

        item.classList.toggle("active", isActive);
        item.setAttribute("aria-pressed", String(isActive));
      });

    updatePeriodDropdown();
    renderComparison();
  });

  // Month / year dropdown
  valueSelect.addEventListener("change", renderComparison);

  // Custom date inputs
  startInput?.addEventListener("change", renderComparison);
  endInput?.addEventListener("change", renderComparison);

  // Custom calendar buttons
  document
    .querySelectorAll(
      "#comparisonCustomPeriod .date-picker-trigger"
    )
    .forEach(button => {
      button.addEventListener("click", () => {
        const input = document.getElementById(
          button.dataset.dateTarget
        );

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


/* =========================================
   7. RENDER INCOME VS EXPENSES
========================================= */

export function renderComparison() {
  const canvas = document.getElementById("comparisonChart");

  const emptyElement = document.getElementById(
    "comparisonChartEmpty"
  );

  if (!canvas) return;

  initializePeriodEvents();

  // Populate dropdown on initial render
  updatePeriodDropdown();

  const period = getActivePeriod();

  const selectedValue = document.getElementById(
    "comparisonPeriodValue"
  )?.value || "";

  const startDate = document.getElementById(
    "comparisonStartDate"
  )?.value || "";

  const endDate = document.getElementById(
    "comparisonEndDate"
  )?.value || "";

  const { start, end } = getPeriodDates(
    period,
    selectedValue,
    startDate,
    endDate
  );

  const transactions = filterByDate(
    data.transactions || [],
    start,
    end
  );

  // Calculate Income
  const income = transactions
    .filter(t => t.type === "income")
    .reduce(
      (sum, t) => sum + Number(t.amount || 0),
      0
    );

  // Calculate Expenses
  const expenses = transactions
    .filter(t => t.type === "expense")
    .reduce(
      (sum, t) => sum + Number(t.amount || 0),
      0
    );

  // Calculate Savings
  const savings = transactions
    .filter(t => t.type === "saving")
    .reduce(
      (sum, t) => sum + Number(t.amount || 0),
      0
    );

  // Calculate Remaining
  const remaining = income - expenses - savings;

  const hasData =
    income > 0 ||
    expenses > 0 ||
    savings > 0;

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
          label: "Savings",
          data: [savings],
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
