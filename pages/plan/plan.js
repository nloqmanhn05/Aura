/* ==========================================================================
   Page: Plan (Rule Picker + Split Breakdown & Pie Chart)
   ========================================================================== */

function planPicksHTML() {
  return `
    <div class="picks-bar">
      <div class="picks" role="group" aria-label="Budget rule">
        ${allRuleKeys().map(k => `<button type="button" class="pick" data-act="pick" data-v="${k}" aria-pressed="${state.sel === k}">${RULES[k].name}</button>`).join("")}
      </div>
      ${iconButton("add", "Add custom split", `data-act="wiz-new"`, "accent pick-add")}
    </div>`;
}

function planOutHTML() {
  const rule = RULES[state.sel];
  const topPart = [...rule.parts].sort((a, b) => b[1] - a[1])[0];
  const donut = donutHTML(
    rule.parts.map(p => ({ label: p[0], pct: p[1], color: p[3] })),
    rule.name,
    "100%",
    {
      card: true,
      title: "Allocation Split",
      description: `${rule.tag} · ${rule.parts.length} categories`,
      footerLead: topPart ? `Largest share: ${topPart[0]} (${topPart[1]}%)` : "",
      footerSub: `Showing 100% split across ${rule.parts.length} categories`
    }
  );

  const rows = rule.parts.map(part => `
    <div class="row">
      <div class="n"><b>${part[0]}</b><span>${part[2]}</span></div>
      <div class="v"><b>${part[1]}%</b></div>
    </div>`).join("");

  const edit = isCustomKey(state.sel)
    ? `<div class="card-acts">${iconButton("edit", "Edit custom split", `data-act="wiz-open" data-v="${state.sel}"`, "plain")}${iconButton("close", "Delete custom split", `data-act="del-custom" data-v="${state.sel}"`, "danger")}</div>`
    : "";

  return `
    <div class="detail-head">
      <div class="detail-title"><h2>${rule.name}</h2>${edit}</div>
    </div>
    <div class="donut-layout">
      ${donut}
      <div class="breakdown-grid">${rows}</div>
    </div>`;
}

function renderPlanPage() {
  return `
    <div class="hub-grid">
      <div class="detail" id="plan-out" aria-live="polite">${planOutHTML()}</div>
    </div>`;
}

app.addEventListener("click", e => {
  const btn = e.target.closest("[data-act]");
  if (!btn || btn.disabled) return;
  const { act, v } = btn.dataset;

  if (act === "pick") {
    if (has(RULES, v)) state.sel = v;
    save();
    rerenderHub(`[data-act="pick"][data-v="${v}"]`);
  } else if (act === "del-custom") {
    const target = v || state.sel;
    const ruleName = RULES[target]?.name || "this custom split";
    showAlertDialog({
      title: "Delete custom split?",
      description: `This action cannot be undone. This will permanently delete ${ruleName}.`,
      cancelLabel: "Cancel",
      actionLabel: "Delete",
      actionVariant: "danger",
      onAction: () => {
        state.customs = state.customs.filter(c => c.id !== target);
        if (state.sel === target) state.sel = "A";
        state.cmp = state.cmp.map(k => (k === target ? "A" : k));
        applyCustom();
        save();
        rerenderHub(`[data-act="pick"][data-v="A"]`);
      }
    });
  }
});
