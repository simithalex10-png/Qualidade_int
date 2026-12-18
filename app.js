
import { MODULES } from "./registry.js?v=9";

const C = window.QI_CONFIG;
const $ = (selector) => document.querySelector(selector);

const SITE_URL = "https://simithalex10-png.github.io/Qualidade_int/";

const ROLE = {
  ps: "PS",
  tl: "TL",
  rep: "REP",
  gestor: "Gestor",
  qualidade: "Qualidade",
  administrador: "Administrador"
};

let sb = null;
let ctx = null;
let currentUserId = null;
let recoveryMode = false;
let starting = false;
let startRequest = 0;
let routeRequest = 0;

function show(id) {
  ["boot", "auth", "gate", "app"].forEach((screen) => {
    const element = $("#" + screen);
    if (element) element.classList.toggle("hidden", screen !== id);
  });
}

function msg(message, success = false) {
  const element = $("#authMsg");
  if (!element) return;
  element.textContent = message;
  element.className = "msg " + (success ? "ok" : "err");
}

function toast(message) {
  const element = $("#toast");
  if (!element) return;
  element.textContent = message;
  element.classList.add("on");
  setTimeout(() => element.classList.remove("on"), 3500);
}

function showGate(title, message) {
  $("#gateTitle").textContent = title;
  $("#gateText").textContent = message;
  show("gate");
}

function changeTab(login) {
  $("#loginForm").classList.toggle("hidden", !login);
  $("#signupForm").classList.toggle("hidden", login);
  $("#tabLogin").classList.toggle("on", login);
  $("#tabSignup").classList.toggle("on", !login);
  msg("");
}

function setup() {
  try {
    if (!C?.SUPABASE_URL || !C?.SUPABASE_ANON_KEY) {
      showGate("Configuração pendente", "Verifique as configurações de conexão do Supabase.");
      return;
    }

    if (!window.supabase?.createClient) {
      showGate("Erro de conexão", "A biblioteca do Supabase não foi carregada. Atualize a página.");
      return;
    }

    sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);

    const sectors = $("#sectors");
    if (sectors) {
      sectors.innerHTML = "";
      (C.SECTORS || []).forEach((sector) => {
        const option = document.createElement("option");
        option.value = sector;
        sectors.appendChild(option);
      });
    }

    $("#tabLogin").addEventListener("click", () => changeTab(true));
    $("#tabSignup").addEventListener("click", () => changeTab(false));
    $("#loginForm").addEventListener("submit", login);
    $("#signupForm").addEventListener("submit", signup);
    $("#forgotPassword").addEventListener("click", forgotPassword);
    $("#logout").addEventListener("click", logout);
    $("#gateOut").addEventListener("click", logout);

    $("#menuBtn").addEventListener("click", () => {
      $("#side").classList.toggle("open");
    });

    window.addEventListener("hashchange", route);

    sb.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        recoveryMode = true;
        setTimeout(showPasswordChange, 0);
        return;
      }

      if (recoveryMode) return;

      if (event === "SIGNED_OUT") {
        startRequest++;
        starting = false;
        ctx = null;
        currentUserId = null;
        show("auth");
        return;
      }

      if (session) {
        setTimeout(() => {
          if (!recoveryMode) start(session);
        }, 0);
      }
    });

    sb.auth.getSession().then(({ data, error }) => {
      if (recoveryMode) return;

      if (error) {
        show("auth");
        msg("Não foi possível verificar sua sessão. Entre novamente.");
        return;
      }

      start(data?.session || null);
    });

  } catch (error) {
    console.error("Erro na inicialização:", error);
    showGate("Erro ao iniciar o QI", error.message || "Não foi possível iniciar o sistema.");
  }
}

async function login(event) {
  event.preventDefault();

  const email = $("#lEmail").value.trim();
  const password = $("#lPass").value;

  if (!email || !password) {
    msg("Preencha seu e-mail e sua senha.");
    return;
  }

  const button = $("#loginForm button[type=submit]");
  if (button?.disabled) return;
  if (button) { button.disabled = true; button.textContent = "Entrando..."; }
  msg("Entrando...", true);
  try {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) msg("Não foi possível entrar: " + error.message);
  } catch (error) {
    msg("Falha de conexão ao entrar: " + (error.message || "Tente novamente."));
  } finally {
    if (button) { button.disabled = false; button.textContent = "↪ Entrar no Sistema"; }
  }
}

async function forgotPassword() {
  const email = $("#lEmail").value.trim();

  if (!email) {
    msg("Digite seu e-mail no campo acima para recuperar a senha.");
    $("#lEmail").focus();
    return;
  }

  msg("Enviando link de recuperação...", true);

  try {
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: SITE_URL });
    if (error) {
      msg("Erro ao solicitar recuperação: " + error.message);
      return;
    }
    msg("Solicitação enviada! Verifique seu e-mail e a caixa de spam.", true);
  } catch (error) {
    msg("Falha de conexão ao solicitar recuperação: " + (error.message || "Tente novamente."));
  }
}

function showPasswordChange() {
  recoveryMode = true;
  show("gate");

  $("#gateTitle").textContent = "Criar nova senha";
  $("#gateText").textContent = "Digite sua nova senha para recuperar o acesso.";

  const card = $("#gate").querySelector(".card");
  let form = $("#passwordRecoveryForm");

  if (!form) {
    form = document.createElement("form");
    form.id = "passwordRecoveryForm";

    const label = document.createElement("label");
    label.textContent = "Nova senha";

    const input = document.createElement("input");
    input.type = "password";
    input.id = "newPassword";
    input.minLength = 8;
    input.required = true;
    input.autocomplete = "new-password";
    input.placeholder = "Mínimo de 8 caracteres";

    label.appendChild(input);

    const button = document.createElement("button");
    button.type = "submit";
    button.className = "primary-btn";
    button.textContent = "Salvar nova senha";

    const feedback = document.createElement("p");
    feedback.id = "recoveryMsg";
    feedback.className = "msg";
    feedback.setAttribute("role", "alert");

    form.append(label, button, feedback);
    card.appendChild(form);
    form.addEventListener("submit", updatePassword);
  }

  form.reset();
  form.classList.remove("hidden");
}

async function updatePassword(event) {
  event.preventDefault();

  const password = $("#newPassword").value;
  const feedback = $("#recoveryMsg");

  if (password.length < 8) {
    feedback.textContent = "A senha precisa ter pelo menos 8 caracteres.";
    feedback.className = "msg err";
    return;
  }

  feedback.textContent = "Salvando nova senha...";
  feedback.className = "msg ok";

  try {
    const { error } = await sb.auth.updateUser({ password });
    if (error) {
      feedback.textContent = "Erro ao atualizar senha: " + error.message;
      feedback.className = "msg err";
      return;
    }
    recoveryMode = false;
    await sb.auth.signOut();
    $("#passwordRecoveryForm").classList.add("hidden");
    show("auth");
    changeTab(true);
    msg("Senha alterada! Entre com sua nova senha.", true);
  } catch (error) {
    feedback.textContent = "Falha de conexão ao atualizar senha: " + (error.message || "Tente novamente.");
    feedback.className = "msg err";
  }
}

async function signup(event) {
  event.preventDefault();

  const fullName = $("#sName").value.trim();
  const corpId = $("#sCorp").value.trim();
  const email = $("#sEmail").value.trim();
  const password = $("#sPass").value;
  const sector = $("#sSector").value.trim();
  const requestedRole = $("#sRole").value;

  if (!fullName || !corpId || !email || !password || !sector || !requestedRole) {
    msg("Preencha todos os campos.");
    return;
  }

  if (password.length < 8) {
    msg("A senha precisa ter pelo menos 8 caracteres.");
    return;
  }

  if (!/^(S|WM)[A-Za-z0-9]{2,20}$/i.test(corpId)) {
    msg("O identificador corporativo deve começar com S ou WM.");
    return;
  }

  msg("Enviando solicitação...", true);

  const button = $("#signupForm button[type=submit]");
  if (button?.disabled) return;
  if (button) { button.disabled = true; button.textContent = "Enviando..."; }
  try {
    const { data, error } = await sb.auth.signUp({
      email, password,
      options: { emailRedirectTo: SITE_URL, data: { full_name: fullName, corp_id: corpId, sector, requested_role: requestedRole } }
    });
    if (error) {
      msg(/duplicate|unique|already registered/i.test(error.message)
        ? "Este e-mail ou identificador já está cadastrado."
        : "Erro no cadastro: " + error.message);
      return;
    }
    if (data.session) {
      msg("Cadastro recebido. Verificando seu acesso...", true);
      await start(data.session);
      return;
    }
    changeTab(true);
    msg("Solicitação enviada! Confirme seu e-mail e aguarde a aprovação.", true);
  } catch (error) {
    msg("Falha de conexão ao enviar cadastro: " + (error.message || "Tente novamente."));
  } finally {
    if (button) { button.disabled = false; button.textContent = "Enviar solicitação"; }
  }
}

async function logout() {
  if (!sb) return;

  try {
    const { error } = await sb.auth.signOut();
    if (error) toast("Não foi possível sair da conta: " + error.message);
  } catch (error) {
    toast("Falha de conexão ao sair: " + (error.message || "Tente novamente."));
  }
}

async function findProfile(userId) {
  const { data, error } = await sb
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error("Erro na consulta de profiles:", error);
    throw new Error(`Falha ao consultar o perfil (${error.code || "sem código"}): ${error.message}`);
  }

  return data;
}

async function start(session) {
  if (recoveryMode) return;

  const request = ++startRequest;

  if (!session) {
    starting = false;
    ctx = null;
    currentUserId = null;
    show("auth");
    return;
  }

  const userId = session.user.id;

  if (currentUserId === userId && ctx) {
    show("app");
    return;
  }

  if (starting) {
    starting = false;
  }

  starting = true;
  currentUserId = userId;
  show("boot");

  try {
    const { data: userData, error: userError } = await sb.auth.getUser();

    if (request !== startRequest) return;

    if (userError || !userData?.user) {
      throw new Error(userError?.message || "Não foi possível confirmar o usuário autenticado.");
    }

    if (userData.user.id !== userId) {
      throw new Error("O identificador da sessão não corresponde ao usuário autenticado.");
    }

    const profile = await findProfile(userId);

    if (request !== startRequest) return;

    if (!profile) {
      ctx = null;
      currentUserId = null;
      showGate("Perfil não localizado", "A conta está autenticada, mas a consulta não retornou seu perfil. Verifique as permissões de leitura da tabela profiles (RLS).");
      return;
    }

    const status = String(profile.status || "").toLowerCase();

    if (["pendente", "aguardando"].includes(status)) {
      ctx = null;
      showGate("Cadastro em análise", "Sua solicitação foi recebida e aguarda aprovação de um administrador.");
      return;
    }

    if (status === "recusado") {
      ctx = null;
      showGate("Solicitação recusada", "Seu cadastro não foi aprovado. Procure um administrador.");
      return;
    }

    if (["suspenso", "inativo"].includes(status)) {
      ctx = null;
      showGate("Acesso suspenso", "Seu acesso está suspenso ou inativo. Procure um administrador.");
      return;
    }

    if (status !== "ativo") {
      ctx = null;
      showGate("Acesso não liberado", "O status do seu cadastro não permite entrar no sistema.");
      return;
    }

    if (!profile.role) {
      ctx = null;
      showGate("Função não definida", "Seu perfil ainda não possui uma função atribuída.");
      return;
    }

    ctx = { sb, profile, user: userData.user, toast };

    $("#meName").textContent = profile.full_name || userData.user.email || "Usuário";
    $("#meRole").textContent = `${ROLE[profile.role] || profile.role} · ${profile.sector || "Setor não informado"}`;

    buildMenu();
    show("app");
    await route();

  } catch (error) {
    if (request !== startRequest) return;

    console.error("Erro ao carregar perfil:", error);
    ctx = null;
    currentUserId = null;
    showGate("Erro ao consultar perfil", error.message || "Não foi possível consultar seu perfil.");

  } finally {
    if (request === startRequest) starting = false;
  }
}

function allowedModules() {
  if (!ctx) return [];
  return MODULES.filter(module =>
    !module.roles || module.roles.includes(ctx.profile.role)
  );
}

function buildMenu() {
  const nav = $("#nav");
  if (!nav) return;

  nav.innerHTML = "";

  allowedModules().forEach(module => {
    const link = document.createElement("a");
    link.href = "#/" + module.id;
    link.dataset.id = module.id;

    const icon = document.createElement("i");
    const title = document.createElement("span");

    icon.textContent = module.icon || "•";
    title.textContent = module.title || module.id;

    link.append(icon, title);
    nav.appendChild(link);
  });
}

async function route() {
  if (!ctx) return;
  const request = ++routeRequest;

  const modules = allowedModules();

  if (!modules.length) {
    $("#view").innerHTML = "<div class='empty'><h3>Nenhum módulo disponível</h3><p>Seu perfil ainda não possui módulos liberados.</p></div>";
    return;
  }

  const module =
    modules.find(item => "#/" + item.id === location.hash) || modules[0];

  if (location.hash !== "#/" + module.id) {
    history.replaceState(null, "", "#/" + module.id);
  }

  document.querySelectorAll("#nav a").forEach(link => {
    link.classList.toggle("on", link.dataset.id === module.id);
  });

  $("#pageTitle").textContent = module.title || module.id;
  $("#side").classList.remove("open");

  const view = $("#view");
  view.classList.remove("in");
  view.innerHTML = '<div class="spinner"></div>';

  const staging = document.createElement("div");
  try {
    let renderFunction = module.render;

    if (module.load) {
      const loaded = await module.load();
      if (request !== routeRequest) return;
      renderFunction = loaded.render;
    }

    if (typeof renderFunction !== "function") {
      throw new Error("Este módulo ainda não possui uma tela configurada.");
    }

    await renderFunction(staging, ctx);
    if (request !== routeRequest) return;
    view.replaceChildren(...staging.childNodes);

  } catch (error) {
    if (request !== routeRequest) return;
    console.error("Erro no módulo:", error);
    view.innerHTML = "<div class='empty'><h3>Erro ao carregar</h3><p></p></div>";
    view.querySelector("p").textContent = error.message || "Erro inesperado.";
  }

  requestAnimationFrame(() => {
    if (request === routeRequest) view.classList.add("in");
  });
}

setup();
