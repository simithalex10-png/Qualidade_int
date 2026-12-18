
export async function render(view, ctx) {
  const profile = ctx.profile;

  const name = profile.full_name || "Usuário";
  const role = profile.role || "Não definida";
  const sector = profile.sector || "Não informado";

  view.innerHTML = `
    <section class="dashboard-header">
      <div>
        <h2>Bem-vindo ao QI, ${escapeHTML(name)}</h2>
        <p>Quality Intelligence · Gestão da qualidade operacional</p>
      </div>
      <span class="dashboard-badge">Sistema ativo</span>
    </section>

    <section class="grid">
      <article class="card kpi">
        <small>Usuário conectado</small>
        <b>01</b>
        <span>Sessão autenticada</span>
      </article>

      <article class="card kpi">
        <small>Função</small>
        <b class="role-value">${escapeHTML(role)}</b>
        <span>Perfil de acesso</span>
      </article>

      <article class="card kpi">
        <small>Setor</small>
        <b class="sector-value">${escapeHTML(sector)}</b>
        <span>Área de atuação</span>
      </article>
    </section>

    <section class="card dashboard-info">
      <h3>Painel de qualidade</h3>
      <p>
        Acompanhe ocorrências, auditorias, planos de ação e oportunidades
        de melhoria contínua em um único ambiente.
      </p>
    </section>

    <section class="card dashboard-info">
      <h3>Melhoria contínua</h3>
      <p>
        Os módulos do QI serão disponibilizados conforme a implantação
        das funcionalidades e permissões de acesso.
      </p>
    </section>

    <footer class="app-footer">
      QI · Quality Intelligence · Gestão da qualidade operacional
    </footer>
  `;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}
