
/* Monetra — Category Dropdowns */

import { data } from "../data.js";
import { escapeHTML } from "../utils.js";

import {
  getExpenseCategories,
  getIncomeCategories,
  getBudgetCategories,
  getSavingsDestinations,
  addBudgetCategory
} from "../categories/category-data.js";


/* Shared dropdown helpers */

function openDropdown(dropdown) {
  if (!dropdown) return;

  dropdown.classList.add("open");

  const trigger = dropdown.querySelector(
    ".dropdown-trigger"
  );

  const options = dropdown.querySelector(
    ".dropdown-options"
  );

  if (trigger) trigger.setAttribute("aria-expanded", "true");
  if (options) options.hidden = false;
}

function closeDropdown(dropdown) {
  if (!dropdown) return;

  dropdown.classList.remove("open");

  const trigger = dropdown.querySelector(
    ".dropdown-trigger"
  );

  const options = dropdown.querySelector(
    ".dropdown-options"
  );

  if (trigger) trigger.setAttribute("aria-expanded", "false");
  if (options) options.hidden = true;
}

function toggleDropdown(dropdown) {
  if (!dropdown) return;

  if (dropdown.classList.contains("open")) {
    closeDropdown(dropdown);
  } else {
    openDropdown(dropdown);
  }
}

function setDropdownValue({
  hiddenInput,
  selectedLabel,
  value,
  label
}) {
  if (hiddenInput) hiddenInput.value = value;
  if (selectedLabel) selectedLabel.textContent = label;
}


/* Render single-select options */

function renderOptions(container, items, selectedValue, onSelect) {
  if (!container) return;

  container.innerHTML = items.map(item => {
    const selected = String(item.value) === String(selectedValue);

    return `
      <button
        type="button"
        class="dropdown-option ${selected ? "selected" : ""}"
        data-value="${escapeHTML(item.value)}"
        aria-selected="${selected}"
      >
        <span class="dropdown-option-indicator"></span>
        <span class="dropdown-option-label">
          ${escapeHTML(item.label)}
        </span>
      </button>
    `;
  }).join("");

  container.querySelectorAll(".dropdown-option")
    .forEach(button => {
      button.addEventListener("click", () => {
        const item = items.find(
          option => String(option.value) === button.dataset.value
        );

        if (!item) return;

        onSelect(item);
      });
    });
}


/* Category 1 — Expense */

function initCategory1() {
  const dropdown = document.getElementById("category1Dropdown");
  const trigger = document.getElementById("category1Trigger");
  const options = document.getElementById("category1Options");
  const list = document.getElementById("category1List");

  const hiddenInput = document.getElementById("expenseCategory1");
  const selectedLabel = document.getElementById("category1Selected");

  const customField = document.getElementById(
    "expenseCustomCategoryField"
  );

  const customInput = document.getElementById(
    "expenseCustomCategoryName"
  );

  if (!dropdown || !trigger || !list) return;

  const categories = [
    ...getExpenseCategories(),
    "Others"
  ];

  function render() {
    const items = categories.map(category => ({
      value: category,
      label: category
    }));

    renderOptions(
      list,
      items,
      hiddenInput?.value,
      item => {
        setDropdownValue({
          hiddenInput,
          selectedLabel,
          value: item.value,
          label: item.label
        });

        if (customField) {
          customField.hidden = item.value !== "Others";
        }

        if (item.value !== "Others" && customInput) {
          customInput.value = "";
        }

        closeDropdown(dropdown);
      }
    );
  }

  trigger.addEventListener("click", () => {
    toggleDropdown(dropdown);
  });

  render();
}


/* Category 2 — Budget link */

function initCategory2() {
  const dropdown = document.getElementById("category2Dropdown");
  const trigger = document.getElementById("category2Trigger");
  const options = document.getElementById("category2Options");
  const list = document.getElementById("category2List");

  const hiddenInput = document.getElementById("expenseCategory2");
  const selectedLabel = document.getElementById("category2Selected");

  const toggleInput = document.getElementById("toggleCategory2Input");
  const newCategoryInput = document.getElementById("newCategory2Name");
  const saveButton = document.getElementById("saveCategory2");

  if (!dropdown || !trigger || !list) return;

  function render() {
    const budgets = getBudgetCategories();

    const items = budgets.map(budget => ({
      value: budget.id,
      label: budget.name
    }));

    renderOptions(
      list,
      items,
      hiddenInput?.value,
      item => {
        setDropdownValue({
          hiddenInput,
          selectedLabel,
          value: item.value,
          label: item.label
        });

        closeDropdown(dropdown);
      }
    );
  }

  function showAddInput() {
    if (!newCategoryInput) return;

    newCategoryInput.hidden = false;
    newCategoryInput.focus();
  }

  function saveNewCategory() {
    if (!newCategoryInput) return;

    const result = addBudgetCategory(newCategoryInput.value);

    if (!result.success) {
      newCategoryInput.setCustomValidity(result.message);
      newCategoryInput.reportValidity();
      newCategoryInput.setCustomValidity("");
      return;
    }

    newCategoryInput.value = "";

    render();

    setDropdownValue({
      hiddenInput,
      selectedLabel,
      value: result.value.id,
      label: result.value.name
    });

    if (newCategoryInput) {
      newCategoryInput.hidden = true;
    }

    // Keep dropdown open after adding a category.
    openDropdown(dropdown);
  }

  trigger.addEventListener("click", () => {
    toggleDropdown(dropdown);
  });

  toggleInput?.addEventListener("click", showAddInput);
  saveButton?.addEventListener("click", saveNewCategory);

  newCategoryInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      saveNewCategory();
    }
  });

  render();
}


/* Income Category */

function initIncomeCategory() {
  const dropdown = document.getElementById("incomeCategoryDropdown");
  const trigger = document.getElementById("incomeCategoryTrigger");
  const list = document.getElementById("incomeCategoryList");

  const hiddenInput = document.getElementById("incomeCategory");
  const selectedLabel = document.getElementById("incomeCategorySelected");

  if (!dropdown || !trigger || !list) return;

  function render() {
    const items = getIncomeCategories().map(category => ({
      value: category,
      label: category
    }));

    renderOptions(
      list,
      items,
      hiddenInput?.value,
      item => {
        setDropdownValue({
          hiddenInput,
          selectedLabel,
          value: item.value,
          label: item.label
        });

        closeDropdown(dropdown);
      }
    );
  }

  trigger.addEventListener("click", () => {
    toggleDropdown(dropdown);
  });

  render();
}


/* Savings Destination */

function initSavingsDestination() {
  const dropdown = document.getElementById(
    "savingsDestinationDropdown"
  );

  const trigger = document.getElementById(
    "savingsDestinationTrigger"
  );

  const list = document.getElementById(
    "savingsDestinationList"
  );

  const hiddenInput = document.getElementById(
    "savingsDestination"
  );

  const selectedLabel = document.getElementById(
    "savingsDestinationSelected"
  );

  if (!dropdown || !trigger || !list) return;

  function render() {
    const items = getSavingsDestinations().map(destination => ({
      value: destination.id,
      label: destination.name
    }));

    renderOptions(
      list,
      items,
      hiddenInput?.value,
      item => {
        setDropdownValue({
          hiddenInput,
          selectedLabel,
          value: item.value,
          label: item.label
        });

        closeDropdown(dropdown);
      }
    );
  }

  trigger.addEventListener("click", () => {
    toggleDropdown(dropdown);
  });

  render();
}


/* Close dropdowns when clicking outside */

function initOutsideClick() {
  document.addEventListener("click", event => {
    document.querySelectorAll(
      [
        "#category1Dropdown",
        "#category2Dropdown",
        "#incomeCategoryDropdown",
        "#savingsDestinationDropdown"
      ].join(",")
    ).forEach(dropdown => {
      if (!dropdown.contains(event.target)) {
        closeDropdown(dropdown);
      }
    });
  });
}


/* Initialize all dropdowns */

export function initCategoryDropdowns() {
  initCategory1();
  initCategory2();
  initIncomeCategory();
  initSavingsDestination();
  initOutsideClick();
}
