(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Pointer glow is decorative only and is disabled on touch devices.
  if (finePointer && !reduceMotion) {
    const glow = document.createElement("div");
    glow.className = "qi-pointer-glow";
    glow.setAttribute("aria-hidden", "true");
    document.body.appendChild(glow);

    let frame = 0;
    let x = -200;
    let y = -200;
    window.addEventListener("pointermove", (event) => {
      x = event.clientX;
      y = event.clientY;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        frame = 0;
      });
    }, { passive: true });
  }

  // Gentle tilt follows the pointer on desktop; touch remains stable.
  if (finePointer && !reduceMotion) {
    const tiltSelector = ".auth-card, .kpi, .mini-stat, .dashboard-info, .panel, .dashboard-mascot";
    document.addEventListener("pointermove", (event) => {
      const card = event.target instanceof Element ? event.target.closest(tiltSelector) : null;
      if (!card || card.closest(".modal")) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      const strength = card.classList.contains("auth-card") ? 2.2 : 1.05;
      card.style.setProperty("--qi-tilt-x", ((0.5 - py) * strength).toFixed(2) + "deg");
      card.style.setProperty("--qi-tilt-y", ((px - 0.5) * strength).toFixed(2) + "deg");
      card.classList.add("qi-tilting");
    }, { passive: true });

    document.addEventListener("pointerout", (event) => {
      const card = event.target instanceof Element ? event.target.closest(tiltSelector) : null;
      if (!card || (event.relatedTarget instanceof Node && card.contains(event.relatedTarget))) return;
      card.classList.remove("qi-tilting");
      card.style.removeProperty("--qi-tilt-x");
      card.style.removeProperty("--qi-tilt-y");
    }, { passive: true });
  }

  const authStory = document.querySelector(".auth-story");
  if (authStory && finePointer && !reduceMotion) {
    authStory.addEventListener("pointermove", (event) => {
      const rect = authStory.getBoundingClientRect();
      const dx = ((event.clientX - rect.left) / rect.width - 0.5) * 12;
      const dy = ((event.clientY - rect.top) / rect.height - 0.5) * 12;
      authStory.style.setProperty("--qi-parallax-x", dx.toFixed(1) + "px");
      authStory.style.setProperty("--qi-parallax-y", dy.toFixed(1) + "px");
    }, { passive: true });
    authStory.addEventListener("pointerleave", () => {
      authStory.style.setProperty("--qi-parallax-x", "0px");
      authStory.style.setProperty("--qi-parallax-y", "0px");
    }, { passive: true });
  }

  // Real press feedback for mouse, keyboard and touch.
  document.addEventListener("pointerdown", (event) => {
    if (!(event.target instanceof Element)) return;
    const control = event.target.closest("button, .btn, #nav a, .quick-links a, .auth-tabs button");
    if (!control || control.matches(":disabled") || reduceMotion) return;
    const rect = control.getBoundingClientRect();
    const ripple = document.createElement("span");
    ripple.className = "qi-ripple";
    ripple.style.left = (event.clientX ? event.clientX - rect.left : rect.width / 2) + "px";
    ripple.style.top = (event.clientY ? event.clientY - rect.top : rect.height / 2) + "px";
    control.appendChild(ripple);
    window.setTimeout(() => ripple.remove(), 650);
  }, { passive: true });

  // Reveal content as it enters the viewport, including modules loaded later.
  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("qi-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });

    const observeReveals = (root) => {
      if (!(root instanceof Element || root instanceof Document)) return;
      const candidates = root.querySelectorAll(".kpi, .mini-stat, .dashboard-info, .panel, .module-head, .dashboard-header");
      candidates.forEach((element) => {
        if (element.dataset.qiReveal) return;
        element.dataset.qiReveal = "true";
        element.classList.add("qi-reveal");
        revealObserver.observe(element);
      });
    };

    observeReveals(document);
    const contentObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
        if (node instanceof Element) {
          observeReveals(node);
          if (node.matches(".kpi, .mini-stat, .dashboard-info, .panel, .module-head, .dashboard-header")) {
            observeReveals(node.parentElement || node);
          }
        }
      }));
    });
    contentObserver.observe(document.body, { childList: true, subtree: true });
  }

  // Close the mobile drawer with outside tap or Escape.
  const sidebar = document.getElementById("side");
  const menuButton = document.getElementById("menuBtn");
  if (sidebar && menuButton) {
    document.addEventListener("pointerdown", (event) => {
      if (!sidebar.classList.contains("open")) return;
      if (sidebar.contains(event.target) || menuButton.contains(event.target)) return;
      sidebar.classList.remove("open");
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") sidebar.classList.remove("open");
    });
  }

  // Shopito becomes a small, useful quality companion instead of a static sticker.
  const companion = document.querySelector(".shopito-companion");
  const companionText = companion?.querySelector(".companion-message span");
  if (companion && companionText) {
    const tips = [
      "Dica: registre o impacto junto com a ocorrência para facilitar a priorização.",
      "Antes de concluir uma ação, confira o responsável e o prazo.",
      "Uma auditoria útil registra evidências claras e objetivas.",
      "Agrupe ocorrências por setor para encontrar padrões recorrentes.",
      "Descreva a melhoria de forma que outra pessoa consiga executá-la."
    ];
    let tipIndex = 0;
    companion.setAttribute("role", "button");
    companion.setAttribute("tabindex", "0");
    companion.setAttribute("aria-label", "Shopito: mostrar uma dica de qualidade");
    companion.setAttribute("title", "Toque para receber uma dica de qualidade");
    const nextTip = () => {
      companionText.textContent = tips[tipIndex];
      tipIndex = (tipIndex + 1) % tips.length;
    };
    companion.addEventListener("click", nextTip);
    companion.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      nextTip();
    });
  }

  document.documentElement.classList.add("qi-experience-ready");
})();
