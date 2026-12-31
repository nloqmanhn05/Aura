/* ==========================================================================
   Hub Shell, Global Action Router & Boot Sequence
   ========================================================================== */

function tabHTML() {
  switch (state.tab) {
    case "compare": return renderComparePage();
    default: return renderPlanPage();
  }
}

function renderHubScreen() {
  applyCustom();
  app.innerHTML = `
    <div class="hub">
      <div class="top hub-top">
        ${railButton()}
        <h2>${TABS.find(t => t[0] === state.tab)[1]}</h2>
      </div>
      ${state.tab === "compare" ? "" : planPicksHTML()}
      <div id="tab-body">${tabHTML()}</div>
      <div class="hub-foot">
        <div class="note">A guide, not financial advice. Saved on this device only.</div>
      </div>
    </div>
  `;
}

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
  else if (state.tab === "compare") set("cmp-out", compareOutHTML());
}

/** Main application render controller */
function render() {
  const screenKey = state.screen + (state.screen === "wizard" && wiz ? wiz.step : "");
  app.classList.toggle("wide", state.screen === "hub");
  if (state.screen !== "wizard") wiz = null;
  if (state.screen !== "welcome" && state.screen !== "wizard") state.resume = state.screen;
  if (state.screen === "welcome" || state.screen === "quiz") railOpen = false;
  renderSidebar();

  switch (state.screen) {
    case "welcome":
      renderWelcomeScreen();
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
    case "wizard":
      renderWizardScreen();
      break;
    default:
      renderWelcomeScreen();
  }

  save();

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

loadSaved();
applyCustom();
state.screen = "welcome";
render();
