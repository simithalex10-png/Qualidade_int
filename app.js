import { MODULES } from "./registry.js";
const C = window.QI_CONFIG, $ = (s) => document.querySelector(s);
const ROLE = { ps:"PS", tl:"TL", rep:"REP", gestor:"Gestor", qualidade:"Qualidade", administrador:"Administrador" };
const show = (id) => ["boot","auth","gate","app"].forEach(x => $("#"+x).classList.toggle("hidden", x !== id));
function toast(t){ const e=$("#toast"); e.textContent=t; e.classList.add("on"); setTimeout(()=>e.classList.remove("on"),3500); }
const msg = (t, ok=false) => { const e=$("#authMsg"); e.textContent=t; e.className="msg "+(ok?"ok":"err"); };

if (!C || C.SUPABASE_URL.startsWith("COLE")) {
  $("#boot").innerHTML = '<div class="card auth-card"><h2>Configuração pendente</h2><p>Edite <code>js/config.js</code> com a URL e a chave anon do seu projeto Supabase.</p></div>';
  throw new Error("config");
}
const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
$("#sectors").innerHTML = C.SECTORS.map(s => `<option value="${s}">`).join("");

const tab = (login) => { $("#loginForm").classList.toggle("hidden", !login); $("#signupForm").classList.toggle("hidden", login);
  $("#tabLogin").classList.toggle("on", login); $("#tabSignup").classList.toggle("on", !login); msg(""); };
$("#tabLogin").onclick = () => tab(true); $("#tabSignup").onclick = () => tab(false);

$("#loginForm").onsubmit = async (e) => { e.preventDefault(); msg("Entrando…", true);
  const { error } = await sb.auth.signInWithPassword({ email: $("#lEmail").value.trim(), password: $("#lPass").value });
  if (error) msg("E-mail ou senha incorretos, ou e-mail ainda não confirmado."); };

$("#signupForm").onsubmit = async (e) => {
  e.preventDefault();
  msg("Enviando…", true);

  const { data, error } = await sb.auth.signUp({
    email: $("#sEmail").value.trim(),
    password: $("#sPass").value,
    options: {
      emailRedirectTo:
        "https://simithalex10-png.github.io/Qualidade_int/",
      data: {
        full_name: $("#sName").value.trim(),
        corp_id: $("#sCorp").value.trim(),
        sector: $("#sSector").value.trim(),
        requested_role: $("#sRole").value
      }
    }
  });

  if (error) {
    return msg(
      /duplicate|unique|already/i.test(error.message)
        ? "Este e-mail ou identificador já está cadastrado."
        : "Não foi possível cadastrar: " + error.message
    );
  }

  if (!data.session) {
    tab(true);
    msg(
      "Solicitação enviada. Confirme seu e-mail e aguarde a aprovação do administrador.",
      true
    );
  }
};
  const { data, error } = await sb.auth.signUp({ email: $("#sEmail").value.trim(), password: $("#sPass").value,
    options: { data: { full_name: $("#sName").value.trim(), corp_id: $("#sCorp").value.trim(),
      sector: $("#sSector").value.trim(), requested_role: $("#sRole").value } } });
  if (error) return msg(/duplicate|unique|already/i.test(error.message)
    ? "Este e-mail ou identificador já está cadastrado." : "Não foi possível cadastrar: " + error.message);
  if (!data.session) { tab(true); msg("Solicitação enviada. Confirme seu e-mail (se pedido) e aguarde a aprovação do administrador.", true); } };

const out = () => sb.auth.signOut();
$("#logout").onclick = out; $("#gateOut").onclick = out;
$("#menuBtn").onclick = () => $("#side").classList.toggle("open");

let ctx = null;
async function start(session) {
  if (!session) { ctx = null; return show("auth"); }
  const { data: p, error } = await sb.from("profiles").select("*").eq("id", session.user.id).single();
  if (error || !p) { $("#gateTitle").textContent = "Perfil não encontrado"; $("#gateText").textContent = "Seu cadastro não foi concluído. Fale com um administrador."; return show("gate"); }
  const gate = { pendente:["Cadastro em análise","Sua solicitação foi recebida e aguarda aprovação de um administrador."],
    recusado:["Solicitação recusada","Seu cadastro não foi aprovado. Procure um administrador."],
    suspenso:["Acesso suspenso","Seu acesso está suspenso. Procure um administrador."] }[p.status];
  if (gate) { $("#gateTitle").textContent = gate[0]; $("#gateText").textContent = gate[1]; return show("gate"); }
  ctx = { sb, profile: p, toast };
  $("#meName").textContent = p.full_name; $("#meRole").textContent = ROLE[p.role] + " · " + p.sector;
  const nav = $("#nav"); nav.innerHTML = "";
  for (const m of MODULES.filter(m => !m.roles || m.roles.includes(p.role))) {
    const a = document.createElement("a"); a.href = "#/" + m.id; a.dataset.id = m.id;
    a.innerHTML = "<i></i><span></span>"; a.querySelector("i").textContent = m.icon; a.querySelector("span").textContent = m.title; nav.appendChild(a);
  }
  show("app"); route();
}
async function route() {
  if (!ctx) return;
  const allowed = MODULES.filter(m => !m.roles || m.roles.includes(ctx.profile.role));
  const m = allowed.find(x => "#/" + x.id === location.hash) || allowed[0];
  document.querySelectorAll("#nav a").forEach(a => a.classList.toggle("on", a.dataset.id === m.id));
  $("#pageTitle").textContent = m.title; $("#side").classList.remove("open");
  const v = $("#view"); v.classList.remove("in"); v.innerHTML = '<div class="spinner"></div>';
  try { const fn = m.load ? (await m.load()).render : m.render; v.innerHTML = ""; await fn(v, ctx); }
  catch (err) { v.innerHTML = '<div class="empty"><h3>Erro ao carregar</h3><p></p></div>'; v.querySelector("p").textContent = err.message; }
  requestAnimationFrame(() => v.classList.add("in"));
}
window.addEventListener("hashchange", route);
sb.auth.onAuthStateChange((_e, s) => setTimeout(() => start(s), 0));
