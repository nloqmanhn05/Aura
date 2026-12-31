/* ==========================================================================
   Page: Welcome Screen
   ========================================================================== */

function renderWelcomeScreen() {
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
        <button class="btn" id="go">Start ${icon("arrow_forward")}</button>
        <div class="note">This app is a calculator. Your data stays on your device.</div>
      </div>
    </div>
  `;

  document.getElementById("go").onclick = () => {
    state.screen = "result";
    render();
  };
}
