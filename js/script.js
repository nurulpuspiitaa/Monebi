
/* Monetra — Personal Finance, Made Clear
   Core data, storage, categories and summary.
*/

(() => {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  const STORAGE_KEY = "monetra_data_v1";

  const defaultCategories = {
    expense: [
      "Food & Drinks",
      "Transportation",
      "Shopping",
      "Bills",
      "Health",
      "Entertainment",
      "Saving"
    ],
    income: [
      "Salary",
      "Business",
      "Freelance",
      "Gift",
      "Other Income"
    ]
  };

  const icons = {
    "Food & Drinks": "🍜",
    "Food & Drink": "🍜",
    "Transportation": "🚗",
    "Shopping": "🛍️",
    "Bills": "🧾",
    "Health": "💊",
    "Education": "📚",
    "Entertainment": "🎬",
    "Other": "📦",
    "Salary": "💼",
    "Business": "🏪",
    "Freelance": "💻",
    "Gift": "🎁",
    "Saving": "💰",
    "Allocation": "🎯"
  };

  let data = loadData();

  let categoryChart, comparisonChart, distributionChart, trendChart;

  let trendPeriod = "month";
  let trendCategory = "all";
  let sortOrder = "newest";
  let currentSlide = "expense";

  // -------------------------
  // STORAGE
  // -------------------------

  function loadData() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY)
      );

      if (saved && Array.isArray(saved.transactions)) {

        saved.categories = saved.categories || {};

        saved.categories.expense = [
          ...new Set([
            ...defaultCategories.expense,
            ...(Array.isArray(saved.categories.expense)
              ? saved.categories.expense
              : [])
          ])
        ];

        saved.categories.income = [
          ...new Set([
            ...defaultCategories.income,
            ...(Array.isArray(saved.categories.income)
              ? saved.categories.income
              : [])
          ])
        ];

        saved.goals = Array.isArray(saved.goals)
          ? saved.goals
          : [];

        return saved;
      }

    } catch (error) {
      console.warn("Unable to load Monetra data:", error);
    }

    return {
      transactions: [],
      categories: {
        expense: [...defaultCategories.expense],
        income: [...defaultCategories.income]
      },
      goals: []
    };
  }

  function persist() {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(data)
    );
  }

  // -------------------------
  // UTILITIES
  // -------------------------

  function uid() {
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function money(amount) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(Number(amount) || 0);
  }

  function dateString(date) {
    const d = new Date(date);

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function today() {
    return dateString(new Date());
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function setText(selector, value) {
    const element = $(selector);

    if (element) {
      element.textContent = value;
    }
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  // -------------------------
  // DATE LABEL
  // -------------------------

  function updateTodayLabel() {
    const element = byId("todayLabel");

    if (!element) return;

    const date = new Date();

    const formatted = date.toLocaleDateString("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    });

    element.textContent = `Today · ${formatted}`;
  }

  // -------------------------
  // CATEGORY MANAGEMENT
  // -------------------------

  function ensureCategoryLists() {

    const expenseSelect = byId("expenseCategory");
    const incomeSelect = byId("incomeCategory");
    const historySelect = byId("transactionCategoryFilter");
    const trendSelect = byId("trendCategory");

    function populate(select, categories, label) {
      if (!select) return;

      const current = select.value;

      select.innerHTML = `<option value="">${label}</option>`;

      categories.forEach(category => {
        select.insertAdjacentHTML(
          "beforeend",
          `<option value="${escapeHTML(category)}">
            ${escapeHTML(category)}
          </option>`
        );
      });

      if (
        [...select.options].some(option => option.value === current)
      ) {
        select.value = current;
      }
    }

    populate(
      expenseSelect,
      data.categories.expense,
      "Choose category"
    );

    populate(
      incomeSelect,
      data.categories.income,
      "Choose category"
    );

    const allCategories = [
      ...new Set([
        ...data.categories.expense,
        ...data.categories.income
      ])
    ];

    populate(
      historySelect,
      allCategories,
      "All categories"
    );

    populate(
      trendSelect,
      data.categories.expense,
      "All categories"
    );
  }

  // -------------------------
  // GOAL OPTIONS
  // -------------------------

  function fillGoalOptions() {
    const select = byId("savingGoal");

    if (!select) return;

    const current = select.value;

    select.innerHTML = `
      <option value="">General saving</option>
    `;

    data.goals.forEach(goal => {
      select.insertAdjacentHTML(
        "beforeend",
        `<option value="${escapeHTML(goal.id)}">
          ${escapeHTML(goal.name)}
        </option>`
      );
    });

    if (
      [...select.options].some(option => option.value === current)
    ) {
      select.value = current;
    }
  }

  // -------------------------
  // FINANCIAL TOTALS
  // -------------------------

  function totals() {

    const incomes = data.transactions
      .filter(transaction => transaction.type === "income")
      .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);

    const expenses = data.transactions
      .filter(transaction =>
        transaction.type === "expense" &&
        transaction.category !== "Saving"
      )
      .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);

    const savings = data.transactions
      .filter(transaction =>
        transaction.type === "expense" &&
        transaction.category === "Saving"
      )
      .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);

    const allocations = data.transactions
      .filter(transaction => transaction.type === "allocation")
      .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);

    return {
      incomes,
      expenses,
      savings,
      allocations,
      balance: incomes - expenses - savings - allocations
    };
  }

  // -------------------------
  // SUMMARY
  // -------------------------

  function updateSummary() {

    const financialTotals = totals();

    setText(
      "#availableBalance",
      money(financialTotals.balance)
    );

    setText(
      "#totalIncome",
      money(financialTotals.incomes)
    );

    setText(
      "#totalExpenses",
      money(financialTotals.expenses)
    );
  }


  // -------------------------
  // ADD TRANSACTION
  // -------------------------

  function addTransaction(type) {

    const formId = {
      expense: "expenseForm",
      income: "incomeForm",
      allocation: "allocationForm"
    };

    const form = byId(formId[type]);

    if (!form) return;

    const amountInput = byId(
      type === "expense" ? "expenseAmount" :
      type === "income" ? "incomeAmount" :
      "allocationAmount"
    );

    if (!amountInput) return;

    const amount = Number(amountInput.value);

    if (!amount || amount <= 0) {
      amountInput.focus();
      alert("Please enter a valid amount.");
      return;
    }

    let transaction;

    // ALLOCATION
    if (type === "allocation") {

      const goalInput = byId("allocationGoal");
      const nameInput = byId("allocationName");
      const dateInput = byId("allocationDate");
      const notesInput = byId("allocationNotes");

      transaction = {
        id: uid(),
        type: "allocation",
        amount,
        category: "Allocation",
        goalId: goalInput?.value || "",
        name: nameInput?.value.trim() || "",
        date: dateInput?.value || today(),
        notes: notesInput?.value.trim() || "",
        paymentMethod: "",
        createdAt: Date.now()
      };

    } else {

      // EXPENSE / INCOME

      const categoryInput = byId(
        type === "expense"
          ? "expenseCategory"
          : "incomeCategory"
      );

      const dateInput = byId(
        type === "expense"
          ? "expenseDate"
          : "incomeDate"
      );

      const nameInput = byId(
        type === "expense"
          ? "expenseName"
          : "incomeName"
      );

      const notesInput = byId(
        type === "expense"
          ? "expenseNotes"
          : "incomeNotes"
      );

      if (!categoryInput?.value) {
        categoryInput?.focus();
        alert("Please choose a category.");
        return;
      }

      transaction = {
        id: uid(),
        type,
        amount,
        category: categoryInput.value,
        date: dateInput?.value || today(),
        name: nameInput?.value.trim() || "",
        notes: notesInput?.value.trim() || "",

        paymentMethod: type === "expense"
          ? (byId("expensePaymentMethod")?.value || "")
          : "",

        goalId:
          type === "expense" &&
          categoryInput.value === "Saving"
            ? (byId("savingGoal")?.value || "")
            : "",

        createdAt: Date.now()
      };
    }

    data.transactions.push(transaction);

    persist();

    form.reset();

    const dateField = byId(
      type === "expense" ? "expenseDate" :
      type === "income" ? "incomeDate" :
      "allocationDate"
    );

    if (dateField) {
      dateField.value = today();
    }

    render();

    switchSlide(type);

    byId("transactionModal")?.close();
  }


  // -------------------------
  // TRANSACTION HISTORY
  // -------------------------

  function renderHistory() {

    const list = byId("transactionList");

    if (!list) return;

    const categoryFilter =
      byId("transactionCategoryFilter")?.value || "";

    const typeFilter =
      byId("transactionTypeFilter")?.value || "all";

    const selectedSort =
      byId("sortSelect")?.value || sortOrder;

    sortOrder = selectedSort;

    let transactions = [...data.transactions];

    // FILTER CATEGORY
    if (categoryFilter) {
      transactions = transactions.filter(
        transaction => transaction.category === categoryFilter
      );
    }

    // FILTER TYPE
    if (typeFilter && typeFilter !== "all") {
      transactions = transactions.filter(
        transaction => transaction.type === typeFilter
      );
    }

    // SORT
    transactions.sort((a, b) => {

      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();

      return sortOrder === "newest"
        ? dateB - dateA
        : dateA - dateB;
    });

    // EMPTY STATE
    if (!transactions.length) {
      list.innerHTML = `
        <div class="empty-state">
          No transactions found.
        </div>
      `;
      return;
    }

    // RENDER
    list.innerHTML = transactions.map(transaction => {

      const isIncome = transaction.type === "income";
      const isAllocation = transaction.type === "allocation";

      const typeLabel = isIncome
        ? "Income"
        : isAllocation
        ? "Allocation"
        : "Expense";

      const amountSign = isIncome ? "+" : "−";

      const icon = icons[transaction.category] ||
        (isAllocation ? "🎯" : "💳");

      return `
        <article
          class="transaction-item"
          data-id="${escapeHTML(transaction.id)}"
        >

          <div class="transaction-icon">
            ${icon}
          </div>

          <div class="transaction-info">

            <strong>
              ${escapeHTML(
                transaction.name || transaction.category
              )}
            </strong>

            <small>
              ${escapeHTML(typeLabel)}
              · ${escapeHTML(transaction.date)}
              ${
                transaction.notes
                  ? ` · ${escapeHTML(transaction.notes)}`
                  : ""
              }
            </small>

          </div>

          <div class="transaction-amount ${transaction.type}">

            ${amountSign}${money(transaction.amount)}

            <button
              class="delete-transaction"
              data-delete="${escapeHTML(transaction.id)}"
              aria-label="Delete transaction"
              type="button"
            >
              ×
            </button>

          </div>

        </article>
      `;

    }).join("");
  }


  // -------------------------
  // ANALYTICS DATE HELPERS
  // -------------------------

  function getPeriodDates(period, startDate, endDate) {

    const now = new Date();
    const todayDate = dateString(now);

    if (period === "custom") {
      return {
        start: startDate || todayDate,
        end: endDate || todayDate
      };
    }

    if (period === "week") {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);

      return {
        start: dateString(start),
        end: todayDate
      };
    }

    if (period === "year") {
      return {
        start: `${now.getFullYear()}-01-01`,
        end: `${now.getFullYear()}-12-31`
      };
    }

    return {
      start: `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-01`,
      end: todayDate
    };
  }


function getDistributionPeriods(period, customUnit, anchorDate) {
  const anchor = anchorDate
    ? new Date(`${anchorDate}T12:00:00`)
    : new Date();

  const format = dateString;

  // Last 3 Weeks: calendar weeks (Monday-Sunday)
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

  // Last 3 Months: calendar months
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

  // Custom: three rolling periods based on selected date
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


  function filterByDate(transactions, start, end) {
    return transactions.filter(transaction =>
      transaction.date >= start &&
      transaction.date <= end
    );
  }

  // -------------------------
  // SPENDING BREAKDOWN
  // -------------------------

  function renderBreakdown() {

    const canvas = byId("breakdownChart");
    const legend = byId("breakdownLegend");
const totalContainer = $(".breakdown-total");
const totalElement = byId("breakdownTotal");
const totalLabel = byId("breakdownTotalLabel");
const emptyElement = byId("breakdownChartEmpty");

    if (!canvas) return;

    const activeTab =
      $(".breakdown-tab.active")?.dataset.breakdown || "expense";

    const period =
      byId("breakdownPeriod")?.value || "month";

    const startDate =
      byId("breakdownStartDate")?.value || "";

    const endDate =
      byId("breakdownEndDate")?.value || "";

// Breakdown-specific period calculation
let range = { start: "", end: "" };

const today = new Date();
const formatDate = date => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

if (period === "weekly") {
  const monday = new Date(today);
  const day = today.getDay();
  const diff = day === 0 ? -6 : 1 - day;

  monday.setDate(today.getDate() + diff);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  range.start = formatDate(monday);
  range.end = formatDate(sunday);

} else if (period === "month") {
  const firstDay = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
  );

  const lastDay = new Date(
    today.getFullYear(),
    today.getMonth() + 1,
    0
  );

  range.start = formatDate(firstDay);
  range.end = formatDate(lastDay);

} else if (period === "annual") {
  range.start = `${today.getFullYear()}-01-01`;
  range.end = `${today.getFullYear()}-12-31`;

} else if (period === "custom") {
  range.start = startDate;
  range.end = endDate;
}

    const customContainer = byId("breakdownCustomPeriod");

    if (customContainer) {
      customContainer.style.display =
        period === "custom" ? "flex" : "none";
    }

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

    transactions = filterByDate(
      transactions,
      range.start,
      range.end
    );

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

const hasData = labels.length > 0;

// Empty state
if (emptyElement) {
  emptyElement.style.display = hasData ? "none" : "block";
}

// Chart
canvas.style.display = hasData ? "block" : "none";

// Total Amount
if (totalContainer) {
  totalContainer.style.display = hasData ? "block" : "none";
}

    if (categoryChart) {
      categoryChart.destroy();
      categoryChart = null;
    }

if (hasData && window.Chart) {

  categoryChart = new Chart(canvas, {
    type: "doughnut",

    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: labels.map(label => getCategoryColor(label)),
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
              const total = context.dataset.data.reduce(
                (sum, value) => sum + Number(value || 0),
                0
              );

              const value = Number(context.raw || 0);

              const percentage = total
                ? (value / total * 100).toFixed(1)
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

// LEGEND

if (legend) {

  legend.innerHTML = hasData
    ? labels.map((label, index) => {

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

        const color = palette[index % palette.length];

        return `
          <div class="chart-legend-item">

            <div class="chart-legend-info">
              <span class="chart-legend-dot"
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

function getCategoryColor(category) {
  const name = String(category || "Other")
    .trim()
    .toLowerCase();

  const palette = [
    "#8DA5EE", // Blue
    "#65B99A", // Green
    "#E59A9A", // Pink
    "#F3C878", // Yellow
    "#B69AE8", // Lavender
    "#79BBD2", // Cyan
    "#E6A77C", // Orange
    "#A5C88A", // Lime
    "#D18EB4", // Rose
    "#A0A0C8"  // Violet
  ];

  let hash = 0;

  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  return palette[Math.abs(hash) % palette.length];
}

  // -------------------------
  // INCOME VS EXPENSES
  // -------------------------

  function renderComparison() {

    const canvas = byId("comparisonChart");
    const emptyElement = byId("comparisonChartEmpty");

    if (!canvas) return;

    const period = byId("comparisonPeriod")?.value || "month";

    const startDate = byId("comparisonStartDate")?.value || "";
    const endDate = byId("comparisonEndDate")?.value || "";

    const range = getPeriodDates(period, startDate, endDate);

    const customContainer = byId("comparisonCustomPeriod");

    if (customContainer) {
      customContainer.style.display =
        period === "custom" ? "flex" : "none";
    }

    const transactions = filterByDate(
      data.transactions,
      range.start,
      range.end
    );

    const income = transactions
      .filter(t => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const expenses = transactions
      .filter(t => t.type === "expense" && t.category !== "Saving")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    // Legacy Saving transactions
    const legacySavings = transactions
      .filter(t => t.type === "expense" && t.category === "Saving")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const allocations = transactions
      .filter(t => t.type === "allocation")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

    const totalAllocation = allocations + legacySavings;

    const remaining = income - expenses - totalAllocation;

    const hasData = transactions.some(t =>
      t.type === "income" ||
      t.type === "expense" ||
      t.type === "allocation"
    );

    if (emptyElement) {
      emptyElement.style.display = hasData ? "none" : "block";
    }

    canvas.style.display = hasData ? "block" : "none";

    if (comparisonChart) {
      comparisonChart.destroy();
      comparisonChart = null;
    }

    if (!hasData || !window.Chart) return;

    comparisonChart = new Chart(canvas, {

      type: "bar",

      data: {
        labels: ["Financial Overview"],

        datasets: [
          {
            label: "Income",
            data: [income],
            backgroundColor: "#8DA5EE"
          },
          {
            label: "Expenses",
            data: [expenses],
            backgroundColor: "#F28DA8"
          },
          {
            label: "Allocation",
            data: [totalAllocation],
            backgroundColor: "#B9A1E8"
          },
          {
            label: "Remaining",
            data: [remaining],
            backgroundColor: "#65BFA1"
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

  // -------------------------
  // INCOME DISTRIBUTION
  // -------------------------

  
function renderDistribution() {
  const canvas = byId("distributionChart");
  const legend = byId("distributionLegend");
  const emptyElement = byId("distributionChartEmpty");

  if (!canvas) return;

  const period = byId("distributionPeriod")?.value || "month";
  const customUnit = byId("distributionCustomUnit")?.value || "month";
  const anchorDate = byId("distributionEndDate")?.value || "";

  const customContainer = byId("distributionCustomPeriod");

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
        .filter(t => t.type === "expense" && t.category !== "Saving")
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

  if (emptyElement) {
    emptyElement.style.display = hasData ? "none" : "block";
  }

  canvas.style.display = hasData ? "block" : "none";

  if (distributionChart) {
    distributionChart.destroy();
    distributionChart = null;
  }

  if (hasData && window.Chart) {
    distributionChart = new Chart(canvas, {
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


function renderFinancialTrend() {

  const canvas = byId("financialTrendChart");
  const legend = byId("financialTrendLegend");
  const emptyElement = byId("financialTrendChartEmpty");

  if (!canvas) return;

  const period =
    byId("financialTrendPeriod")?.value || "month";

  const startDate =
    byId("financialTrendStartDate")?.value || "";

  const endDate =
    byId("financialTrendEndDate")?.value || "";

  const range = getPeriodDates(
    period,
    startDate,
    endDate
  );

  const customContainer =
    byId("financialTrendCustomPeriod");

  if (customContainer) {
    customContainer.style.display =
      period === "custom" ? "flex" : "none";
  }

  const transactions = filterByDate(
    data.transactions.filter(transaction =>
      ["income", "expense", "allocation"].includes(transaction.type)
    ),
    range.start,
    range.end
  );

  // Determine chart intervals
  const start = new Date(range.start + "T00:00:00");
  const end = new Date(range.end + "T00:00:00");

  if (isNaN(start) || isNaN(end) || start > end) {
    if (emptyElement) emptyElement.style.display = "block";
    canvas.style.display = "none";
    if (legend) legend.innerHTML = "";
    if (trendChart) {
      trendChart.destroy();
      trendChart = null;
    }
    return;
  }

  const days = Math.floor(
    (end - start) / 86400000
  ) + 1;

  const useMonthlyIntervals =
    period === "year" ||
    (period === "custom" && days > 31);

  const labels = [];
  const incomeValues = [];
  const expenseValues = [];
  const allocationValues = [];

  const buckets = {};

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

    const current = new Date(start);

    while (current <= end) {

      const key = [
        current.getFullYear(),
        String(current.getMonth() + 1).padStart(2, "0"),
        String(current.getDate()).padStart(2, "0")
      ].join("-");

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

  Object.values(buckets).forEach(bucket => {
    incomeValues.push(bucket.income);
    expenseValues.push(bucket.expense);
    allocationValues.push(bucket.allocation);
  });

  const hasData = transactions.length > 0;

  if (emptyElement) {
    emptyElement.style.display =
      hasData ? "none" : "block";
  }

  canvas.style.display =
    hasData ? "block" : "none";

  if (trendChart) {
    trendChart.destroy();
    trendChart = null;
  }

  if (hasData && window.Chart) {

    trendChart = new Chart(canvas, {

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

  // LEGEND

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


function renderTopSpender() {

  const container = byId("topSpenderList");

  if (!container) return;

  const period =
    byId("topSpenderPeriod")?.value || "month";

  const startDate =
    byId("topSpenderStartDate")?.value || "";

  const endDate =
    byId("topSpenderEndDate")?.value || "";

  const range = getPeriodDates(
    period,
    startDate,
    endDate
  );

  const customContainer =
    byId("topSpenderCustomPeriod");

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



// Analytics chart entry point
function renderCharts() {
  renderBreakdown();
  renderComparison();
  renderDistribution();
  renderFinancialTrend();
  renderTopSpender();
}


  function renderGoals(){
    const goalList=byId("goalList")||$(".goal-list");if(!goalList)return;
    goalList.innerHTML=data.goals.length?data.goals.map(g=>{
      const saved=data.transactions.filter(t=>t.category==="Saving"&&t.goalId===g.id).reduce((s,t)=>s+t.amount,0);
      const pct=g.target?Math.min(100,saved/g.target*100):0;
      return `<div class="goal-card"><strong>${escapeHTML(g.name)}</strong><div>${money(saved)} / ${money(g.target)}</div><progress max="100" value="${pct}"></progress><button data-delete-goal="${escapeHTML(g.id)}">Delete</button></div>`;
    }).join(""):'<p class="empty-state">No goals created yet.</p>';
  }


  function render(){ensureCategoryLists();fillGoalOptions();updateSummary();renderHistory();renderCharts();renderGoals();}


function switchSlide(slide) {

    currentSlide = slide;

    const expense = byId("expenseSlide");
    const income = byId("incomeSlide");
    const allocation = byId("allocationSlide");

    if (expense) {
      expense.classList.toggle("active", slide === "expense");
    }

    if (income) {
      income.classList.toggle("active", slide === "income");
    }

    if (allocation) {
      allocation.classList.toggle("active", slide === "allocation");
    }

    $$(".transaction-tab").forEach(button => {

      const isActive = button.dataset.slide === slide;

      button.classList.toggle("active", isActive);
    });
  }



function initSwipe() {
  // Swipe gesture will be implemented later.
}


function openCategoryModal(type){
  const modal = byId("categoryModal");
  if(!modal) return;

  byId("categoryType").value = type || "expense";
  modal.showModal();

  byId("newCategory").focus();
}


function closeCategoryModal(){
  const modal = byId("categoryModal");
  if(modal) modal.close();
}


function saveCustomCategory(){
  const name = byId("newCategory")?.value.trim();
  const type = byId("categoryType")?.value || "expense";

  if(!name){
    byId("newCategory")?.focus();
    return;
  }

  if(data.categories[type].some(c => c.toLowerCase() === name.toLowerCase())){
    alert("Category already exists.");
    return;
  }

  data.categories[type].push(name);
  persist();

  byId("newCategory").value = "";
  closeCategoryModal();
  render();
}


  function createGoal(){
    const name=byId("goalName")?.value.trim(),target=Number(byId("goalTarget")?.value);
    if(!name||!target||target<=0){alert("Please enter a goal name and target amount.");return;}
    data.goals.push({id:uid(),name,target});persist();if(byId("goalName"))byId("goalName").value="";if(byId("goalTarget"))byId("goalTarget").value="";render();
  }


  // -------------------------
  // PAGE NAVIGATION
  // -------------------------

  function nav(page) {

    $$(".page").forEach(element => {
      element.classList.toggle(
        "active",
        element.dataset.page === page
      );
    });

    $$(".nav-item").forEach(element => {
      element.classList.toggle(
        "active",
        element.dataset.page === page
      );
    });

    const pageElement = byId(page + "Page");

    if (pageElement) {
      pageElement.classList.add("active");
    }
  }


  // -------------------------
  // EVENT BINDINGS
  // -------------------------

  function bind() {

    // Expense form
    byId("expenseForm")?.addEventListener("submit", e => {
      e.preventDefault();
      addTransaction("expense");
    });

    // Income form
    byId("incomeForm")?.addEventListener("submit", e => {
      e.preventDefault();
      addTransaction("income");
    });

    // Allocation form
    byId("allocationForm")?.addEventListener("submit", e => {
      e.preventDefault();
      addTransaction("allocation");
    });

    // Open transaction modal
    byId("openTransactionModal")?.addEventListener("click", () => {
      byId("transactionModal")?.showModal();
      switchSlide("expense");
    });

    // Close transaction modal when clicking backdrop
    byId("transactionModal")?.addEventListener("click", e => {
      if (e.target === e.currentTarget) {
        e.currentTarget.close();
      }
    });

    // Transaction tabs
    $$(".transaction-tab").forEach(button => {
      button.addEventListener("click", () => {
        switchSlide(button.dataset.slide);
      });
    });

    // Category modal triggers
    $$("[data-add-category]").forEach(button => {
      button.addEventListener("click", () => {
        openCategoryModal(button.dataset.addCategory);
      });
    });

    byId("addCategoryBtn")?.addEventListener("click", () => {
      openCategoryModal(
        byId("newCategoryType")?.value || "expense"
      );
    });

    // Category modal save
    byId("saveCategory")?.addEventListener("click", saveCustomCategory);

    byId("categoryForm")?.addEventListener("submit", e => {
      e.preventDefault();
      saveCustomCategory();
    });

    // Category modal close
    byId("closeCategoryModal")?.addEventListener("click", closeCategoryModal);

    byId("cancelCategory")?.addEventListener("click", closeCategoryModal);

    byId("categoryModal")?.addEventListener("click", e => {
      if (e.target === e.currentTarget) {
        closeCategoryModal();
      }
    });

    // Transaction filters
    byId("transactionCategoryFilter")?.addEventListener("change", renderHistory);

    byId("transactionTypeFilter")?.addEventListener("change", renderHistory);

    // Transaction sort
    byId("sortSelect")?.addEventListener("change", e => {
      sortOrder = e.target.value;
      renderHistory();
    });

    // Delete transaction
    byId("transactionList")?.addEventListener("click", e => {

      const button = e.target.closest("[data-delete]");

      if (!button) return;

      if (!confirm("Delete this transaction?")) return;

      data.transactions = data.transactions.filter(
        transaction => transaction.id !== button.dataset.delete
      );

      persist();
      render();
    });

    // Navigation
    $$(".nav-item").forEach(button => {
      button.addEventListener("click", () => {
        nav(button.dataset.page);
      });
    });

    // Spending Breakdown tabs
    $$("#breakdownTabs .breakdown-tab").forEach(button => {

      button.addEventListener("click", () => {

        $$("#breakdownTabs .breakdown-tab").forEach(tab => {
          tab.classList.remove("active");
        });

        button.classList.add("active");

        renderBreakdown();
      });
    });

    // Spending Breakdown period
    byId("breakdownPeriod")?.addEventListener("change", renderBreakdown);

    // Spending Breakdown custom dates
    byId("breakdownStartDate")?.addEventListener("change", renderBreakdown);

    byId("breakdownEndDate")?.addEventListener("change", renderBreakdown);

// Income vs Expenses period
byId("comparisonPeriod")?.addEventListener("change", renderComparison);

// Income vs Expenses custom dates
byId("comparisonStartDate")?.addEventListener("change", renderComparison);

byId("comparisonEndDate")?.addEventListener("change", renderComparison);


// Income Distribution period
byId("distributionPeriod")?.addEventListener("change", renderDistribution);

// Income Distribution custom unit
byId("distributionCustomUnit")?.addEventListener("change", renderDistribution);

// Income Distribution custom date
byId("distributionEndDate")?.addEventListener("change", renderDistribution);


// Financial Trend period
byId("financialTrendPeriod")?.addEventListener("change", renderFinancialTrend);

// Financial Trend custom dates
byId("financialTrendStartDate")?.addEventListener("change", renderFinancialTrend);

byId("financialTrendEndDate")?.addEventListener("change", renderFinancialTrend);

// Top Spender period
byId("topSpenderPeriod")?.addEventListener("change", renderTopSpender);

// Top Spender custom dates
byId("topSpenderStartDate")?.addEventListener("change", renderTopSpender);

byId("topSpenderEndDate")?.addEventListener("change", renderTopSpender);

  }

  // -------------------------
  // INITIALIZE APP
  // -------------------------

  function init() {
    updateTodayLabel();
    bind();
    initSwipe();
    render();
  }

  init();

})();