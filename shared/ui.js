/* ==========================================================================
   Shared UI Helpers, Pie Chart, Combobox & AlertDialog
   ========================================================================== */

const esc = s => String(s).replace(/[&<>"']/g, c => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
));

const icon = name => `<span class="ic" aria-hidden="true">${name}</span>`;
const emptyState = msg => `<div class="empty"><p>${msg}</p></div>`;

const THEME_KEY = "aura.theme";
const THEME_COLOR = { light: "#FFFFFF", dark: "#0E0E0E" };
const getTheme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

function setTheme(t) {
  const theme = t === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch (_) { /* storage blocked */ }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[theme]);
}

const themeIcon = () => (getTheme() === "light" ? "dark_mode" : "light_mode");

function formatCurrency(n) {
  return "RM" + Number(n).toLocaleString("en-MY", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
}
const fmt = formatCurrency;

const iconButton = (ic, label, attrs = "", cls = "") =>
  `<button type="button" class="icon-btn${cls ? ` ${cls}` : ""}" aria-label="${esc(label)}" title="${esc(label)}" ${attrs}>${icon(ic)}</button>`;

const cardHead = (title, actions = "") =>
  `<div class="card-head"><h3>${title}</h3>${actions ? `<div class="card-acts">${actions}</div>` : ""}</div>`;

/** Pie wedge SVG path helper (center 180,135; r=82). */
function donutArcPath(startAngle, endAngle, r = 82, cx = 180, cy = 135) {
  const rad = deg => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startAngle));
  const y1 = cy + r * Math.sin(rad(startAngle));
  const x2 = cx + r * Math.cos(rad(endAngle));
  const y2 = cy + r * Math.sin(rad(endAngle));
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
}

/** SVG pie chart with outer percentage labels (ChartPieLabel style). */
function donutHTML(slices, centerTop, centerSub = "", opts = {}) {
  const cx = 180;
  const cy = 135;
  const r = 82;
  const rLine = 94;
  const rText = 101;

  const nonZero = slices.filter(s => s.pct > 0);
  const total = nonZero.reduce((sum, s) => sum + s.pct, 0) || 100;
  let angle = 0;
  const arcs = [];
  const labels = [];

  nonZero.forEach((s, idx) => {
    const sweep = (s.pct / total) * 360;
    const isFull = nonZero.length === 1 || sweep >= 359.99;
    const amtAttr = s.amt !== undefined ? ` data-tip-amt="${esc(s.amt)}"` : "";
    const common = `class="donut-arc" data-slice-idx="${idx}" fill="var(${s.color})" stroke="var(--card-bg)" stroke-width="2" stroke-linejoin="round" data-tip-label="${esc(s.label)}" data-tip-pct="${s.pct}" data-tip-color="${s.color}"${amtAttr}`;

    arcs.push(isFull
      ? `<circle cx="${cx}" cy="${cy}" r="${r}" ${common}></circle>`
      : `<path d="${donutArcPath(angle, angle + sweep, r, cx, cy)}" ${common}></path>`);

    const midAngle = angle + sweep / 2;
    const rad = ((midAngle - 90) * Math.PI) / 180;
    const cosA = Math.cos(rad);
    const sinA = Math.sin(rad);
    const x1 = (cx + r * cosA).toFixed(1);
    const y1 = (cy + r * sinA).toFixed(1);
    const x2 = (cx + rLine * cosA).toFixed(1);
    const y2 = (cy + rLine * sinA).toFixed(1);
    const tx = (cx + rText * cosA).toFixed(1);
    const ty = (cy + rText * sinA).toFixed(1);
    const anchor = Math.abs(cosA) < 0.15 ? "middle" : cosA > 0 ? "start" : "end";

    labels.push(`
      <g class="donut-label-group" data-slice-idx="${idx}">
        <line class="donut-label-line" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(${s.color})"></line>
        <text class="donut-label-text" x="${tx}" y="${ty}" text-anchor="${anchor}" dominant-baseline="central">${s.pct}%</text>
      </g>`);

    angle += sweep;
  });

  const chartSvg = `
    <div class="donut-wrap">
      <svg class="donut" viewBox="0 0 360 270" role="img" aria-label="${esc(centerTop)} ${esc(centerSub)}">
        ${arcs.join("")}
        ${labels.join("")}
      </svg>
      <div class="donut-tip" hidden></div>
    </div>`;

  if (!opts.card) return chartSvg;

  const headHtml = opts.title || opts.description
    ? `<div class="pie-card-head">
        ${opts.title ? `<h3 class="pie-card-title">${esc(opts.title)}</h3>` : ""}
        ${opts.description ? `<p class="pie-card-desc">${esc(opts.description)}</p>` : ""}
      </div>`
    : "";

  const footHtml = opts.footerLead || opts.footerSub
    ? `<div class="pie-card-foot">
        ${opts.footerLead ? `<div class="pie-card-lead"><span>${esc(opts.footerLead)}</span>${icon(opts.footerIcon || "trending_up")}</div>` : ""}
        ${opts.footerSub ? `<div class="pie-card-sub">${esc(opts.footerSub)}</div>` : ""}
      </div>`
    : "";

  return `
    <div class="pie-card">
      ${headHtml}
      <div class="pie-card-body">${chartSvg}</div>
      ${footHtml}
    </div>`;
}

function updateDonutTip(e) {
  const arc = e.target.closest(".donut-arc");
  if (!arc) return;
  const wrap = arc.closest(".donut-wrap");
  const svg = wrap.querySelector(".donut");
  const tip = wrap.querySelector(".donut-tip");
  if (!svg || !tip) return;

  const activeIdx = arc.dataset.sliceIdx;
  svg.classList.add("is-hovering");
  svg.querySelectorAll(".donut-arc").forEach(el => el.classList.toggle("is-active", el === arc));
  svg.querySelectorAll(".donut-label-group").forEach(el => el.classList.toggle("is-active", el.dataset.sliceIdx === activeIdx));

  const { tipLabel, tipPct, tipColor, tipAmt } = arc.dataset;
  const val = tipAmt ? `${tipAmt} · ${tipPct}%` : `${tipPct}%`;
  tip.innerHTML = `<i class="donut-swatch" style="background:var(${tipColor})"></i><span class="donut-tip-lbl">${esc(tipLabel)}</span><b>${esc(val)}</b>`;
  tip.hidden = false;

  const rect = wrap.getBoundingClientRect();
  const x = Math.min(Math.max(e.clientX - rect.left, 16), rect.width - 16);
  const y = Math.max(e.clientY - rect.top - 12, 12);
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
}

app.addEventListener("pointerover", updateDonutTip);
app.addEventListener("pointermove", updateDonutTip);
app.addEventListener("pointerout", e => {
  const arc = e.target.closest(".donut-arc");
  if (!arc) return;
  const wrap = arc.closest(".donut-wrap");
  wrap.querySelector(".donut")?.classList.remove("is-hovering");
  wrap.querySelectorAll(".donut-arc.is-active, .donut-label-group.is-active").forEach(el => el.classList.remove("is-active"));
  const tip = wrap.querySelector(".donut-tip");
  if (tip) tip.hidden = true;
});

/** Searchable Combobox HTML */
function comboboxHTML(path, map, current, label) {
  const id = `cbx-${path.replace(/[^a-z0-9]/gi, "-")}`;
  const currentLabel = has(map, current) ? map[current] : "";
  const items = Object.entries(map).map(([k, v]) => `
    <button type="button" class="cbx-item${k === current ? " is-selected" : ""}" role="option" aria-selected="${k === current}" data-cbx-val="${esc(k)}" data-cbx-label="${esc(v)}">
      <span>${esc(v)}</span>
      <span class="ic cbx-check" aria-hidden="true">${k === current ? "check" : ""}</span>
    </button>`).join("");
  return `
    <div class="cbx" data-cbx="${esc(path)}">
      <input type="text" class="fld cbx-input" role="combobox" autocomplete="off"
        aria-expanded="false" aria-controls="${id}-list" aria-autocomplete="list"
        aria-label="${esc(label)}" title="${esc(label)}" placeholder="${esc(label)}"
        value="${esc(currentLabel)}" data-cbx-input>
      <button type="button" class="cbx-trigger" tabindex="-1" aria-label="Toggle ${esc(label)}" data-cbx-toggle>
        ${icon("expand_more")}
      </button>
      <div class="cbx-pop" hidden>
        <div class="cbx-list" role="listbox" id="${id}-list">${items}</div>
        <div class="cbx-empty" hidden>No items found.</div>
      </div>
    </div>`;
}

function cbxRestore(cbx) {
  const input = cbx.querySelector("[data-cbx-input]");
  const selected = cbx.querySelector(".cbx-item.is-selected");
  if (input && selected) input.value = selected.dataset.cbxLabel || "";
}

function cbxFilter(cbx, query) {
  const q = query.trim().toLowerCase();
  const items = Array.from(cbx.querySelectorAll(".cbx-item"));
  let shown = 0;
  items.forEach(item => {
    const match = !q || (item.dataset.cbxLabel || "").toLowerCase().includes(q);
    item.hidden = !match;
    item.classList.remove("is-active");
    if (match) shown++;
  });
  const empty = cbx.querySelector(".cbx-empty");
  if (empty) empty.hidden = shown > 0;
}

function cbxClose(cbx, restore = true) {
  if (!cbx.classList.contains("open")) return;
  cbx.classList.remove("open");
  cbx.querySelector(".cbx-pop").hidden = true;
  cbx.querySelector("[data-cbx-input]")?.setAttribute("aria-expanded", "false");
  cbx.querySelectorAll(".cbx-item.is-active").forEach(el => el.classList.remove("is-active"));
  if (restore) cbxRestore(cbx);
}

function cbxCloseAll(except = null) {
  app.querySelectorAll(".cbx.open").forEach(cbx => {
    if (cbx !== except) cbxClose(cbx, true);
  });
}

function cbxOpen(cbx) {
  cbxCloseAll(cbx);
  if (!cbx.classList.contains("open")) {
    cbx.classList.add("open");
    cbx.querySelector(".cbx-pop").hidden = false;
    cbx.querySelector("[data-cbx-input]")?.setAttribute("aria-expanded", "true");
    cbxFilter(cbx, "");
  }
}

function cbxSelect(cbx, item) {
  const path = cbx.dataset.cbx;
  const val = item.dataset.cbxVal;
  const label = item.dataset.cbxLabel || "";
  cbx.querySelectorAll(".cbx-item").forEach(el => {
    const isSel = el === item;
    el.classList.toggle("is-selected", isSel);
    el.setAttribute("aria-selected", String(isSel));
    const check = el.querySelector(".cbx-check");
    if (check) check.textContent = isSel ? "check" : "";
  });
  const input = cbx.querySelector("[data-cbx-input]");
  if (input) input.value = label;
  setPath(path, val);
  save();
  refreshOutputs();
  cbxClose(cbx, false);
}

app.addEventListener("focusin", e => {
  const input = e.target.closest("[data-cbx-input]");
  if (!input) return;
  const cbx = input.closest(".cbx");
  cbxOpen(cbx);
  input.select();
});

app.addEventListener("input", e => {
  const input = e.target.closest("[data-cbx-input]");
  if (!input) return;
  const cbx = input.closest(".cbx");
  cbxOpen(cbx);
  cbxFilter(cbx, input.value);
});

app.addEventListener("click", e => {
  const toggle = e.target.closest("[data-cbx-toggle]");
  if (toggle) {
    const cbx = toggle.closest(".cbx");
    if (cbx.classList.contains("open")) cbxClose(cbx, true);
    else {
      cbxOpen(cbx);
      cbx.querySelector("[data-cbx-input]")?.focus();
    }
    return;
  }
  const item = e.target.closest(".cbx-item");
  if (item) cbxSelect(item.closest(".cbx"), item);
});

app.addEventListener("keydown", e => {
  const input = e.target.closest("[data-cbx-input]");
  if (!input) return;
  const cbx = input.closest(".cbx");
  const visible = Array.from(cbx.querySelectorAll(".cbx-item")).filter(el => !el.hidden);
  if (e.key === "Escape") {
    cbxClose(cbx, true);
    input.blur();
  } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    cbxOpen(cbx);
    if (!visible.length) return;
    const at = visible.findIndex(el => el.classList.contains("is-active"));
    const next = e.key === "ArrowDown"
      ? (at + 1) % visible.length
      : (at <= 0 ? visible.length - 1 : at - 1);
    visible.forEach((el, idx) => el.classList.toggle("is-active", idx === next));
    visible[next].scrollIntoView({ block: "nearest" });
  } else if (e.key === "Enter" && cbx.classList.contains("open")) {
    const active = visible.find(el => el.classList.contains("is-active")) || visible[0];
    if (active) {
      e.preventDefault();
      cbxSelect(cbx, active);
    }
  }
});

document.addEventListener("click", e => {
  if (!e.target.closest(".cbx")) cbxCloseAll();
});

/** Shadcn/ui-style confirmation AlertDialog. */
function showAlertDialog({ title, description, cancelLabel = "Cancel", actionLabel = "Continue", actionVariant = "", onAction }) {
  document.querySelector(".alert-backdrop")?.remove();
  const backdrop = document.createElement("div");
  backdrop.className = "alert-backdrop";
  const actionCls = actionVariant === "danger" ? "btn sm danger" : "btn sm";
  backdrop.innerHTML = `
    <div class="alert-dialog" role="alertdialog" aria-modal="true" aria-labelledby="alert-title" aria-describedby="alert-desc">
      <div class="alert-head">
        <h3 id="alert-title">${esc(title)}</h3>
        <p id="alert-desc">${esc(description)}</p>
      </div>
      <div class="alert-foot">
        <button type="button" class="btn ghost sm" data-alert="cancel">${esc(cancelLabel)}</button>
        <button type="button" class="${actionCls}" data-alert="action">${esc(actionLabel)}</button>
      </div>
    </div>`;

  const close = () => {
    document.removeEventListener("keydown", onKey);
    backdrop.remove();
  };
  const onKey = e => {
    if (e.key === "Escape") close();
  };

  backdrop.addEventListener("click", e => {
    if (e.target === backdrop || e.target.closest('[data-alert="cancel"]')) close();
    else if (e.target.closest('[data-alert="action"]')) {
      close();
      onAction?.();
    }
  });
  document.addEventListener("keydown", onKey);
  document.body.appendChild(backdrop);
  backdrop.querySelector('[data-alert="action"]')?.focus();
}
