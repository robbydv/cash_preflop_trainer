const data = window.CHART_DATA;
const ranks = data.ranks;

const chartSelect = document.querySelector("#chartSelect");
const actionPalette = document.querySelector("#actionPalette");
const matrix = document.querySelector("#matrix");
const answerSection = document.querySelector("#answerSection");
const answerMatrix = document.querySelector("#answerMatrix");
const chartTitle = document.querySelector("#chartTitle");
const activeAction = document.querySelector("#activeAction");
const resultPanel = document.querySelector("#resultPanel");
const progressText = document.querySelector("#progressText");
const accuracyText = document.querySelector("#accuracyText");
const randomButton = document.querySelector("#randomButton");
const checkButton = document.querySelector("#checkButton");
const resetButton = document.querySelector("#resetButton");

let currentChart = data.charts[0];
let selectedAction = "fold";
let userAnswers = {};
let checked = false;

function handName(row, column) {
  const first = ranks[row];
  const second = ranks[column];
  if (row === column) return `${first}${second}`;
  return row < column ? `${first}${second}s` : `${second}${first}o`;
}

function actionsForChart(chart) {
  return [...new Set(["fold", ...(chart.legendActions || Object.values(chart.answers))])];
}

function setCellAction(hand, action) {
  userAnswers[hand] = action;
  checked = false;
  resultPanel.classList.add("is-hidden");
  answerSection.classList.add("is-hidden");
  renderMatrix();
  updateProgress();
}

function colorFor(action) {
  return data.colors[action] || data.colors.fold;
}

function labelFor(action) {
  const parts = mixParts(action);
  if (parts) return `50/50: ${parts.map((part) => labelFor(part)).join(" / ")}`;
  return data.actions[action] || action;
}

function mixParts(action) {
  return data.mixes?.[action] || null;
}

function isAnswerCorrect(userAction, correctAction) {
  if (userAction === correctAction) return true;
  const parts = mixParts(correctAction);
  return Boolean(parts?.includes(userAction));
}

function renderChartOptions() {
  data.charts.forEach((chart, index) => {
    const option = document.createElement("option");
    option.value = chart.id;
    option.textContent = `${index + 1}. ${chart.title}`;
    chartSelect.append(option);
  });
}

function renderPalette() {
  actionPalette.innerHTML = "";

  actionsForChart(currentChart).forEach((action) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `action-button${selectedAction === action ? " is-active" : ""}`;
    button.innerHTML = `<span class="swatch" style="background:${colorFor(action)}"></span><span>${labelFor(action)}</span>`;
    button.addEventListener("click", () => {
      selectedAction = action;
      renderPalette();
      updateActiveAction();
    });
    actionPalette.append(button);
  });
}

function renderMatrix() {
  matrix.innerHTML = "";

  ranks.forEach((_, row) => {
    ranks.forEach((__, column) => {
      const hand = handName(row, column);
      const userAction = userAnswers[hand] || "fold";
      const correctAction = currentChart.answers[hand] || "fold";
      const shownAction = userAction;
      const isFilled = shownAction !== "fold";
      const isWrong = checked && !isAnswerCorrect(userAction, correctAction);

      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = [
        "cell",
        isFilled ? "is-filled" : "",
        checked ? "is-revealed" : "",
        isWrong ? "is-wrong" : "",
      ].join(" ");
      cell.style.background = colorFor(shownAction);
      cell.textContent = hand;
      cell.title = checked
        ? `${hand}: \u043f\u0440\u0430\u0432\u0438\u043b\u044c\u043d\u043e ${labelFor(correctAction)}, \u0432\u044b\u0431\u0440\u0430\u043d\u043e ${labelFor(userAction)}`
        : `${hand}: ${labelFor(userAction)}`;
      cell.addEventListener("click", () => setCellAction(hand, selectedAction));
      matrix.append(cell);
    });
  });
}

function renderAnswerMatrix() {
  answerMatrix.innerHTML = "";

  ranks.forEach((_, row) => {
    ranks.forEach((__, column) => {
      const hand = handName(row, column);
      const correctAction = currentChart.answers[hand] || "fold";
      const isFilled = correctAction !== "fold";
      const cell = document.createElement("button");

      cell.type = "button";
      cell.className = ["cell", isFilled ? "is-filled" : "", "is-answer"].join(" ");
      cell.style.background = colorFor(correctAction);
      cell.textContent = hand;
      cell.title = `${hand}: ${labelFor(correctAction)}`;
      cell.disabled = true;
      answerMatrix.append(cell);
    });
  });
}

function updateActiveAction() {
  activeAction.innerHTML = `
    <span>\u0412\u044b\u0431\u0440\u0430\u043d\u043d\u043e\u0435 \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435</span>
    <strong>${labelFor(selectedAction)}</strong>
  `;
}

function updateProgress() {
  const filled = Object.values(userAnswers).filter((action) => action && action !== "fold").length;
  const target = Object.values(currentChart.answers).filter((action) => action !== "fold").length;
  progressText.textContent = `${filled} / ${target}`;
  if (!checked) accuracyText.textContent = "\u0422\u043e\u0447\u043d\u043e\u0441\u0442\u044c: --";
}

function checkAnswers() {
  checked = true;
  let correct = 0;
  let wrong = 0;
  const byAction = {};
  let total = 0;

  Object.entries(currentChart.answers).forEach(([hand, answer]) => {
    const userAction = userAnswers[hand] || "fold";
    const shouldScore = answer !== "fold" || userAction !== "fold";
    if (!shouldScore) return;

    total += 1;
    if (isAnswerCorrect(userAction, answer)) {
      correct += 1;
    } else {
      wrong += 1;
      byAction[answer] = (byAction[answer] || 0) + 1;
    }
  });

  const accuracy = total ? Math.round((correct / total) * 100) : 0;
  accuracyText.textContent = `\u0422\u043e\u0447\u043d\u043e\u0441\u0442\u044c: ${accuracy}%`;
  resultPanel.classList.remove("is-hidden");
  resultPanel.innerHTML = `
    <div class="metric"><span>\u041f\u043e\u043f\u0430\u0434\u0430\u043d\u0438\u0439</span><strong>${correct}</strong></div>
    <div class="metric"><span>\u041e\u0448\u0438\u0431\u043e\u043a</span><strong>${wrong}</strong></div>
    <div class="metric"><span>\u0412 \u0432\u044b\u0431\u043e\u0440\u043a\u0435</span><strong>${total}</strong></div>
    <div class="metric"><span>\u0422\u043e\u0447\u043d\u043e\u0441\u0442\u044c</span><strong>${accuracy}%</strong></div>
    <div class="metric"><span>\u0427\u0430\u0449\u0435 \u043f\u0440\u043e\u043f\u0443\u0449\u0435\u043d\u043e</span><strong>${mostMissed(byAction)}</strong></div>
  `;
  renderMatrix();
  renderAnswerMatrix();
  answerSection.classList.remove("is-hidden");
}

function mostMissed(misses) {
  const entries = Object.entries(misses).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return "\u043d\u0435\u0442";
  return labelFor(entries[0][0]);
}

function resetAnswers() {
  userAnswers = {};
  checked = false;
  resultPanel.classList.add("is-hidden");
  answerSection.classList.add("is-hidden");
  renderMatrix();
  updateProgress();
}

function loadChart(chartId) {
  currentChart = data.charts.find((chart) => chart.id === chartId) || data.charts[0];
  chartSelect.value = currentChart.id;
  selectedAction = actionsForChart(currentChart)[0];
  userAnswers = {};
  checked = false;
  chartTitle.textContent = currentChart.title;
  renderPalette();
  updateActiveAction();
  renderMatrix();
  updateProgress();
  resultPanel.classList.add("is-hidden");
  answerSection.classList.add("is-hidden");
}

chartSelect.addEventListener("change", (event) => loadChart(event.target.value));
randomButton.addEventListener("click", () => {
  const currentIndex = data.charts.findIndex((chart) => chart.id === currentChart.id);
  let nextIndex = Math.floor(Math.random() * data.charts.length);
  if (data.charts.length > 1) {
    while (nextIndex === currentIndex) {
      nextIndex = Math.floor(Math.random() * data.charts.length);
    }
  }
  loadChart(data.charts[nextIndex].id);
});
checkButton.addEventListener("click", checkAnswers);
resetButton.addEventListener("click", resetAnswers);

renderChartOptions();
loadChart(data.charts[0].id);
