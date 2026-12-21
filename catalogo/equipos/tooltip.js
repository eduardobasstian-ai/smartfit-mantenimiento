(() => {
  "use strict";

  const SELECTOR = [
    "button",
    "a[href]",
    "input:not([type='hidden'])",
    "select",
    "textarea",
    "[role='button']",
    "[role='menuitem']",
    "[role='option']",
    "[tabindex]:not([tabindex='-1'])",
    "[title]",
  ].join(",");
  const tooltip = document.createElement("div");
  tooltip.className = "catalog-tooltip";
  tooltip.id = "catalogTooltip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.setAttribute("aria-hidden", "true");
  document.body.append(tooltip);

  let activeElement = null;
  let showTimer = 0;
  let hideTimer = 0;
  let previousDescription = null;

  function getLabel(element) {
    const explicit = element.getAttribute("aria-label") ||
      element.getAttribute("data-tooltip") ||
      element.getAttribute("title");
    if (explicit?.trim()) return explicit.trim();

    const labelledBy = element.getAttribute("aria-labelledby");
    if (labelledBy) {
      const referenced = labelledBy.split(/\s+/)
        .map(id => document.getElementById(id)?.textContent?.trim())
        .filter(Boolean)
        .join(" ");
      if (referenced) return referenced;
    }

    if (element instanceof HTMLSelectElement) {
      const label = element.labels?.[0]?.textContent?.trim();
      const choice = element.selectedOptions?.[0]?.textContent?.trim();
      return [label, choice].filter(Boolean).join(": ");
    }

    const visibleText = element.innerText?.trim().replace(/\s+/g, " ");
    if (visibleText) return visibleText;

    const label = element.labels?.[0]?.textContent?.trim();
    if (label) return label;
    return element.getAttribute("placeholder") || element.getAttribute("alt") || "";
  }

  function positionTooltip(element) {
    const bounds = element.getBoundingClientRect();
    const width = tooltip.getBoundingClientRect().width;
    const height = tooltip.getBoundingClientRect().height;
    const left = Math.min(
      Math.max(8, bounds.left + bounds.width / 2 - width / 2),
      window.innerWidth - width - 8,
    );
    const above = bounds.top >= height + 12;
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${above ? bounds.top - 8 : bounds.bottom + 8}px`;
    tooltip.style.transform = above ? "translateY(-100%)" : "none";
  }

  function hideTooltip() {
    window.clearTimeout(showTimer);
    window.clearTimeout(hideTimer);
    if (activeElement && previousDescription !== null) {
      if (previousDescription) activeElement.setAttribute("aria-describedby", previousDescription);
      else activeElement.removeAttribute("aria-describedby");
    }
    tooltip.classList.remove("is-visible");
    tooltip.setAttribute("aria-hidden", "true");
    activeElement = null;
    previousDescription = null;
  }

  function isExcluded(element) {
    return element.closest("#catalogAccess") !== null;
  }

  function scheduleTooltip(element) {
    if (!(element instanceof HTMLElement)) return;
    if (isExcluded(element)) {
      hideTooltip();
      return;
    }
    if (element.matches(".sap-copy-button")) return;
    if (element.hasAttribute("title")) {
      element.dataset.tooltip ||= element.getAttribute("title");
      element.removeAttribute("title");
    }
    const label = getLabel(element);
    if (!label) return;

    window.clearTimeout(hideTimer);
    if (activeElement === element && tooltip.classList.contains("is-visible")) return;
    window.clearTimeout(showTimer);
    hideTooltip();
    activeElement = element;
    previousDescription = element.getAttribute("aria-describedby");
    element.setAttribute("aria-describedby", "catalogTooltip");
    tooltip.textContent = label;
    tooltip.setAttribute("aria-hidden", "false");
    showTimer = window.setTimeout(() => {
      if (activeElement !== element) return;
      tooltip.classList.add("is-visible");
      positionTooltip(element);
    }, 350);
  }

  function handlePointerOver(event) {
    if (event.pointerType === "touch") return;
    const element = event.target instanceof Element ? event.target.closest(SELECTOR) : null;
    if (element) scheduleTooltip(element);
  }

  function handlePointerOut(event) {
    if (!activeElement || !(event.target instanceof Element)) return;
    const leaving = event.target.closest(SELECTOR);
    if (leaving !== activeElement || activeElement.contains(event.relatedTarget)) return;
    hideTimer = window.setTimeout(hideTooltip, 80);
  }

  document.addEventListener("pointerover", handlePointerOver, true);
  document.addEventListener("pointerout", handlePointerOut, true);
  document.addEventListener("focusin", event => {
    const element = event.target instanceof Element ? event.target.closest(SELECTOR) : null;
    if (element) scheduleTooltip(element);
  });
  document.addEventListener("focusout", event => {
    if (activeElement && event.target === activeElement) hideTimer = window.setTimeout(hideTooltip, 80);
  });
  window.addEventListener("scroll", () => {
    if (activeElement && tooltip.classList.contains("is-visible")) positionTooltip(activeElement);
  }, true);
  window.addEventListener("resize", () => {
    if (activeElement && tooltip.classList.contains("is-visible")) positionTooltip(activeElement);
  });
})();
