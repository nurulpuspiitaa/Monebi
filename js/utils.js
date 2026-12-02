
/* Monetra — Shared Utilities */

// Generate unique ID
export function uid() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// Format currency
export function money(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);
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
