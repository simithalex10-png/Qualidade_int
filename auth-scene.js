/* Small, accessible interactions for the QI login screen. */
document.addEventListener("click", (event) => {
  const toggle = event.target.closest("[data-toggle-password]");
  if (!toggle) return;
  const input = document.getElementById(toggle.dataset.togglePassword);
  if (!input) return;
  const visible = input.type === "password";
  input.type = visible ? "text" : "password";
  toggle.setAttribute("aria-label", visible ? "Ocultar senha" : "Mostrar senha");
  toggle.textContent = visible ? "⊘" : "◉";
});

(() => {
  const email = document.getElementById("lEmail");
  const remember = document.getElementById("qiRemember");
  const form = document.getElementById("loginForm");
  if (!email || !remember || !form) return;

  try {
    const savedEmail = localStorage.getItem("qi.rememberedEmail");
    if (savedEmail) {
      email.value = savedEmail;
      remember.checked = true;
    }
  } catch {
    // Storage may be unavailable in private or restricted browsing modes.
  }

  form.addEventListener("submit", () => {
    try {
      if (remember.checked) localStorage.setItem("qi.rememberedEmail", email.value.trim());
      else localStorage.removeItem("qi.rememberedEmail");
    } catch {
      // Login continues normally if browser storage is unavailable.
    }
  });
})();
