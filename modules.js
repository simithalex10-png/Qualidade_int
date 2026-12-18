const $ = (s, root=document) => root.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = v => v ? new Date(v).toLocaleDateString("pt-BR") : "—";
const statusOptions = ["pendente","em andamento","concluído","cancelado"];
const sectors = ["Recebimento","Armazenagem","Picking","Packing","Expedição","Qualidade","Inventário","Cubscan","Treinamento","Onboarding","Atendimento aos colaboradores"];
const fields = {
  occurrences: [
    ["sector","Setor","select",sectors],["type","Tipo de ocorrência","text"],["description","Descrição","textarea"],
    ["impact","Impacto","textarea"],["improvement_idea","Ideia de melhoria","textarea"],
    ["responsible","Responsável","text"],["status","Status","select",statusOptions]
  ],
  action_plans: [
    ["title","Título do plano","text"],["sector","Setor","select",sectors],["description","Descrição / ação","textarea"],
    ["responsible","Responsável","text"],["due_date","Prazo","date"],["status","Status","select",statusOptions]
  ],
  quality_audits: [
    ["title","Auditoria","text"],["sector","Setor","select",sectors],["auditor","Auditor responsável","text"],
    ["findings","Constatações","textarea"],["score","Pontuação (%)","number"],["status","Status","select",["planejada","em andamento","concluída"]]
  ],
  continuous_improvements: [
    ["title","Oportunidade de melhoria","text"],["sector","Setor","select",sectors],
    ["problem","Problema identificado","textarea"],["proposal","Proposta de melhoria","textarea"],
    ["expected_impact","Impacto esperado","textarea"],["responsible","Responsável","text"],
    ["status","Status","select",statusOptions]
  ]
};
const tableTitles = {occurrences:"Ocorrências",action_plans:"Planos de ação",quality_audits:"Auditorias",continuous_improvements:"Melhoria contínua"};
function fieldHTML([key,label,type,opts], value="", table="") {
  const val = esc(value);
  const optional = (table==="occurrences" && ["impact","improvement_idea","responsible"].includes(key)) || (table==="action_plans" && ["responsible","due_date"].includes(key)) || (table==="quality_audits" && key==="score");
  const required = optional ? "" : "required";
  if(type==="textarea") return "<label>"+label+"<textarea name=\""+key+"\" rows=\"3\" "+required+">"+val+"</textarea></label>";
  if(type==="select") return "<label>"+label+"<select name=\""+key+"\" "+required+"><option value=\"\">Selecione</option>"+opts.map(x=>"<option "+(x===value?"selected":"")+">"+esc(x)+"</option>").join("")+"</select></label>";
  return "<label>"+label+"<input name=\""+key+"\" type=\""+type+"\" value=\""+val+"\" "+(type==="number"?"min=\"0\" max=\"100\"":"")+" "+required+"></label>";
}
function shell(title, subtitle, actions="") {
 return `<div class="module-head"><div><div class="eyebrow">QUALITY INTELLIGENCE</div><h2>${title}</h2><p>${subtitle}</p></div><div class="module-actions">${actions}</div></div>`;
}
function notify(ctx, text) { if(ctx.toast) ctx.toast(text); }
async function loadRows(ctx, table, fieldsToSelect="*") {
 const rows=[], pageSize=1000;
 for(let offset=0;;offset+=pageSize){
  const {data,error}=await ctx.sb.from(table).select(fieldsToSelect)
   .order("created_at",{ascending:false}).order("id",{ascending:false})
   .range(offset,offset+pageSize-1);
  if(error) throw error;
  const page=data||[];
  rows.push(...page);
  if(page.length<pageSize) break;
 }
 return rows;
}
function tableHTML(table, rows, filter="", canEdit=true, canDelete=true) {
 const defs=fields[table], q=filter.toLowerCase();
 const filtered=rows.filter(row=>Object.values(row).some(v=>String(v??"").toLowerCase().includes(q)));
 if(!filtered.length) return '<div class="empty-state"><div class="empty-icon">⌕</div><b>Nenhum registro encontrado</b><p>Cadastre o primeiro item ou ajuste sua busca.</p></div>';
 return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Registro</th>${defs.slice(0,4).map(f=>`<th>${f[1]}</th>`).join("")}<th>Status</th><th>Ações</th></tr></thead><tbody>${filtered.map(row=>{
 const first=row.title||row.type||row.description||row.id;
 return `<tr><td><b>${esc(String(first).slice(0,55))}</b><small>${fmt(row.created_at)}</small></td>${defs.slice(0,4).map(f=>`<td>${esc(row[f[0]]||"—")}</td>`).join("")}<td><span class="status-pill">${esc(row.status ? row.status.charAt(0).toUpperCase()+row.status.slice(1) : "—")}</span></td><td>${canEdit?`<button class="table-action" data-edit="${esc(row.id)}">Editar</button>`:""}${canDelete?`<button class="table-action danger" data-delete="${esc(row.id)}">Excluir</button>`:""}</td></tr>`;
 }).join("")}</tbody></table></div>`;
}
async function crudModule(view,ctx,table,subtitle) {
 const title=tableTitles[table], defs=fields[table]; let rows=[], editing=null;
 const role=ctx.profile?.role||"";
 const canEdit=["quality_audits","continuous_improvements"].includes(table)?["qualidade","gestor","administrador"].includes(role):true;
 const canDelete=["gestor","administrador"].includes(role);
 view.innerHTML=shell(title,subtitle,`<button class="btn primary-btn" id="newRecord">＋ Novo registro</button>`)+
 `<div class="module-stats" id="moduleStats"></div><section class="panel"><div class="panel-toolbar"><div><b>Registros</b><small id="recordCount">Carregando...</small></div><input id="searchRows" class="search-input" placeholder="Buscar registros..."></div><div id="records"></div></section><div id="recordModal" class="modal hidden"><div class="modal-card"><button class="modal-close" id="closeModal">×</button><div class="eyebrow">REGISTRO QI</div><h3 id="modalTitle">Novo registro</h3><form id="recordForm" class="record-form">${defs.map(f=>fieldHTML(f,"",table)).join("")}<div class="form-actions"><button type="button" class="btn ghost" id="cancelRecord">Cancelar</button><button class="btn primary-btn" type="submit">Salvar registro</button></div><p id="formError" class="msg" role="alert"></p></form></div></div>`;
 const modal=$("#recordModal",view), form=$("#recordForm",view), records=$("#records",view);
 function open(row=null){if(row&&!canEdit){notify(ctx,"Seu perfil pode consultar, mas não editar este módulo.");return}editing=row;$("#modalTitle",view).textContent=row?"Editar registro":"Novo registro";defs.forEach(([key],i)=>{const input=form.elements[key];if(!input){console.error("QI: campo ausente no formulário",table,key);return}input.value=row?.[key]??(key==="status"?(table==="quality_audits"?"planejada":"pendente"):"")});$("#formError",view).textContent="";modal.classList.remove("hidden")}
 function close(){modal.classList.add("hidden")}
 async function refresh(){try{rows=await loadRows(ctx,table);$("#recordCount",view).textContent=rows.length+" registro(s)";$("#moduleStats",view).innerHTML=`<div class="mini-stat"><small>Total</small><b>${rows.length}</b></div><div class="mini-stat"><small>Pendentes / planejadas</small><b>${rows.filter(r=>["pendente","planejada"].includes(r.status)).length}</b></div><div class="mini-stat"><small>Concluídos</small><b>${rows.filter(r=>["concluído","concluida","concluída","concluido"].includes(r.status)).length}</b></div>`;render()}catch(error){$("#recordCount",view).textContent="Falha ao carregar";$("#moduleStats",view).innerHTML="";records.innerHTML=`<div class="empty-state"><b>Não foi possível carregar ${esc(title.toLowerCase())}.</b><p>${esc(error.message||"Erro inesperado na consulta.")}</p><button type="button" class="btn ghost" id="retryModule">Tentar novamente</button></div>`;$("#retryModule",view)?.addEventListener("click",refresh)}}
 function render(){records.innerHTML=tableHTML(table,rows,$("#searchRows",view).value,canEdit,canDelete);records.querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>open(rows.find(r=>String(r.id)===b.dataset.edit))));records.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>remove(b.dataset.delete)))}
 async function remove(id){if(!canDelete){notify(ctx,"A exclusão é restrita a Gestores e Administradores.");return}if(!confirm("Excluir este registro? Esta ação não pode ser desfeita."))return;try{const {data,error}=await ctx.sb.from(table).delete().eq("id",id).select("id").maybeSingle();if(error)throw error;if(!data)throw new Error("Nenhum registro foi excluído. Verifique sua permissão ou atualize a lista.");notify(ctx,"Registro excluído.");await refresh()}catch(error){notify(ctx,"Não foi possível excluir: "+(error.message||"falha de conexão."))}}
 $("#newRecord",view).addEventListener("click",()=>open());$("#closeModal",view).addEventListener("click",close);$("#cancelRecord",view).addEventListener("click",close);$("#searchRows",view).addEventListener("input",render);
 form.addEventListener("submit",async e=>{
  e.preventDefault();
  const saveButton=form.querySelector("button[type=submit]");
  if(saveButton?.disabled) return;
  const missing=defs.find(([key])=>!form.elements[key]);if(missing){$("#formError",view).textContent="O campo "+missing[0]+" não foi encontrado. Atualize a página e tente novamente.";return}const payload=Object.fromEntries(defs.map(([key])=>[key,String(form.elements[key].value??"").trim()]));
  if(!ctx.user?.id){$("#formError",view).textContent="Sessão não identificada. Saia e entre novamente antes de salvar.";return;}
  if("score" in payload) payload.score=payload.score===""?null:Number(payload.score);
  const wasEditing=!!editing;
  if(!wasEditing) payload.created_by=ctx.user.id;
  if(saveButton){saveButton.disabled=true;saveButton.textContent="Salvando..."}
  $("#formError",view).textContent="";
  try{
   const req=wasEditing
    ?ctx.sb.from(table).update(payload).eq("id",editing.id).select("id").maybeSingle()
    :ctx.sb.from(table).insert(payload).select("id").single();
   const {data,error}=await req;
   if(error) throw error;
   if(!data) throw new Error("Nenhum registro foi gravado. Verifique sua permissão de acesso e tente novamente.");
   editing=null;
   close();
   notify(ctx,wasEditing?"Registro atualizado.":"Registro criado.");
   await refresh();
  }catch(error){
   const detail=[error?.code?"Código "+error.code:"",error?.message||"Falha inesperada.",error?.details||"",error?.hint?"Orientação: "+error.hint:"",error?.status?"HTTP "+error.status:""].filter(Boolean).join(" · ");
   $("#formError",view).textContent="Erro ao salvar: "+detail;
  }finally{
   if(saveButton){saveButton.disabled=false;saveButton.textContent="Salvar registro"}
  }
 });
 await refresh();
}
export const renderOccurrences=(v,c)=>crudModule(v,c,"occurrences","Registre desvios, impactos e oportunidades identificadas na operação.");
export const renderPlans=(v,c)=>crudModule(v,c,"action_plans","Organize ações corretivas, responsáveis, prazos e acompanhamento.");
export const renderAudits=(v,c)=>crudModule(v,c,"quality_audits","Planeje auditorias, registre constatações e acompanhe resultados.");
export const renderImprovements=(v,c)=>crudModule(v,c,"continuous_improvements","Transforme problemas operacionais em propostas de melhoria.");
export async function renderReports(view,ctx){
 view.innerHTML=shell("Relatórios","Visão consolidada dos registros de qualidade.")+'<div class="grid" id="reportCards"><div class="panel">Carregando indicadores...</div></div><section class="panel report-panel"><h3>Resumo por setor</h3><div id="sectorReport"></div><button class="btn primary-btn export-btn" id="exportCsv">Exportar ocorrências em CSV</button></section>';
 const tables=["occurrences","action_plans","quality_audits","continuous_improvements"];let results;
 try{
  const fetchAll=async table=>{const rows=[],size=1000;for(let offset=0;;offset+=size){const {data,error}=await ctx.sb.from(table).select("*").order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+size-1);if(error)throw new Error(table+": "+error.message);const page=data||[];rows.push(...page);if(page.length<size)break;}return {data:rows,error:null}};
  results=await Promise.all(tables.map(fetchAll))
 }catch(error){$("#reportCards",view).innerHTML='<div class="empty">Falha de conexão ao consultar relatórios: '+esc(error.message||"Erro inesperado")+'</div>';return}
 const errors=results.filter(r=>r.error);if(errors.length){$("#reportCards",view).innerHTML='<div class="empty">Não foi possível consultar todos os módulos: '+esc(errors[0].error.message)+'<p>Verifique a existência das tabelas, as colunas e as permissões de leitura.</p></div>';return}
 const data=Object.fromEntries(tables.map((t,i)=>[t,results[i].data||[]]));
 $("#reportCards",view).innerHTML=tables.map((t,i)=>`<div class="mini-stat report-stat"><small>${tableTitles[t]}</small><b>${data[t].length}</b><span>Registros encontrados</span></div>`).join("");
 const sectorsCount={};data.occurrences.forEach(r=>{const s=r.sector||"Não informado";sectorsCount[s]=(sectorsCount[s]||0)+1});
 $("#sectorReport",view).innerHTML=Object.entries(sectorsCount).sort((a,b)=>b[1]-a[1]).map(([s,n])=>`<div class="bar-row"><span>${esc(s)}</span><div><i style="width:${Math.max(4,n/Math.max(...Object.values(sectorsCount))*100)}%"></i></div><b>${n}</b></div>`).join("")||"<p>Sem ocorrências para consolidar.</p>";
  $("#exportCsv",view).addEventListener("click",()=>{const rows=data.occurrences, cols=["created_at","sector","type","description","impact","improvement_idea","responsible","status"];const safeCell=value=>{const raw=String(value??"");const protectedValue=/^[\s\u0000-\u001f]*[=+@-]/.test(raw)?String.fromCharCode(39)+raw:raw;return '"' + protectedValue.replace(/"/g,'""') + '"' };const csv=[cols.join(";"),...rows.map(r=>cols.map(k=>safeCell(r[k])).join(";"))].join("\n");const a=document.createElement("a");const url=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}));a.href=url;a.download="QI-relatorio-ocorrencias.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
}
export async function renderUsers(view,ctx){
 view.innerHTML=shell("Gestão de usuários","Aprove solicitações e gerencie funções e setores.")+'<section class="panel"><div class="panel-toolbar"><b>Usuários cadastrados</b><input id="userSearch" class="search-input" placeholder="Buscar por nome, e-mail ou identificador"></div><div id="usersList">Carregando...</div></section>';
 const search=$("#userSearch",view),list=$("#usersList",view);
 if(!search||!list){console.error("QI: elementos da Gestão de usuários não encontrados.");return}
 let users=[];
 try{
  for(let offset=0;;offset+=500){
   const page=await ctx.sb.from("profiles").select("*").order("created_at",{ascending:false}).order("id",{ascending:false}).range(offset,offset+499);
   if(page.error)throw page.error;
   const batch=page.data||[];users.push(...batch);if(batch.length<500)break;
  }
 }catch(error){list.innerHTML='<div class="empty-state"><b>Falha ao consultar usuários.</b><p>'+esc(error?.message||"Erro inesperado")+'</p><button type="button" class="btn ghost" id="retryUsers">Tentar novamente</button></div>';$("#retryUsers",view)?.addEventListener("click",()=>renderUsers(view,ctx));return}
 const roles=["ps","tl","rep","gestor","qualidade","administrador"],statuses=["pendente","ativo","recusado","suspenso"];
 const option=(value,label,selected)=>'<option value="'+esc(value)+'" '+(selected?"selected":"")+'>'+esc(label)+'</option>';
 const render=()=>{
  const term=String(search.value||"").trim().toLocaleLowerCase("pt-BR");
  const visible=users.filter(u=>[u.full_name,u.email,u.corp_id,u.sector,u.role,u.requested_role,u.status].join(" ").toLocaleLowerCase("pt-BR").includes(term));
  list.innerHTML=visible.map(u=>{
   const roleOptions=[...new Set([...roles,...(u.role&&!roles.includes(u.role)?[u.role]:[])])].map(x=>option(x,x.toUpperCase(),u.role===x)).join("");
   const sectorOptions=[...new Set([...sectors,...(u.sector&&!sectors.includes(u.sector)?[u.sector]:[])])].map(x=>option(x,x,u.sector===x)).join("");
   const statusOptionsForUser=[...new Set([...statuses,...(u.status&&!statuses.includes(u.status)?[u.status]:[])])].map(x=>option(x,x,u.status===x)).join("");
   return '<div class="user-row"><div class="user-avatar">'+esc((u.full_name||"U").slice(0,1).toUpperCase())+'</div><div class="user-main"><b>'+esc(u.full_name||"Sem nome")+'</b><small>'+esc(u.email||"Sem e-mail")+' · '+esc(u.corp_id||"Sem ID")+' · '+esc(u.sector||"Sem setor")+' · Solicitou: '+esc(u.requested_role||"—")+' · '+esc(u.status||"Sem status")+'</small></div><select data-field="role" aria-label="Função de '+esc(u.full_name||"usuário")+'">'+option("","Não definido",!u.role)+roleOptions+'</select><select data-field="sector" aria-label="Setor de '+esc(u.full_name||"usuário")+'">'+sectorOptions+'</select><select data-field="status" aria-label="Status de '+esc(u.full_name||"usuário")+'">'+statusOptionsForUser+'</select><button class="btn primary-btn save-user" type="button" data-id="'+esc(u.id)+'">Salvar</button></div>';
  }).join("")||'<div class="empty">Nenhum usuário encontrado.</div>';
  list.querySelectorAll(".save-user").forEach(button=>button.addEventListener("click",async()=>{
   const row=button.closest(".user-row"),id=button.dataset.id;
   const roleField=row?.querySelector('[data-field="role"]'),sectorField=row?.querySelector('[data-field="sector"]'),statusField=row?.querySelector('[data-field="status"]');
   if(!row||!id||!roleField||!sectorField||!statusField){notify(ctx,"Não foi possível localizar todos os campos deste usuário. Atualize a página.");return}
   if(statusField.value==="ativo"&&!roleField.value){notify(ctx,"Escolha uma função antes de ativar este usuário.");roleField.focus();return}
   const current=users.find(u=>String(u.id)===String(id));
   const patch={role:roleField.value||null,sector:sectorField.value,status:statusField.value};
   if(statusField.value==="ativo"&&current?.status!=="ativo"){patch.approved_at=new Date().toISOString();patch.approved_by=ctx.user?.id||ctx.profile?.id||null}
   button.disabled=true;button.textContent="Salvando...";
   try{
    const result=await ctx.sb.from("profiles").update(patch).eq("id",id).select("id").maybeSingle();
    if(result.error)throw result.error;
    if(!result.data)throw new Error("Nenhum usuário foi atualizado. Verifique se a conta ainda existe e se você tem permissão.");
    users=users.map(u=>String(u.id)===String(id)?{...u,...patch}:u);
    notify(ctx,"Usuário atualizado.");render();
   }catch(saveError){console.error("QI: falha ao atualizar usuário:",saveError);notify(ctx,"Falha ao atualizar: "+(saveError?.message||"falha de conexão."))}
   finally{if(button.isConnected){button.disabled=false;button.textContent="Salvar"}}
  }));
 };
 search.addEventListener("input",render);render();
}
export async function renderAdmin(view,ctx){
 view.innerHTML=shell("Administração","Configurações e integridade do ambiente QI.")+`<div class="grid"><div class="panel"><div class="eyebrow">SESSÃO</div><h3>Conta conectada</h3><p>${esc(ctx.profile.full_name||"Usuário")}</p><small>${esc(ctx.profile.role||"")}</small></div><div class="panel"><div class="eyebrow">ACESSO</div><h3>Permissões</h3><p>As permissões de dados são aplicadas pelo Supabase RLS. O menu não substitui as políticas do banco.</p></div><div class="panel"><div class="eyebrow">SISTEMA</div><h3>Quality Intelligence</h3><p>Ambiente de gestão da qualidade operacional.</p></div></div>`;
}
export async function renderData(view,ctx){
 view.innerHTML=shell("Central de dados","Consulte os principais conjuntos de dados disponíveis.")+'<div class="grid" id="dataCards"></div>';
 const names=["profiles","occurrences","action_plans","quality_audits","continuous_improvements"];
 let results;try{results=await Promise.all(names.map(t=>ctx.sb.from(t).select("*",{count:"exact",head:true})))}catch(error){$("#dataCards",view).innerHTML='<div class="empty">Falha de conexão ao consultar a central de dados: '+esc(error.message||"Erro inesperado")+'</div>';return}
 $("#dataCards",view).innerHTML=names.map((t,i)=>`<div class="panel data-card"><small>${t}</small><b>${results[i].count??"—"}</b><span>${results[i].error?esc(results[i].error.message):"Tabela acessível"}</span></div>`).join("");
}
