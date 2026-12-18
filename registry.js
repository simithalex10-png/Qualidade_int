import { renderOccurrences, renderPlans, renderAudits, renderImprovements, renderReports, renderUsers, renderAdmin, renderData } from "./modules.js";
const ALL = null;
const STAFF = ["tl","rep","gestor","qualidade","administrador"];
export const MODULES = [
 {id:"dashboard",title:"Dashboard",icon:"▦",roles:ALL,load:()=>import("./dashboard.js")},
 {id:"ocorrencias",title:"Ocorrências",icon:"⚑",roles:ALL,render:renderOccurrences},
 {id:"planos",title:"Planos de ação",icon:"✔",roles:["gestor","qualidade","tl","rep","administrador"],render:renderPlans},
 {id:"auditorias",title:"Auditorias",icon:"☑",roles:STAFF,render:renderAudits},
 {id:"melhoria",title:"Melhoria contínua",icon:"↻",roles:ALL,render:renderImprovements},
 {id:"dados",title:"Central de dados",icon:"▤",roles:["gestor","qualidade","administrador"],render:renderData},
 {id:"relatorios",title:"Relatórios",icon:"▥",roles:["gestor","qualidade","administrador"],render:renderReports},
 {id:"usuarios",title:"Gestão de usuários",icon:"☺",roles:["administrador"],render:renderUsers},
 {id:"admin",title:"Administração",icon:"⚙",roles:["administrador"],render:renderAdmin}
];
