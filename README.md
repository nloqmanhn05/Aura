<div align="center">

<img src="logo-lime.png" alt="Aura logo" width="110">

# Aura

### Find the budget rule that fits you, then plan, track and reach your goals.

![HTML](https://img.shields.io/badge/HTML5-C8FF00?style=for-the-badge&logo=html5&logoColor=0E0E0E)
![CSS](https://img.shields.io/badge/CSS3-15A5E8?style=for-the-badge&logo=css3&logoColor=0E0E0E)
![JavaScript](https://img.shields.io/badge/JavaScript-0E0E0E?style=for-the-badge&logo=javascript&logoColor=C8FF00)
![Dependencies](https://img.shields.io/badge/dependencies-none-2B2B2B?style=for-the-badge)
![Theme](https://img.shields.io/badge/theme-light%20%2B%20dark-15A5E8?style=for-the-badge)
![Data](https://img.shields.io/badge/data-stays%20on%20your%20device-C8FF00?style=for-the-badge&labelColor=0E0E0E)

**[Quick start](#quick-start)** &nbsp;|&nbsp;
**[How it works](#how-it-works)** &nbsp;|&nbsp;
**[Budget rules](#budget-rules)** &nbsp;|&nbsp;
**[Plan hub](#plan-hub)** &nbsp;|&nbsp;
**[Themes](#themes)** &nbsp;|&nbsp;
**[Customise](#customise)** &nbsp;|&nbsp;
**[Project structure](#project-structure)**

</div>

---

Answer 5 quick questions and Aura suggests a budget rule, then splits your monthly income in RM. From there you can add every income source, pin fixed costs, track what you spend, set savings goals and plan how to clear debt.

There is no build step, no backend and no account. It is plain HTML, CSS and JavaScript, and everything you enter is saved in your own browser.

## Quick start

Pick one way to run it.

| Option | Steps |
| --- | --- |
| **Open the file** | Double-click `index.html`. |
| **Serve the folder** | Run `npx serve .` in the project folder and open the address it prints. |
| **Python** | Run `python -m http.server 8000` and open `http://localhost:8000`. |

After an update, press `Ctrl + F5` once so the browser loads the new files.

[Back to top](#aura)

## How it works

```mermaid
flowchart LR
    A[Welcome] --> B[Quiz: 5 questions]
    B --> C[Result: recommended rule]
    A -. skip all .-> C
    C --> D[Calculator]
    D --> E[Plan hub]
    E --> F[Plan]
    E --> G[Track]
    E --> H[Goals]
    E --> I[Compare]
```

1. **Welcome.** Start the quiz, or continue where you left off if you have saved data.
2. **Quiz.** Five questions about your needs, emergency fund, high-interest debt, income stability and priorities. You can skip a question or skip all of them.
3. **Result.** Each answer adds points to one of two rules. The higher score is recommended with a short reason. You can pick either rule or retake the quiz.
4. **Calculator.** Enter your monthly income to see the amount for each category.
5. **Plan hub.** Open **Plan, track and set goals** for the full planner described below.

[Back to top](#aura)

## Budget rules

Five rules are built in. The quiz recommends between the first two. Pick any of them with the rule buttons in the plan hub.

| Rule | Best for | Split |
| --- | --- | --- |
| **50/30/20** | Balanced: room to save or clear debt | 50% needs, 30% wants, 20% savings and debt |
| **60/25/10/5** | Tight budget: high living costs | 60% needs, 25% wants, 10% savings, 5% investments |
| **70/20/10** | Very high living costs | 70% needs, 20% wants, 10% savings and debt |
| **80/20** | Pay yourself first | 80% spending, 20% savings |
| **Custom** | Your own numbers | Three sliders that always total 100% |

Example on RM3,000 with 50/30/20: RM1,500 needs, RM900 wants, RM600 savings or debt.

[Back to top](#aura)

## Plan hub

The plan hub has four tabs, shown as icons. Amounts update as you type, and money fields add thousands separators for you.

| Tab | What you can do |
| --- | --- |
| **Plan** | Add several income sources (monthly, every 2 weeks, weekly, or irregular averaged over your last months). View the split per month, per 2 weeks or per week. Pin fixed costs such as rent to a slice and see what is left. Build a custom split with sliders. |
| **Track** | Enter what you spent or saved this month for each slice. Progress bars show what is left, or by how much you are over. |
| **Goals** | Size an emergency fund for 3 or 6 months of needs. Add savings goals and see a finish date. Plan debt payoff with the avalanche (highest interest first) or snowball (smallest balance first) method, with total interest and payoff order. |
| **Compare** | Put any two rules side by side in RM and see the difference for each category. |

### Feature checklist

- [x] Five-question quiz with a recommended rule and a reason
- [x] Five budget rules, including a custom split
- [x] Several income sources, including irregular income averaged over past months
- [x] Pay cycle view: monthly, every 2 weeks, weekly
- [x] Fixed costs pinned to a slice
- [x] Actual vs planned tracking
- [x] Emergency fund target
- [x] Savings goals with finish dates
- [x] Debt payoff planner (avalanche and snowball)
- [x] Side-by-side rule comparison
- [x] Saved on your device, with a reset button
- [x] Light and dark themes
- [x] Responsive from 320 px phones to wide desktops

[Back to top](#aura)

## Themes

Aura starts in dark mode. The sun and moon icon in the top-right corner of every screen switches between light and dark.

| | Dark | Light |
| --- | --- | --- |
| **Main color** | Lime `#C8FF00` | Sky blue `#15A5E8` |
| **Background** | Near-black `#0E0E0E` | Pale blue `#F2F8FC` |
| **Text on buttons** | Black | Navy `#06283D` |
| **Logo** | Lime | Lime, on a navy tile |

Your choice is saved on this device and is kept when you use **Reset all data**.

[Back to top](#aura)

## Your data

- Everything is stored in your browser with `localStorage`. Nothing is sent anywhere.
- **Reset all data** (the bin icon in the plan hub) clears your answers, income, goals and debts.
- The theme is stored separately, so a reset does not change it.
- Clearing your browser data removes the saved plan.

[Back to top](#aura)

## Customise

Rules and questions live at the top of `script.js`.

| Name | What it controls |
| --- | --- |
| `RULES` | Each rule's name, summary and categories. A category is `[label, percent, description, colour token, icon, group]`. |
| `QUESTIONS` | Question text, hint, icon and options. An option is `[label, points for 50/30/20, points for 60/25/10/5]`. |

Pure calculations (income, splitting, goals, debt payoff) live in `logic.js`. Colors live as tokens at the top of `style.css`, and the light theme is the last section of that file.

[Back to top](#aura)

## Project structure

```
index.html      Page shell, fonts, theme setup, loads the scripts and styles
style.css       Design tokens, components, responsive layout, light theme
script.js       Rules, questions, scoring, screens and the plan hub
logic.js        Pure calculations: income, split, rebalance, goals, debt payoff
design.md       Design notes
logo-lime.png   App logo (lime vector mark)
```

## Built with

- Vanilla HTML, CSS and JavaScript
- [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans) and [Material Symbols Rounded](https://fonts.google.com/icons) from Google Fonts

## Disclaimer

Aura is a calculator for general guidance. It is not financial advice.
