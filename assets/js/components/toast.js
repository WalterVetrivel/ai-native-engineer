let toastRegion = null;
let toastTimer = null;

export function showToast(message) {
  if (!toastRegion) {
    toastRegion = document.createElement("div");
    toastRegion.className = "toast-region";
    toastRegion.setAttribute("role", "status");
    toastRegion.setAttribute("aria-live", "polite");
    document.body.appendChild(toastRegion);
  }
  toastRegion.textContent = "";
  const box = document.createElement("div");
  box.className = "toast-msg";
  box.textContent = message;
  toastRegion.appendChild(box);
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (toastRegion) toastRegion.textContent = "";
  }, 2400);
}
