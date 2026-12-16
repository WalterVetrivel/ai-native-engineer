import { showToast } from "./toast.js";

function makeIcon(rootPath, iconId) {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("class", "icon icon-sm");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(svgNS, "use");
  use.setAttribute("href", rootPath + "assets/icons/sprite.svg#" + iconId);
  svg.appendChild(use);
  return svg;
}

export function initCopyBlocks(rootPath) {
  const blocks = document.querySelectorAll("pre[data-copy]");
  blocks.forEach((pre) => {
    const codeEl = pre.querySelector("code");
    if (!codeEl) return;
    const rawText = codeEl.textContent || "";
    const lang = pre.getAttribute("data-lang") || "";
    const filename = pre.getAttribute("data-file") || "";
    const isExample = pre.hasAttribute("data-example");

    // Wrap pre inside .code-block if not already wrapped
    let wrapper = pre.closest(".code-block");
    if (!wrapper) {
      wrapper = document.createElement("div");
      wrapper.className = "code-block";
      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);
    }

    // Build header bar
    const header = document.createElement("div");
    header.className = "code-header";

    const meta = document.createElement("div");
    meta.className = "code-meta";
    if (isExample) {
      const ex = document.createElement("span");
      ex.className = "badge badge-yellow";
      ex.textContent = "Example";
      meta.appendChild(ex);
    }
    const label = document.createElement("span");
    label.textContent = filename || lang || "Code";
    meta.appendChild(label);
    header.appendChild(meta);

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "code-copy-btn";
    copyBtn.appendChild(makeIcon(rootPath, "i-copy"));
    const btnText = document.createElement("span");
    btnText.textContent = "Copy";
    copyBtn.appendChild(btnText);

    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(rawText.trimEnd());
        showToast("Copied to clipboard");
        btnText.textContent = "Copied";
        setTimeout(() => { btnText.textContent = "Copy"; }, 1800);
      } catch (e) {
        showToast("Select and press Ctrl+C to copy");
      }
    });

    header.appendChild(copyBtn);
    wrapper.insertBefore(header, pre);

    // Dim # and // comment lines safely using DOM text nodes
    const lines = rawText.split("\n");
    codeEl.textContent = "";
    lines.forEach((line, idx) => {
      const trimmed = line.trimStart();
      if (trimmed.startsWith("# ") || trimmed.startsWith("// ") || trimmed === "#") {
        const span = document.createElement("span");
        span.className = "code-comment-line";
        span.textContent = line;
        codeEl.appendChild(span);
      } else {
        codeEl.appendChild(document.createTextNode(line));
      }
      if (idx < lines.length - 1) {
        codeEl.appendChild(document.createTextNode("\n"));
      }
    });
  });
}
