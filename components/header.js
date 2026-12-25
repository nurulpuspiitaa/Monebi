
async function initPageHeader() {
  const mount = document.getElementById("pageHeaderMount");

  if (!mount) {
    console.warn("Page header mount not found.");
    return;
  }

  try {
    // Load shared header HTML
    const response = await fetch(
      new URL("./header.html", import.meta.url)
    );

    if (!response.ok) {
      throw new Error("Failed to load header.html");
    }

    const html = await response.text();
    mount.innerHTML = html;

    // Get header elements
    const header = mount.querySelector(".page-header");
    const title = mount.querySelector("[data-header-title]");
    const backButton = mount.querySelector("[data-header-back]");
    const actionButton = mount.querySelector("[data-header-action]");
    const actionIcon = mount.querySelector(
      "[data-header-action-icon]"
    );

    // Page configuration
    const pageTitle = mount.dataset.pageTitle || "MONEBI";
    const showBack = mount.dataset.showBack === "true";
    const backUrl = mount.dataset.backUrl || "../index.html";
    const action = mount.dataset.action || "";

    // Set title
    title.textContent = pageTitle;

    // Configure Back Button
    backButton.hidden = !showBack;
    backButton.href = backUrl;

    // Available action icons
    const icons = {
      plus: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14"/>
          <path d="M5 12h14"/>
        </svg>
      `,

      search: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7"/>
          <path d="m20 20-4-4"/>
        </svg>
      `,

      filter: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 6h16"/>
          <path d="M7 12h10"/>
          <path d="M10 18h4"/>
        </svg>
      `,

      calendar: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2"/>
          <path d="M16 3v4"/>
          <path d="M8 3v4"/>
          <path d="M3 10h18"/>
        </svg>
      `,

      more: `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="5" cy="12" r="1"/>
          <circle cx="12" cy="12" r="1"/>
          <circle cx="19" cy="12" r="1"/>
        </svg>
      `
    };

    // Configure Action Button
    if (action && icons[action]) {
      actionButton.hidden = false;
      actionButton.setAttribute(
        "aria-label",
        mount.dataset.actionLabel || action
      );

      actionIcon.innerHTML = icons[action];

      actionButton.addEventListener("click", () => {
        document.dispatchEvent(
          new CustomEvent("monebi:header-action", {
            detail: { action }
          })
        );
      });
    } else {
      actionButton.hidden = true;
    }

    mount.dispatchEvent(
      new CustomEvent("monebi:header-ready", {
        bubbles: true
      })
    );

  } catch (error) {
    console.error("Page header initialization error:", error);
  }
}

initPageHeader();
