
/* Monetra — Category Data */

import { data, persist } from "../data.js";
import { uid } from "../utils.js";

// Get Expense categories
export function getExpenseCategories() {
  return [...data.categories.expense];
}

// Get Income categories
export function getIncomeCategories() {
  return [...data.categories.income];
}

// Get Budget categories (Category 2)
export function getBudgetCategories() {
  return data.budgets;
}

// Add a custom Expense category
export function addExpenseCategory(name) {
  const categoryName = name.trim();

  if (!categoryName) {
    return {
      success: false,
      message: "Category name cannot be empty."
    };
  }

  const exists = data.categories.expense.some(
    category => category.toLowerCase() === categoryName.toLowerCase()
  );

  if (exists) {
    return {
      success: false,
      message: "This category already exists."
    };
  }

  data.categories.expense.push(categoryName);
  persist();

  return {
    success: true,
    value: categoryName
  };
}

// Add a custom Income category
export function addIncomeCategory(name) {
  const categoryName = name.trim();

  if (!categoryName) {
    return {
      success: false,
      message: "Category name cannot be empty."
    };
  }

  const exists = data.categories.income.some(
    category => category.toLowerCase() === categoryName.toLowerCase()
  );

  if (exists) {
    return {
      success: false,
      message: "This category already exists."
    };
  }

  data.categories.income.push(categoryName);
  persist();

  return {
    success: true,
    value: categoryName
  };
}

// Add Category 2 and its matching Budget record
export function addBudgetCategory(name) {
  const categoryName = name.trim();

  if (!categoryName) {
    return {
      success: false,
      message: "Category name cannot be empty."
    };
  }

  const exists = data.budgets.some(
    budget => budget.name.toLowerCase() === categoryName.toLowerCase()
  );

  if (exists) {
    return {
      success: false,
      message: "This category already exists."
    };
  }

  const id = uid();

  const budget = {
    id,
    name: categoryName,
    amount: 0,
    notes: ""
  };

  data.budgets.push(budget);
  persist();

  return {
    success: true,
    value: budget
  };
}

// Get Savings destinations
export function getSavingsDestinations() {
  return [
    ...data.goals.map(goal => ({
      id: goal.id,
      name: goal.name,
      type: "goal"
    })),
    {
      id: "unassigned",
      name: "Unassigned Savings",
      type: "unassigned"
    }
  ];
}
