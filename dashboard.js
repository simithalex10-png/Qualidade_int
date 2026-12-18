const fmt = n => new Intl.NumberFormat("pt-BR").format(n || 0);
const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date = v => v ? new Date(v).toLocaleString("pt-BR",{dateStyle:"short",timeStyle:"short"}) : "—";
const day = v => { if(!v)return null; const raw=String(v); const dateOnly=/^\d{4}-\d{2}-\d{2}$/.test(raw); const d=dateOnly?new Date(Number(raw.slice(0,4)),Number(raw.slice(5,7))-1,Number(raw.slice(8,10))):new Date(v); return Number.isNaN(d.getTime()) ? null : d; };
const statusKey = v => String(v || "sem status").trim().toLocaleLowerCase("pt-BR");

export async function render(view,ctx){
 const p=ctx.profile||{};
 const role=p.role||"";
 const quickLinks=[
  {href:"#/ocorrencias",label:"＋ Registrar ocorrência",roles:null},
  {href:"#/planos",label:"✓ Planos de ação",roles:["ps","gestor","qualidade","tl","rep","administrador"]},
  {href:"#/auditorias",label:"☑ Auditorias",roles:["tl","rep","gestor","qualidade","administrador"]},
  {href:"#/melhoria",label:"↻ Melhorias",roles:null},
  {href:"#/relatorios",label:"▥ Relatórios",roles:["gestor","qualidade","administrador"]}
 ].filter(item=>!item.roles||item.roles.includes(role))
  .map(item=>`<a href="${item.href}">${item.label}</a>`).join("");
 view.innerHTML=`
 <section class="dashboard-header">
  <div><div class="eyebrow">QUALITY INTELLIGENCE · SHOPEE</div><h2>Olá, ${esc((p.full_name||"").split(" ")[0]||"bem-vindo")} 👋</h2><p>Seu centro de controle da qualidade e da operação.</p></div>
  <div class="dashboard-mascot"><div><b>O Shopito está com você!</b><small>Qualidade em cada detalhe 🐾</small></div><img src="https://shopee.com.br/blog/wp-content/uploads/2022/04/SHOPITO-PELUCIA.jpg" alt="Shopito, mascote da Shopee"></div><span class="dashboard-badge">● Ambiente ativo</span>
 </section>
 <section class="panel" style="margin-bottom:16px">
  <div class="panel-toolbar"><div><b>Visão operacional</b><small>Filtre os dados carregados sem alterar os registros.</small></div>
   <div class="module-actions" style="display:flex;gap:8px;flex-wrap:wrap">
    <label class="sr-only" for="qiPeriod">Período</label><select id="qiPeriod" aria-label="Filtrar período"><option value="30">Últimos 30 dias</option><option value="7">Últimos 7 dias</option><option value="90">Últimos 90 dias</option><option value="all">Todo o histórico carregado</option></select>
    <label class="sr-only" for="qiSector">Setor</label><select id="qiSector" aria-label="Filtrar setor"><option value="">Todos os setores</option></select>
   </div>
  </div>
  <div class="grid" id="dashboardKpis"><div class="kpi"><small>Carregando indicadores</small><b>...</b></div></div>
 </section>
 <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px;margin-bottom:16px">
  <div class="panel"><div class="panel-toolbar"><div><b>Ocorrências por setor</b><small>Distribuição no período selecionado</small></div></div><div id="sectorChart" class="qi-chart"></div></div>
  <div class="panel"><div class="panel-toolbar"><div><b>Status das ocorrências</b><small>Acompanhamento dos registros filtrados</small></div></div><div id="statusChart" class="qi-chart"></div></div>
 </section>
 <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px;margin-bottom:16px">
  <div class="panel"><div class="panel-toolbar"><div><b>Ações por responsável</b><small>Volume de planos cadastrados por pessoa</small></div></div><div id="ownerChart" class="qi-chart"></div></div>
  <div class="panel"><div class="panel-toolbar"><div><b>Prazos dos planos de ação</b><small>Planos em aberto e vencimentos</small></div></div><div id="dueList" class="qi-due-list"></div></div>
 </section>
 <section class="dashboard-info"><h3>Central de acompanhamento</h3><p>Registre desvios, acompanhe planos de ação, realize auditorias e transforme oportunidades em melhorias contínuas. Os dados são protegidos por permissões de acesso.</p></section>
 <section class="dashboard-info"><div class="panel-toolbar"><div><h3>Atalhos operacionais</h3><small>Acesse rapidamente as rotinas do QI.</small></div></div><div class="quick-links">
  ${quickLinks}
 </div></section>
 <section class="panel"><div class="panel-toolbar"><div><b>Últimas ocorrências</b><small id="recentCount">Registros mais recentes da operação</small></div><input id="recentSearch" aria-label="Buscar ocorrências" placeholder="Buscar registros..." style="max-width:240px"></div><div id="recentOccurrences"><div class="empty-state">Carregando registros...</div></div></section>
 <div class="app-footer">QI · Quality Intelligence · Gestão da qualidade operacional</div>`;

 const sources=[
  ["occurrences","id,created_at,sector,type,description,impact,responsible,status"],
  ["action_plans","id,created_at,title,sector,description,responsible,due_date,status"],
  ["quality_audits","id,created_at,title,sector,auditor,score,status"],
  ["continuous_improvements","id,created_at,title,sector,problem,proposal,responsible,status"]
 ];
 const loaded=await Promise.all(sources.map(async ([table,columns])=>{
  try{const rows=[];const pageSize=1000;let offset=0;while(true){const result=await ctx.sb.from(table).select(columns).order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+pageSize-1);if(result.error)return {table,rows,error:result.error};const page=result.data||[];rows.push(...page);if(page.length<pageSize)break;offset+=pageSize;}return {table,rows,error:null};}
  catch(error){return {table,rows:[],error};}
 }));
 const byTable=Object.fromEntries(loaded.map(x=>[x.table,x]));
 const allSectors=[...new Set(loaded.flatMap(x=>x.rows.map(r=>r.sector).filter(Boolean)))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
 const sectorSelect=view.querySelector("#qiSector");
 allSectors.forEach(s=>{const o=document.createElement("option");o.value=s;o.textContent=s;sectorSelect.appendChild(o)});
 const periodSelect=view.querySelector("#qiPeriod");
 const sectorChart=view.querySelector("#sectorChart"),statusChart=view.querySelector("#statusChart"),ownerChart=view.querySelector("#ownerChart");
 const kpis=view.querySelector("#dashboardKpis"),recentBox=view.querySelector("#recentOccurrences"),dueList=view.querySelector("#dueList");
 const barRows=(entries,empty)=>entries.length?entries.map(([label,count,max])=>`<div class="qi-bar-row"><span>${esc(label)}</span><div class="qi-bar-track"><i style="width:${Math.max(3,Math.round(count/(max||1)*100))}%"></i></div><b>${fmt(count)}</b></div>`).join(""):`<div class="empty-state">${empty}</div>`;
 const isClosed=s=>["concluído","concluida","concluída","concluido","cancelado","fechado","resolvido"].includes(statusKey(s));
 function filtered(table){
  const rows=byTable[table].rows, days=periodSelect.value==="all"?null:Number(periodSelect.value), chosen=sectorSelect.value, cutoff=days?Date.now()-days*86400000:0;
  return rows.filter(r=>{const d=day(r.created_at);return (!days||(d&&d.getTime()>=cutoff))&&(!chosen||r.sector===chosen)});
 }
 function renderData(){
  const occ=filtered("occurrences"),plans=filtered("action_plans"),audits=filtered("quality_audits"),improvements=filtered("continuous_improvements");
  const openPlans=plans.filter(r=>!isClosed(r.status)), overdue=openPlans.filter(r=>r.due_date&&day(r.due_date)&&day(r.due_date).getTime()<new Date().setHours(0,0,0,0));
  const cards=[
   ["Ocorrências",occ.length,"Registros no filtro"],
   ["Em aberto",occ.filter(r=>!isClosed(r.status)).length,"Ocorrências não concluídas"],
   ["Planos de ação",plans.length,"Planos no filtro"],
   ["Planos vencidos",overdue.length,"Exigem acompanhamento"],
   ["Auditorias",audits.length,"Auditorias registradas"],
   ["Melhorias",improvements.length,"Propostas registradas"]
  ];
  kpis.innerHTML=cards.map(([label,value,note])=>`<article class="kpi"><small>${esc(label)}</small><b>${fmt(value)}</b><span>${esc(note)}</span></article>`).join("");
  const sectorCounts={};occ.forEach(r=>{const s=r.sector||"Não informado";sectorCounts[s]=(sectorCounts[s]||0)+1});
  const sectorEntries=Object.entries(sectorCounts).sort((a,b)=>b[1]-a[1]).slice(0,8),sectorMax=Math.max(1,...sectorEntries.map(x=>x[1]));
  sectorChart.innerHTML=barRows(sectorEntries.map(([s,n])=>[s,n,sectorMax]),"Sem ocorrências para este filtro.");
  const statuses={};occ.forEach(r=>{const s=r.status||"Sem status";statuses[s]=(statuses[s]||0)+1});
  const statusEntries=Object.entries(statuses).sort((a,b)=>b[1]-a[1]),statusMax=Math.max(1,...statusEntries.map(x=>x[1]));
  statusChart.innerHTML=barRows(statusEntries.map(([s,n])=>[s,n,statusMax]),"Nenhum status encontrado.");
  const owners={};plans.forEach(r=>{const name=r.responsible||"Não atribuído";owners[name]=(owners[name]||0)+1});
  const ownerEntries=Object.entries(owners).sort((a,b)=>b[1]-a[1]).slice(0,7),ownerMax=Math.max(1,...ownerEntries.map(x=>x[1]));
  ownerChart.innerHTML=barRows(ownerEntries.map(([s,n])=>[s,n,ownerMax]),"Ainda não há planos cadastrados.");
  const due=plans.filter(r=>r.due_date&&!isClosed(r.status)).sort((a,b)=>(day(a.due_date)?.getTime()||Infinity)-(day(b.due_date)?.getTime()||Infinity)).slice(0,6);
  dueList.innerHTML=due.length?due.map(r=>{const d=day(r.due_date),late=d&&d.getTime()<new Date().setHours(0,0,0,0);return `<div class="qi-due-item"><span class="qi-due-dot ${late?"late":""}"></span><div><b>${esc(r.title||"Plano sem título")}</b><small>${esc(r.responsible||"Sem responsável")} · ${esc(r.sector||"Sem setor")}</small></div><time>${d?d.toLocaleDateString("pt-BR"):"Sem data"} ${late?"· Vencido":""}</time></div>`}).join(""):'<div class="empty-state">Nenhum prazo em aberto no filtro selecionado.</div>';
  const query=(view.querySelector("#recentSearch").value||"").trim().toLocaleLowerCase("pt-BR");
  const recent=occ.filter(r=>[r.sector,r.type,r.description,r.status,r.responsible].join(" ").toLocaleLowerCase("pt-BR").includes(query)).sort((a,b)=>(day(b.created_at)?.getTime()||0)-(day(a.created_at)?.getTime()||0)).slice(0,8);
  view.querySelector("#recentCount").textContent=`${occ.length} ocorrência(s) no filtro · mostrando até 8`;
  recentBox.innerHTML=recent.length?`<div class="table-wrap"><table class="data-table"><thead><tr><th>Data</th><th>Setor</th><th>Tipo</th><th>Descrição</th><th>Status</th></tr></thead><tbody>${recent.map(r=>`<tr><td>${esc(date(r.created_at))}</td><td>${esc(r.sector||"—")}</td><td>${esc(r.type||"—")}</td><td>${esc(r.description||"—")}</td><td><span class="status-pill">${esc(r.status||"—")}</span></td></tr>`).join("")}</tbody></table></div>`:'<div class="empty-state">Nenhuma ocorrência corresponde à busca.</div>';
 }
 periodSelect.addEventListener("change",renderData);sectorSelect.addEventListener("change",renderData);
 view.querySelector("#recentSearch").addEventListener("input",renderData);
 renderData();
 const failed=loaded.filter(x=>x.error);
 if(failed.length){const warning=document.createElement("p");warning.className="dashboard-warning";warning.textContent="Alguns módulos não puderam ser consultados: "+failed.map(x=>x.table).join(", ")+". Os indicadores desses módulos podem estar incompletos; confira as permissões de acesso.";view.querySelector("#dashboardKpis").after(warning);}
}