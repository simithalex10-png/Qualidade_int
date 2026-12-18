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
