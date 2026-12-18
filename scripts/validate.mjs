import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const fail = (message) => {
  console.error("FAIL:", message);
  process.exitCode = 1;
};
const pass = (message) => console.log("PASS:", message);
const read = (path) => readFileSync(resolve(path), "utf8");

const html = read("index.html");
const registry = read("registry.js");
const modules = read("modules.js");
const cssFiles = ["style.css", "experience.css", "redesign.css", "auth-scene.css", "loader.css", "professional.css"];

const localRefs = [...html.matchAll(/(?:src|href)="\.\/([^"?]+)(?:\?[^"]*)?"/g)].map((match) => match[1]);
for (const path of localRefs) {
  if (!existsSync(resolve(path))) fail(`Arquivo local referenciado não encontrado: ${path}`);
}
if (!process.exitCode) pass("Todos os arquivos locais do HTML existem.");

for (const path of cssFiles) {
  const css = read(path);
  let depth = 0;
  for (const char of css) {
    if (char === "{") depth++;
    if (char === "}") depth--;
    if (depth < 0) break;
  }
  if (depth !== 0) fail(`Chaves CSS desbalanceadas em ${path}.`);
}
if (!process.exitCode) pass("Estrutura básica dos arquivos CSS íntegra.");

for (const id of ["dashboard", "ocorrencias", "planos", "auditorias", "melhoria", "graficos", "relatorios", "usuarios", "admin"]) {
  if (!registry.includes(`id:"${id}"`)) fail(`Módulo ausente no registro: ${id}`);
}
if (!existsSync(resolve("charts.js"))) fail("Módulo de gráficos não encontrado.");
if (!registry.includes("renderCharts")) fail("Aba de gráficos não registrada.");
if (!modules.includes("export async function renderReports")) fail("Tela de relatórios não encontrada.");
if (!modules.includes("export async function renderUsers")) fail("Tela de usuários não encontrada.");
if (!html.includes("HmJfJxXjSIUHKTmQLC/source.gif")) fail("Imagem do Shopito na tela de login foi removida.");
if (!html.includes('rel="icon"')) fail("Favicon não configurado.");
if (!html.includes('id="auth"') || !html.includes('id="app"')) fail("Telas essenciais de autenticação ou aplicação ausentes.");
if (!html.includes('id="loginForm"') || !html.includes('id="signupForm"')) fail("Formulários de login ou cadastro ausentes.");
if ((html.match(/class="qi-feature-card"/g) || []).length !== 4) fail("A tela de login deve exibir quatro cards de funcionalidades.");
if (!html.includes('auth-scene.css?v=1') || !html.includes('auth-scene.js?v=1')) fail("Arquivos da nova experiência de login não foram vinculados.");
if (!html.includes('qi-loader-book') || !html.includes('qi-loader-dog') || !html.includes('loader.css?v=1')) fail("Tela animada de carregamento do Shopito incompleta.");
if (!process.exitCode) pass("Módulos essenciais, mascote do login e favicon presentes.");

if (process.exitCode) process.exit(1);
console.log("QI validation concluída.");
