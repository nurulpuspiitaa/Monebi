
/* Monetra — Data & Storage */

const STORAGE_KEY = "monetra_data_v1";

/* Default application data */

const defaultCategories = {
  expense: [
    "Food & Drinks",
    "Transportation",
    "Shopping",
    "Bills",
    "Health",
    "Entertainment"
  ],

  income: [
    "Salary",
    "Business",
    "Freelance",
    "Gift",
    "Other Income"
  ]
};

const defaultPaymentMethods = [
  "Cash",
  "Bank Transfer",
  "QRIS",
  "Card"
];

const defaultSettings = {
  currency: "IDR"
};

/* Helpers */

function mergeCategories(savedCategories = {}) {
  const savedExpense = Array.isArray(savedCategories.expense)
    ? savedCategories.expense
    : [];

  const savedIncome = Array.isArray(savedCategories.income)
    ? savedCategories.income
    : [];

  return {
    expense: [
      ...new Set([
        ...defaultCategories.expense,
        ...savedExpense.filter(category => category !== "Saving")
      ])
    ],

    income: [
      ...new Set([
        ...defaultCategories.income,
        ...savedIncome
      ])
    ]
  };
}

/* Load existing data from localStorage */

function loadData() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY)
    );

    if (saved && Array.isArray(saved.transactions)) {
      return {
        ...saved,

        transactions: saved.transactions,

        categories: mergeCategories(saved.categories),

        goals: Array.isArray(saved.goals)
          ? saved.goals
          : [],

        budgets: Array.isArray(saved.budgets)
          ? saved.budgets
          : [],

        paymentMethods: Array.isArray(saved.paymentMethods)
          ? [
              ...new Set([
                ...defaultPaymentMethods,
                ...saved.paymentMethods
              ])
            ]
          : [...defaultPaymentMethods],

        settings: {
          ...defaultSettings,
          ...(saved.settings || {})
        }
      };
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

    goals: [],
    budgets: [],

    paymentMethods: [...defaultPaymentMethods],

    settings: {
      ...defaultSettings
    }
  };
}

/* Shared application data */

export const data = loadData();

/* Save current data to localStorage */

export function persist() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(data)
    );
  } catch (error) {
    console.error("Unable to save Monetra data:", error);
  }
}
