/* ==========================================================================
   Budget Rule Finder - Pure calculation helpers (no DOM access)
   Loaded in the browser as globals and in Node via require() for testing.
   ========================================================================== */

(function (root) {
  "use strict";

  const MAX_MONEY = 1e12;

  const round2 = n => Math.round((n + Number.EPSILON) * 100) / 100;

  /** Parse "1,250.50" or "RM 1250" style text. Invalid or negative input gives 0. */
  function parseMoney(text) {
    const n = parseFloat(String(text ?? "").replace(/[^0-9.\-]/g, ""));
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(n, MAX_MONEY);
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
    round2, parseMoney, splitAmounts, monthsToGoal, simulateDebts
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== "undefined" ? window : globalThis);
