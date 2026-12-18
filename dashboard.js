const fmt = n => new Intl.NumberFormat("pt-BR").format(n || 0);
const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export async function render(view,ctx){
 const p=ctx.profile||{};
 view.innerHTML=`
 <section class="dashboard-header"><div><div class="eyebrow">QUALITY INTELLIGENCE</div><h2>Olá, ${esc((p.full_name||"").split(" ")[0]||"bem-vindo")} 👋</h2><p>Visão geral da qualidade e da operação.</p></div><span class="dashboard-badge">● Ambiente ativo</span></section>
 <section class="grid" id="dashboardKpis"><div class="kpi"><small>Carregando indicadores</small><b>...</b></div></section>
 <section class="dashboard-info"><h3>Central de acompanhamento</h3><p>Registre ocorrências, acompanhe planos de ação, realize auditorias e transforme oportunidades em melhorias contínuas. Todas as informações respeitam as permissões configuradas no banco de dados.</p></section>
 <section class="dashboard-info"><div class="panel-toolbar"><div><h3>Atalhos operacionais</h3><small>Acesse os módulos disponíveis no menu.</small></div></div><div class="quick-links"><a href="#/ocorrencias">＋ Registrar ocorrência</a><a href="#/planos">✓ Planos de ação</a><a href="#/auditorias">☑ Auditorias</a><a href="#/melhoria">↻ Melhorias</a></div></section>
 <footer class="app-footer">QI · Quality Intelligence · Gestão da qualidade operacional</footer>`;
 const [occ,plans,pending]=await Promise.all([
  ctx.sb.from("occurrences").select("*",{count:"exact",head:true}),
  ctx.sb.from("action_plans").select("*",{count:"exact",head:true}),
  ctx.sb.from("occurrences").select("*",{count:"exact",head:true}).eq("status","pendente")
 ]);
 const kpis=[
  ["Ocorrências registradas",occ.count??"—","Base de ocorrências"],
  ["Planos de ação",plans.count??"—","Ações cadastradas"],
  ["Pendentes",pending.count??"—","Aguardando tratamento"],
  ["Perfil de acesso",p.role||"—",p.sector||"Setor não informado"]
 ];
 const target=view.querySelector("#dashboardKpis");
 target.innerHTML=kpis.map(([label,value,sub])=>`<article class="kpi"><small>${esc(label)}</small><b class="${label==="Perfil de acesso"?"role-value":""}">${esc(typeof value==="number"?fmt(value):value)}</b><span>${esc(sub)}</span></article>`).join("");
 if([occ,plans,pending].some(r=>r.error)){const warning=document.createElement("p");warning.className="dashboard-warning";warning.textContent="Alguns indicadores não puderam ser consultados. Verifique as permissões RLS das tabelas.";target.after(warning)}
}
