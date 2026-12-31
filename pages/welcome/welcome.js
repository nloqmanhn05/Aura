/* ==========================================================================
   Page: Welcome Screen
   ========================================================================== */

function renderWelcomeScreen() {
  const canResume = Boolean(state.resume);
  app.innerHTML = `
    <div class="welcome">
      <div class="hero">
        <img src="applogo.png" alt="Budget Rule Finder" class="logo">
        <h1>Find the budget rule that fits you</h1>
        <p>Pick a rule and see how to split your monthly income.</p>
        <ul class="steps">
          <li>${icon("recommend")}<span>Pick a rule that fits you</span></li>
          <li>${icon("pie_chart")}<span>Plan, track and set goals</span></li>
        </ul>
      </div>
      <div class="welcome-actions">
        ${canResume ? `<button class="btn" id="cont">${icon("arrow_forward")} Continue where you left off</button>` : ""}
        <button class="btn${canResume ? " ghost" : ""}" id="go">${canResume ? `${icon("refresh")} Start fresh` : `Start ${icon("arrow_forward")}`}</button>
        <div class="note">This app is a calculator. Your data stays on your device.</div>
      </div>
    </div>
  `;

  document.getElementById("go").onclick = () => {
    state.screen = "result";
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
