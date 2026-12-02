
/* Monetra — Data & Storage */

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

// Load existing data from localStorage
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

// Shared application data
export const data = loadData();

// Save current data to localStorage
export function persist() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(data)
  );
}
