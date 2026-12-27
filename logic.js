/* ==========================================================================
   Budget Rule Finder - Pure calculation helpers (no DOM access)
   Loaded in the browser as globals and in Node via require() for testing.
   ========================================================================== */

(function (root) {
  "use strict";

  // How many pay periods fit in one month.
  const CYCLES = {
    monthly: { label: "Monthly", per: "a month", perMonth: 1 },
    biweekly: { label: "Every 2 weeks", per: "every 2 weeks", perMonth: 26 / 12 },
    weekly: { label: "Weekly", per: "a week", perMonth: 52 / 12 }
  };

  // Income source frequencies. "irregular" averages a list of past months.
  const FREQS = {
    monthly: "Monthly",
    biweekly: "Every 2 weeks",
    weekly: "Weekly",
    irregular: "Irregular (average)"
  };

  const MAX_MONEY = 1e12;

  const round2 = n => Math.round((n + Number.EPSILON) * 100) / 100;

  /** Parse "1,250.50" or "RM 1250" style text. Invalid or negative input gives 0. */
  function parseMoney(text) {
    const n = parseFloat(String(text ?? "").replace(/[^0-9.\-]/g, ""));
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(n, MAX_MONEY);
  }

  /** Parse a list such as "2800 3200, 2500" into numbers (last 6 kept, zeros allowed). */
  function parseList(text) {
    return String(text ?? "")
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map(t => parseFloat(t))
      .filter(n => Number.isFinite(n) && n >= 0)
      .map(n => Math.min(n, MAX_MONEY))
      .slice(-6);
  }

  function average(list) {
    return list.length ? list.reduce((s, n) => s + n, 0) / list.length : 0;
  }

  /** Monthly equivalent of one income source { raw, freq }. */
  function sourceMonthly(src) {
    switch (src.freq) {
      case "irregular": return average(parseList(src.raw));
      case "biweekly": return parseMoney(src.raw) * CYCLES.biweekly.perMonth;
      case "weekly": return parseMoney(src.raw) * CYCLES.weekly.perMonth;
      default: return parseMoney(src.raw);
    }
  }

  function totalMonthly(sources) {
    return round2(sources.reduce((s, src) => s + sourceMonthly(src), 0));
  }

  /**
   * Split a total into integer percentages using whole cents, so the parts
   * always add up to the total exactly (largest remainder method).
   */
  function splitAmounts(total, percents) {
    const cents = Math.round(Math.max(0, total) * 100);
    const raw = percents.map(p => (cents * p) / 100);
    const out = raw.map(Math.floor);
    let left = cents - out.reduce((s, n) => s + n, 0);
    raw
      .map((v, i) => ({ i, frac: v - Math.floor(v) }))
      .sort((a, b) => b.frac - a.frac || a.i - b.i)
      .forEach(({ i }) => {
        if (left > 0) { out[i] += 1; left -= 1; }
      });
    return out.map(c => c / 100);
  }

  /**
   * Set percents[index] to value and share the remainder across the other
   * entries in proportion to their current size. Result always sums to 100.
   */
  function rebalance(percents, index, value) {
    const v = Math.min(100, Math.max(0, Math.round(value)));
    const rest = 100 - v;
    const others = percents.map((_, k) => k).filter(k => k !== index);
    const oldSum = others.reduce((s, k) => s + percents[k], 0);
    const out = percents.slice();
    out[index] = v;
    let assigned = 0;
    others.forEach((k, n) => {
      if (n === others.length - 1) {
        out[k] = rest - assigned;
      } else {
        const share = oldSum > 0
          ? Math.round((rest * percents[k]) / oldSum)
          : Math.round(rest / others.length);
        out[k] = Math.min(share, rest - assigned);
        assigned += out[k];
      }
    });
    return out;
  }

  /** Whole months needed to save `target` from `saved` at `monthly`. */
  function monthsToGoal(target, saved, monthly) {
    const remaining = target - saved;
    if (remaining <= 0) return 0;
    if (!(monthly > 0)) return Infinity;
    return Math.ceil(remaining / monthly - 1e-9);
  }

  /**
   * Month-by-month debt payoff.
   * debts: [{ name, balance, apr, min }], budget: total paid each month.
   * strategy: "avalanche" (highest APR first) or "snowball" (smallest balance first).
   */
  function simulateDebts(list, budget, strategy) {
    const debts = list
      .filter(d => d.balance > 0)
      .map(d => ({
        name: d.name,
        bal: d.balance,
        rate: d.apr / 100 / 12,
        min: d.min,
        done: false
      }));
    if (!debts.length) return { ok: true, months: 0, totalInterest: 0, order: [] };

    const minTotal = debts.reduce((s, d) => s + d.min, 0);
    if (budget < minTotal - 0.005) return { ok: false, reason: "budget", minTotal };

    const MAX_MONTHS = 1200;
    let month = 0;
    let interest = 0;
    const order = [];

    while (debts.some(d => d.bal > 0.005) && month < MAX_MONTHS) {
      month += 1;
      debts.forEach(d => {
        if (d.bal > 0) {
          const charge = d.bal * d.rate;
          d.bal += charge;
          interest += charge;
        }
      });

      let pool = budget;
      debts.forEach(d => {
        if (d.bal > 0) {
          const pay = Math.min(d.min, d.bal);
          d.bal -= pay;
          pool -= pay;
        }
      });

      const target = debts
        .filter(d => d.bal > 0.005)
        .sort(strategy === "snowball"
          ? (a, b) => a.bal - b.bal
          : (a, b) => b.rate - a.rate || a.bal - b.bal);
      for (const d of target) {
        if (pool <= 0) break;
        const pay = Math.min(pool, d.bal);
        d.bal -= pay;
        pool -= pay;
      }

      debts.forEach(d => {
        if (!d.done && d.bal <= 0.005) {
          d.done = true;
          d.bal = 0;
          order.push({ name: d.name, month });
        }
      });
    }

    if (debts.some(d => d.bal > 0.005)) return { ok: false, reason: "never" };
    return { ok: true, months: month, totalInterest: round2(interest), order };
  }

  const api = {
    CYCLES, FREQS, round2, parseMoney, parseList, average,
    sourceMonthly, totalMonthly, splitAmounts, rebalance,
    monthsToGoal, simulateDebts
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== "undefined" ? window : globalThis);
