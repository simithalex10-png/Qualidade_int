// Para criar um módulo novo: crie js/modules/<nome>.js e acrescente UMA linha aqui.
// roles: null = todos os usuários ativos | lista = só essas funções (apenas para o menu;
// quem realmente decide o acesso aos dados é o banco, via RLS).
const soon = (part) => (el) => {
  el.innerHTML = `<div class="empty"><div class="empty-ico">◔</div><h3>Módulo ainda não construído</h3>
  <p>Este módulo será entregue na Parte ${part} do projeto. Nenhum dado é exibido aqui até lá.</p></div>`;
};
const ALL = null, STAFF = ["tl","rep","gestor","qualidade"];

export const MODULES = [
  { id: "dashboard",  title: "Dashboard",           icon: "▦", roles: ALL, load: () => import("./dashboard.js") },
  { id: "ocorrencias",title: "Ocorrências",         icon: "⚑", roles: ALL, render: soon(4) },
  { id: "planos",     title: "Planos de ação",      icon: "✔", roles: ["gestor","qualidade","tl","rep"], render: soon(4) },
  { id: "auditorias", title: "Auditorias",          icon: "☑", roles: STAFF, render: soon(6) },
  { id: "melhoria",   title: "Melhoria contínua",   icon: "↻", roles: ALL, render: soon(6) },
  { id: "dados",      title: "Central de dados",    icon: "▤", roles: ["gestor","qualidade"], render: soon(6) },
  { id: "relatorios", title: "Relatórios",          icon: "▥", roles: ["gestor","qualidade"], render: soon(6) },
  { id: "usuarios",   title: "Gestão de usuários",  icon: "☺", roles: ["administrador"], render: soon(4) },
  { id: "admin",      title: "Administração",       icon: "⚙", roles: ["administrador"], render: soon(4) },
];
