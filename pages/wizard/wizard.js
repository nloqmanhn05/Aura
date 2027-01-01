/* ==========================================================================
   Page: Custom Split Wizard (3 Steps)
   ========================================================================== */

const CUSTOM_NAMES = ["Needs", "Wants", "Savings and debt"];
const WIZ_SUGGEST = ["Insurance", "Family support", "Transport", "Charity"];
const WIZ_STEPS = [
  ["What do you spend on?", "Needs, wants and savings are always included. Add your own categories, such as insurance or family support."],
  ["How much goes to each?", "Type a percentage for each category. Everything must add up to exactly 100%."],
  ["Review your split", "Check your split, then save it. You can edit it anytime from the Plan tab."]
];

let wiz = null;

const parsePct = v => {
  const t = String(v).trim();
  return /^\d{1,3}$/.test(t) && Number(t) <= 100 ? Number(t) : null;
};

function newExtraId() {
  let id;
  do {
    id = "x" + Math.random().toString(36).slice(2, 8).padEnd(4, "0");
  } while (wiz && wiz.extras.some(x => x.id === id));
  return id;
}

function newCustomId() {
  let n = 1;
  while (state.customs.some(c => c.id === `C${n}`)) n++;
  return `C${n}`;
}

function openWizard(from, editId = null) {
  const existing = editId ? state.customs.find(c => c.id === editId) : null;
  wiz = {
    step: 0,
    from: from === "result" ? "result" : "hub",
    editId: existing ? existing.id : null,
    base: (existing ? existing.base : DEFAULT_CUSTOM).map(String),
    extras: existing ? existing.extras.map(x => ({ id: x.id, name: x.name, pct: String(x.pct) })) : []
  };
  state.screen = "wizard";
  render();
}

function closeWizard(to) {
  const from = wiz ? wiz.from : "hub";
  wiz = null;
  state.screen = to || from;
  render();
}

function wizTotals() {
  const vals = wiz.base.concat(wiz.extras.map(x => x.pct)).map(parsePct);
  const valid = vals.every(v => v !== null);
  const total = vals.reduce((s, v) => s + (v ?? 0), 0);
  return { vals, valid, total };
}

function wizStatus() {
  const { valid, total } = wizTotals();
  if (!valid) return { text: "Enter a whole number from 0 to 100 in every box", cls: "warn" };
  if (total === 100) return { text: "Total 100%", cls: "ok" };
  if (total < 100) return { text: `${100 - total}% left`, cls: "left" };
  return { text: `${total - 100}% over`, cls: "warn" };
}

const wizReady = () => {
  const { valid, total } = wizTotals();
  return valid && total === 100;
};

function wizCats() {
  return CUSTOM_NAMES.map((n, k) => ({
    name: n, color: CUSTOM_BASE[k][3], ic: CUSTOM_BASE[k][4], pct: wiz.base[k], key: `b${k}`
  })).concat(wiz.extras.map((x, j) => ({
    name: esc(x.name.trim() || `Expense ${j + 1}`), color: EXTRA_COLORS[j % EXTRA_COLORS.length], ic: "category", pct: x.pct, key: `x${j}`
  })));
}

function wizSegHTML() {
  const { total } = wizTotals();
  const scale = total > 100 ? 100 / total : 1;
  return wizCats().map(c => `<i style="width:${(parsePct(c.pct) ?? 0) * scale}%;background:var(${c.color})"></i>`).join("");
}

function wizCategoriesHTML() {
  const full = wiz.extras.length >= MAX_EXTRAS;
  const taken = new Set(wiz.extras.map(x => x.name.trim().toLowerCase()));
  const suggestions = WIZ_SUGGEST.filter(s => !taken.has(s.toLowerCase()));

  const locked = CUSTOM_NAMES.map((n, k) =>
    `<span class="wiz-chip locked"><i class="dot" style="background:var(${CUSTOM_BASE[k][3]})"></i>${n}${icon("lock")}</span>`
  ).join("");

  const rows = wiz.extras.length
    ? wiz.extras.map((x, j) => `
      <div class="wiz-cat">
        <input class="fld" type="text" maxlength="30" data-wiz-name="${j}" value="${esc(x.name)}" placeholder="Category name" aria-label="Category ${j + 1} name">
        ${iconButton("close", `Remove category ${j + 1}`, `data-act="wiz-rm" data-i="${j}"`, "plain danger")}
      </div>`).join("")
    : `<p class="hint">No extra categories yet. That's fine, you can skip this.</p>`;

  return `
    <div class="wiz-block">
      <h3 class="wiz-sub">Always included</h3>
      <div class="wiz-chips">${locked}</div>
    </div>
    <div class="wiz-block">
      <h3 class="wiz-sub">Your own categories</h3>
      ${rows}
      <button type="button" class="btn ghost sm wiz-add" data-act="wiz-add"${full ? " disabled" : ""}>${icon("add")} Add category</button>
      ${suggestions.length && !full ? `
      <div class="wiz-chips" aria-label="Quick add">
        ${suggestions.map(s => `<button type="button" class="wiz-chip" data-act="wiz-suggest" data-v="${esc(s)}">${icon("add")}${s}</button>`).join("")}
      </div>` : ""}
    </div>`;
}

function wizPercentHTML() {
  const status = wizStatus();
  const { valid, total } = wizTotals();
  const rows = wizCats().map(c => `
    <label class="wiz-row">
      <span class="wiz-name">${c.name}</span>
      <span class="split-input"><input type="number" min="0" max="100" step="1" inputmode="numeric" value="${esc(c.pct)}" data-wiz-pct="${c.key}" aria-label="${c.name} percent"><b>%</b></span>
    </label>`).join("");

  return `
    <p class="wiz-left ${status.cls}" id="wiz-left" aria-live="polite">${status.text}</p>
    <div class="seg" id="wiz-seg" aria-hidden="true">${wizSegHTML()}</div>
    <div class="wiz-rows">${rows}</div>
    <button type="button" class="btn ghost sm" id="wiz-fill" data-act="wiz-fill"${valid && total < 100 ? "" : " disabled"}>${icon("auto_fix_high")} Fill the rest</button>`;
}

function wizReviewHTML() {
  const cats = wizCats();
  const topCat = [...cats].sort((a, b) => (parsePct(b.pct) ?? 0) - (parsePct(a.pct) ?? 0))[0];
  const topPct = topCat ? (parsePct(topCat.pct) ?? 0) : 0;
  const donut = donutHTML(
    cats.map(c => ({ label: c.name, pct: parsePct(c.pct) ?? 0, color: c.color })),
    cats.map(c => parsePct(c.pct) ?? 0).join("/"),
    "100%",
    {
      card: true,
      title: "Allocation Split",
      description: `Custom · ${cats.length} categories`,
      footerLead: topCat ? `Largest share: ${topCat.name} (${topPct}%)` : "",
      footerSub: `Showing 100% split across ${cats.length} categories`
    }
  );
  const rows = cats.map(c => `
    <div class="row">
      <div class="n"><b>${c.name}</b></div>
      <div class="v"><b>${parsePct(c.pct)}%</b></div>
    </div>`).join("");
  return `
    <div class="detail">
      <div class="detail-head">
        <h2>Your custom split</h2>
      </div>
      <div class="donut-layout">
        ${donut}
        <div class="breakdown-grid">${rows}</div>
      </div>
    </div>`;
}

function renderWizardScreen() {
  if (!wiz) {
    state.screen = state.resume && state.resume !== "wizard" ? state.resume : "welcome";
    return render();
  }
  const [title, hint] = WIZ_STEPS[wiz.step];
  const last = wiz.step === WIZ_STEPS.length - 1;
  const segments = WIZ_STEPS.map((_, k) =>
    `<i class="${k < wiz.step ? "on" : k === wiz.step ? "on now" : ""}"></i>`
  ).join("");
  const body = [wizCategoriesHTML, wizPercentHTML, wizReviewHTML][wiz.step]();
  const nextDisabled = wiz.step === 1 && !wizReady();

  app.innerHTML = `
    <div class="quiz-wrap wiz">
      <div class="top">
        ${railButton()}
        <div class="bar" aria-hidden="true">${segments}</div>
        <div class="count">${wiz.step + 1}/${WIZ_STEPS.length}</div>
      </div>
      <div class="split split-quiz">
        <section class="intro">
          <h2>${title}</h2>
          <p>${hint}</p>
        </section>
        <section class="panel">
          <div class="wiz-body">${body}</div>
        </section>
      </div>
      <div class="result-actions">
        <div class="skip-row">
          <button type="button" class="btn ghost" data-act="wiz-back">${icon("arrow_back")} Back</button>
          <button type="button" class="btn" id="wiz-next" data-act="${last ? "wiz-save" : "wiz-next"}"${nextDisabled ? " disabled" : ""}>
            ${last ? "Save my split" : "Next"} ${icon(last ? "check" : "arrow_forward")}
          </button>
        </div>
        <button type="button" class="btn ghost" data-act="wiz-cancel">${icon("close")} Cancel</button>
      </div>
    </div>`;
}

function updateWizReadout() {
  const status = wizStatus();
  const { valid, total } = wizTotals();
  const left = document.getElementById("wiz-left");
  if (left) {
    left.textContent = status.text;
    left.className = `wiz-left ${status.cls}`;
  }
  const seg = document.getElementById("wiz-seg");
  if (seg) seg.innerHTML = wizSegHTML();
  const fill = document.getElementById("wiz-fill");
  if (fill) fill.disabled = !(valid && total < 100);
  const next = document.getElementById("wiz-next");
  if (next && wiz.step === 1) next.disabled = !wizReady();
}

function onWizInput(el) {
  const { wizPct, wizName } = el.dataset;
  if (wizName !== undefined && wiz.extras[Number(wizName)]) {
    wiz.extras[Number(wizName)].name = el.value;
  } else if (wizPct !== undefined) {
    const k = Number(wizPct.slice(1));
    if (wizPct[0] === "b" && k < wiz.base.length) wiz.base[k] = el.value;
    else if (wizPct[0] === "x" && wiz.extras[k]) wiz.extras[k].pct = el.value;
    updateWizReadout();
  }
}

function rerenderWizard(focusSelector) {
  renderWizardScreen();
  if (focusSelector) app.querySelector(focusSelector)?.focus({ preventScroll: true });
}

function wizAddCategory(name) {
  if (wiz.extras.length >= MAX_EXTRAS) return;
  wiz.extras.push({ id: newExtraId(), name, pct: "0" });
  rerenderWizard(name ? `[data-act="wiz-add"]` : `[data-wiz-name="${wiz.extras.length - 1}"]`);
}

function wizFillRest() {
  const { valid, total } = wizTotals();
  if (!valid || total >= 100) return;
  const rest = 100 - total;
  let key;
  if (wiz.extras.length) {
    const j = wiz.extras.length - 1;
    wiz.extras[j].pct = String(parsePct(wiz.extras[j].pct) + rest);
    key = `x${j}`;
  } else {
    wiz.base[2] = String(parsePct(wiz.base[2]) + rest);
    key = "b2";
  }
  rerenderWizard(`[data-wiz-pct="${key}"]`);
}

function wizNext() {
  if (wiz.step === 0) {
    wiz.extras.forEach((x, j) => { x.name = x.name.trim().slice(0, 30) || `Expense ${j + 1}`; });
  }
  if (wiz.step === 1 && !wizReady()) return;
  wiz.step = Math.min(wiz.step + 1, WIZ_STEPS.length - 1);
  render();
}

function wizBack() {
  if (wiz.step === 0) return closeWizard();
  wiz.step--;
  render();
}

function saveWizard() {
  if (!wizReady()) return;
  const { vals } = wizTotals();
  const base = vals.slice(0, 3);
  const extras = wiz.extras.map((x, j) => ({
    id: x.id,
    name: x.name.trim().slice(0, 30) || `Expense ${j + 1}`,
    pct: vals[3 + j]
  }));
  let targetId = wiz.editId;
  const existing = targetId ? state.customs.find(c => c.id === targetId) : null;
  if (existing) {
    existing.base = base;
    existing.extras = extras;
  } else {
    targetId = newCustomId();
    state.customs.push({ id: targetId, base, extras });
  }
  state.sel = targetId;
  applyCustom();
  if (wiz.from === "result") {
    closeWizard("calc");
  } else {
    state.tab = "plan";
    closeWizard("hub");
  }
}

app.addEventListener("input", e => {
  const el = e.target;
  if (wiz && (el.dataset.wizPct !== undefined || el.dataset.wizName !== undefined)) {
    onWizInput(el);
  }
});

app.addEventListener("click", e => {
  const btn = e.target.closest("[data-act]");
  if (!btn || btn.disabled) return;
  const { act, v } = btn.dataset;

  switch (act) {
    case "wiz-new":
      openWizard("hub", null);
      break;
    case "wiz-open":
      openWizard(v === "result" ? "result" : "hub", v === "result" ? null : (v || state.sel));
      break;
    case "wiz-next":
      if (wiz) wizNext();
      break;
    case "wiz-back":
      if (wiz) wizBack();
      break;
    case "wiz-cancel":
      if (wiz) closeWizard();
      break;
    case "wiz-add":
      if (wiz) wizAddCategory("");
      break;
    case "wiz-suggest":
      if (wiz && WIZ_SUGGEST.includes(v)) wizAddCategory(v);
      break;
    case "wiz-rm":
      if (wiz) {
        wiz.extras.splice(Number(btn.dataset.i), 1);
        rerenderWizard(`[data-act="wiz-add"]`);
      }
      break;
    case "wiz-fill":
      if (wiz) wizFillRest();
      break;
    case "wiz-save":
      if (wiz && wizReady()) {
        const formula = wizTotals().vals.join("/");
        showAlertDialog({
          title: wiz.editId ? "Save changes to this split?" : "Save your custom split?",
          description: `Your ${formula} split will be saved and set as your active budget rule.`,
          cancelLabel: "Cancel",
          actionLabel: "Continue",
          onAction: saveWizard
        });
      }
      break;
  }
});
