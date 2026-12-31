/* ==========================================================================
   Page: Compare Rules
   ========================================================================== */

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
  const labels = { ...GROUP_LABEL };
  [ra, rb].forEach(r => r.parts.forEach(p => { if (!has(labels, p[5])) labels[p[5]] = p[0]; }));
  const extraKeys = Object.keys(labels).filter(g => !GROUP_ORDER.includes(g));
  const groups = GROUP_ORDER.concat(extraKeys).filter(g => ga[g] || gb[g]);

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
    ${money ? `<p class="hint">Based on ${fmt(monthly)} a month. The last column is ${rb.name} minus ${ra.name}.</p>` : `<p class="hint">${INCOME_PROMPT}</p>`}
    ${bar(ra)}${bar(rb)}
    <div class="table-wrap">
      <table class="cmp">
        <caption class="sr-only">${ra.name} compared with ${rb.name}</caption>
        <thead><tr><th scope="col">Category</th><th scope="col">${ra.name}</th><th scope="col">${rb.name}</th><th scope="col" aria-label="Difference" title="Difference">${icon("difference")}</th></tr></thead>
        <tbody>
          ${groups.map(g => `<tr><th scope="row">${labels[g]}</th><td>${cell(ga[g])}</td><td>${cell(gb[g])}</td><td>${diff(g)}</td></tr>`).join("")}
        </tbody>
      </table>
    </div>`;
}

function renderComparePage() {
  const names = Object.fromEntries(allRuleKeys().map(k => [k, RULES[k].name]));

  return `
    <div class="hub-grid">
      <section class="card">
        ${cardHead("What if I used a different rule?")}
        <div class="item-fields">
          ${comboboxHTML("cmp.0", names, state.cmp[0], "Rule 1")}
          ${comboboxHTML("cmp.1", names, state.cmp[1], "Rule 2")}
        </div>
        <div id="cmp-out">${compareOutHTML()}</div>
      </section>
    </div>`;
}
