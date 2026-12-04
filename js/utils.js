
/* Monetra — Shared Utilities */

import { data } from "./data.js";

// Generate unique ID
export function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// Get currently selected currency
export function getCurrency() {
  return data.settings?.currency || "IDR";
}

// Get locale based on currency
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

  return locales[currency] || "en-US";
}

// Format currency dynamically
export function money(amount) {
  const currency = getCurrency();
  const locale = getCurrencyLocale(currency);

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: new Intl.NumberFormat(locale, {
        style: "currency",
        currency
      }).resolvedOptions().maximumFractionDigits
    }).format(Number(amount) || 0);

  } catch (error) {
    console.warn("Invalid currency:", currency);

    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(Number(amount) || 0);
  }
}

// Get currency symbol
export function getCurrencySymbol() {
  const currency = getCurrency();
  const locale = getCurrencyLocale(currency);

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol"
  })
    .formatToParts(0)
    .find(part => part.type === "currency")?.value || currency;
}

// Update currency labels in the page
export function updateCurrencyDisplay() {
  const currency = getCurrency();
  const symbol = getCurrencySymbol();

  document.querySelectorAll("[data-currency-display]")
    .forEach(element => {
      element.textContent = symbol;
    });

  document.querySelectorAll("[data-currency-code]")
    .forEach(element => {
      element.textContent = currency;
    });
}

// Format date as YYYY-MM-DD
export function dateString(date) {
  const d = new Date(date);

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Get today's date
export function today() {
  return dateString(new Date());
}

// Get element by ID
export function byId(id) {
  return document.getElementById(id);
}

// Set text content
export function setText(selector, value) {
  const element = document.querySelector(selector);

  if (element) {
    element.textContent = value;
  }
}

// Escape HTML to prevent unsafe HTML injection
export function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

// Update dashboard date label
export function updateTodayLabel() {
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
