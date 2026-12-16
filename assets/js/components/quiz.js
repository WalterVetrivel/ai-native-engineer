// Buttons always carry an icon next to their label
function setButtonContent(btn, rootPath, iconId, label) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(svgNS, "use");
  use.setAttribute("href", `${rootPath}assets/icons/sprite.svg#${iconId}`);
  svg.appendChild(use);
  const span = document.createElement("span");
  span.textContent = label;
  btn.textContent = "";
  btn.append(svg, span);
}

export function initQuizzes(rootPath) {
  document.querySelectorAll("[data-quiz]").forEach(async (host) => {
    const slug = host.getAttribute("data-quiz");
    let questions = [];
    try {
      const resp = await fetch(`${rootPath}assets/data/quizzes/${slug}.json`);
      if (!resp.ok) return;
      questions = await resp.json();
    } catch (e) {
      return;
    }
    if (!questions.length) return;

    let current = 0;
    let score = 0;
    let answered = false;

    const card = document.createElement("div");
    card.className = "quiz-card";

    const renderQuestion = () => {
      card.textContent = "";
      if (current >= questions.length) {
        const doneTitle = document.createElement("h3");
        doneTitle.textContent = `Score: ${score} of ${questions.length}`;
        card.appendChild(doneTitle);

        const summary = document.createElement("p");
        summary.textContent = score === questions.length
          ? "Every answer matched. You have this topic down."
          : "Review the explanations for any question you missed, then try again.";
        card.appendChild(summary);

        const restartBtn = document.createElement("button");
        restartBtn.type = "button";
        restartBtn.className = "btn btn-primary";
        setButtonContent(restartBtn, rootPath, "i-reset", "Start again");
        restartBtn.addEventListener("click", () => {
          current = 0;
          score = 0;
          answered = false;
          renderQuestion();
        });
        card.appendChild(restartBtn);
        return;
      }

      const q = questions[current];
      const prog = document.createElement("div");
      prog.className = "quiz-progress";
      prog.textContent = `Question ${current + 1} of ${questions.length} · Score: ${score}`;
      card.appendChild(prog);

      const qText = document.createElement("div");
      qText.className = "quiz-question";
      qText.textContent = q.question;
      card.appendChild(qText);

      const form = document.createElement("form");
      const optsWrap = document.createElement("div");
      optsWrap.className = "quiz-options";

      const radioName = `quiz-${slug}-${current}`;
      const labels = [];

      q.options.forEach((opt, idx) => {
        const lbl = document.createElement("label");
        lbl.className = "quiz-option-label";
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = radioName;
        radio.value = String(idx);
        const span = document.createElement("span");
        span.textContent = opt;
        lbl.appendChild(radio);
        lbl.appendChild(span);
        optsWrap.appendChild(lbl);
        labels.push(lbl);
      });
      form.appendChild(optsWrap);

      const feedback = document.createElement("div");
      feedback.className = "quiz-feedback";
      feedback.setAttribute("role", "status");
      feedback.setAttribute("aria-live", "polite");
      feedback.setAttribute("hidden", "");
      form.appendChild(feedback);

      const actions = document.createElement("div");
      actions.className = "quiz-actions";

      const checkBtn = document.createElement("button");
      checkBtn.type = "submit";
      checkBtn.className = "btn btn-primary";
      setButtonContent(checkBtn, rootPath, "i-check", "Check answer");

      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "btn btn-secondary";
      setButtonContent(nextBtn, rootPath, "i-arrow-right", current === questions.length - 1 ? "See score" : "Next question");
      nextBtn.setAttribute("hidden", "");

      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "btn";
      setButtonContent(resetBtn, rootPath, "i-reset", "Start again");
      resetBtn.addEventListener("click", () => {
        current = 0;
        score = 0;
        answered = false;
        renderQuestion();
      });

      actions.appendChild(checkBtn);
      actions.appendChild(nextBtn);
      actions.appendChild(resetBtn);
      form.appendChild(actions);

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        if (answered) return;
        const selected = form.querySelector(`input[name="${radioName}"]:checked`);
        if (!selected) {
          feedback.removeAttribute("hidden");
          feedback.textContent = "Choose an answer first.";
          return;
        }
        answered = true;
        const chosen = Number(selected.value);
        const isCorrect = chosen === q.answer;
        if (isCorrect) score += 1;
        labels[q.answer].classList.add("is-correct");
        if (!isCorrect) labels[chosen].classList.add("is-wrong");

        feedback.removeAttribute("hidden");
        feedback.textContent = (isCorrect ? "Correct. " : "Not quite. ") + q.explanation;
        checkBtn.setAttribute("disabled", "");
        nextBtn.removeAttribute("hidden");
        nextBtn.focus();
      });

      nextBtn.addEventListener("click", () => {
        current += 1;
        answered = false;
        renderQuestion();
      });

      card.appendChild(form);
    };

    host.textContent = "";
    host.appendChild(card);
    renderQuestion();
  });
}
