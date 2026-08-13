# AGENTS.md — NutriIA

Nutritional assistant app: regional ingredients, AI recipe engine, per-meal goals, SQLite persistence. Language: Spanish UI, English code comments.

## Project structure

```
dieta/
├── index.html                  # Entry point (loads modular JS, needs HTTP server)
├── nutriia_prototipo_v5.html   # Monolithic version (works with file://, use for quick testing)
├── nutriia_prototipo_v3.html   # Older version (localStorage, kept for reference)
├── assets/schema.sql           # SQLite schema
├── src/
│   ├── data/config.js          # Nutritional constants, targets, goal presets
│   ├── data/foods.js           # 15 global base foods (per 100g)
│   ├── data/regions.js         # Regional ingredient profiles (7 regions)
│   ├── db/sqlite.js            # SQLite via sql.js (WASM) + IndexedDB persistence
│   ├── core/analyzer.js        # Pure nutritional analysis logic (no DOM)
│   ├── core/recipes.js         # Recipe suggestion engine + step redaction
│   ├── ui/app.js               # UI controller (state, render, event handlers)
│   └── ui/styles.css           # Styles
```

## Build / run / test

No build step, no bundler, no package.json. Vanilla JS loaded via `<script>` tags.

**Run locally (modular version):**
```bash
npm start
# open http://localhost:8000
```
The modular `index.html` requires the Node.js Express server.

**Run monolithic version (quick test):**
Open `nutriia_prototipo_v5.html` directly in a browser (`file://`). All code is inline. This is the fastest way to test changes.

**Verify in headless browser (if browser-automation skill available):**
```bash
node <skill-dir>/browser.mjs "file:///path/to/nutriia_prototipo_v5.html" --eval "document.querySelectorAll('#foods .food').length"
```
Wait ~3s for sql.js to load from CDN before asserting on DOM. The monolithic v5 works with `file://`; the modular `index.html` needs `http://localhost`.

**No linter, no type checker, no test runner.** Verify changes by opening the page and checking console for errors.

## Dual-version workflow

There are two versions of the app that must stay in sync:
1. **`nutriia_prototipo_v5.html`** — monolithic, all JS/CSS inline. Works with `file://`. Use for quick testing and demos.
2. **`src/` + `index.html`** — modular, separated by concern. Needs the Node.js server.

When modifying logic, change both. The `core/` modules in `src/` are the canonical source — copy to the monolith after.

## Architecture rules

1. **Layer separation**: `data/` → `db/` → `core/` → `ui/`. Never import upward (ui can use core, core cannot use ui).
2. **`core/` functions must be pure** — no `document`, no `window` references except `window.NutriConfig` destructuring at top.
3. **Modules export via `window.<Namespace>`** (e.g. `window.NutriConfig`, `window.NutriDB`, `window.NutriAnalyzer`, `window.NutriRecipes`). No ES modules, no CommonJS.
4. **Script load order matters**: config → foods → regions → sqlite → analyzer → recipes → app. All scripts are at the end of `<body>`.
5. **`window.NutriConfig` is destructured at the top of core/db/ui modules.** An inline `<script>` in `index.html` pre-initializes these globals to `{}` to prevent TypeError if load order changes.

## Code style

- **No comments unless asked** — the codebase has block-level section comments (`/* === Section === */`) but no inline comments explaining logic.
- **No semicolons** except where ASI would fail (rare). Follow existing style.
- **Single quotes for strings**, double quotes only inside HTML template literals.
- **`const` by default**, `let` for mutable, no `var`.
- **Compact style**: short variable names in data (`e` for energy, `p` for protein, `ca` for calcium). These are domain abbreviations, not generic — keep them.
- **Template literals** for HTML generation: `` `<div class="metric">${val}</div>` ``
- **No TypeScript, no JSDoc**. Plain JS.
- **2-space indentation** in modular files. The monolithic v5 uses no indentation (compact single-line style).
- **Naming**: `camelCase` for functions and variables, `PascalCase` for window namespaces (`NutriDB`, `NutriConfig`), `UPPER_SNAKE` for constants (`NUT_KEYS`, `IDB_NAME`).

## UI patterns

- **Render functions** return HTML strings via template literals, assigned to `element.innerHTML`. No virtual DOM, no framework.
- **Event handlers** use inline `onclick="fn()"` in generated HTML. Functions must be global (window-scoped).
- **State** is module-level `let` variables in `ui/app.js` (`meals`, `recipes`, `customFoods`, `currentQuantities`, etc.). No store, no observable.
- **After state mutation**: call the matching `persist*()` async function, then re-render affected views.
- **Modal dialog**: `openNameDialog(title)` returns a Promise that resolves with the entered string or empty string on cancel. Never use `prompt()` or `alert()`.
- **Toast**: `toast(msg)` shows a non-blocking notification for 2.6s. Use for user feedback (save, error, info).

## Nutrient keys

All nutrient values use 3-letter abbreviations: `e` (kcal), `p` (protein), `c` (carbs), `f` (fiber), `ca` (calcium), `fe` (iron), `mg` (magnesium), `k` (potassium), `zn` (zinc), `na` (sodium), `leu`/`lys`/`thr`/`trp`/`val`/`ile`/`met`/`phe`/`hist` (amino acids), `lut` (lutein), `zea` (zeaxanthin), `vc` (vitamin C). All per 100g.

## SQLite schema

Schema lives in `assets/schema.sql` and is duplicated in `src/db/sqlite.js` (`createSchema()`). If you change one, change both. Tables: `ingredients`, `meals`, `recipes`, `meal_slots`, `meta`.

## Persistence pattern

- `db/sqlite.js` exposes async functions: `dbPersistRegion()`, `dbPersistSlots()`, `dbPersistFoods()`, `dbPersistMeals()`, `dbPersistRecipes()`, `dbLoadAll()`, `exportSQLite()`, `importSQLite()`.
- State lives in `ui/app.js` as module-level `let` variables (`meals`, `recipes`, `customFoods`, etc.). After mutating state, call the corresponding `persist*()` function.
- SQLite database is persisted as a `Uint8Array` blob in IndexedDB between sessions.

## Error handling

- `try/catch` around async DB operations and `fetch()` calls.
- User-facing errors via `toast(msg)` (non-blocking). Never `alert()` or `prompt()` — use the modal system (`openNameDialog(title)` returns a Promise).
- Console errors only for developer diagnostics (`console.error(e)`).

## Adding a new ingredient

1. Add to `src/data/foods.js` (global) or `src/data/regions.js` (regional) with all 22 nutrient keys.
2. If adding a new region, add to `regionalFoods` object and `countryToRegion` mapping.
3. The monolithic `nutriia_prototipo_v5.html` has its own copy of all data — keep in sync if modifying the monolith.

## Adding a new nutrient

1. Add key to `NUT_KEYS` in `src/data/config.js`.
2. Add to `NUT_TYPES` and `NUT_UNITS`.
3. Add to `FOOD_FIELDS` if it should be editable in custom ingredients.
4. Add column to `assets/schema.sql` AND `createSchema()` in `src/db/sqlite.js`.
5. Update all food entries in `foods.js` and `regions.js` with the new key (default 0).

## Recipe engine (`core/recipes.js`)

- `suggestRecipes(foods, dayT, slotIdx, goal)` returns `{ empty, reason }` or `{ empty: false, slotName, slotTarget, results[] }`.
- Generates all combinations of 2–4 ingredients (capped at 5000), scores them by: coverage of daily gaps (weighted by goal), satiety proxy, diversity, kcal penalty.
- Deduplicates by ingredient index set, returns top 4.
- `redactRecipe(items, sum, slotIdx, slotName, foods)` generates a recipe name + numbered steps by classifying ingredients into vegs/proteins/carbs/fats/spices via regex.
- When modifying scoring or redaction, update both `src/core/recipes.js` and the inline copy in `nutriia_prototipo_v5.html`.

## Limit nutrients

`LIMIT_NUTRIENTS` (currently `Set(["na"])`) are nutrients to *limit*, not *cover*. They use `statusLimit()` (over = bad) instead of `statusOf()` (under = bad). When adding a limit nutrient, update badge logic in `ui/app.js` `renderDay()` and `analyze()`.

## Per-meal goals

`slotFractions = [0.25, 0.40, 0.35]` (Desayuno/Almuerzo/Cena). `mealSlotTargets` is derived by multiplying `dailyTargets` by each fraction. When the active slot changes, `analyze()` recalculates the meal goal and badges. If adding a 4th slot (merienda), add a fraction or default to 0.15.

## Browser testing with automation skill

The browser-automation skill uses Playwright (patchright). Key gotchas:
- `page.evaluate(string)` runs in an **isolated context** — it cannot read `window.NutriConfig` or other globals set by the page's scripts. Use DOM queries (`document.querySelectorAll`, `document.getElementById`) instead.
- `page.evaluate(async () => { ... })` with a function also runs isolated. To read page state, query the DOM.
- Functions defined in `<script>` tags are NOT on `window` in the eval context. Trigger them via DOM clicks: `document.querySelector('button').click()`.
- `prompt()` and `alert()` block the page thread in headless mode. The app uses a custom modal (`openNameDialog`) and `toast()` to avoid this — never introduce `prompt()`/`alert()`.

## Ingredient search

`ui/app.js` has a search box with autocomplete:
- `onSearchInput(q)` filters `foods` by normalized name (accent-insensitive).
- If no local match, user can search **Open Food Facts** API (`searchOFF(query)`) — fetches from `world.openfoodfacts.org`, maps nutrients, adds as custom food.
- `addFromOFF(idx)` creates a custom food from OFF data and persists it.