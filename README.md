# AI-Native Engineer Companion Website

Static companion website for the value-added course **From Prompt to Production: Becoming an AI-Native Engineer** at [Knowledge Institute of Technology (Autonomous), Salem](https://kiot.ac.in/).

Live deployment URL (GitHub Pages): `https://waltervetrivel.github.io/ai-native-engineer/`

## 1. Local preview

No build step or package install is required to preview the site:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/` in your browser.

## 2. Deploy to GitHub Pages

Unzip this folder, initialize a Git repository, and push to your `ai-native-engineer` repository on GitHub:

```bash
cd ai-native-engineer
git init
git branch -M main
git add .
git commit -m "Initial commit: AI-Native Engineer companion website"
git remote add origin https://github.com/WalterVetrivel/ai-native-engineer.git
git push -u origin main
```

In GitHub, open **Settings -> Pages**:
- **Source**: Deploy from a branch
- **Branch**: `main` / `/ (root)`

The repository includes `.nojekyll` so GitHub Pages serves all static files directly, and `.github/workflows/checks.yml` runs `sync-site.mjs --check` and `check-site.mjs` on every push and pull request.

## 3. Repository layout

- `index.html` - Home page (syllabus objective, CO1 to CO5, 3-part topic map, search)
- `setup/index.html` - Pre-class setup (Parts A to D + Part E GitHub Education guide with screenshots)
- `topics/<slug>/index.html` - All 18 course topic pages
- `labs/index.html` - Lab map (Labs 1 to 6, worked-example tags, Done when checklists)
- `capstone/index.html` - Capstone requirements, worked example, 100% rubric, pre-demo checklist
- `tools/index.html` - Core and bonus tools with free-tier details
- `playground/index.html` - Seven browser-only interactive simulators
- `glossary/index.html` - Filterable 93-term glossary
- `resources/index.html` - Curated external documentation
- `search/index.html` - Full-text search and no-JS site index
- `components/index.html` - Internal brutalist component showcase (`noindex`)
- `404.html` - Custom 404 page with `/ai-native-engineer/` root links
- `partials/` - Single source of truth for `nav.json`, `header.html`, `sidebar.html`, `footer.html`
- `assets/css/` - Brutalist tokens, light/dark themes, base, layout, components, diagrams
- `assets/fonts/` - Self-hosted Latin WOFF2 files (Prompt for body text, Black Ops One for big headings, Source Code Pro for code; SIL OFL)
- `assets/icons/sprite.svg` - Single SVG icon sprite
- `assets/img/` - KIOT logo (footer, links to kiot.ac.in) and GitHub Education walkthrough screenshots
- `favicon.svg` - Site favicon (terminal prompt mark)
- `assets/js/` - Zero-dependency ES modules (`theme.js`, `main.js`, components, diagrams, playgrounds)
- `assets/data/` - Structured JSON (`outcomes.json`, `labmap.json`, `tools.json`, `glossary.json`, `resources.json`, `diagrams/*.json`, `quizzes/*.json`, generated `search-index.json`)
- `tools/sync-site.mjs` - Syncs partials, `aria-current="page"`, prev/next links and `search-index.json`
- `tools/check-site.mjs` - Verifies CSP, zero inline scripts/styles, zero banned DOM APIs, zero leaked keys, zero course dates

## 4. Editing content and syncing

Whenever you edit `partials/*`, add a heading, or change any JSON file in `assets/data/`, run:

```bash
node tools/sync-site.mjs
node tools/sync-site.mjs --check
node tools/check-site.mjs
```

### Copy-paste HTML snippets

Callout (`tip`, `note`, `warn`, `example`, `see`):
```html
<aside class="callout tip" aria-label="Tip title">
  <p class="callout-title">Tip title</p>
  <p>Short, plain-English advice.</p>
</aside>
```

Copyable code block:
```html
<pre data-copy data-lang="python" data-file="app/main.py"><code>print("hello")</code></pre>
```

Expandable panel:
```html
<details>
  <summary>Question or troubleshooting title</summary>
  <div class="panel-body">
    <p>Detailed answer.</p>
  </div>
</details>
```

Search keywords on a section:
```html
<section id="my-section" data-group="learn" data-keywords="extra search terms 429 error">
```

## 5. Pre-course instructor checklist

- Verify `assets/data/tools.json` free-tier limits and update the `asOf` date if any provider changed limits.
- Verify pinned versions in `setup/index.html` (`requirements.txt`) match the worked-example repo (`campus_assistant_demo`, tags `day-1` to `day-6`).
- Run `node tools/sync-site.mjs && node tools/check-site.mjs` before pushing updates.

## 6. Design system and font licenses

- **Style**: Neo-brutalist (`#f5f1e8` cream paper, `#101010` ink, 3px solid borders, square corners, hard offset shadows, yellow `#fcd23f`, pink `#fc5c8e`, blue `#5a9eff`, plus `#111111` dark theme). All text/background pairs meet WCAG 2.2 AA (>= 4.5:1).
- **Fonts**: Prompt, Black Ops One and Source Code Pro are self-hosted in `assets/fonts/` under the SIL Open Font License (OFL 1.1).

## 7. Credits

- Instructor: [Walter Vetrivel Selvakumar](https://www.linkedin.com/in/walter-vetrivel-selvakumar/) ([GitHub](https://github.com/WalterVetrivel/))
- Institution: [Knowledge Institute of Technology (Autonomous), Salem](https://kiot.ac.in/)
