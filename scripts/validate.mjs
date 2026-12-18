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
const cssFiles = ["style.css", "experience.css", "redesign.css"];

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

for (const id of ["dashboard", "ocorrencias", "planos", "auditorias", "melhoria", "relatorios", "usuarios", "admin"]) {
  if (!registry.includes(`id:"${id}"`)) fail(`Módulo ausente no registro: ${id}`);
}
if (!modules.includes("export async function renderReports")) fail("Tela de relatórios não encontrada.");
if (!modules.includes("export async function renderUsers")) fail("Tela de usuários não encontrada.");
if (!html.includes("HmJfJxXjSIUHKTmQLC/source.gif")) fail("Imagem do Shopito na tela de login foi removida.");
if (!html.includes('rel="icon"')) fail("Favicon não configurado.");
if (!html.includes('id="auth"') || !html.includes('id="app"')) fail("Telas essenciais de autenticação ou aplicação ausentes.");
if (!process.exitCode) pass("Módulos essenciais, mascote do login e favicon presentes.");

if (process.exitCode) process.exit(1);
console.log("QI validation concluída.");
