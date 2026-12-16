#!/usr/bin/env node
/**
 * sync-site.mjs
 * Single source of truth sync script for the AI-Native Engineer companion website.
 * - Copies partials/header.html, sidebar.html, footer.html into every HTML page
 * - Marks current page (aria-current="page") and writes previous/next links from partials/nav.json
 * - Validates JSON files in assets/data/
 * - Generates assets/data/search-index.json
 * - Supports --check for CI verification
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CHECK_MODE = process.argv.includes("--check");

function readUtf8(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function walkHtml(dir, list = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "partials" || entry.name === "tools" || entry.name === "assets" || entry.name === "node_modules") {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtml(full, list);
    } else if (entry.name.endsWith(".html")) {
      list.push(path.relative(ROOT, full).replace(/\\/g, "/"));
    }
  }
  return list.sort();
}

function computeRootPrefix(relHtml) {
  if (relHtml === "404.html") return "/ai-native-engineer/";
  const dir = path.dirname(relHtml);
  if (dir === "." || dir === "") return "./";
  const depth = dir.split("/").filter(Boolean).length;
  return "../".repeat(depth);
}

function replaceBlock(html, name, replacement) {
  const startMarker = `<!-- layout:${name}:start -->`;
  const endMarker = `<!-- layout:${name}:end -->`;
  const sIdx = html.indexOf(startMarker);
  const eIdx = html.indexOf(endMarker);
  if (sIdx === -1 || eIdx === -1) return html;
  return html.slice(0, sIdx + startMarker.length) + "\n" + replacement.trim() + "\n" + html.slice(eIdx);
}

function stripTags(str) {
  return str.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const TOP_LINKS = [
  { path: "", title: "Home" },
  { path: "setup/", title: "Setup" },
  { path: "labs/", title: "Labs" },
  { path: "capstone/", title: "Capstone" },
  { path: "playground/", title: "Playground" },
  { path: "glossary/", title: "Glossary" },
  { path: "resources/", title: "Resources" }
];

function ensureFavicon(html, rootPrefix) {
  if (/<link\s+rel="icon"/i.test(html)) return html;
  const tag = `<link rel="icon" href="${rootPrefix}favicon.svg" type="image/svg+xml">\n  `;
  return html.replace(/<link rel="stylesheet"/i, tag + '<link rel="stylesheet"');
}

function main() {
  const nav = JSON.parse(readUtf8("partials/nav.json"));
  const headerTpl = readUtf8("partials/header.html");
  const sidebarTpl = readUtf8("partials/sidebar.html");
  const footerTpl = readUtf8("partials/footer.html");

  // Validate all JSON in assets/data
  const dataDir = path.join(ROOT, "assets/data");
  const validateJsonDir = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) validateJsonDir(full);
      else if (entry.name.endsWith(".json")) {
        JSON.parse(fs.readFileSync(full, "utf8"));
      }
    }
  };
  if (fs.existsSync(dataDir)) validateJsonDir(dataDir);

  // Flatten ordered nav pages
  const orderedPages = [];
  for (const sec of nav.sections) {
    for (const p of sec.pages) {
      orderedPages.push({ ...p, sectionTitle: sec.title, sectionId: sec.id });
    }
  }

  const htmlFiles = walkHtml(ROOT);
  let outOfDate = [];
  const searchDocs = [];
  let nextDocId = 0;

  for (const relHtml of htmlFiles) {
    const orig = readUtf8(relHtml);
    const rootPrefix = computeRootPrefix(relHtml);
    const pagePath = relHtml === "index.html" ? "" : relHtml.replace(/index\.html$/, "");

    // Build sidebar nav groups with aria-current="page"
    const groupsHtml = nav.sections.map((sec) => {
      const items = sec.pages.map((p) => {
        const isCurrent = p.path === pagePath;
        const href = rootPrefix + p.path;
        const curAttr = isCurrent ? ' aria-current="page"' : "";
        return `        <li><a class="sidebar-link" href="${href}"${curAttr}>${escapeHtml(p.title)}</a></li>`;
      }).join("\n");
      return `    <div class="sidebar-group">\n      <div class="sidebar-heading">${escapeHtml(sec.title)}</div>\n      <ul class="sidebar-list">\n${items}\n      </ul>\n    </div>`;
    }).join("\n");

    // Top bar page links (desktop only; the sidebar lists every page)
    const topLinksHtml = TOP_LINKS.map((p) => {
      const curAttr = p.path === pagePath ? ' aria-current="page"' : "";
      return `      <li><a href="${rootPrefix}${p.path}"${curAttr}>${escapeHtml(p.title)}</a></li>`;
    }).join("\n");

    const header = headerTpl.replace("{{TOP_LINKS}}", topLinksHtml).replaceAll("{{ROOT}}", rootPrefix);
    const sidebar = sidebarTpl.replace("{{NAV_GROUPS}}", groupsHtml).replaceAll("{{ROOT}}", rootPrefix);
    const footer = footerTpl.replaceAll("{{ROOT}}", rootPrefix);

    // Build prev/next links
    const navIdx = orderedPages.findIndex((p) => p.path === pagePath);
    let prevNextHtml = "";
    if (navIdx !== -1) {
      const prev = navIdx > 0 ? orderedPages[navIdx - 1] : null;
      const next = navIdx < orderedPages.length - 1 ? orderedPages[navIdx + 1] : null;
      const prevEl = prev
        ? `<a class="prev-next-link" href="${rootPrefix}${prev.path}"><span class="prev-next-dir"><svg class="icon icon-sm" aria-hidden="true"><use href="${rootPrefix}assets/icons/sprite.svg#i-arrow-left"></use></svg>Previous</span><span class="prev-next-title">${escapeHtml(prev.title)}</span></a>`
        : `<span></span>`;
      const nextEl = next
        ? `<a class="prev-next-link is-next" href="${rootPrefix}${next.path}"><span class="prev-next-dir">Next<svg class="icon icon-sm" aria-hidden="true"><use href="${rootPrefix}assets/icons/sprite.svg#i-arrow-right"></use></svg></span><span class="prev-next-title">${escapeHtml(next.title)}</span></a>`
        : `<span></span>`;
      prevNextHtml = `<nav class="prev-next" aria-label="Previous and next pages">\n  ${prevEl}\n  ${nextEl}\n</nav>`;
    }

    let updated = ensureFavicon(orig, rootPrefix);
    updated = replaceBlock(updated, "header", header);
    updated = replaceBlock(updated, "sidebar", sidebar);
    updated = replaceBlock(updated, "prevnext", prevNextHtml);
    updated = replaceBlock(updated, "footer", footer);

    if (updated !== orig) {
      if (CHECK_MODE) {
        outOfDate.push(relHtml);
      } else {
        fs.writeFileSync(path.join(ROOT, relHtml), updated, "utf8");
      }
    }

    // Index page and its sections (skip 404 and hidden components showcase)
    if (relHtml !== "404.html" && !relHtml.startsWith("components/")) {
      const titleMatch = updated.match(/<title>([^<]+)<\/title>/i);
      const descMatch = updated.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
      const cleanTitle = titleMatch ? titleMatch[1].replace(/\s*·\s*AI-Native Engineer$/, "").trim() : pagePath;
      const cleanDesc = descMatch ? descMatch[1].trim() : "";

      searchDocs.push({
        id: nextDocId++,
        kind: "page",
        title: cleanTitle,
        page: cleanTitle,
        url: pagePath,
        keywords: "",
        text: cleanDesc
      });

      const secRegex = /<section\s+([^>]*)>([\s\S]*?)<\/section>/gi;
      let m;
      while ((m = secRegex.exec(updated)) !== null) {
        const attrs = m[1];
        const body = m[2];
        const idMatch = attrs.match(/id="([^"]+)"/i);
        const kwMatch = attrs.match(/data-keywords="([^"]+)"/i);
        const h2Match = body.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
        if (idMatch && h2Match) {
          const secTitle = stripTags(h2Match[1]);
          const plainBody = stripTags(body.replace(/<h2[^>]*>[\s\S]*?<\/h2>/i, "")).slice(0, 200);
          searchDocs.push({
            id: nextDocId++,
            kind: "section",
            title: secTitle,
            page: cleanTitle,
            url: `${pagePath}#${idMatch[1]}`,
            keywords: kwMatch ? kwMatch[1] : "",
            text: plainBody
          });
        }
      }
    }
  }

  // Add glossary, tools, and labmap entries to search index
  const glossaryPath = path.join(ROOT, "assets/data/glossary.json");
  if (fs.existsSync(glossaryPath)) {
    const glossary = JSON.parse(fs.readFileSync(glossaryPath, "utf8"));
    for (const g of glossary) {
      searchDocs.push({
        id: nextDocId++,
        kind: "term",
        title: g.term,
        page: "Glossary",
        url: `glossary/#${g.id}`,
        keywords: (g.related || []).join(" "),
        text: g.short
      });
    }
  }

  const toolsPath = path.join(ROOT, "assets/data/tools.json");
  if (fs.existsSync(toolsPath)) {
    const tools = JSON.parse(fs.readFileSync(toolsPath, "utf8"));
    for (const t of tools) {
      searchDocs.push({
        id: nextDocId++,
        kind: "tool",
        title: t.name,
        page: "Tools",
        url: `tools/#tool-${t.id}`,
        keywords: (t.topics || []).join(" "),
        text: `${t.purpose}. ${t.freeTier}`
      });
    }
  }

  const labmapPath = path.join(ROOT, "assets/data/labmap.json");
  if (fs.existsSync(labmapPath)) {
    const labmap = JSON.parse(fs.readFileSync(labmapPath, "utf8"));
    for (const lab of labmap) {
      for (const part of lab.parts || []) {
        searchDocs.push({
          id: nextDocId++,
          kind: "lab",
          title: `Lab ${lab.lab}, Part ${part.part}: ${part.partTitle}`,
          page: `Lab ${lab.lab}: ${lab.labTitle}`,
          url: part.topic === "setup" ? `setup/#${part.anchor}` : `topics/${part.topic}/#${part.anchor}`,
          keywords: `lab ${lab.lab} part ${part.part} ${lab.tag}`,
          text: `${lab.labTitle} - ${part.partTitle}`
        });
      }
    }
  }

  const indexPayload = JSON.stringify({
    version: 1,
    generated: "2026-12-16",
    docs: searchDocs
  }, null, 2) + "\n";

  const indexFile = path.join(ROOT, "assets/data/search-index.json");
  const prevIndex = fs.existsSync(indexFile) ? fs.readFileSync(indexFile, "utf8") : "";
  if (indexPayload !== prevIndex) {
    if (CHECK_MODE) {
      outOfDate.push("assets/data/search-index.json");
    } else {
      fs.writeFileSync(indexFile, indexPayload, "utf8");
    }
  }

  const sizeKb = (Buffer.byteLength(indexPayload, "utf8") / 1024).toFixed(1);
  if (CHECK_MODE && outOfDate.length) {
    console.error("Out-of-date files (run `node tools/sync-site.mjs`):", outOfDate);
    process.exit(1);
  }
  console.log(`sync-site.mjs OK: ${htmlFiles.length} HTML pages, ${searchDocs.length} search docs (${sizeKb} KB).`);
}

main();
