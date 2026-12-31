/* ==========================================================================
   Page: Rule Selection (Result) Screen
   ========================================================================== */

function renderResultScreen() {
  let html = `
    <div class="result-wrap">
      <div class="top">
        ${railButton()}
        <h2>Choose a rule</h2>
      </div>
      <div class="why">${icon("lightbulb")}<span>Pick a rule below to calculate your income split.</span></div>
      <section class="panel">
  `;

  ["A", "B"].forEach(key => {
    const rule = RULES[key];
    const isSelected = state.sel === key;

    html += `
      <button class="rule${isSelected ? " on" : ""}" data-k="${key}">
        <h3>${rule.name}</h3>
        <p>${rule.sum}</p>
        <div class="seg" aria-hidden="true">
          ${rule.parts.map(p => `<i style="width:${p[1]}%;background:var(${p[3]})"></i>`).join("")}
        </div>
        <div class="chips">
          ${rule.parts.map(p => `<span><i class="dot" style="background:var(${p[3]})"></i>${p[1]}% ${p[0].toLowerCase()}</span>`).join("")}
        </div>
      </button>
    `;
  });

  html += `
    <div class="spacer"></div>
    <div class="result-actions">
      <button class="btn" id="cf">Confirm ${RULES[state.sel].name} ${icon("arrow_forward")}</button>
      <button type="button" class="btn ghost" data-act="wiz-open" data-v="result">${icon("tune")} Build my own split</button>
    </div>
    </section>
    </div>
  `;

  app.innerHTML = html;

  app.querySelectorAll(".rule").forEach(ruleCard => {
    ruleCard.onclick = () => {
      state.sel = ruleCard.dataset.k;
      app.querySelectorAll(".rule").forEach(card => {
        card.classList.toggle("on", card === ruleCard);
      });
      document.getElementById("cf").innerHTML = `Confirm ${RULES[state.sel].name} ${icon("arrow_forward")}`;
      save();
    };
  });

  document.getElementById("cf").onclick = () => {
    state.screen = "calc";
    render();
  };
}
