export function initTabs() {
  const groups = document.querySelectorAll("[data-tabs]");
  if (!groups.length) return;

  const activateGroupValue = (groupName, value, persist) => {
    document.querySelectorAll(`[data-tabs="${groupName}"]`).forEach((container) => {
      const buttons = container.querySelectorAll(".tab-btn");
      const panels = container.querySelectorAll(".tab-panel");
      let matched = false;
      buttons.forEach((btn) => {
        const isMatch = btn.getAttribute("data-tab-value") === value;
        if (isMatch) matched = true;
        btn.setAttribute("aria-selected", isMatch ? "true" : "false");
        btn.setAttribute("tabindex", isMatch ? "0" : "-1");
      });
      if (!matched && buttons.length) {
        buttons[0].setAttribute("aria-selected", "true");
        buttons[0].setAttribute("tabindex", "0");
        value = buttons[0].getAttribute("data-tab-value");
      }
      panels.forEach((panel) => {
        const isMatch = panel.getAttribute("data-tab-panel") === value;
        if (isMatch) {
          panel.removeAttribute("hidden");
        } else {
          panel.setAttribute("hidden", "");
        }
      });
    });
    if (persist) {
      try {
        localStorage.setItem("ane_tab_" + groupName, value);
      } catch (e) { /* ignore */ }
    }
  };

  groups.forEach((container) => {
    const groupName = container.getAttribute("data-tabs");
    const panels = Array.from(container.querySelectorAll(".tab-panel"));
    if (!panels.length) return;

    const tabList = document.createElement("div");
    tabList.className = "tab-list";
    tabList.setAttribute("role", "tablist");

    panels.forEach((panel, idx) => {
      const val = panel.getAttribute("data-tab-panel") || String(idx);
      const label = panel.getAttribute("data-tab-label") || val;
      const tabId = `tab-${groupName}-${val}-${Math.random().toString(36).slice(2, 6)}`;
      const panelId = `panel-${groupName}-${val}-${Math.random().toString(36).slice(2, 6)}`;

      panel.id = panelId;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", tabId);

      // Hide static fallback heading when enhanced
      const fallbackH = panel.querySelector(".tab-fallback-heading");
      if (fallbackH) fallbackH.classList.add("sr-only");

      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = tabId;
      btn.className = "tab-btn";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-controls", panelId);
      btn.setAttribute("data-tab-value", val);
      btn.textContent = label;

      btn.addEventListener("click", () => activateGroupValue(groupName, val, true));
      btn.addEventListener("keydown", (e) => {
        const allBtns = Array.from(tabList.querySelectorAll(".tab-btn"));
        const i = allBtns.indexOf(btn);
        let next = i;
        if (e.key === "ArrowRight") next = (i + 1) % allBtns.length;
        else if (e.key === "ArrowLeft") next = (i - 1 + allBtns.length) % allBtns.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = allBtns.length - 1;
        else return;
        e.preventDefault();
        allBtns[next].focus();
        activateGroupValue(groupName, allBtns[next].getAttribute("data-tab-value"), true);
      });

      tabList.appendChild(btn);
    });

    container.insertBefore(tabList, container.firstChild);

    let initial = panels[0].getAttribute("data-tab-panel");
    try {
      const saved = localStorage.getItem("ane_tab_" + groupName);
      if (saved) initial = saved;
    } catch (e) { /* ignore */ }
    activateGroupValue(groupName, initial, false);
  });
}
