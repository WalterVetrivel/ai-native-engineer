export function initDiagrams(rootPath) {
  document.querySelectorAll("figure[data-diagram]").forEach(async (fig) => {
    const name = fig.getAttribute("data-diagram");
    let data = null;
    try {
      const resp = await fetch(`${rootPath}assets/data/diagrams/${name}.json`);
      if (!resp.ok) return;
      data = await resp.json();
    } catch (e) {
      return;
    }
    if (!data || !Array.isArray(data.parts) || !data.parts.length) return;

    const nodes = Array.from(fig.querySelectorAll("[data-part]"));
    const detailTitle = fig.querySelector("[data-detail-title]");
    const detailBody = fig.querySelector("[data-detail-body]");
    const detailMeta = fig.querySelector("[data-detail-meta]");
    const textAlt = fig.querySelector(".diagram-text-alt");
    const textBtn = fig.querySelector("[data-toggle-text-alt]");

    if (textAlt && textBtn) {
      textAlt.setAttribute("hidden", "");
      textBtn.setAttribute("aria-expanded", "false");
      textBtn.textContent = "Show as text";
      textBtn.addEventListener("click", () => {
        const isHidden = textAlt.hasAttribute("hidden");
        if (isHidden) {
          textAlt.removeAttribute("hidden");
          textBtn.setAttribute("aria-expanded", "true");
          textBtn.textContent = "Hide text version";
        } else {
          textAlt.setAttribute("hidden", "");
          textBtn.setAttribute("aria-expanded", "false");
          textBtn.textContent = "Show as text";
        }
      });
    }

    const selectPart = (partId) => {
      const part = data.parts.find((p) => p.id === partId) || data.parts[0];
      nodes.forEach((n) => {
        const isMatch = n.getAttribute("data-part") === part.id;
        n.classList.toggle("is-selected", isMatch);
        n.setAttribute("aria-pressed", isMatch ? "true" : "false");
      });
      if (detailTitle) detailTitle.textContent = part.label;
      if (detailBody) detailBody.textContent = part.detail;
      if (detailMeta) {
        detailMeta.textContent = "";
        if (part.example) {
          const ex = document.createElement("p");
          const strong = document.createElement("strong");
          strong.textContent = "Example: ";
          ex.appendChild(strong);
          ex.appendChild(document.createTextNode(part.example));
          detailMeta.appendChild(ex);
        }
        if (part.link && part.linkLabel) {
          const a = document.createElement("a");
          a.className = "btn btn-sm";
          a.href = rootPath + part.link;
          a.textContent = part.linkLabel;
          detailMeta.appendChild(a);
        }
      }
    };

    nodes.forEach((node, idx) => {
      node.setAttribute("tabindex", "0");
      node.setAttribute("role", "button");
      node.addEventListener("click", () => selectPart(node.getAttribute("data-part")));
      node.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectPart(node.getAttribute("data-part"));
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          const next = nodes[(idx + 1) % nodes.length];
          next.focus();
          selectPart(next.getAttribute("data-part"));
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          const prev = nodes[(idx - 1 + nodes.length) % nodes.length];
          prev.focus();
          selectPart(prev.getAttribute("data-part"));
        }
      });
    });

    selectPart(data.parts[0].id);
  });
}
