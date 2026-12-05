/* Monetra — Category Dropdowns */

import { escapeHTML } from "../utils.js";
import { getCurrency } from "../utils.js";
import { data } from "../data.js";

import {
  getExpenseCategories,
  getIncomeCategories,
  getBudgetCategories,
  getSavingsDestinations,
  addBudgetCategory
} from "../categories/category-data.js";


/* ==============================
   SHARED DROPDOWN FUNCTIONS
============================== */

function openDropdown(dropdown) {
  if (!dropdown) return;

  const trigger = dropdown.querySelector(".custom-dropdown-trigger");
  const options = dropdown.querySelector(".custom-dropdown-options");

  dropdown.classList.add("open");

  if (trigger) {
    trigger.setAttribute("aria-expanded", "true");
  }

  if (options) {
    options.hidden = false;
  }
}


function closeDropdown(dropdown) {
  if (!dropdown) return;

  const trigger = dropdown.querySelector(".custom-dropdown-trigger");
  const options = dropdown.querySelector(".custom-dropdown-options");

  dropdown.classList.remove("open");

  if (trigger) {
    trigger.setAttribute("aria-expanded", "false");
  }

  if (options) {
    options.hidden = true;
  }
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
  if (hiddenInput) {
    hiddenInput.value = value;
    hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
  }

  if (selectedLabel) {
    selectedLabel.textContent = label;
  }
}


function renderOptions(container, items, selectedValue, onSelect) {
  if (!container) return;

  container.innerHTML = items.map(item => {
    const selected =
      String(item.value) === String(selectedValue);

    return `
      <button
        type="button"
        class="custom-dropdown-option ${selected ? "selected" : ""}"
        data-value="${escapeHTML(item.value)}"
        role="option"
        aria-selected="${selected}"
      >
        <span class="custom-dropdown-option-indicator"></span>
        <span class="custom-dropdown-option-label">
          ${escapeHTML(item.label)}
        </span>
      </button>
    `;
  }).join("");

  container.querySelectorAll(".custom-dropdown-option").forEach(button => {
    button.addEventListener("click", () => {
      const item = items.find(
        option => String(option.value) === button.dataset.value
      );

      if (item) onSelect(item);
    });
  });
}


/* ==============================
   CATEGORY 1 — EXPENSE
============================== */

function initCategory1() {
  const dropdown = document.getElementById("category1Dropdown");
  const trigger = document.getElementById("category1Trigger");
  const list = document.getElementById("category1List");

  const hiddenInput = document.getElementById("expenseCategory1");
  const selectedLabel = document.getElementById("category1Selected");

  const customField = document.getElementById("expenseCustomCategoryField");
  const customInput = document.getElementById("expenseCustomCategoryName");

  if (!dropdown || !trigger || !list) return;

  const categories = [
    ...getExpenseCategories().filter(category => category !== "Others"),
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

  if (hiddenInput?.value === "Others" && customField) {
    customField.hidden = false;
  }
}


/* ==============================
   CATEGORY 2 — BUDGET LINK
============================== */


function initCategory2() {
  const dropdown = document.getElementById("category2Dropdown");
  const trigger = document.getElementById("category2Trigger");
  const list = document.getElementById("category2List");

  const hiddenInput = document.getElementById("expenseCategory2");
  const selectedLabel = document.getElementById("category2Selected");

  const toggleInput = document.getElementById("toggleCategory2Input");
  const newCategoryInput = document.getElementById("newCategory2Name");
  const saveButton = document.getElementById("saveCategory2");

  if (!dropdown || !trigger || !list) return;

  function render() {
    const budgets = getBudgetCategories();
    const selectedId = hiddenInput?.value || "";

    list.innerHTML = budgets.map(budget => {
      const selected = selectedId === budget.id;

      return `
        <button
          type="button"
          class="custom-dropdown-option ${selected ? "selected" : ""}"
          data-value="${escapeHTML(budget.id)}"
          role="option"
          aria-selected="${selected}"
        >
          <span class="custom-dropdown-option-indicator"></span>
          <span class="custom-dropdown-option-label">
            ${escapeHTML(budget.name)}
          </span>
        </button>
      `;
    }).join("");

    list.querySelectorAll(".custom-dropdown-option").forEach(button => {
      button.addEventListener("click", () => {
        const isSelected = hiddenInput?.value === button.dataset.value;

        const nextValue = isSelected ? "" : button.dataset.value;
        const budget = budgets.find(item => item.id === nextValue);

        setDropdownValue({
          hiddenInput,
          selectedLabel,
          value: nextValue,
          label: budget?.name || "Linked to budget pages"
        });

        render();
      });
    });
  }

  function showAddInput() {
    if (!newCategoryInput || !saveButton) return;

    openDropdown(dropdown);
    newCategoryInput.hidden = false;
    saveButton.hidden = false;
    newCategoryInput.focus();
  }

  function hideAddInput() {
    if (newCategoryInput) {
      newCategoryInput.hidden = true;
      newCategoryInput.value = "";
    }

    if (saveButton) {
      saveButton.hidden = true;
    }
  }

  function saveNewCategory() {
    if (!newCategoryInput) return;

    const result = addBudgetCategory(newCategoryInput.value);

    if (!result.success) {
      newCategoryInput.setCustomValidity(result.message);
      newCategoryInput.reportValidity();
      newCategoryInput.setCustomValidity("");
      newCategoryInput.focus();
      return;
    }

    hideAddInput();

    hiddenInput.value = result.value.id;

    setDropdownValue({
      hiddenInput,
      selectedLabel,
      value: result.value.id,
      label: result.value.name
    });

    render();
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

    if (event.key === "Escape") {
      hideAddInput();
    }
  });

  render();
}



/* ==============================
   INCOME CATEGORY
============================== */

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

  return render;
}


/* ==============================
   SAVINGS DESTINATION
============================== */

function initSavingsDestination() {
  const dropdown = document.getElementById("savingsDestinationDropdown");
  const trigger = document.getElementById("savingsDestinationTrigger");
  const list = document.getElementById("savingsDestinationList");

  const hiddenInput = document.getElementById("savingsDestination");
  const selectedLabel = document.getElementById("savingsDestinationSelected");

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

/* ==============================
   PAYMENT METHOD — EXPENSE
============================== */

function initPaymentMethods() {
  const container = document.getElementById("expensePaymentMethods");
  const hiddenInput = document.getElementById("expensePaymentMethod");

  if (!container || !hiddenInput) return;

  function render() {
    const methods = data.paymentMethods || [];

    container.innerHTML = methods.map(method => {
      const selected = hiddenInput.value === method;

      return `
        <button
          type="button"
          class="payment-method-pill ${selected ? "selected" : ""}"
          data-payment-method="${escapeHTML(method)}"
          aria-pressed="${selected}"
        >
          ${escapeHTML(method)}
        </button>
      `;
    }).join("");

    container.querySelectorAll(".payment-method-pill").forEach(button => {
      button.addEventListener("click", () => {
        hiddenInput.value = button.dataset.paymentMethod;

        render();

        hiddenInput.dispatchEvent(
          new Event("change", { bubbles: true })
        );
      });
    });
  }

  hiddenInput.addEventListener("change", render);

  render();
}


/* ==============================
   CLOSE ON OUTSIDE CLICK
============================== */

function initOutsideClick() {
  document.addEventListener("click", event => {
    document.querySelectorAll(".custom-dropdown.open").forEach(dropdown => {
      if (!dropdown.contains(event.target)) {
        closeDropdown(dropdown);
      }
    });
  });
}

/* ==============================
   AMOUNT INPUT FORMATTING
============================== */

function initAmountFormatting() {
  const amountIds = [
    "expenseAmount",
    "incomeAmount",
    "savingsAmount"
  ];

  function formatAmount(value) {
    const digits = value.replace(/\D/g, "");

    if (!digits) return "";

    return new Intl.NumberFormat(
      getCurrencyLocale(getCurrency())
    ).format(Number(digits));
  }

  function getCurrencyLocale(currency) {
    const locales = {
      IDR: "id-ID",
      USD: "en-US",
      KRW: "ko-KR",
      JPY: "ja-JP",
      EUR: "de-DE",
      GBP: "en-GB",
      SGD: "en-SG",
      MYR: "ms-MY",
      THB: "th-TH",
      PHP: "en-PH",
      AUD: "en-AU",
      CAD: "en-CA"
    };

    return locales[currency] || "id-ID";
  }

  amountIds.forEach(id => {
    const input = document.getElementById(id);
    if (!input) return;

    input.addEventListener("input", () => {
      const originalValue = input.value;
      const cursorPosition = input.selectionStart;

      const digitsBeforeCursor = originalValue
        .slice(0, cursorPosition)
        .replace(/\D/g, "").length;

      input.value = formatAmount(originalValue);

      let newPosition = 0;
      let digitCount = 0;

      while (
        newPosition < input.value.length &&
        digitCount < digitsBeforeCursor
      ) {
        if (/\d/.test(input.value[newPosition])) {
          digitCount++;
        }
        newPosition++;
      }

      input.setSelectionRange(newPosition, newPosition);
    });
  });
}

let refreshIncomeCategoryDropdown = null;

export function refreshIncomeCategories() {
  if (refreshIncomeCategoryDropdown) {
    refreshIncomeCategoryDropdown();
  }
}

/* ==============================
   RESET DROPDOWN LABELS
============================== */

export function resetTransactionDropdowns() {
  const dropdowns = [
    {
      input: "expenseCategory1",
      label: "category1Selected",
      placeholder: "Choose main category"
    },
    {
      input: "expenseCategory2",
      label: "category2Selected",
      placeholder: "Linked to budget pages"
    },
    {
      input: "incomeCategory",
      label: "incomeCategorySelected",
      placeholder: "Choose category"
    },
    {
      input: "savingsDestination",
      label: "savingsDestinationSelected",
      placeholder: "Choose savings destination"
    }
  ];

  dropdowns.forEach(item => {
    const input = document.getElementById(item.input);
    const label = document.getElementById(item.label);

    if (input) input.value = "";
    if (label) label.textContent = item.placeholder;
  });

  const customField = document.getElementById("expenseCustomCategoryField");
  const customInput = document.getElementById("expenseCustomCategoryName");

  if (customField) customField.hidden = true;
  if (customInput) customInput.value = "";
}


/* ==============================
   INITIALIZATION
============================== */

let initialized = false;

export function initCategoryDropdowns() {
  if (initialized) return;

  initialized = true;

  initCategory1();
  initCategory2();
refreshIncomeCategoryDropdown = initIncomeCategory();
  initSavingsDestination();
  initPaymentMethods();
  initAmountFormatting();
  initOutsideClick();
}