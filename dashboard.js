// Dashboard provisório: apenas dados REAIS do banco (a Parte 5 traz gráficos e filtros).
export async function render(el, { sb }) {
  el.innerHTML = '<div class="grid" id="kpis"></div>';
  const q = (t, f) => { let r = sb.from(t).select("id", { count: "exact", head: true }); return f ? f(r) : r; };
  const [oc, pend, pl] = await Promise.all([
    q("occurrences"), q("occurrences", r => r.eq("status", "pendente")), q("action_plans"),
  ]);
  const items = [["Ocorrências visíveis para você", oc.count], ["Ocorrências pendentes", pend.count], ["Planos de ação", pl.count]];
  const k = el.querySelector("#kpis");
  for (const [label, n] of items) {
    const d = document.createElement("div"); d.className = "card kpi";
    d.innerHTML = "<small></small><b></b>"; d.querySelector("small").textContent = label;
    d.querySelector("b").textContent = n ?? "—"; k.appendChild(d);
  }
}
