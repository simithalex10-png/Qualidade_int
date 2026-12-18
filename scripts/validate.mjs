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


// 4. Imports estáticos e dinâmicos locais devem apontar para arquivos existentes.
const jsFiles = ["app.js", "registry.js", "modules.js", "dashboard.js", "charts.js", "experience.js", "auth-scene.js"];
for (const source of jsFiles) {
  const code = read(source);
  const imports = [
    ...[...code.matchAll(/(?:from\\s*|import\\s*)["']\\.\\/([^"']+)["']/g)].map((m) => m[1]),
    ...[...code.matchAll(/import\\(["']\\.\\/([^"']+)["']\\)/g)].map((m) => m[1])
  ];
  for (const target of imports) {
    const path = target.split("?")[0];
    if (!existsSync(resolve(path))) fail(`Import local quebrado em ${source}: ${path}`);
  }
}
if (!process.exitCode) pass("Todos os imports locais dos módulos existem.");

// 5. Regressões conhecidas: formulários, paginação, gestão de usuários e gráficos.
if (modules.includes(".limit(250)") || modules.includes(".limit(300)")) fail("Foi reintroduzido limite fixo que pode ocultar registros.");
if (!modules.includes(".range(offset,offset+pageSize-1)")) fail("Paginação de registros ausente.");
if (!modules.includes('Escolha uma função antes de ativar este usuário.')) fail("Gestão de usuários permite ativar conta sem função.");
if (!modules.includes('u.sector&&!sectors.includes(u.sector)')) fail("Gestão de usuários não preserva setores legados.");
if (!modules.includes('u.status&&!statuses.includes(u.status)')) fail("Gestão de usuários não preserva status legados.");
if (!modules.includes('!form.elements[key]')) fail("Formulários não verificam campos ausentes antes de salvar.");
if (!modules.includes('.update(patch).eq("id",id).select("id").maybeSingle()')) fail("Atualização de usuários sem confirmação do registro.");
if (!modules.includes('.delete().eq("id",id).select("id").maybeSingle()')) fail("Exclusão sem confirmação do registro.");
if (!read("charts.js").includes("const monthCount=period===")) fail("Gráfico mensal não respeita o período selecionado.");
if (!read("charts.js").includes('"fechado","resolvido"')) fail("Gráficos não reconhecem todos os status finais.");
if (!html.includes('app.js?v=9') || !read("app.js").includes('registry.js?v=9') || !registry.includes('modules.js?v=9')) fail("Cache dos módulos não foi atualizado em conjunto.");
if (!process.exitCode) pass("Verificações de regressão dos fluxos críticos aprovadas.");

if (process.exitCode) process.exit(1);
console.log("QI validation concluída.");
