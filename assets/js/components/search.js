let indexData = null;

function norm(str) {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function tokenize(str) {
  return norm(str)
    .split(/[^a-z0-9._\-/]+/)
    .filter(Boolean);
}

function oneEditApart(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++; j++;
    } else {
      edits++;
      if (edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
  }
  if (i < a.length || j < b.length) edits++;
  return edits <= 1;
}

function wordMatchesTokens(qWord, tokens) {
  for (const t of tokens) {
    if (t.startsWith(qWord)) return "prefix";
  }
  if (qWord.length >= 5) {
    for (const t of tokens) {
      if (t.length >= 4 && oneEditApart(qWord, t.slice(0, Math.max(qWord.length, t.length)))) {
        return "fuzzy";
      }
      if (oneEditApart(qWord, t)) return "fuzzy";
    }
  }
  return null;
}

async function getIndex(rootPath) {
  if (indexData) return indexData;
  const resp = await fetch(rootPath + "assets/data/search-index.json");
  if (!resp.ok) return { docs: [] };
  indexData = await resp.json();
  return indexData;
}

export function runSearch(docs, query) {
  const qWords = tokenize(query);
  if (!qWords.length) return [];

  const kindOrder = { page: 0, section: 1, lab: 2, term: 3, tool: 4 };
  const results = [];

  for (const doc of docs) {
    const titleTok = tokenize(doc.title);
    const pageTok = tokenize(doc.page || "");
    const kwTok = tokenize(doc.keywords || "");
    const textTok = tokenize(doc.text || "");

    let totalScore = 0;
    let allMatched = true;

    for (const qw of qWords) {
      let best = 0;
      const mTitle = wordMatchesTokens(qw, titleTok);
      if (mTitle) best = Math.max(best, (doc.kind === "page" ? 10 : doc.kind === "section" ? 8 : 6) + (mTitle === "prefix" ? 2 : 0));
      const mKw = wordMatchesTokens(qw, kwTok);
      if (mKw) best = Math.max(best, 6 + (mKw === "prefix" ? 2 : 0));
      const mPage = wordMatchesTokens(qw, pageTok);
      if (mPage) best = Math.max(best, 4 + (mPage === "prefix" ? 2 : 0));
      const mText = wordMatchesTokens(qw, textTok);
      if (mText) best = Math.max(best, 2 + (mText === "prefix" ? 1 : 0));

      if (best === 0) {
        allMatched = false;
        break;
      }
      totalScore += best;
    }

    if (allMatched) {
      if (norm(doc.title) === norm(query.trim())) totalScore += 5;
      results.push({ doc, score: totalScore });
    }
  }

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (kindOrder[a.doc.kind] ?? 9) - (kindOrder[b.doc.kind] ?? 9);
  });
  return results.map((r) => r.doc);
}

function buildMarkedText(container, text, query) {
  const qWords = tokenize(query).filter((w) => w.length >= 2);
  if (!qWords.length || !text) {
    container.textContent = text || "";
    return;
  }
  const escaped = qWords.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const re = new RegExp(`(${escaped.join("|")})`, "ig");
  const parts = text.split(re);
  parts.forEach((part, idx) => {
    if (idx % 2 === 1) {
      const m = document.createElement("mark");
      m.textContent = part;
      container.appendChild(m);
    } else if (part) {
      container.appendChild(document.createTextNode(part));
    }
  });
}

function getRecent() {
  try {
    return JSON.parse(localStorage.getItem("ane_recent_search") || "[]");
  } catch (e) {
    return [];
  }
}

function saveRecent(q) {
  const trimmed = q.trim();
  if (!trimmed) return;
  try {
    const list = getRecent().filter((item) => item !== trimmed);
    list.unshift(trimmed);
    localStorage.setItem("ane_recent_search", JSON.stringify(list.slice(0, 5)));
  } catch (e) { /* ignore */ }
}

function renderGroupedResults(container, docs, query, rootPath, limitPerGroup) {
  container.textContent = "";
  const labels = {
    page: "Pages",
    section: "Sections",
    lab: "Lab parts",
    term: "Glossary",
    tool: "Tools"
  };
  const order = ["page", "section", "lab", "term", "tool"];
  const allLinks = [];

  for (const kind of order) {
    const items = docs.filter((d) => d.kind === kind).slice(0, limitPerGroup);
    if (!items.length) continue;

    const h = document.createElement("div");
    h.className = "search-group-heading";
    h.textContent = `${labels[kind]} (${items.length})`;
    container.appendChild(h);

    const ul = document.createElement("ul");
    ul.className = "search-results-list";
    ul.setAttribute("role", "listbox");

    items.forEach((doc) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.className = "search-result-link";
      a.href = rootPath + doc.url;
      a.id = "sr-" + doc.id;
      a.setAttribute("role", "option");

      const titleEl = document.createElement("span");
      titleEl.className = "search-result-title";
      buildMarkedText(titleEl, doc.title, query);
      a.appendChild(titleEl);

      if (doc.page && doc.page !== doc.title) {
        const meta = document.createElement("span");
        meta.className = "search-result-meta";
        meta.textContent = `${doc.page} > ${doc.title}`;
        a.appendChild(meta);
      }

      if (doc.text) {
        const snip = document.createElement("span");
        snip.className = "search-result-snippet";
        buildMarkedText(snip, doc.text.slice(0, 140), query);
        a.appendChild(snip);
      }

      a.addEventListener("click", () => saveRecent(query));
      li.appendChild(a);
      ul.appendChild(li);
      allLinks.push(a);
    });
    container.appendChild(ul);
  }

  return allLinks;
}

export function initSearch(rootPath) {
  const dialog = document.createElement("dialog");
  dialog.className = "brutal-dialog";
  dialog.setAttribute("aria-label", "Search the course site");

  const head = document.createElement("div");
  head.className = "dialog-head";
  const hTitle = document.createElement("strong");
  hTitle.textContent = "Search AI-Native Engineer";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "btn btn-sm";
  closeBtn.textContent = "Close (Esc)";
  closeBtn.addEventListener("click", () => dialog.close());
  head.appendChild(hTitle);
  head.appendChild(closeBtn);
  dialog.appendChild(head);

  const body = document.createElement("div");
  body.className = "dialog-body";

  const row = document.createElement("div");
  row.className = "search-input-row";
  const label = document.createElement("label");
  label.className = "sr-only";
  label.setAttribute("for", "site-search-dialog-input");
  label.textContent = "Search topics, terms, tools, commands or lab parts";

  const input = document.createElement("input");
  input.id = "site-search-dialog-input";
  input.type = "search";
  input.className = "brutal-input";
  input.placeholder = "Try 429, git restore, chunk, promptfoo, Lab 4...";
  input.setAttribute("autocomplete", "off");
  row.appendChild(label);
  row.appendChild(input);
  body.appendChild(row);

  const countLive = document.createElement("div");
  countLive.className = "stat-source";
  countLive.setAttribute("role", "status");
  countLive.setAttribute("aria-live", "polite");
  body.appendChild(countLive);

  const resultsBox = document.createElement("div");
  body.appendChild(resultsBox);

  dialog.appendChild(body);
  document.body.appendChild(dialog);

  let activeIdx = -1;
  let currentLinks = [];

  const renderEmptyState = () => {
    resultsBox.textContent = "";
    countLive.textContent = "Type to search pages, sections, glossary terms, tools and lab parts.";
    const recent = getRecent();
    if (recent.length) {
      const rh = document.createElement("div");
      rh.className = "search-group-heading";
      rh.textContent = "Recent searches";
      resultsBox.appendChild(rh);
      const wrap = document.createElement("div");
      wrap.className = "footer-links";
      recent.forEach((term) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-sm";
        b.textContent = term;
        b.addEventListener("click", () => {
          input.value = term;
          handleInput();
        });
        wrap.appendChild(b);
      });
      resultsBox.appendChild(wrap);
    }

    const ph = document.createElement("div");
    ph.className = "search-group-heading";
    ph.textContent = "Popular pages";
    resultsBox.appendChild(ph);
    const popList = document.createElement("ul");
    popList.className = "search-results-list";
    [
      { title: "Get set up", url: "setup/" },
      { title: "Lab map", url: "labs/" },
      { title: "RAG: answers from your documents", url: "topics/rag/" },
      { title: "Glossary", url: "glossary/" },
      { title: "Capstone", url: "capstone/" }
    ].forEach((p) => {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.className = "search-result-link";
      a.href = rootPath + p.url;
      a.textContent = p.title;
      li.appendChild(a);
      popList.appendChild(li);
    });
    resultsBox.appendChild(popList);
  };

  const handleInput = async () => {
    const q = input.value.trim();
    activeIdx = -1;
    currentLinks = [];
    if (!q) {
      renderEmptyState();
      return;
    }
    const idx = await getIndex(rootPath);
    const matches = runSearch(idx.docs || [], q);
    if (!matches.length) {
      countLive.textContent = "0 results";
      resultsBox.textContent = "";
      const p = document.createElement("p");
      p.textContent = "No matches found. Try fewer words, or browse the ";
      const gLink = document.createElement("a");
      gLink.href = rootPath + "glossary/";
      gLink.textContent = "Glossary";
      const sep = document.createTextNode(" or ");
      const sLink = document.createElement("a");
      sLink.href = rootPath + "search/";
      sLink.textContent = "Site index";
      p.appendChild(gLink);
      p.appendChild(sep);
      p.appendChild(sLink);
      resultsBox.appendChild(p);
      return;
    }
    countLive.textContent = `${matches.length} result${matches.length === 1 ? "" : "s"}`;
    currentLinks = renderGroupedResults(resultsBox, matches, q, rootPath, 8);
  };

  const openSearch = async (initialQuery) => {
    dialog.showModal();
    if (typeof initialQuery === "string" && initialQuery) {
      input.value = initialQuery;
    }
    input.focus();
    await getIndex(rootPath);
    handleInput();
  };

  input.addEventListener("input", handleInput);
  input.addEventListener("keydown", (e) => {
    // A type="search" input swallows the first Escape to clear its text,
    // so close the dialog ourselves: Escape always closes the search.
    if (e.key === "Escape") {
      e.preventDefault();
      dialog.close();
      return;
    }
    if (!currentLinks.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % currentLinks.length;
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + currentLinks.length) % currentLinks.length;
    } else if (e.key === "Enter" && activeIdx >= 0) {
      e.preventDefault();
      saveRecent(input.value);
      window.location.href = currentLinks[activeIdx].href;
      return;
    } else {
      return;
    }
    currentLinks.forEach((a, i) => a.classList.toggle("is-active", i === activeIdx));
    if (activeIdx >= 0) {
      input.setAttribute("aria-activedescendant", currentLinks[activeIdx].id);
      currentLinks[activeIdx].scrollIntoView({ block: "nearest" });
    }
  });

  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  document.querySelectorAll("[data-open-search]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openSearch("");
    });
  });

  // Home page large search form
  document.querySelectorAll("[data-home-search]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = form.querySelector("input");
      openSearch(inp ? inp.value : "");
    });
  });

  document.addEventListener("keydown", (e) => {
    const tag = (document.activeElement && document.activeElement.tagName || "").toLowerCase();
    const inField = tag === "input" || tag === "textarea" || tag === "select";
    if ((e.key === "/" && !inField) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
      e.preventDefault();
      openSearch("");
    }
  });

  // Full results page (search/?q=...)
  const pageResults = document.querySelector("[data-search-page-results]");
  const pageInput = document.querySelector("[data-search-page-input]");
  if (pageResults && pageInput) {
    const runPageSearch = async (q) => {
      const idx = await getIndex(rootPath);
      if (!q.trim()) {
        pageResults.textContent = "";
        return;
      }
      const matches = runSearch(idx.docs || [], q);
      if (!matches.length) {
        pageResults.textContent = "";
        const p = document.createElement("p");
        p.textContent = `No matches for "${q}". Browse the full site index below or open the Glossary.`;
        pageResults.appendChild(p);
        return;
      }
      renderGroupedResults(pageResults, matches, q, rootPath, 25);
    };
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get("q") || "";
    if (qParam) {
      pageInput.value = qParam;
      runPageSearch(qParam);
    }
    pageInput.addEventListener("input", () => runPageSearch(pageInput.value));
  }
}
