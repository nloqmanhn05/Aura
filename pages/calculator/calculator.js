/* ==========================================================================
   Page: Income Calculator Screen
   ========================================================================== */

function calcListHTML(showAmounts) {
  return RULES[state.sel].parts.map(part => `
    <div class="row">
      <div class="n">
        <b>${part[0]}</b>
        <span>${part[2]}</span>
      </div>
      <div class="v">
        ${showAmounts ? `<b>${formatCurrency((state.income * part[1]) / 100)}</b><span>${part[1]}%</span>` : `<b>${part[1]}%</b>`}
      </div>
    </div>`).join("");
}

function renderCalcScreen() {
  app.innerHTML = `
    <div class="split split-calc">
      <section class="intro">
        <div class="top">
          ${railButton()}
          <h2>Calculator</h2>
        </div>
        <div class="breakdown-grid" id="calc-list">${calcListHTML(false)}</div>
        <label class="in">
          <span>Monthly income</span>
          <div class="amt">
            <b>RM</b>
            <input id="inc" type="number" inputmode="decimal" min="0" placeholder="e.g. 3000" aria-label="Monthly income in RM">
          </div>
        </label>
        <button class="btn" id="cl">${icon("calculate")} Calculate</button>
      </section>
      <section class="panel">
        <div class="detail" id="det">${emptyState("Your split will appear here.")}</div>
        <div class="result-actions">
          <div class="note">A guide, not financial advice.</div>
        </div>
      </section>
    </div>
  `;

  const incomeInput = document.getElementById("inc");
  const detailBox = document.getElementById("det");
  const listBox = document.getElementById("calc-list");

  if (state.income > 0) incomeInput.value = String(state.income);

  incomeInput.oninput = () => {
    if (!incomeInput.value) {
      detailBox.innerHTML = emptyState("Your split will appear here.");
      if (listBox) listBox.innerHTML = calcListHTML(false);
    }
  };

  incomeInput.onkeydown = e => {
    if (e.key === "Enter") {
      document.getElementById("cl").click();
    }
  };

  document.getElementById("cl").onclick = () => {
    const value = parseFloat(incomeInput.value);
    if (!(value > 0)) {
      detailBox.innerHTML = emptyState("Enter your monthly income to calculate.");
      incomeInput.focus();
      return;
    }

    state.income = value;
    save();
    renderDetailBreakdown();
    detailBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };
}

function renderDetailBreakdown() {
  const currentRule = RULES[state.sel];
  const detailBox = document.getElementById("det");
  const listBox = document.getElementById("calc-list");
  if (listBox) listBox.innerHTML = calcListHTML(true);

  const topPart = [...currentRule.parts].sort((a, b) => b[1] - a[1])[0];
  const topAmt = topPart ? formatCurrency((state.income * topPart[1]) / 100) : "";

  const donut = donutHTML(
    currentRule.parts.map(p => ({
      label: p[0],
      pct: p[1],
      color: p[3],
      amt: formatCurrency((state.income * p[1]) / 100)
    })),
    formatCurrency(state.income),
    "per month",
    {
      card: true,
      title: "Monthly Breakdown",
      description: `${formatCurrency(state.income)} per month`,
      footerLead: topPart ? `${topPart[0]}: ${topAmt} (${topPart[1]}%)` : "",
      footerSub: `Showing monthly split across ${currentRule.parts.length} categories`
    }
  );

  if (!detailBox.querySelector(".donut")) {
    detailBox.innerHTML = `
      <div class="detail-head">
        <h2>${currentRule.name}</h2>
      </div>
      <div class="donut-layout donut-only">
        ${donut}
      </div>`;
    detailBox.classList.remove("reveal");
    void detailBox.offsetWidth;
    detailBox.classList.add("reveal");
  } else {
    const heading = detailBox.querySelector("h2");
    if (heading) heading.textContent = currentRule.name;
    const layout = detailBox.querySelector(".donut-layout");
    if (layout) layout.innerHTML = donut;
  }
}
