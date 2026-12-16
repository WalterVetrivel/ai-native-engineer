import { showToast } from "./toast.js";

export function initChecklists() {
  document.querySelectorAll("ul[data-checklist]").forEach((list) => {
    const id = list.getAttribute("data-checklist");
    const storageKey = "ane_chk_" + id;
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch (e) {
      saved = {};
    }

    const boxes = Array.from(list.querySelectorAll('input[type="checkbox"]'));
    const statusEl = document.querySelector(`[data-checklist-status="${id}"]`);

    const updateStatus = () => {
      const checkedCount = boxes.filter((b) => b.checked).length;
      if (statusEl) {
        statusEl.textContent = `${checkedCount} of ${boxes.length} done`;
      }
      boxes.forEach((b) => {
        const li = b.closest("li");
        if (li) li.classList.toggle("is-checked", b.checked);
      });
    };

    const persist = () => {
      const state = {};
      boxes.forEach((b, idx) => {
        state[b.id || String(idx)] = b.checked;
      });
      try {
        localStorage.setItem(storageKey, JSON.stringify(state));
      } catch (e) { /* ignore */ }
    };

    boxes.forEach((b, idx) => {
      const key = b.id || String(idx);
      if (saved[key]) b.checked = true;
      b.addEventListener("change", () => {
        persist();
        updateStatus();
      });
    });

    const resetBtn = document.querySelector(`[data-checklist-reset="${id}"]`);
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        boxes.forEach((b) => { b.checked = false; });
        persist();
        updateStatus();
        showToast("Checklist reset");
      });
    }

    updateStatus();
  });
}
