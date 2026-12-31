<div align="center">

<img src="applogo.png" alt="Aura logo" width="110">

# Aura

### Pick a budget rule, split your monthly income, build custom rules and compare them side by side.

![HTML](https://img.shields.io/badge/HTML5-C8FF00?style=for-the-badge&logo=html5&logoColor=0E0E0E)
![CSS](https://img.shields.io/badge/CSS3-1447E6?style=for-the-badge&logo=css3&logoColor=FFFFFF)
![JavaScript](https://img.shields.io/badge/JavaScript-0E0E0E?style=for-the-badge&logo=javascript&logoColor=C8FF00)
![Dependencies](https://img.shields.io/badge/dependencies-none-2B2B2B?style=for-the-badge)
![Theme](https://img.shields.io/badge/theme-light%20%2B%20dark-1447E6?style=for-the-badge)
![Data](https://img.shields.io/badge/data-stays%20on%20your%20device-C8FF00?style=for-the-badge&labelColor=0E0E0E)

**[Quick start](#quick-start)** &nbsp;|&nbsp;
**[How it works](#how-it-works)** &nbsp;|&nbsp;
**[Pages & features](#pages--features)** &nbsp;|&nbsp;
**[Budget rules](#budget-rules)** &nbsp;|&nbsp;
**[Themes](#themes)** &nbsp;|&nbsp;
**[Project structure](#project-structure)**

</div>

---

Aura is a zero-dependency personal budget rule calculator and split planner in RM. There is no build step, no backend and no account. Open `index.html` directly or serve the folder, and your income, custom rules and theme stay saved in your own browser.

## Quick start

| Option | Steps |
| --- | --- |
| **Open directly** | Double-click `index.html` (works over `file://` with classic `<script defer>` tags). |
| **Serve with Node** | Run `npx serve .` in the project folder and open the printed URL. |
| **Serve with Python** | Run `python -m http.server 8000` and open `http://localhost:8000`. |

> **Tip:** After updating files, press `Ctrl + F5` once so the browser fetches the latest assets.

[Back to top](#aura)

## How it works

```mermaid
flowchart LR
    W[Welcome] --> R[Choose a rule]
    W -. continue .-> C
    R -->|Confirm 50/30/20 or 60/25/10/5| C[Calculator]
    R -->|Build my own split| Z[3-step Custom Wizard]
    Z -->|Save| C
    C <-->|Sidebar| P[Plan]
    C <-->|Sidebar| M[Compare rules]
    P <-->|Sidebar| M
    P -->|"+ button / Edit"| Z
```

[Back to top](#aura)

## Pages & features

<details open>
<summary><strong>1. Welcome & Rule Selection</strong> — Pick a built-in rule or build your own</summary>

- **Welcome (`pages/welcome/`)**: Start fresh or **Continue where you left off** if saved data exists in `localStorage`.
- **Choose a rule (`pages/result/`)**: Compare **50/30/20** and **60/25/10/5** side by side with segmented bars and category chips, or click **Build my own split** to launch the wizard.

</details>

<details>
<summary><strong>2. Calculator</strong> — Unified split pane with live pie chart</summary>

- **Left pane**: Shows the active rule's category breakdown list (`%` upfront, updating to `RM` amounts when calculated), **Monthly income** input (`RM`), and **Calculate** button (`Enter` supported).
- **Right pane**: Displays the formula heading and an interactive SVG pie chart (`donutHTML`) with hover tooltips showing each slice's color swatch, category name, RM amount and percentage.

</details>

<details>
<summary><strong>3. Plan</strong> — Horizontally scrollable rule picker + multiple custom splits</summary>

- Switch between **50/30/20**, **60/25/10/5** and any custom rules you created in a horizontally scrollable pill bar.
- Always-visible circular **`+`** button lets you add new custom splits anytime.
- Custom rules display **Edit** (reopens the wizard) and **Delete** (opens a red-accented `AlertDialog` confirmation) actions.

</details>

<details>
<summary><strong>4. Custom Split Wizard</strong> — Guided 3-step builder with AlertDialog confirmation</summary>

1. **Step 1 — Categories**: Keep the 3 core slices (*Needs*, *Wants*, *Savings and debt*) and add up to 6 custom categories manually or via quick-add chips (*Insurance*, *Family support*, *Transport*, *Charity*).
2. **Step 2 — Percentages**: Type whole numbers `0–100` with a live **`X% left` / `Total 100%` / `X% over`** counter, live segmented bar, and a **Fill the rest** button.
3. **Step 3 — Review & Save**: Preview the pie chart and breakdown rows, step backward with **Back** (or **Cancel**), and confirm saving via a shadcn/ui-style `AlertDialog`.

</details>

<details>
<summary><strong>5. Compare Rules</strong> — Searchable Combobox + side-by-side table</summary>

- Pick any two rules (including saved custom rules) using searchable **Combobox** inputs with keyboard navigation (`ArrowUp`, `ArrowDown`, `Enter`, `Escape`) and `"No items found."` filtering.
- View segmented bars and a category-by-category difference table in `RM` (or `%` when no income is set).

</details>

<details>
<summary><strong>6. Sidebar Rail</strong> — Persistent navigation & theme switcher</summary>

- Shown on **Choose a rule**, **Calculator**, **Plan**, **Compare rules** and **Custom Wizard** (hidden on Welcome).
- Desktop (`>= 960px`): Sticky collapsible rail (`232px` ↔ `68px`). Mobile (`< 960px`): Off-canvas slide-over drawer.
- Includes **Calculator**, **Plan**, **Compare rules**, and the **Light / Dark mode** toggle.

</details>

### Feature checklist

- [x] Built-in **50/30/20** and **60/25/10/5** budget rules
- [x] Multiple custom splits named automatically in formula format (e.g. `50/20/10/20`)
- [x] Guided 3-step Custom Split Wizard with **Fill the rest** and `AlertDialog` save/delete confirmation
- [x] Unified Calculator split pane with interactive SVG pie chart & hover tooltips
- [x] Horizontally scrollable rule picker with persistent circular `+` button
- [x] Side-by-side rule comparison with searchable Comboboxes
- [x] Collapsible desktop sidebar + mobile off-canvas drawer
- [x] Light (white & black) and Dark (near-black & lime) themes with blue chart palette
- [x] Local-only persistence in `localStorage` (`aura.v1` and `aura.theme`)

[Back to top](#aura)

## Budget rules

| Rule | Best for | Split |
| --- | --- | --- |
| **50/30/20** | Balanced room to save or clear debt | 50% needs, 30% wants, 20% savings and debt |
| **60/25/10/5** | Tight budget with higher living costs | 60% needs, 25% wants, 10% savings, 5% investments |
| **Custom (`C1`, `C2`, …)** | Your own formula | 3 core slices + up to 6 custom categories, totalling 100% |

[Back to top](#aura)

## Themes

Toggle between **Dark** (default) and **Light** from the bottom of the sidebar. Your choice is saved under `aura.theme`.

| Token | Dark mode | Light mode |
| --- | --- | --- |
| **Background** | `#0E0E0E` | `#FFFFFF` |
| **Card surface** | `#161616` | `#FFFFFF` |
| **Primary button** | Lime `#C8FF00` (dark text) | Black `#09090B` (white text) |
| **Chart palette** | Bright blue ramp (`#1447E6` lead) | Bright blue ramp (`#1447E6` lead) |
| **Logo** | Lime (`applogo.png`) | Solid black (`brightness(0)`) |

[Back to top](#aura)

## Project structure

Each screen has its own folder (`<page>.js` + `<page>.css`) alongside shared core files:

```text
Aura/
├── index.html                  App shell, theme pre-init, ordered CSS links & defer scripts
├── logic.js                    Pure split & currency calculation helpers
├── applogo.png                 App logo
├── shared/
│   ├── tokens.css              Design tokens, desktop scale, reset & typography
│   ├── components.css          Buttons, inputs, cards, pie chart, combobox, alert-dialog, motion
│   ├── sidebar.css             Shell grid, sticky rail & mobile drawer
│   ├── theme-light.css         Light mode overrides (loaded last)
│   ├── state.js                Rules, state, localStorage persistence & custom rule builder
│   ├── ui.js                   HTML/icon helpers, donutHTML, comboboxHTML & showAlertDialog
│   ├── sidebar.js              Sidebar renderer, collapse toggle & theme switch
│   └── app.js                  Hub wrapper, screen router & boot
└── pages/
    ├── welcome/                welcome.js + welcome.css
    ├── result/                 result.js + result.css
    ├── calculator/             calculator.js + calculator.css
    ├── plan/                   plan.js + plan.css
    ├── compare/                compare.js + compare.css
    └── wizard/                 wizard.js + wizard.css
```

## Built with

- Vanilla HTML, CSS and JavaScript
- [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) and [Material Symbols Rounded](https://fonts.google.com/icons) from Google Fonts

## Disclaimer

Aura is a calculator for general guidance. It is not financial advice.
