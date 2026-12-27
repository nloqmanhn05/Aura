/* ==========================================================================
   Budget Rule Finder - Application Logic
   Pure calculations live in logic.js (global: Logic).
   ========================================================================== */

const L = Logic;

// --------------------------------------------------------------------------
// 1. Configuration & Data
// --------------------------------------------------------------------------

// parts: [label, percent, description, colour token, icon, group]
const RULES = {
  A: {
    key: "A",
    name: "50/30/20",
    tag: "Balanced",
    sum: "Splits your after-tax income: 50% needs (rent, bills), 30% wants (dining, hobbies), 20% savings or debt.",
    info: "50/30/20 splits your after-tax income: 50% needs (rent, bills), 30% wants (dining, hobbies), 20% savings or debt. Example on RM3,000: RM1,500 needs, RM900 wants, RM600 savings or debt.",
    parts: [
      ["Needs", 50, "Rent, food, transport, bills, minimum debt payments", "--c1", "home", "needs"],
      ["Wants", 30, "Dining out, subscriptions, shopping, hobbies", "--c2", "shopping_bag", "wants"],
      ["Savings and debt", 20, "Emergency fund, investments, extra debt payments", "--c3", "savings", "save"]
    ]
  },
  B: {
    key: "B",
    name: "60/25/10/5",
    tag: "Tight budget",
    sum: "More room for living costs, 10% to save, and 5% to invest.",
    info: "60/25/10/5 splits your after-tax income: 60% needs, 25% wants, 10% savings, 5% giving or buffer. Example on RM3,000: RM1,800 needs, RM750 wants, RM300 savings, RM150 buffer.",
    parts: [
      ["Needs", 60, "Rent/room + bills, groceries + transport, medical card + PTPTN (student loan), family commitments", "--c1", "home", "needs"],
      ["Wants", 25, "Eating out, matcha, shopping, hobbies, movies, theme parks", "--c2", "shopping_bag", "wants"],
      ["Savings", 10, "Emergency fund, house deposit, travel fund", "--c3", "savings", "save"],
      ["Investments", 5, "Long-term goals", "--c4", "trending_up", "invest"]
    ]
  },
  D: {
    key: "D",
    name: "70/20/10",
    tag: "High living costs",
    sum: "70% needs, 20% wants, 10% savings or debt.",
    info: "70/20/10 splits your after-tax income: 70% needs, 20% wants, 10% savings or debt. Example on RM3,000: RM2,100 needs, RM600 wants, RM300 savings or debt.",
    parts: [
      ["Needs", 70, "Rent, food, transport, bills, minimum debt payments", "--c1", "home", "needs"],
      ["Wants", 20, "Dining out, subscriptions, shopping, hobbies", "--c2", "shopping_bag", "wants"],
      ["Savings and debt", 10, "Emergency fund, investments, extra debt payments", "--c3", "savings", "save"]
    ]
  },
  E: {
    key: "E",
    name: "80/20",
    tag: "Pay yourself first",
    sum: "Move 20% to savings on payday and spend the other 80% freely.",
    info: "80/20 splits your after-tax income: 20% goes to savings on payday and you spend the other 80%. Example on RM3,000: RM2,400 spending, RM600 savings.",
    parts: [
      ["Spending", 80, "Everything you spend each month, needs and wants together", "--c1", "payments", "spend"],
      ["Savings", 20, "Move this out on payday: savings, investments, extra debt payments", "--c3", "savings", "save"]
    ]
  },
  C: {
    key: "C",
    name: "Custom",
    tag: "Your own split",
    sum: "Your own percentages for needs, wants and savings.",
    info: "Your own split of needs, wants and savings. Set the percentages in the Plan hub.",
    parts: [
      ["Needs", 50, "Rent, food, transport, bills, minimum debt payments", "--c1", "home", "needs"],
      ["Wants", 30, "Dining out, subscriptions, shopping, hobbies", "--c2", "shopping_bag", "wants"],
      ["Savings and debt", 20, "Emergency fund, investments, extra debt payments", "--c3", "savings", "save"]
    ]
  }
};

const RULE_ORDER = ["A", "B", "D", "E", "C"];
const GROUP_ORDER = ["needs", "wants", "spend", "save", "invest"];
const GROUP_LABEL = {
  needs: "Needs",
  wants: "Wants",
  spend: "Needs and wants",
  save: "Savings and debt",
  invest: "Investments"
};
// Groups a fixed cost can be pinned to
const PIN_GROUPS = { needs: "Needs", wants: "Wants", save: "Savings and debt" };
// [key, label (screen readers + tooltip), icon]
const TABS = [
  ["plan", "Plan", "pie_chart"],
  ["track", "Track spending", "receipt_long"],
  ["goals", "Goals", "flag"],
  ["compare", "Compare rules", "compare_arrows"]
];

const QUESTIONS = [
  {
    q: "How much of your income goes to needs each month?",
    h: "Rent, food, transport, bills.",
    ic: "home",
    o: [
      ["Under 50%", 2, 0],
      ["About 50% to 60%", 1, 1],
      ["Over 60%", 0, 2]
    ]
  },
  {
    q: "Do you have an emergency fund?",
    h: "Money set aside for surprises.",
    ic: "shield",
    o: [
      ["Yes, 3 months or more", 1, 0],
      ["Yes, but less than 3 months", 0, 0],
      ["Not yet", 0, 1]
    ]
  },
  {
    q: "Do you have debt with high interest?",
    h: "Credit cards, BNPL, personal loans.",
    ic: "credit_card",
    o: [
      ["Yes, a lot", 2, 0],
      ["A little", 1, 0],
      ["No debt", 0, 1]
    ]
  },
  {
    q: "How steady is your income?",
    h: "Think about the last 6 months.",
    ic: "calendar_month",
    o: [
      ["Same amount every month", 1, 0],
      ["It changes month to month", 0, 1]
    ]
  },
  {
    q: "What matters most right now?",
    h: "Pick the closest one.",
    ic: "flag",
    o: [
      ["Save faster or clear debt", 2, 0],
      ["Cover living costs comfortably", 0, 2],
      ["A bit of both", 1, 1]
    ]
  }
];

// --------------------------------------------------------------------------
// 2. Application State & Persistence (localStorage, this device only)
// --------------------------------------------------------------------------

const STORE_KEY = "aura.v1";
const MAX_ITEMS = 12;
const DEFAULT_CUSTOM = [50, 30, 20];
const has = (obj, key) => Object.hasOwn(obj, key);

/** Plan data that "Reset all data" clears. */
function freshPlan() {
  return {
    sel: "A",
    tab: "plan",
    cycle: "monthly",
    incomes: [{ name: "Salary", raw: "", freq: "monthly" }],
    fixed: [],
    spent: {},
    efMonths: 3,
    efSaved: "",
    goals: [],
    debts: [],
    debtStrategy: "avalanche",
    debtBudgetRaw: "",
    custom: DEFAULT_CUSTOM.slice(),
    cmp: ["A", "B"]
  };
}

const state = Object.assign(
  {
    screen: "welcome", // "welcome" | "quiz" | "result" | "calc"
    i: 0,              // Current question index
    ans: [],           // User answers per question index
    skipped: false,
    income: 3000,      // Monthly income used by the original calculator screen
    resume: null       // Screen to continue from, if saved data exists
  },
  freshPlan()
);

const PERSIST = [
  "screen", "i", "ans", "skipped", "sel", "tab", "cycle", "incomes", "fixed",
  "spent", "efMonths", "efSaved", "goals", "debts", "debtStrategy",
  "debtBudgetRaw", "custom", "cmp"
];

function applyCustom() {
  RULES.C.parts.forEach((part, k) => { part[1] = state.custom[k]; });
}

function save() {
  try {
    const out = {};
    PERSIST.forEach(k => { out[k] = state[k]; });
    // The welcome screen is never a resume point: keep the last real screen
    out.screen = state.screen === "welcome" ? state.resume : state.screen;
    localStorage.setItem(STORE_KEY, JSON.stringify(out));
  } catch (_) { /* storage blocked or full: the app still works */ }
}

/** Read saved data, validating every field before it touches state. */
function loadSaved() {
  let d;
  try { d = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (_) { return; }
  if (!d || typeof d !== "object") return;

  const str = (v, max = 80) => (typeof v === "string" ? v.slice(0, max) : "");
  const list = (v, fn) => (Array.isArray(v) ? v.slice(0, MAX_ITEMS).map(x => fn(x || {})) : []);

  if (has(RULES, d.sel)) state.sel = d.sel;
  if (TABS.some(t => t[0] === d.tab)) state.tab = d.tab;
  if (has(L.CYCLES, d.cycle)) state.cycle = d.cycle;
  if (d.efMonths === 6) state.efMonths = 6;
  state.efSaved = str(d.efSaved, 20);
  state.debtBudgetRaw = str(d.debtBudgetRaw, 20);
  if (d.debtStrategy === "snowball") state.debtStrategy = "snowball";

  if (Array.isArray(d.ans)) {
    state.ans = d.ans.slice(0, QUESTIONS.length).map((v, q) =>
      Number.isInteger(v) && v >= 0 && v < QUESTIONS[q].o.length ? v : undefined
    );
  }
  if (Number.isInteger(d.i) && d.i >= 0 && d.i < QUESTIONS.length) state.i = d.i;
  state.skipped = d.skipped === true;

  const incomes = list(d.incomes, x => ({
    name: str(x.name, 30),
    raw: str(x.raw, 60),
    freq: has(L.FREQS, x.freq) ? x.freq : "monthly"
  }));
  if (Array.isArray(d.incomes)) state.incomes = incomes;

  state.fixed = list(d.fixed, x => ({
    name: str(x.name, 30),
    raw: str(x.raw, 20),
    group: has(PIN_GROUPS, x.group) ? x.group : "needs"
  }));
  state.goals = list(d.goals, x => ({
    name: str(x.name, 30),
    targetRaw: str(x.targetRaw, 20),
    savedRaw: str(x.savedRaw, 20),
    monthlyRaw: str(x.monthlyRaw, 20)
  }));
  state.debts = list(d.debts, x => ({
    name: str(x.name, 30),
    balRaw: str(x.balRaw, 20),
    aprRaw: str(x.aprRaw, 10),
    minRaw: str(x.minRaw, 20)
  }));

  if (d.spent && typeof d.spent === "object") {
    GROUP_ORDER.forEach(g => {
      if (typeof d.spent[g] === "string") state.spent[g] = d.spent[g].slice(0, 20);
    });
  }

  if (
    Array.isArray(d.custom) && d.custom.length === 3 &&
    d.custom.every(n => Number.isInteger(n) && n >= 0 && n <= 100) &&
    d.custom.reduce((s, n) => s + n, 0) === 100
  ) {
    state.custom = d.custom.slice();
  }
  if (Array.isArray(d.cmp) && d.cmp.length === 2 && d.cmp.every(k => has(RULES, k))) {
    state.cmp = d.cmp.slice();
  }
  if (["quiz", "result", "calc", "hub"].includes(d.screen)) state.resume = d.screen;
}

const app = document.getElementById("app");
let lastScreenKey = "";

// --------------------------------------------------------------------------
// 3. Helper Functions
// --------------------------------------------------------------------------

/** Escape user-typed text before it is placed into innerHTML. */
const esc = s => String(s).replace(/[&<>"']/g, c => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
));

/** Material Symbols icon helper (rendered as icon font ligature) */
const icon = name => `<span class="ic" aria-hidden="true">${name}</span>`;

/** Empty / prompt state for detail box */
const emptyState = msg => `<div class="empty"><p>${msg}</p></div>`;

// Theme (light / dark). Stored separately from plan data so "Reset all data" keeps it.
const THEME_KEY = "aura.theme";
const THEME_COLOR = { light: "#F2F8FC", dark: "#0E0E0E" };

const getTheme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

function setTheme(t) {
  const theme = t === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch (_) { /* storage blocked */ }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
}

const themeIcon = () => (getTheme() === "light" ? "dark_mode" : "light_mode");
const themeLabel = () => (getTheme() === "light" ? "Switch to dark mode" : "Switch to light mode");

/** Icon-only theme switch, placed in the top-right of every screen. */
const themeButton = () =>
  `<button type="button" class="icon-btn theme-btn" data-act="theme" aria-label="${themeLabel()}" title="${themeLabel()}">${icon(themeIcon())}</button>`;

/** Format a number as Malaysian Ringgit (RM) */
function formatCurrency(n) {
  return "RM" + Number(n).toLocaleString("en-MY", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
}
const fmt = formatCurrency;

/** Calculate total score weighting for Rule A vs Rule B */
function calculateScore() {
  let scoreA = 0;
  let scoreB = 0;

  state.ans.forEach((selectedOptionIndex, questionIndex) => {
    if (selectedOptionIndex !== undefined) {
      const option = QUESTIONS[questionIndex]?.o[selectedOptionIndex];
      if (option) {
        scoreA += option[1];
        scoreB += option[2];
      }
    }
  });

  return { a: scoreA, b: scoreB };
}

/** Recommend a rule based on total scores */
function getRecommendation() {
  const scores = calculateScore();
  return scores.b > scores.a ? "B" : "A";
}

/** Skip quiz questions directly to rule selection */
function skipQuiz() {
  state.skipped = true;
  state.sel = "A";
  state.screen = "result";
  render();
}

/** Generate rationale text explaining the recommendation */
function getExplanation() {
  if (state.skipped) {
    return "Questions skipped. Pick a rule below to calculate your income split.";
  }
  const rec = getRecommendation();
  const needsAnswer = state.ans[0];
  const debtAnswer = state.ans[2];
  const explanation = [];

  if (rec === "B") {
    explanation.push(
      needsAnswer === 2
        ? "Your needs take more than 60% of income"
        : "Living costs take a big share of your income"
    );
    explanation.push("so a smaller savings slice is more realistic.");
  } else {
    explanation.push(
      debtAnswer <= 1
        ? "You have debt to clear and room to save,"
        : "Your needs leave room to save,"
    );
    explanation.push("so a bigger 20% savings and debt slice fits.");
  }

  return explanation.join(" ");
}

// --------------------------------------------------------------------------
// 4. Screen Renderers: Welcome, Quiz, Result
// --------------------------------------------------------------------------

/** Screen 1: Welcome Screen */
function renderWelcomeScreen() {
  const canResume = Boolean(state.resume);
  app.innerHTML = `
    <div class="welcome">
      <div class="top welcome-top">${themeButton()}</div>
      <div class="hero">
        <img src="logo-lime.png?v=2" alt="Budget Rule Finder" class="logo">
        <h1>Find the budget rule that fits you</h1>
        <p>Answer 5 quick questions. We’ll suggest a rule and show how to split your income.</p>
        <ul class="steps">
          <li>${icon("quiz")}<span>5 quick questions</span></li>
          <li>${icon("recommend")}<span>Get a rule that fits you</span></li>
          <li>${icon("pie_chart")}<span>Plan, track and set goals</span></li>
        </ul>
      </div>
      <div class="welcome-actions">
        ${canResume ? `<button class="btn" id="cont">Continue where you left off</button>` : ""}
        <button class="btn${canResume ? " ghost" : ""}" id="go">${canResume ? "Retake the quiz" : "Start"}</button>
        <div class="note">This app is a calculator. Your answers stay on your device.</div>
      </div>
    </div>
  `;

  document.getElementById("go").onclick = () => {
    state.screen = "quiz";
    state.i = 0;
    state.ans = [];
    state.skipped = false;
    render();
  };

  const cont = document.getElementById("cont");
  if (cont) {
    cont.onclick = () => {
      state.screen = state.resume;
      render();
    };
  }
}

/** Screen 2: Quiz Screen */
function renderQuizScreen() {
  const question = QUESTIONS[state.i];
  const currentSelection = state.ans[state.i];
  const isLastQuestion = state.i === QUESTIONS.length - 1;

  const segments = QUESTIONS.map((_, idx) =>
    `<i class="${idx < state.i ? "on" : idx === state.i ? "on now" : ""}"></i>`
  ).join("");

  let html = `
    <div class="quiz-wrap">
      <div class="top">
        <button class="back" id="bk" aria-label="Back">${icon("arrow_back")}</button>
        <div class="bar" aria-hidden="true">${segments}</div>
        <div class="count">${state.i + 1}/${QUESTIONS.length}</div>
        ${themeButton()}
      </div>
      <div class="split split-quiz">
        <section class="intro">
          <div class="q-ic">${icon(question.ic)}</div>
          <h2>${question.q}</h2>
          <p>${question.h}</p>
        </section>
        <section class="panel">
        <div class="opts" role="radiogroup">
  `;

  question.o.forEach((opt, idx) => {
    const isChecked = currentSelection === idx;
    html += `
      <button 
        class="opt${isChecked ? " on" : ""}" 
        role="radio" 
        aria-checked="${isChecked}" 
        data-k="${idx}"
      >
        <span>${opt[0]}</span>
        <span class="tick ic" aria-hidden="true">${isChecked ? "check" : ""}</span>
      </button>
    `;
  });

  html += `
        </div>
        <div class="spacer"></div>
        <div class="result-actions">
          <button class="btn" id="nx"${currentSelection === undefined ? " disabled" : ""}>
            ${isLastQuestion ? "See my result" : "Next"}
          </button>
          <div class="skip-row">
            <button class="btn ghost" id="sk-all">Skip all</button>
            <button class="btn ghost" id="sk-one">Skip this question</button>
          </div>
        </div>
        </section>
      </div>
    </div>
  `;

  app.innerHTML = html;

  // Navigation handlers
  document.getElementById("sk-one").onclick = () => {
    if (isLastQuestion) {
      state.sel = getRecommendation();
      state.screen = "result";
    } else {
      state.i++;
    }
    render();
  };
  document.getElementById("sk-all").onclick = skipQuiz;
  document.getElementById("bk").onclick = () => {
    if (state.i === 0) {
      state.screen = "welcome";
    } else {
      state.i--;
    }
    render();
  };

  // Option selection handlers
  app.querySelectorAll(".opt").forEach(btn => {
    btn.onclick = () => {
      state.ans[state.i] = Number(btn.dataset.k);
      app.querySelectorAll(".opt").forEach(opt => {
        const selected = opt === btn;
        opt.classList.toggle("on", selected);
        opt.setAttribute("aria-checked", selected.toString());
        const tick = opt.querySelector(".tick");
        if (tick) tick.textContent = selected ? "check" : "";
      });
      document.getElementById("nx").disabled = false;
      save();
    };
  });

  // Next / Submit handler
  document.getElementById("nx").onclick = () => {
    if (isLastQuestion) {
      state.sel = getRecommendation();
      state.screen = "result";
    } else {
      state.i++;
    }
    render();
  };
}

/** Screen 3: Result & Rule Recommendation Screen */
function renderResultScreen() {
  const recommendedKey = getRecommendation();
  const alternateKey = recommendedKey === "A" ? "B" : "A";

  let html = `
    <div class="result-wrap">
      <div class="top">
        <button class="back" id="bk" aria-label="Back">${icon("arrow_back")}</button>
        <h2>Your result</h2>
        ${themeButton()}
      </div>
      <div class="why">${icon("lightbulb")}<span>${getExplanation()}</span></div>
      <section class="panel">
  `;

  const ruleKeys = state.skipped ? ["A", "B"] : [alternateKey, recommendedKey];

  ruleKeys.forEach(key => {
    const rule = RULES[key];
    const isSelected = state.sel === key;
    const isRecommended = !state.skipped && key === recommendedKey;

    html += `
      <button class="rule${isSelected ? " on" : ""}" data-k="${key}">
        ${isRecommended ? `<span class="badge">Recommended for you</span>` : ""}
        <h3>${rule.name}</h3>
        <p>${rule.sum}</p>
        <div class="seg" aria-hidden="true">
          ${rule.parts.map(p => `<i style="width:${p[1]}%;background:var(${p[3]})"></i>`).join("")}
        </div>
        <div class="chips">
          ${rule.parts.map(p => `<span><i class="dot" style="background:var(${p[3]})"></i>${p[1]}% ${p[0].toLowerCase()}</span>`).join("")}
        </div>
      </button>
    `;
  });

  html += `
    <div class="spacer"></div>
    <div class="result-actions">
      <button class="btn" id="cf">Confirm ${RULES[state.sel].name}</button>
      <button class="btn ghost" id="re">Retake questions</button>
    </div>
    </section>
    </div>
  `;

  app.innerHTML = html;

  // Back to quiz or welcome if skipped
  document.getElementById("bk").onclick = () => {
    if (state.skipped) {
      state.screen = "welcome";
    } else {
      state.screen = "quiz";
      state.i = QUESTIONS.length - 1;
    }
    render();
  };

  // Retake questions
  document.getElementById("re").onclick = () => {
    state.screen = "quiz";
    state.skipped = false;
    state.ans = [];
    state.i = 0;
    render();
  };

  // Rule selection toggle
  app.querySelectorAll(".rule").forEach(ruleCard => {
    ruleCard.onclick = () => {
      state.sel = ruleCard.dataset.k;
      app.querySelectorAll(".rule").forEach(card => {
        card.classList.toggle("on", card === ruleCard);
      });
      document.getElementById("cf").innerHTML = `Confirm ${RULES[state.sel].name} ${icon("arrow_forward")}`;
      save();
    };
  });

  // Confirm selection to the calculator
  document.getElementById("cf").onclick = () => {
    state.screen = "calc";
    render();
  };
}

/** Screen 4: Income Calculator Screen (original) */
function renderCalcScreen() {
  const currentRule = RULES[state.sel];

  app.innerHTML = `
    <div class="split split-calc">
    <section class="intro">
      <div class="top">
        <button class="back" id="bk" aria-label="Back">${icon("arrow_back")}</button>
        <h2>Calculator</h2>
        ${themeButton()}
      </div>
      <p>${currentRule.info}</p>
      <label class="in">
        <span>Monthly income</span>
        <div class="amt">
          <b>RM</b>
          <input id="inc" type="number" inputmode="decimal" min="0" placeholder="e.g. 3000" aria-label="Monthly income in RM">
        </div>
      </label>
      <button class="btn" id="cl">Calculate</button>
    </section>
    <section class="panel">
      <div class="detail" id="det">${emptyState("Your split will appear here.")}</div>
      <div class="spacer"></div>
      <button class="btn" id="hubgo">Plan, track and set goals</button>
      <button class="btn ghost" id="ch">Change rule</button>
      <div class="note">A guide, not financial advice.</div>
    </section>
    </div>
  `;

  // Navigation handlers
  document.getElementById("bk").onclick = () => {
    state.screen = "result";
    render();
  };

  document.getElementById("ch").onclick = () => {
    state.screen = "result";
    render();
  };

  // Open the plan hub (income sources, tracking, goals, compare)
  document.getElementById("hubgo").onclick = () => {
    state.screen = "hub";
    render();
  };

  const incomeInput = document.getElementById("inc");
  const detailBox = document.getElementById("det");

  // Reset detail only when input is cleared
  incomeInput.oninput = () => {
    if (!incomeInput.value) {
      detailBox.innerHTML = emptyState("Your split will appear here.");
    }
  };

  // Press Enter to calculate
  incomeInput.onkeydown = e => {
    if (e.key === "Enter") {
      document.getElementById("cl").click();
    }
  };

  // Calculate action
  document.getElementById("cl").onclick = () => {
    const value = parseFloat(incomeInput.value);
    if (!(value > 0)) {
      detailBox.innerHTML = emptyState("Enter your monthly income to calculate.");
      incomeInput.focus();
      return;
    }

    state.income = value;
    renderDetailBreakdown();
    detailBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
}

/** Sub-view: Display budget breakdown rows (original) */
function renderDetailBreakdown() {
  const currentRule = RULES[state.sel];
  const detailBox = document.getElementById("det");
  const existingRows = detailBox.querySelectorAll(".row");

  // Only rebuild DOM if rule changed or empty; otherwise keep .n strictly fixed
  if (existingRows.length !== currentRule.parts.length) {
    let html = `
      <div class="detail-head">
        <h2>${currentRule.name} on ${formatCurrency(state.income)}</h2>
        <div class="seg" aria-hidden="true">
          ${currentRule.parts.map(p => `<i style="width:${p[1]}%;background:var(${p[3]})"></i>`).join("")}
        </div>
      </div>
      <div class="breakdown-grid">
    `;
    currentRule.parts.forEach(part => {
      html += `
        <div class="row">
          <span class="tile" style="--tile:var(${part[3]})">${icon(part[4])}</span>
          <div class="n">
            <b>${part[0]}</b>
            <span>${part[2]}</span>
          </div>
          <div class="v">
            <b>${formatCurrency((state.income * part[1]) / 100)}</b>
            <span>${part[1]}%</span>
          </div>
        </div>
      `;
    });
    html += `</div>`;
    detailBox.innerHTML = html;
    detailBox.classList.remove("reveal");
    void detailBox.offsetWidth;
    detailBox.classList.add("reveal");
  } else {
    const heading = detailBox.querySelector("h2");
    if (heading) heading.textContent = `${currentRule.name} on ${formatCurrency(state.income)}`;

    const valueElements = detailBox.querySelectorAll(".v b");
    valueElements.forEach((el, index) => {
      el.textContent = formatCurrency((state.income * currentRule.parts[index][1]) / 100);
    });
  }
}

// --------------------------------------------------------------------------
// 5. Plan Hub: shared calculations
// --------------------------------------------------------------------------

const monthlyIncome = () => L.totalMonthly(state.incomes);

/** Index of the rule part that holds a group (needs/wants fold into "spend", invest into "save"). */
function partIndex(rule, group) {
  let idx = rule.parts.findIndex(p => p[5] === group);
  if (idx >= 0) return idx;
  const fallback = group === "needs" || group === "wants" ? "spend" : group === "invest" ? "save" : null;
  return fallback ? rule.parts.findIndex(p => p[5] === fallback) : -1;
}

/** Split of the monthly income across the selected rule. */
function monthlyPlan(rule = RULES[state.sel]) {
  const monthly = monthlyIncome();
  const amounts = L.splitAmounts(monthly, rule.parts.map(p => p[1]));
  return { rule, monthly, amounts };
}

/** Split shown on the Plan tab, per chosen pay cycle, with fixed costs pinned. */
function currentPlan() {
  const rule = RULES[state.sel];
  const monthly = monthlyIncome();
  const perMonth = L.CYCLES[state.cycle].perMonth;
  const total = L.round2(monthly / perMonth);
  const amounts = L.splitAmounts(total, rule.parts.map(p => p[1]));
  const fixed = rule.parts.map(() => 0);
  state.fixed.forEach(f => {
    const k = partIndex(rule, f.group);
    if (k >= 0) fixed[k] += L.parseMoney(f.raw) / perMonth;
  });
  return { rule, monthly, total, amounts, fixed: fixed.map(L.round2) };
}

function saveSlice() {
  const { rule, amounts } = monthlyPlan();
  const k = partIndex(rule, "save");
  return k >= 0 ? amounts[k] : 0;
}

function dateAfter(months) {
  if (months > 1200) return "more than 100 years";
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  return d.toLocaleDateString("en-MY", { month: "short", year: "numeric" });
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function reachText(months) {
  if (months === 0) return "Reached";
  if (!Number.isFinite(months)) return "Set a monthly amount to see a date";
  return `${plural(months, "month")}, by ${dateAfter(months)}`;
}

const meter = (pct, label, over = false) =>
  `<div class="meter${over ? " over" : ""}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(label)}"><i style="width:${pct}%"></i></div>`;

// --------------------------------------------------------------------------
// 6. Plan Hub: form building blocks
// --------------------------------------------------------------------------

function numBox(path, value, placeholder, o = {}) {
  const { money = true, lead = "", trail = "", mode = "decimal" } = o;
  return `<div class="amt sm">${lead ? `<b>${lead}</b>` : ""}<input type="text" inputmode="${mode}" autocomplete="off" ${money ? "data-money" : ""} data-path="${path}" value="${esc(value)}" placeholder="${esc(placeholder)}">${trail ? `<b>${trail}</b>` : ""}</div>`;
}

const nameInput = (path, value, label) =>
  `<input class="fld" type="text" maxlength="30" data-path="${path}" value="${esc(value)}" placeholder="Name" aria-label="${esc(label)}">`;

const optionsHTML = (map, current) =>
  Object.entries(map).map(([k, v]) => `<option value="${k}"${k === current ? " selected" : ""}>${v}</option>`).join("");

/** Icon-only button. The label is read by screen readers and shown as a tooltip. */
const iconButton = (ic, label, attrs = "", cls = "") =>
  `<button type="button" class="icon-btn${cls ? ` ${cls}` : ""}" aria-label="${esc(label)}" title="${esc(label)}" ${attrs}>${icon(ic)}</button>`;

const addButton = (list, label) =>
  iconButton("add", label, `data-act="add" data-list="${list}"${state[list].length >= MAX_ITEMS ? " disabled" : ""}`, "accent");

const removeButton = (list, i, what) =>
  iconButton("close", `Remove ${what} ${i + 1}`, `data-act="rm" data-list="${list}" data-i="${i}"`);

/** Card title row with optional icon buttons on the right. */
const cardHead = (title, actions = "") =>
  `<div class="card-head"><h3>${title}</h3>${actions ? `<div class="card-acts">${actions}</div>` : ""}</div>`;

const NEW_ITEM = {
  incomes: () => ({ name: "", raw: "", freq: "monthly" }),
  fixed: () => ({ name: "", raw: "", group: "needs" }),
  goals: () => ({ name: "", targetRaw: "", savedRaw: "", monthlyRaw: "" }),
  debts: () => ({ name: "", balRaw: "", aprRaw: "", minRaw: "" })
};

const noIncomeCard = () => `
  <section class="card">
    <div class="card-head">
      <p>Add your income in Plan first.</p>
      <div class="card-acts">${iconButton("arrow_forward", "Go to Plan", `data-act="tab" data-v="plan"`, "accent")}</div>
    </div>
  </section>`;

// --------------------------------------------------------------------------
// 7. Plan tab: income sources, pay cycle, custom split, fixed costs
// --------------------------------------------------------------------------

function incomeItem(s, i) {
  const irregular = s.freq === "irregular";
  return `
    <div class="item">
      <div class="item-head">
        ${nameInput(`incomes.${i}.name`, s.name, `Income source ${i + 1} name`)}
        ${removeButton("incomes", i, "income source")}
      </div>
      <div class="item-fields">
        <label class="mini"><span>${irregular ? "Last months" : "Amount"}</span>
          ${numBox(`incomes.${i}.raw`, s.raw, irregular ? "2800 3200 2500" : "e.g. 3000", { money: !irregular, lead: "RM", mode: irregular ? "text" : "decimal" })}
        </label>
        <label class="mini"><span>How often</span>
          <select class="fld" data-path="incomes.${i}.freq" data-rerender>${optionsHTML(L.FREQS, s.freq)}</select>
        </label>
      </div>
    </div>`;
}

function fixedItem(f, i) {
  return `
    <div class="item">
      <div class="item-head">
        ${nameInput(`fixed.${i}.name`, f.name, `Fixed cost ${i + 1} name`)}
        ${removeButton("fixed", i, "fixed cost")}
      </div>
      <div class="item-fields">
        <label class="mini"><span>Amount each month</span>
          ${numBox(`fixed.${i}.raw`, f.raw, "e.g. 800", { lead: "RM" })}
        </label>
        <label class="mini"><span>Category</span>
          <select class="fld" data-path="fixed.${i}.group">${optionsHTML(PIN_GROUPS, f.group)}</select>
        </label>
      </div>
    </div>`;
}

function customCard() {
  const names = ["Needs", "Wants", "Savings and debt"];
  return `
    <section class="card">
      ${cardHead("Custom split")}
      <p class="hint">Drag a slider. The others adjust so the total stays 100%.</p>
      ${names.map((n, k) => `
        <label class="slide"><span>${n}</span><output id="sv-${k}">${state.custom[k]}%</output>
          <input type="range" min="0" max="100" step="1" value="${state.custom[k]}" data-slider="${k}" aria-label="${n} percent">
        </label>`).join("")}
    </section>`;
}

function renderPlanTab() {
  return `
    <div class="hub-grid two">
      <div class="hub-col">
        <section class="card">
          ${cardHead("Income", addButton("incomes", "Add income source"))}
          <p class="hint">Add every source. Choose Irregular to average your last few months, for example 2800 3200 2500.</p>
          ${state.incomes.map(incomeItem).join("")}
          <label class="mini"><span>Show amounts</span>
            <select class="fld" data-path="cycle">${optionsHTML(Object.fromEntries(Object.entries(L.CYCLES).map(([k, v]) => [k, v.label])), state.cycle)}</select>
          </label>
        </section>
        ${state.sel === "C" ? customCard() : ""}
        <section class="card">
          ${cardHead("Fixed costs", addButton("fixed", "Add fixed cost"))}
          <p class="hint">Pin known amounts such as rent. They are taken out of that slice so you see what is left.</p>
          ${state.fixed.map(fixedItem).join("")}
        </section>
      </div>
      <div class="hub-col sticky">
        <div class="detail" id="plan-out" aria-live="polite">${planOutHTML()}</div>
      </div>
    </div>`;
}

function planOutHTML() {
  const p = currentPlan();
  if (!(p.monthly > 0)) return emptyState("Add your income to see your split.");

  const rows = p.rule.parts.map((part, k) => {
    const pinned = p.fixed[k];
    let pinLine = "";
    if (pinned > 0) {
      const left = L.round2(p.amounts[k] - pinned);
      pinLine = `<span class="${left < 0 ? "warn" : ""}">Pinned ${fmt(pinned)} · ${left >= 0 ? `${fmt(left)} left` : `over by ${fmt(-left)}`}</span>`;
    }
    return `
      <div class="row">
        <span class="tile" style="--tile:var(${part[3]})">${icon(part[4])}</span>
        <div class="n"><b>${part[0]}</b><span>${part[2]}</span>${pinLine}</div>
        <div class="v"><b>${fmt(p.amounts[k])}</b><span>${part[1]}%</span></div>
      </div>`;
  }).join("");

  return `
    <div class="detail-head">
      <h2>${p.rule.name} on ${fmt(p.total)} ${L.CYCLES[state.cycle].per}</h2>
      <div class="seg" aria-hidden="true">
        ${p.rule.parts.map(x => `<i style="width:${x[1]}%;background:var(${x[3]})"></i>`).join("")}
      </div>
      <p class="hint">${fmt(p.monthly)} a month in total</p>
    </div>
    <div class="breakdown-grid">${rows}</div>`;
}

// --------------------------------------------------------------------------
// 8. Track tab: actual vs planned for this month
// --------------------------------------------------------------------------

const isSaving = part => part[5] === "save" || part[5] === "invest";
const spentOf = group => L.parseMoney(state.spent[group]);

function progHTML(part, planned, spent) {
  const saving = isSaving(part);
  const pct = planned > 0 ? Math.min(100, Math.round((spent / planned) * 100)) : 0;
  const diff = L.round2(planned - spent);
  let text;
  let bad = false;
  if (saving) {
    text = diff <= 0 ? `Target reached${diff < 0 ? `, ${fmt(-diff)} extra` : ""}` : `${fmt(diff)} to go`;
  } else {
    bad = diff < 0;
    text = diff >= 0 ? `${fmt(diff)} left` : `Over by ${fmt(-diff)}`;
  }
  return `${meter(pct, `${part[0]} progress`, bad)}<p class="meter-text${bad ? " warn" : ""}">${fmt(spent)} of ${fmt(planned)} · ${text}</p>`;
}

function trackSummaryHTML() {
  const { rule, amounts } = monthlyPlan();
  let spendPlan = 0, spendDone = 0, savePlan = 0, saveDone = 0;
  rule.parts.forEach((part, k) => {
    if (isSaving(part)) { savePlan += amounts[k]; saveDone += spentOf(part[5]); }
    else { spendPlan += amounts[k]; spendDone += spentOf(part[5]); }
  });
  const left = L.round2(spendPlan - spendDone);
  return `
    <p class="meter-text${left < 0 ? " warn" : ""}"><b>Spent</b> ${fmt(spendDone)} of ${fmt(spendPlan)} · ${left >= 0 ? `${fmt(left)} left to spend` : `over by ${fmt(-left)}`}</p>
    <p class="meter-text"><b>Saved</b> ${fmt(saveDone)} of ${fmt(savePlan)}</p>`;
}

function renderTrackTab() {
  const { rule, monthly, amounts } = monthlyPlan();
  if (!(monthly > 0)) return noIncomeCard();
  const cards = rule.parts.map((part, k) => `
    <section class="card">
      <div class="track-head">
        <span class="tile" style="--tile:var(${part[3]})">${icon(part[4])}</span>
        <div><b>${part[0]}</b><span>Plan ${fmt(amounts[k])} (${part[1]}%)</span></div>
      </div>
      <label class="mini"><span>${isSaving(part) ? "Saved this month" : "Spent this month"}</span>
        ${numBox(`spent.${part[5]}`, state.spent[part[5]] || "", "0", { lead: "RM" })}
      </label>
      <div id="pr-${k}">${progHTML(part, amounts[k], spentOf(part[5]))}</div>
    </section>`).join("");

  return `
    <section class="card">
      ${cardHead("This month", iconButton("restart_alt", "Clear this month", `data-act="reset-spent"`))}
      <div id="track-sum">${trackSummaryHTML()}</div>
    </section>
    <div class="card-grid">${cards}</div>`;
}

function updateTrack() {
  const { rule, amounts } = monthlyPlan();
  rule.parts.forEach((part, k) => {
    const el = document.getElementById(`pr-${k}`);
    if (el) el.innerHTML = progHTML(part, amounts[k], spentOf(part[5]));
  });
  const sum = document.getElementById("track-sum");
  if (sum) sum.innerHTML = trackSummaryHTML();
}

// --------------------------------------------------------------------------
// 9. Goals tab: emergency fund, savings goals, debt payoff
// --------------------------------------------------------------------------

function efOutHTML() {
  const { rule, amounts } = monthlyPlan();
  const needsAt = partIndex(rule, "needs");
  const base = needsAt >= 0 ? amounts[needsAt] : 0;
  if (!(base > 0)) return `<p class="hint">Add your income in Plan to size your emergency fund.</p>`;

  const target = L.round2(base * state.efMonths);
  const saved = L.parseMoney(state.efSaved);
  const pct = Math.min(100, Math.round((saved / target) * 100));
  const months = L.monthsToGoal(target, saved, saveSlice());
  return `
    ${meter(pct, "Emergency fund progress")}
    <p class="meter-text">${fmt(saved)} of ${fmt(target)} (${plural(state.efMonths, "month")} of ${rule.parts[needsAt][0].toLowerCase()})</p>
    <p class="meter-text"><b>${reachText(months)}</b> at ${fmt(saveSlice())} a month from your savings slice.</p>`;
}

function goalItem(g, i) {
  return `
    <div class="item">
      <div class="item-head">
        ${nameInput(`goals.${i}.name`, g.name, `Goal ${i + 1} name`)}
        ${removeButton("goals", i, "goal")}
      </div>
      <div class="item-fields three">
        <label class="mini"><span>Target</span>${numBox(`goals.${i}.targetRaw`, g.targetRaw, "e.g. 20,000", { lead: "RM" })}</label>
        <label class="mini"><span>Saved so far</span>${numBox(`goals.${i}.savedRaw`, g.savedRaw, "0", { lead: "RM" })}</label>
        <label class="mini"><span>Per month (optional)</span>${numBox(`goals.${i}.monthlyRaw`, g.monthlyRaw, "Auto", { lead: "RM" })}</label>
      </div>
    </div>`;
}

function goalsOutHTML() {
  if (!state.goals.length) return `<p class="hint">Add a goal such as a house deposit or a trip.</p>`;
  const pool = saveSlice();
  const goals = state.goals.map((g, i) => ({
    name: g.name.trim() || `Goal ${i + 1}`,
    target: L.parseMoney(g.targetRaw),
    saved: L.parseMoney(g.savedRaw),
    own: g.monthlyRaw.trim() ? L.parseMoney(g.monthlyRaw) : null
  }));
  const open = goals.filter(g => g.target > g.saved);
  const explicit = open.reduce((s, g) => s + (g.own ?? 0), 0);
  const blanks = open.filter(g => g.own === null).length;
  const share = blanks ? Math.max(0, pool - explicit) / blanks : 0;

  const rows = goals.map(g => {
    if (!(g.target > 0)) return `<div class="goal"><b>${esc(g.name)}</b><span class="hint">Enter a target.</span></div>`;
    const monthly = g.own ?? share;
    const months = L.monthsToGoal(g.target, g.saved, monthly);
    const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
    return `
      <div class="goal">
        <b>${esc(g.name)}</b>
        ${meter(pct, `${g.name} progress`)}
        <span class="hint">${fmt(g.saved)} of ${fmt(g.target)} · ${reachText(months)}${months > 0 && Number.isFinite(months) ? ` at ${fmt(L.round2(monthly))} a month` : ""}</span>
      </div>`;
  }).join("");

  return `${rows}<p class="hint">Goals without a monthly amount share your savings slice (${fmt(pool)}).</p>`;
}

function debtItem(d, i) {
  return `
    <div class="item">
      <div class="item-head">
        ${nameInput(`debts.${i}.name`, d.name, `Debt ${i + 1} name`)}
        ${removeButton("debts", i, "debt")}
      </div>
      <div class="item-fields three">
        <label class="mini"><span>Balance</span>${numBox(`debts.${i}.balRaw`, d.balRaw, "e.g. 5,000", { lead: "RM" })}</label>
        <label class="mini"><span>Interest a year</span>${numBox(`debts.${i}.aprRaw`, d.aprRaw, "e.g. 18", { trail: "%" })}</label>
        <label class="mini"><span>Minimum payment</span>${numBox(`debts.${i}.minRaw`, d.minRaw, "e.g. 150", { lead: "RM" })}</label>
      </div>
    </div>`;
}

function debtOutHTML() {
  const debts = state.debts
    .map((d, i) => ({
      name: d.name.trim() || `Debt ${i + 1}`,
      balance: L.parseMoney(d.balRaw),
      apr: Math.min(200, L.parseMoney(d.aprRaw)),
      min: L.parseMoney(d.minRaw)
    }))
    .filter(d => d.balance > 0);
  if (!debts.length) return `<p class="hint">Add your debts to see a payoff plan.</p>`;

  const budget = state.debtBudgetRaw.trim() ? L.parseMoney(state.debtBudgetRaw) : saveSlice();
  const res = L.simulateDebts(debts, budget, state.debtStrategy);
  if (!res.ok) {
    return res.reason === "budget"
      ? `<p class="meter-text warn">Your payment of ${fmt(budget)} is below the minimum payments of ${fmt(L.round2(res.minTotal))}. Raise the monthly payment.</p>`
      : `<p class="meter-text warn">At ${fmt(budget)} a month the balances never clear, because interest grows faster than you pay. Raise the monthly payment.</p>`;
  }

  const otherName = state.debtStrategy === "avalanche" ? "snowball" : "avalanche";
  const other = L.simulateDebts(debts, budget, otherName);
  let compare = "";
  if (other.ok) {
    const diff = L.round2(other.totalInterest - res.totalInterest);
    compare = diff > 0.5
      ? `This order saves ${fmt(diff)} in interest compared with ${otherName}.`
      : diff < -0.5
        ? `${otherName[0].toUpperCase()}${otherName.slice(1)} would save ${fmt(-diff)} in interest.`
        : `Both orders cost about the same.`;
  }

  return `
    <p class="meter-text"><b>Debt free in ${plural(res.months, "month")}</b> (by ${dateAfter(res.months)}), paying ${fmt(res.totalInterest)} in interest.</p>
    <ol class="payoff">${res.order.map(o => `<li>${esc(o.name)}: paid off in month ${o.month} (${dateAfter(o.month)})</li>`).join("")}</ol>
    ${compare ? `<p class="hint">${compare}</p>` : ""}`;
}

function renderGoalsTab() {
  const needsLabel = GROUP_LABEL[RULES[state.sel].parts[partIndex(RULES[state.sel], "needs")]?.[5] ?? "needs"].toLowerCase();
  const slice = saveSlice();
  return `
    ${monthlyIncome() > 0 ? "" : noIncomeCard()}
    <div class="hub-grid two">
      <div class="hub-col">
        <section class="card">
          ${cardHead("Emergency fund")}
          <p class="hint">Cover your ${needsLabel} for a few months. Saved from your savings slice.</p>
          <div class="toggle" role="group" aria-label="Months to cover">
            ${[3, 6].map(m => `<button type="button" class="tg" data-act="ef" data-v="${m}" aria-pressed="${state.efMonths === m}">${icon("calendar_month")}${m} months</button>`).join("")}
          </div>
          <label class="mini"><span>Saved so far</span>${numBox("efSaved", state.efSaved, "0", { lead: "RM" })}</label>
          <div id="ef-out">${efOutHTML()}</div>
        </section>
        <section class="card">
          ${cardHead("Savings goals", addButton("goals", "Add goal"))}
          ${state.goals.map(goalItem).join("")}
          <div id="goals-out">${goalsOutHTML()}</div>
        </section>
      </div>
      <div class="hub-col">
        <section class="card">
          ${cardHead("Debt payoff", addButton("debts", "Add debt"))}
          <p class="hint">Uses your savings and debt slice (${fmt(slice)} a month) unless you set a payment.</p>
          ${state.debts.map(debtItem).join("")}
          <label class="mini"><span>Monthly payment for all debts</span>
            ${numBox("debtBudgetRaw", state.debtBudgetRaw, slice > 0 ? String(slice) : "0", { lead: "RM" })}
          </label>
          <div class="toggle" role="group" aria-label="Payoff order">
            <button type="button" class="tg" data-act="strategy" data-v="avalanche" aria-pressed="${state.debtStrategy === "avalanche"}">${icon("percent")}Avalanche</button>
            <button type="button" class="tg" data-act="strategy" data-v="snowball" aria-pressed="${state.debtStrategy === "snowball"}">${icon("ac_unit")}Snowball</button>
          </div>
          <p class="hint">Avalanche pays the highest interest first. Snowball pays the smallest balance first.</p>
          <div id="debt-out">${debtOutHTML()}</div>
        </section>
      </div>
    </div>`;
}

// --------------------------------------------------------------------------
// 10. Compare tab: two rules side by side
// --------------------------------------------------------------------------

function compareOutHTML() {
  const [ka, kb] = state.cmp;
  const ra = RULES[ka];
  const rb = RULES[kb];
  const monthly = monthlyIncome();
  const byGroup = rule => {
    const amounts = L.splitAmounts(monthly, rule.parts.map(p => p[1]));
    return Object.fromEntries(rule.parts.map((p, k) => [p[5], { pct: p[1], amt: amounts[k] }]));
  };
  const ga = byGroup(ra);
  const gb = byGroup(rb);
  const money = monthly > 0;
  const groups = GROUP_ORDER.filter(g => ga[g] || gb[g]);

  const cell = c => (c
    ? `${money ? fmt(c.amt) : `${c.pct}%`}${money ? `<small>${c.pct}%</small>` : ""}`
    : "–");
  const diff = g => {
    const a = ga[g];
    const b = gb[g];
    if (!a || !b) return "–";
    const d = money ? L.round2(b.amt - a.amt) : b.pct - a.pct;
    if (d === 0) return "Same";
    const abs = money ? fmt(Math.abs(d)) : `${Math.abs(d)}%`;
    return d > 0 ? `+${abs}` : `−${abs}`;
  };
  const bar = rule => `
    <div class="cmp-rule"><b>${rule.name}</b>
      <div class="seg" aria-hidden="true">${rule.parts.map(x => `<i style="width:${x[1]}%;background:var(${x[3]})"></i>`).join("")}</div>
    </div>`;

  return `
    ${money ? `<p class="hint">Based on ${fmt(monthly)} a month. The last column is ${rb.name} minus ${ra.name}.</p>` : `<p class="hint">Add your income in Plan to see amounts in RM.</p>`}
    ${bar(ra)}${bar(rb)}
    <div class="table-wrap">
      <table class="cmp">
        <caption class="sr-only">${ra.name} compared with ${rb.name}</caption>
        <thead><tr><th scope="col">Category</th><th scope="col">${ra.name}</th><th scope="col">${rb.name}</th><th scope="col" aria-label="Difference" title="Difference">${icon("difference")}</th></tr></thead>
        <tbody>
          ${groups.map(g => `<tr><th scope="row">${GROUP_LABEL[g]}</th><td>${cell(ga[g])}</td><td>${cell(gb[g])}</td><td>${diff(g)}</td></tr>`).join("")}
        </tbody>
      </table>
    </div>`;
}

function renderCompareTab() {
  const names = Object.fromEntries(RULE_ORDER.map(k => [k, RULES[k].name]));
  return `
    <section class="card">
      ${cardHead("What if I used a different rule?")}
      <div class="item-fields">
        <label class="mini"><span>Rule 1</span><select class="fld" data-path="cmp.0">${optionsHTML(names, state.cmp[0])}</select></label>
        <label class="mini"><span>Rule 2</span><select class="fld" data-path="cmp.1">${optionsHTML(names, state.cmp[1])}</select></label>
      </div>
      <div id="cmp-out">${compareOutHTML()}</div>
    </section>`;
}

// --------------------------------------------------------------------------
// 11. Screen 4: Plan hub shell and events
// --------------------------------------------------------------------------

function tabHTML() {
  switch (state.tab) {
    case "track": return renderTrackTab();
    case "goals": return renderGoalsTab();
    case "compare": return renderCompareTab();
    default: return renderPlanTab();
  }
}

function renderHubScreen() {
  applyCustom();
  app.innerHTML = `
    <div class="hub">
      <div class="top hub-top">
        <button class="back" id="bk" aria-label="Back to calculator" title="Back to calculator">${icon("arrow_back")}</button>
        <h2>${TABS.find(t => t[0] === state.tab)[1]}</h2>
        <div class="top-acts">
          ${themeButton()}
          ${iconButton("delete", "Reset all data", `data-act="reset-all"`, "danger")}
        </div>
      </div>
      <div class="tabs" role="tablist" aria-label="Plan sections">
        ${TABS.map(([k, label, ic]) => `<button type="button" role="tab" class="tab" id="tab-${k}" data-act="tab" data-v="${k}" aria-label="${label}" title="${label}" aria-selected="${state.tab === k}" aria-controls="tab-body" tabindex="${state.tab === k ? 0 : -1}">${icon(ic)}</button>`).join("")}
      </div>
      <div class="picks" role="group" aria-label="Budget rule">
        ${RULE_ORDER.map(k => `<button type="button" class="pick" data-act="pick" data-v="${k}" aria-pressed="${state.sel === k}">${RULES[k].name}</button>`).join("")}
      </div>
      <div id="tab-body" role="tabpanel" aria-labelledby="tab-${state.tab}">${tabHTML()}</div>
      <div class="hub-foot">
        <div class="note">A guide, not financial advice. Saved on this device only.</div>
      </div>
    </div>
  `;
  document.getElementById("bk").onclick = () => {
    state.screen = "calc";
    render();
  };
}

/** Re-draw the hub while keeping scroll position, then focus an element. */
function rerenderHub(focusSelector) {
  const top = app.scrollTop;
  const pageTop = window.scrollY;
  renderHubScreen();
  app.scrollTop = top;
  window.scrollTo(0, pageTop);
  if (focusSelector) app.querySelector(focusSelector)?.focus({ preventScroll: true });
}

function refreshOutputs() {
  const set = (id, html) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  };
  if (state.tab === "plan") set("plan-out", planOutHTML());
  else if (state.tab === "track") updateTrack();
  else if (state.tab === "goals") {
    set("ef-out", efOutHTML());
    set("goals-out", goalsOutHTML());
    set("debt-out", debtOutHTML());
  } else if (state.tab === "compare") set("cmp-out", compareOutHTML());
}

const SAFE_PATH = /^[A-Za-z0-9]+(\.[A-Za-z0-9]+)*$/;
const BLOCKED_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** Write a value into state using a dotted path taken from a data-path attribute. */
function setPath(path, value) {
  if (!SAFE_PATH.test(path)) return;
  const keys = path.split(".");
  if (keys.some(k => BLOCKED_KEYS.has(k))) return;
  let obj = state;
  for (const k of keys.slice(0, -1)) {
    if (obj[k] === null || typeof obj[k] !== "object") return;
    obj = obj[k];
  }
  obj[keys[keys.length - 1]] = value;
}

/** Add thousands separators to a money field while keeping the caret in place. */
function formatMoneyInput(el) {
  const before = el.value;
  const caret = el.selectionStart ?? before.length;
  const digitsBefore = before.slice(0, caret).replace(/[^0-9.]/g, "").length;

  let clean = before.replace(/[^0-9.]/g, "");
  const dot = clean.indexOf(".");
  if (dot !== -1) clean = clean.slice(0, dot + 1) + clean.slice(dot + 1).replace(/\./g, "").slice(0, 2);
  const [rawInt, dec = ""] = clean.split(".");
  const int = rawInt.replace(/^0+(?=\d)/, "").slice(0, 12).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const next = dot !== -1 ? `${int}.${dec}` : int;
  if (next === before) return;

  el.value = next;
  let pos = 0;
  let seen = 0;
  while (pos < next.length && seen < digitsBefore) {
    if (/[0-9.]/.test(next[pos])) seen++;
    pos++;
  }
  el.setSelectionRange(pos, pos);
}

function onSlider(el) {
  state.custom = L.rebalance(state.custom, Number(el.dataset.slider), Number(el.value));
  applyCustom();
  state.custom.forEach((v, k) => {
    const slider = app.querySelector(`[data-slider="${k}"]`);
    const out = document.getElementById(`sv-${k}`);
    if (slider) slider.value = v;
    if (out) out.textContent = `${v}%`;
  });
  save();
  refreshOutputs();
}

app.addEventListener("input", e => {
  const el = e.target;
  if (el.dataset.slider !== undefined) return onSlider(el);
  if (!el.dataset.path || el.dataset.rerender !== undefined) return;
  if (el.dataset.money !== undefined) formatMoneyInput(el);
  setPath(el.dataset.path, el.value);
  save();
  refreshOutputs();
});

// Selects that change the form layout need a full redraw
app.addEventListener("change", e => {
  const el = e.target;
  if (!el.dataset.path || el.dataset.rerender === undefined) return;
  setPath(el.dataset.path, el.value);
  save();
  rerenderHub(`[data-path="${el.dataset.path}"]`);
});

app.addEventListener("click", e => {
  const btn = e.target.closest("[data-act]");
  if (!btn || btn.disabled) return;
  const { act, list, v } = btn.dataset;

  switch (act) {
    case "theme":
      // Update in place: no re-render, so typed input and focus are kept
      setTheme(getTheme() === "light" ? "dark" : "light");
      app.querySelectorAll(".theme-btn").forEach(b => {
        b.innerHTML = icon(themeIcon());
        b.setAttribute("aria-label", themeLabel());
        b.setAttribute("title", themeLabel());
      });
      break;
    case "pick":
      if (has(RULES, v)) state.sel = v;
      save();
      rerenderHub(`[data-act="pick"][data-v="${v}"]`);
      break;
    case "tab":
      if (TABS.some(t => t[0] === v)) state.tab = v;
      save();
      rerenderHub(`#tab-${state.tab}`);
      break;
    case "add":
      if (has(NEW_ITEM, list) && state[list].length < MAX_ITEMS) {
        state[list].push(NEW_ITEM[list]());
        save();
        rerenderHub(`[data-path="${list}.${state[list].length - 1}.name"]`);
      }
      break;
    case "rm":
      if (has(NEW_ITEM, list)) {
        state[list].splice(Number(btn.dataset.i), 1);
        save();
        rerenderHub(`[data-act="add"][data-list="${list}"]`);
      }
      break;
    case "ef":
      state.efMonths = Number(v) === 6 ? 6 : 3;
      save();
      rerenderHub(`[data-act="ef"][data-v="${state.efMonths}"]`);
      break;
    case "strategy":
      state.debtStrategy = v === "snowball" ? "snowball" : "avalanche";
      save();
      rerenderHub(`[data-act="strategy"][data-v="${state.debtStrategy}"]`);
      break;
    case "reset-spent":
      state.spent = {};
      save();
      rerenderHub();
      break;
    case "reset-all":
      if (confirm("Delete your saved answers, income, goals and debts from this device?")) {
        Object.assign(state, freshPlan(), { screen: "welcome", i: 0, ans: [], skipped: false, resume: null });
        try { localStorage.removeItem(STORE_KEY); } catch (_) { /* ignore */ }
        render();
      }
      break;
  }
});

// Arrow keys move between tabs
app.addEventListener("keydown", e => {
  if (!e.target.matches('[role="tab"]') || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  const at = TABS.findIndex(t => t[0] === state.tab);
  const next = TABS[(at + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length][0];
  state.tab = next;
  save();
  rerenderHub(`#tab-${next}`);
});

// --------------------------------------------------------------------------
// 12. Router & Initialization
// --------------------------------------------------------------------------

/** Main application render controller */
function render() {
  const screenKey = state.screen + (state.screen === "quiz" ? state.i : "");
  app.classList.toggle("wide", state.screen === "hub");
  if (state.screen !== "welcome") state.resume = state.screen;

  switch (state.screen) {
    case "welcome":
      renderWelcomeScreen();
      break;
    case "quiz":
      renderQuizScreen();
      break;
    case "result":
      renderResultScreen();
      break;
    case "calc":
      renderCalcScreen();
      break;
    case "hub":
      renderHubScreen();
      break;
    default:
      renderWelcomeScreen();
  }

  save();

  // Handle screen transition animation
  if (screenKey !== lastScreenKey) {
    lastScreenKey = screenKey;
    app.classList.remove("enter");
    void app.offsetWidth;
    app.classList.add("enter");

    clearTimeout(window.enterTimeout);
    window.enterTimeout = setTimeout(() => {
      app.classList.remove("enter");
    }, 1200);
  }
}

// Boot application: restore saved data, always open on the welcome screen
loadSaved();
applyCustom();
state.screen = "welcome";
render();
