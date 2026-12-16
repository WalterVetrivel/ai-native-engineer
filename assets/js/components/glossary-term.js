let glossaryCache = null;
let activePop = null;
let activeTrigger = null;

function closePop() {
  if (activePop) {
    activePop.remove();
    activePop = null;
  }
  if (activeTrigger) {
    activeTrigger.setAttribute("aria-expanded", "false");
    activeTrigger.focus();
    activeTrigger = null;
  }
}

async function loadGlossary(rootPath) {
  if (glossaryCache) return glossaryCache;
  const resp = await fetch(rootPath + "assets/data/glossary.json");
  if (!resp.ok) return [];
  glossaryCache = await resp.json();
  return glossaryCache;
}

export function initGlossaryTerms(rootPath) {
  const links = document.querySelectorAll("a[data-term]");
  if (!links.length) return;

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activePop) {
      e.preventDefault();
      closePop();
    }
  });

  document.addEventListener("click", (e) => {
    if (activePop && !activePop.contains(e.target) && e.target !== activeTrigger) {
      closePop();
    }
  });

  links.forEach((link) => {
    link.setAttribute("aria-expanded", "false");
    link.addEventListener("click", async (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (activeTrigger === link) {
        closePop();
        return;
      }
      closePop();
      const termId = link.getAttribute("data-term");
      const items = await loadGlossary(rootPath);
      const entry = items.find((g) => g.id === termId);
      if (!entry) {
        window.location.href = link.href;
        return;
      }

      const pop = document.createElement("div");
      pop.className = "toggletip-pop";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-label", entry.term + " definition");

      const title = document.createElement("div");
      title.className = "toggletip-title";
      title.textContent = entry.term;
      pop.appendChild(title);

      const desc = document.createElement("p");
      desc.textContent = entry.short;
      pop.appendChild(desc);

      const actions = document.createElement("div");
      actions.className = "toggletip-actions";

      const fullLink = document.createElement("a");
      fullLink.href = rootPath + "glossary/#" + entry.id;
      fullLink.textContent = "Full glossary entry";
      actions.appendChild(fullLink);

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "btn btn-sm";
      closeBtn.textContent = "Close";
      closeBtn.addEventListener("click", closePop);
      actions.appendChild(closeBtn);

      pop.appendChild(actions);
      document.body.appendChild(pop);

      const rect = link.getBoundingClientRect();
      const top = Math.min(window.innerHeight - pop.offsetHeight - 16, rect.bottom + 8);
      const left = Math.max(12, Math.min(window.innerWidth - pop.offsetWidth - 12, rect.left));
      pop.style.setProperty("top", Math.max(72, top) + "px");
      pop.style.setProperty("left", left + "px");

      activePop = pop;
      activeTrigger = link;
      link.setAttribute("aria-expanded", "true");
      closeBtn.focus();
    });
  });
}
