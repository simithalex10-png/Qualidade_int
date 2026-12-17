
export async function render(el, { sb }) {
  el.innerHTML = `
    <div class="dashboard-header">
      <div>
        <h2>Visão geral</h2>
        <p>Acompanhamento dos dados registrados no sistema.</p>
      </div>
      <span class="dashboard-badge">Dados do Supabase</span>
    </div>

    <div class="grid" id="kpis">
      <div class="card kpi"><small>Carregando...</small><b>...</b></div>
      <div class="card kpi"><small>Carregando...</small><b>...</b></div>
      <div class="card kpi"><small>Carregando...</small><b>...</b></div>
    </div>

    <div class="card dashboard-info">
      <h3>Resumo operacional</h3>
      <p id="dashboardStatus">Consultando informações do banco de dados...</p>
    </div>
  `;

  const kpis = el.querySelector("#kpis");
  const status = el.querySelector("#dashboardStatus");

  const query = (table, filter) => {
    let request = sb
      .from(table)
      .select("id", { count: "exact", head: true });

    if (filter) request = filter(request);

    return request;
  };

  try {
    const [occurrences, pending, plans] = await Promise.all([
      query("occurrences"),
      query("occurrences", (r) => r.eq("status", "pendente")),
      query("action_plans")
    ]);

    const errors = [
      occurrences.error,
      pending.error,
      plans.error
    ].filter(Boolean);

    const items = [
      {
        label: "Ocorrências visíveis",
        value: occurrences.error ? "—" : occurrences.count ?? 0,
        description: "Registros disponíveis para seu acesso"
      },
      {
        label: "Ocorrências pendentes",
        value: pending.error ? "—" : pending.count ?? 0,
        description: "Registros com status pendente"
      },
      {
        label: "Planos de ação",
        value: plans.error ? "—" : plans.count ?? 0,
        description: "Planos registrados no sistema"
      }
    ];

    kpis.innerHTML = "";

    items.forEach((item) => {
      const card = document.createElement("div");
      card.className = "card kpi";

      const label = document.createElement("small");
      label.textContent = item.label;

      const value = document.createElement("b");
      value.textContent = item.value;

      const description = document.createElement("span");
      description.textContent = item.description;

      card.append(label, value, description);
      kpis.appendChild(card);
    });

    if (errors.length) {
      status.textContent =
        "Algumas informações não puderam ser consultadas. Verifique as tabelas e permissões de acesso no Supabase.";
    } else {
      status.textContent =
        "Consultas concluídas. Os indicadores mostram os registros disponíveis para seu usuário.";
    }

  } catch (error) {
    kpis.innerHTML = "";

    status.textContent =
      "Não foi possível carregar os indicadores: " +
      (error.message || "Erro inesperado.");
  }
}
