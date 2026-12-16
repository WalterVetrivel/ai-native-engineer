import { initCopyBlocks } from "./components/copy.js";
import { initTabs } from "./components/tabs.js";
import { initChecklists } from "./components/checklist.js";
import { initGlossaryTerms } from "./components/glossary-term.js";
import { initModals } from "./components/modal.js";
import { initToggles } from "./components/toggle.js";
import { initQuizzes } from "./components/quiz.js";
import { initSearch } from "./components/search.js";
import { initDiagrams } from "./diagrams/diagram.js";
import {
  initContrastPlayground,
  initChunkingPlayground,
  initTokenPlayground,
  initRateLimitPlayground,
  initPromptWorkbench,
  initGitBranchingPlayground,
  initSimilarityPlayground
} from "./playgrounds/playgrounds.js";

const rootPath = document.body.getAttribute("data-root") || "./";

function initThemeAndMotion() {
  const html = document.documentElement;
  const themeBtn = document.querySelector("[data-theme-toggle]");
  const motionBtn = document.querySelector("[data-motion-toggle]");

  const syncThemeBtn = () => {
    if (!themeBtn) return;
    const isDark = html.getAttribute("data-theme") === "dark";
    themeBtn.setAttribute("aria-pressed", isDark ? "true" : "false");
    const useEl = themeBtn.querySelector("use");
    if (useEl) {
      useEl.setAttribute("href", rootPath + "assets/icons/sprite.svg#" + (isDark ? "i-sun" : "i-moon"));
    }
  };

  const syncMotionBtn = () => {
    if (!motionBtn) return;
    const reduced = html.getAttribute("data-reduce-motion") === "true";
    motionBtn.setAttribute("aria-pressed", reduced ? "true" : "false");
  };

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
      html.setAttribute("data-theme", next);
      try { localStorage.setItem("ane_theme", next); } catch (e) { /* ignore */ }
      syncThemeBtn();
    });
  }

  if (motionBtn) {
    motionBtn.addEventListener("click", () => {
      const next = html.getAttribute("data-reduce-motion") === "true" ? "false" : "true";
      html.setAttribute("data-reduce-motion", next);
      try { localStorage.setItem("ane_reduce_motion", next); } catch (e) { /* ignore */ }
      syncMotionBtn();
    });
  }

  syncThemeBtn();
  syncMotionBtn();
}

function initSidebar() {
  const toggleBtn = document.querySelector("[data-sidebar-toggle]");
  const backdrop = document.querySelector("[data-sidebar-backdrop]");
  if (!toggleBtn) return;

  const isMobile = () => window.matchMedia("(max-width: 820px)").matches;

  toggleBtn.addEventListener("click", () => {
    if (isMobile()) {
      const open = document.body.classList.toggle("drawer-open");
      toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
    } else {
      const collapsed = document.body.classList.toggle("sidebar-collapsed");
      toggleBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
    }
  });

  if (backdrop) {
    backdrop.addEventListener("click", () => {
      document.body.classList.remove("drawer-open");
      toggleBtn.setAttribute("aria-expanded", "false");
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("drawer-open")) {
      document.body.classList.remove("drawer-open");
      toggleBtn.setAttribute("aria-expanded", "false");
      toggleBtn.focus();
    }
  });
}

function initOnThisPage() {
  const tocNav = document.querySelector(".on-this-page");
  if (!tocNav || document.body.getAttribute("data-no-toc") === "true") return;

  const sections = Array.from(document.querySelectorAll("main section[id]"));
  if (!sections.length) return;

  tocNav.textContent = "";
  const title = document.createElement("div");
  title.className = "toc-title";
  title.textContent = "On this page";
  tocNav.appendChild(title);

  const groupMeta = [
    { key: "learn", label: "Learn", cls: "toc-group-learn" },
    { key: "do", label: "Do", cls: "toc-group-do" },
    { key: "revise", label: "Revise", cls: "toc-group-revise" }
  ];

  const tocLinks = [];

  const addSectionList = (groupObj, items) => {
    if (!items.length) return;
    const wrap = document.createElement("div");
    wrap.className = `toc-group ${groupObj.cls}`;
    const lbl = document.createElement("span");
    lbl.className = "toc-group-label";
    lbl.textContent = groupObj.label;
    wrap.appendChild(lbl);

    const ul = document.createElement("ul");
    ul.className = "toc-list";
    items.forEach((sec) => {
      const h = sec.querySelector("h2");
      if (!h) return;
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.className = "toc-link";
      a.href = "#" + sec.id;

      if (sec.id === "key-points" || sec.id === "quiz") {
        const svgNS = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("class", "icon icon-sm");
        svg.setAttribute("aria-hidden", "true");
        const use = document.createElementNS(svgNS, "use");
        use.setAttribute("href", rootPath + "assets/icons/sprite.svg#" + (sec.id === "quiz" ? "i-quiz" : "i-keypoints"));
        svg.appendChild(use);
        a.appendChild(svg);
      }

      const span = document.createElement("span");
      span.textContent = h.textContent.trim();
      a.appendChild(span);
      a.addEventListener("click", () => tocNav.classList.remove("is-open"));
      li.appendChild(a);
      ul.appendChild(li);
      tocLinks.push({ id: sec.id, link: a });
    });
    wrap.appendChild(ul);
    tocNav.appendChild(wrap);
  };

  const grouped = new Set();
  groupMeta.forEach((g) => {
    const items = sections.filter((s) => s.getAttribute("data-group") === g.key);
    items.forEach((s) => grouped.add(s));
    addSectionList(g, items);
  });

  const ungrouped = sections.filter((s) => !grouped.has(s));
  if (ungrouped.length) {
    addSectionList({ key: "more", label: "More", cls: "toc-group-learn" }, ungrouped);
  }

  if ("IntersectionObserver" in window && tocLinks.length) {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          tocLinks.forEach((t) => t.link.classList.toggle("is-active", t.id === entry.target.id));
        }
      });
    }, { rootMargin: "-80px 0px -65% 0px", threshold: 0 });
    sections.forEach((s) => obs.observe(s));
  }

  const mobileBtn = document.querySelector("[data-mobile-toc-toggle]");
  if (mobileBtn) {
    mobileBtn.addEventListener("click", () => {
      const open = tocNav.classList.toggle("is-open");
      mobileBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }
}

function initBackToTop() {
  document.querySelectorAll("[data-back-to-top]").forEach((btn) => {
    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function initGlossaryFilter() {
  const input = document.querySelector("[data-glossary-filter]");
  const countEl = document.querySelector("[data-glossary-count]");
  if (!input) return;
  const items = Array.from(document.querySelectorAll(".glossary-item"));
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    let visible = 0;
    items.forEach((el) => {
      const match = !q || el.textContent.toLowerCase().includes(q);
      if (match) {
        el.removeAttribute("hidden");
        visible += 1;
      } else {
        el.setAttribute("hidden", "");
      }
    });
    if (countEl) countEl.textContent = `Showing ${visible} of ${items.length} terms`;
  });
}

initThemeAndMotion();
initSidebar();
initOnThisPage();
initBackToTop();
initGlossaryFilter();
initCopyBlocks(rootPath);
initTabs();
initChecklists();
initGlossaryTerms(rootPath);
initModals();
initToggles();
initQuizzes(rootPath);
initSearch(rootPath);
initDiagrams(rootPath);
initContrastPlayground();
initChunkingPlayground();
initTokenPlayground();
initRateLimitPlayground();
initPromptWorkbench();
initGitBranchingPlayground();
initSimilarityPlayground();
