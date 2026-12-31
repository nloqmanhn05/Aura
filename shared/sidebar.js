/* ==========================================================================
   Navigation Rail / Sidebar (Desktop Sticky + Mobile Off-Canvas Drawer)
   ========================================================================== */

const RAIL_KEY = "aura.rail";
let railOpen = false;
let railCollapsed = (() => {
  try { return localStorage.getItem(RAIL_KEY) === "1"; } catch (_) { return false; }
})();

const railButton = () =>
  `<button type="button" class="icon-btn rail-mobile-btn" data-act="rail-open" aria-label="Open menu" title="Menu">${icon("menu")}</button>`;

function renderSidebar() {
  const shell = document.getElementById("shell");
  const rail = document.getElementById("rail");
  const backdrop = document.getElementById("rail-backdrop");
  if (!shell || !rail || !backdrop) return;

  const show = state.screen !== "welcome" && state.screen !== "quiz";
  shell.classList.toggle("has-rail", show);
  shell.classList.toggle("rail-open", show && railOpen);
  shell.classList.toggle("rail-collapsed", show && railCollapsed);
  rail.hidden = !show;
  backdrop.hidden = !(show && railOpen);
  if (!show) {
    rail.innerHTML = "";
    return;
  }

  const navItem = (act, ic, label, active) => `
    <button type="button" class="rail-link" data-act="${act}" title="${label}"${active ? ' aria-current="page"' : ""}>
      ${icon(ic)}<span class="rail-lbl">${label}</span>
    </button>`;

  rail.innerHTML = `
    <div class="rail-head">
      <div class="rail-brand">
        <img class="rail-logo" src="applogo.png" alt="" width="24" height="24">
        <span class="rail-lbl">Aura</span>
      </div>
      <button type="button" class="icon-btn plain rail-collapse-btn" data-act="rail-toggle" aria-label="${railCollapsed ? "Expand sidebar" : "Collapse sidebar"}" title="${railCollapsed ? "Expand sidebar" : "Collapse sidebar"}" aria-expanded="${!railCollapsed}">
        ${icon(railCollapsed ? "chevron_right" : "chevron_left")}
      </button>
      <button type="button" class="icon-btn plain rail-close-btn" data-act="rail-close" aria-label="Close menu" title="Close">
        ${icon("close")}
      </button>
    </div>
    <nav class="rail-nav" aria-label="Main">
      ${navItem("nav-calc", "calculate", "Calculator", state.screen === "calc")}
      ${navItem("nav-hub", "pie_chart", "Plan", (state.screen === "hub" && state.tab !== "compare") || state.screen === "wizard")}
      ${navItem("nav-compare", "compare_arrows", "Compare rules", state.screen === "hub" && state.tab === "compare")}
    </nav>
    <div class="rail-sec">
      ${navItem("theme", themeIcon(), getTheme() === "light" ? "Dark mode" : "Light mode", false)}
    </div>
  `;
}

document.addEventListener("click", e => {
  const actBtn = e.target.closest("#rail [data-act], #rail-backdrop[data-act], .rail-mobile-btn[data-act]");
  if (!actBtn) return;
  const { act } = actBtn.dataset;
  if (act === "nav-calc") {
    railOpen = false;
    state.screen = "calc";
    render();
  } else if (act === "nav-hub") {
    railOpen = false;
    state.screen = "hub";
    state.tab = "plan";
    render();
  } else if (act === "nav-compare") {
    railOpen = false;
    state.screen = "hub";
    state.tab = "compare";
    render();
  } else if (act === "rail-open") {
    railOpen = true;
    renderSidebar();
  } else if (act === "rail-close") {
    railOpen = false;
    renderSidebar();
  } else if (act === "rail-toggle") {
    railCollapsed = !railCollapsed;
    try { localStorage.setItem(RAIL_KEY, railCollapsed ? "1" : "0"); } catch (_) { /* storage blocked */ }
    renderSidebar();
  } else if (act === "theme") {
    setTheme(getTheme() === "light" ? "dark" : "light");
    renderSidebar();
  }
});
