/* ==========================================================================
   Shared Application State, Rules & localStorage Persistence
   Pure calculations live in logic.js (global: Logic).
   ========================================================================== */

const L = Logic;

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
  C: {
    key: "C",
    name: "Custom",
    tag: "Your own split",
    sum: "Your own percentages for needs, wants and savings.",
    info: "Your own split of needs, wants, savings and any categories you add, built step by step.",
    parts: [
      ["Needs", 50, "Rent, food, transport, bills, minimum debt payments", "--c1", "home", "needs"],
      ["Wants", 30, "Dining out, subscriptions, shopping, hobbies", "--c2", "shopping_bag", "wants"],
      ["Savings and debt", 20, "Emergency fund, investments, extra debt payments", "--c3", "savings", "save"]
    ]
  }
};

const RULE_ORDER = ["A", "B"];
const isCustomKey = k => /^C\d*$/.test(k);
const allRuleKeys = () => RULE_ORDER.concat(state.customs.map(c => c.id));
const GROUP_ORDER = ["needs", "wants", "save", "invest"];
const GROUP_LABEL = {
  needs: "Needs",
  wants: "Wants",
  save: "Savings and debt",
  invest: "Investments"
};
const TABS = [
  ["plan", "Plan", "pie_chart"],
  ["compare", "Compare rules", "compare_arrows"]
];

const STORE_KEY = "aura.v1";
const MAX_ITEMS = 12;
const MAX_EXTRAS = 6;
const EXTRA_ID = /^x[a-z0-9]{1,8}$/;
const DEFAULT_CUSTOM = [50, 30, 20];
const has = (obj, key) => Object.hasOwn(obj, key);

function freshPlan() {
  return {
    sel: "A",
    tab: "plan",
    customs: [],
    cmp: ["A", "B"]
  };
}

const state = Object.assign(
  {
    screen: "welcome", // "welcome" | "result" | "calc" | "hub" | "wizard"
    income: 0,
    resume: null
  },
  freshPlan()
);

const PERSIST = ["screen", "income", "sel", "tab", "customs", "cmp"];

const CUSTOM_BASE = RULES.C.parts.map(p => p.slice());
const EXTRA_COLORS = ["--c5", "--c6", "--c7", "--c8"];

function buildCustomRule(c) {
  const parts = CUSTOM_BASE.map((part, k) => {
    const copy = part.slice();
    copy[1] = c.base[k];
    return copy;
  }).concat(
    c.extras.map((x, k) => [
      esc(x.name || `Expense ${k + 1}`),
      x.pct,
      "Extra expense",
      EXTRA_COLORS[k % EXTRA_COLORS.length],
      "category",
      x.id
    ])
  );
  return {
    key: c.id,
    name: parts.map(p => p[1]).join("/"),
    tag: "Your own split",
    sum: "Your own percentages for needs, wants and savings.",
    info: "Your own split of needs, wants, savings and any categories you add, built step by step.",
    parts
  };
}

/** Rebuild all saved Custom rules onto RULES. */
function applyCustom() {
  Object.keys(RULES).forEach(k => {
    if (isCustomKey(k) && k !== "C") delete RULES[k];
  });
  state.customs.forEach(c => {
    RULES[c.id] = buildCustomRule(c);
  });
}

function save() {
  try {
    const out = {};
    PERSIST.forEach(k => { out[k] = state[k]; });
    // The welcome screen and the wizard are never resume points: keep the last real screen
    out.screen = state.screen === "welcome" || state.screen === "wizard" ? state.resume : state.screen;
    localStorage.setItem(STORE_KEY, JSON.stringify(out));
  } catch (_) { /* storage blocked or full: the app still works */ }
}

/** Read saved data, validating every field before it touches state. */
function loadSaved() {
  let d;
  try { d = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (_) { return; }
  if (!d || typeof d !== "object") return;

  const str = (v, max = 80) => (typeof v === "string" ? v.slice(0, max) : "");
  if (TABS.some(t => t[0] === d.tab)) state.tab = d.tab;
  if (Number.isFinite(d.income) && d.income >= 0 && d.income <= 1e12) state.income = d.income;

  const pctOk = n => Number.isInteger(n) && n >= 0 && n <= 100;
  const cleanCustom = (id, base, rawExtras) => {
    if (!Array.isArray(base) || base.length !== 3 || !base.every(pctOk)) return null;
    const seen = new Set();
    const extras = (Array.isArray(rawExtras) ? rawExtras.slice(0, MAX_EXTRAS) : [])
      .map(x => x || {})
      .filter(x => typeof x.id === "string" && EXTRA_ID.test(x.id) && pctOk(x.pct) && !seen.has(x.id) && seen.add(x.id))
      .map(x => ({ id: x.id, name: str(x.name, 30), pct: x.pct }));
    const total = base.reduce((s, n) => s + n, 0) + extras.reduce((s, x) => s + x.pct, 0);
    return total === 100 ? { id, base: base.slice(), extras } : null;
  };

  if (Array.isArray(d.customs)) {
    const seenIds = new Set();
    state.customs = d.customs
      .slice(0, MAX_ITEMS)
      .map(c => c && typeof c.id === "string" && isCustomKey(c.id) && !seenIds.has(c.id) && seenIds.add(c.id)
        ? cleanCustom(c.id, c.base, c.extras)
        : null)
      .filter(Boolean);
  } else if (d.customSet === true) {
    const migrated = cleanCustom("C1", d.custom, d.extras);
    if (migrated) state.customs = [migrated];
  }

  applyCustom();
  if (has(RULES, d.sel) && (!isCustomKey(d.sel) || state.customs.some(c => c.id === d.sel))) {
    state.sel = d.sel;
  }
  if (Array.isArray(d.cmp) && d.cmp.length === 2) {
    state.cmp = d.cmp.map((k, idx) => (has(RULES, k) && (!isCustomKey(k) || state.customs.some(c => c.id === k)) ? k : (idx === 0 ? "A" : "B")));
  }
  if (["result", "calc", "hub"].includes(d.screen)) state.resume = d.screen;
}

const monthlyIncome = () =>
  (Number.isFinite(state.income) && state.income > 0 ? L.round2(state.income) : 0);

const INCOME_PROMPT = "Enter your monthly income on the Calculator first.";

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

const app = document.getElementById("app");
let lastScreenKey = "";
