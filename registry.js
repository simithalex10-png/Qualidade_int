import { renderOccurrences, renderPlans, renderAudits, renderImprovements, renderReports, renderUsers, renderAdmin, renderData } from "./modules.js?v=5";
import { renderCharts } from "./charts.js?v=2";
const ALL = null;
const STAFF = ["tl","rep","gestor","qualidade","administrador"];
export const MODULES = [
 {id:"dashboard",title:"Dashboard",icon:"▦",roles:ALL,load:()=>import("./dashboard.js?v=5")},
 {id:"ocorrencias",title:"Ocorrências",icon:"OC",roles:ALL,render:renderOccurrences},
 {id:"planos",title:"Planos de ação",icon:"PA",roles:["ps","gestor","qualidade","tl","rep","administrador"],render:renderPlans},
 {id:"auditorias",title:"Auditorias",icon:"AU",roles:STAFF,render:renderAudits},
 {id:"melhoria",title:"Melhoria contínua",icon:"MC",roles:ALL,render:renderImprovements},
 {id:"dados",title:"Central de dados",icon:"DB",roles:["administrador"],render:renderData},
 {id:"graficos",title:"Gráficos",icon:"GR",roles:["gestor","qualidade","administrador"],render:renderCharts},
 {id:"relatorios",title:"Relatórios",icon:"RE",roles:["gestor","qualidade","administrador"],render:renderReports},
 {id:"usuarios",title:"Gestão de usuários",icon:"ID",roles:["administrador"],render:renderUsers},
 {id:"admin",title:"Administração",icon:"AD",roles:["administrador"],render:renderAdmin}
];
