const fmt = n => new Intl.NumberFormat("pt-BR").format(n || 0);
const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date = v => v ? new Date(v).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"}) : "—";

export async function render(view,ctx){
 const p=ctx.profile||{};
 view.innerHTML=`
 <section class="dashboard-header">
  <div><div class="eyebrow">QUALITY INTELLIGENCE · SHOPEE</div><h2>Olá, ${esc((p.full_name||"").split(" ")[0]||"bem-vindo")} 👋</h2><p>Seu centro de controle da qualidade e da operação.</p></div>
  <div class="dashboard-mascot"><div><b>O Shopito está com você!</b><small>Qualidade em cada detalhe 🐾</small></div><img src="https://shopee.com.br/blog/wp-content/uploads/2022/04/SHOPITO-PELUCIA.jpg" alt="Shopito, mascote da Shopee"></div><span class="dashboard-badge">● Ambiente ativo</span>
 </section>
 <section class="grid" id="dashboardKpis"><div class="kpi"><small>Carregando indicadores</small><b>...</b></div></section>
 <section class="dashboard-info"><h3>Central de acompanhamento</h3><p>Registre desvios, acompanhe planos de ação, realize auditorias e transforme oportunidades em melhorias contínuas. Os dados são protegidos por permissões de acesso.</p></section>
 <section class="dashboard-info"><div class="panel-toolbar"><div><h3>Atalhos operacionais</h3><small>Acesse rapidamente as rotinas do QI.</small></div></div><div class="quick-links">
  <a href="#/ocorrencias">＋ Registrar ocorrência</a><a href="#/planos">✓ Planos de ação</a><a href="#/auditorias">☑ Auditorias</a><a href="#/melhoria">↻ Melhorias</a><a href="#/relatorios">▥ Relatórios</a>
 </div></section>
 <section class="panel"><div class="panel-toolbar"><div><b>Últimas ocorrências</b><small>Registros mais recentes da operação</small></div><a href="#/ocorrencias">Ver todas</a></div><div id="recentOccurrences"><div class="empty-state">Carregando registros...</div></div></section>
 <div class="app-footer">QI · Quality Intelligence · Gestão da qualidade operacional</div>`;
 const queries=[
  ["Ocorrências","occurrences",null,"Registros totais"],
  ["Pendentes","occurrences","pendente","Aguardando tratamento"],
  ["Planos de ação","action_plans",null,"Ações cadastradas"],
  ["Auditorias","quality_audits",null,"Auditorias registradas"],
  ["Melhorias","continuous_improvements",null,"Propostas registradas"]
 ];
 const results=await Promise.all(queries.map(async ([label,table,status])=>{
  let q=ctx.sb.from(table).select("id",{count:"exact",head:true});
  if(status)q=q.eq("status",status);
  return {label,...await q};
 }));
 const target=view.querySelector("#dashboardKpis");
 target.innerHTML=results.map(r=>`<article class="kpi"><small>${esc(r.label)}</small><b>${r.error?"—":fmt(r.count)}</b><span>${r.error?"Sem acesso à consulta":esc(queries.find(q=>q[0]===r.label)[3])}</span></article>`).join("");
 if(results.some(r=>r.error)){
  const warning=document.createElement("p");warning.className="dashboard-warning";warning.textContent="Alguns indicadores não puderam ser consultados. Confira se a migração do banco foi executada e se as permissões estão ativas.";target.after(warning);
 }
 const recent=await ctx.sb.from("occurrences").select("id,created_at,sector,type,description,status").order("created_at",{ascending:false}).limit(5);
 const recentBox=view.querySelector("#recentOccurrences");
 if(recent.error){recentBox.innerHTML=`<div class="empty-state">${esc(recent.error.message)}</div>`;return}
 if(!recent.data?.length){recentBox.innerHTML='<div class="empty-state">Ainda não existem ocorrências registradas.</div>';return}
 recentBox.innerHTML=`<div class="table-wrap"><table class="data-table"><thead><tr><th>Data</th><th>Setor</th><th>Tipo</th><th>Descrição</th><th>Status</th></tr></thead><tbody>${recent.data.map(r=>`<tr><td>${esc(date(r.created_at))}</td><td>${esc(r.sector||"—")}</td><td>${esc(r.type||"—")}</td><td>${esc(r.description||"—")}</td><td><span class="status-pill">${esc(r.status||"—")}</span></td></tr>`).join("")}</tbody></table></div>`;
}
