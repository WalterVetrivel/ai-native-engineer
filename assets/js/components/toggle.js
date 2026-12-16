export function initToggles() {
  document.querySelectorAll("[data-toggle]").forEach((box) => {
    const btnA = box.querySelector('[data-toggle-btn="a"]');
    const btnB = box.querySelector('[data-toggle-btn="b"]');
    const paneA = box.querySelector('[data-toggle-pane="a"]');
    const paneB = box.querySelector('[data-toggle-pane="b"]');
    if (!btnA || !btnB || !paneA || !paneB) return;

    const select = (which) => {
      const isA = which === "a";
      btnA.setAttribute("aria-pressed", isA ? "true" : "false");
      btnB.setAttribute("aria-pressed", isA ? "false" : "true");
      btnA.classList.toggle("btn-primary", isA);
      btnB.classList.toggle("btn-primary", !isA);
      if (isA) {
        paneA.removeAttribute("hidden");
        paneB.setAttribute("hidden", "");
      } else {
        paneB.removeAttribute("hidden");
        paneA.setAttribute("hidden", "");
      }
    };

    btnA.addEventListener("click", () => select("a"));
    btnB.addEventListener("click", () => select("b"));
    select("a");
  });

  // Interactive Poll / Sorter buttons
  document.querySelectorAll("[data-poll-item]").forEach((row) => {
    const answer = row.getAttribute("data-poll-answer");
    const feedback = row.querySelector("[data-poll-feedback]");
    const buttons = row.querySelectorAll("button[data-poll-choice]");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const choice = btn.getAttribute("data-poll-choice");
        const isCorrect = choice === answer;
        buttons.forEach((b) => {
          b.classList.remove("btn-primary", "btn-danger");
          b.setAttribute("aria-pressed", "false");
        });
        btn.setAttribute("aria-pressed", "true");
        btn.classList.add(isCorrect ? "btn-primary" : "btn-danger");
        if (feedback) {
          feedback.removeAttribute("hidden");
          const prefix = isCorrect ? "Correct. " : "Not quite. ";
          const baseText = feedback.getAttribute("data-explain") || feedback.textContent;
          feedback.setAttribute("data-explain", baseText);
          feedback.textContent = prefix + baseText;
        }
      });
    });
  });
}
