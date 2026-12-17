
import { MODULES } from "./registry.js";

const C = window.QI_CONFIG;
const $ = (selector) => document.querySelector(selector);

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
  if (!C?.SUPABASE_URL || !C?.SUPABASE_ANON_KEY) {
    showGate(
      "Configuração pendente",
      "Verifique as configurações de conexão do Supabase."
    );
    return;
  }

  if (!window.supabase?.createClient) {
    showGate(
      "Erro de conexão",
      "Não foi possível carregar a biblioteca do Supabase."
    );
    return;
  }

  sb = window.supabase.createClient(
    C.SUPABASE_URL,
    C.SUPABASE_ANON_KEY
  );

  $("#sectors").innerHTML = (C.SECTORS || [])
    .map((sector) => `<option value="${sector}">`)
    .join("");

  $("#tabLogin").addEventListener("click", () => changeTab(true));
  $("#tabSignup").addEventListener("click", () => changeTab(false));

  $("#loginForm").addEventListener("submit", login);
  $("#signupForm").addEventListener("submit", signup);

  const forgotButton = $("#forgotPassword");

  if (forgotButton) {
    forgotButton.addEventListener("click", forgotPassword);
  }

  $("#logout").addEventListener("click", logout);
  $("#gateOut").addEventListener("click", logout);

  $("#menuBtn").addEventListener("click", () => {
    $("#side").classList.toggle("open");
  });

  window.addEventListener("hashchange", route);

  sb.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      setTimeout(() => showPasswordChange(), 0);
      return;
    }

    setTimeout(() => start(session), 0);
  });

  sb.auth.getSession().then(({ data, error }) => {
    if (error) {
      show("auth");
      return;
    }

    start(data.session);
  });
}

async function login(event) {
  event.preventDefault();

  const email = $("#lEmail").value.trim();
  const password = $("#lPass").value;

  if (!email || !password) {
    msg("Preencha seu e-mail e sua senha.");
    return;
  }

  msg("Entrando...", true);

  const { error } = await sb.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    msg("E-mail ou senha incorretos, ou e-mail ainda não confirmado.");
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

  const { error } = await sb.auth.resetPasswordForEmail(email, {
    redirectTo: "https://simithalex10-png.github.io/Qualidade_int/"
  });

  if (error) {
    msg("Erro ao solicitar recuperação: " + error.message);
    return;
  }

  msg(
    "Solicitação enviada! Verifique seu e-mail e a caixa de spam.",
    true
  );
}

function showPasswordChange() {
  show("gate");

  $("#gateTitle").textContent = "Criar nova senha";
  $("#gateText").textContent =
    "Digite sua nova senha para recuperar o acesso.";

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

    label.appendChild(input);

    const button = document.createElement("button");
    button.type = "submit";
    button.className = "btn";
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

  const { error } = await sb.auth.updateUser({
    password
  });

  if (error) {
    feedback.textContent = "Erro ao atualizar senha: " + error.message;
    feedback.className = "msg err";
    return;
  }

  $("#passwordRecoveryForm").classList.add("hidden");

  feedback.textContent = "Senha atualizada com sucesso!";
  feedback.className = "msg ok";

  await sb.auth.signOut();
  show("auth");
  changeTab(true);
  msg("Senha alterada! Entre com sua nova senha.", true);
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

  msg("Enviando solicitação...", true);

  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo:
        "https://simithalex10-png.github.io/Qualidade_int/",
      data: {
        full_name: fullName,
        corp_id: corpId,
        sector,
        requested_role: requestedRole
      }
    }
  });

  if (error) {
    if (/duplicate|unique|already registered/i.test(error.message)) {
      msg("Este e-mail já está cadastrado.");
    } else {
      msg("Erro no cadastro: " + error.message);
    }
    return;
  }

  if (data.session) {
    msg("Cadastro recebido. Verificando seu acesso...", true);
    await start(data.session);
    return;
  }

  changeTab(true);
  msg(
    "Solicitação enviada! Confirme seu e-mail e aguarde a aprovação.",
    true
  );
}

async function logout() {
  if (!sb) return;

  const { error } = await sb.auth.signOut();

  if (error) {
    toast("Não foi possível sair da conta.");
  }
}

async function findProfile(userId) {
  const first = await sb
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (first.data) return first;

  const second = await sb
    .from("profiles")
    .select("*")
    .eq("uid", userId)
    .maybeSingle();

  if (second.data) return second;

  return {
    data: null,
    error: second.error || first.error
  };
}

async function start(session) {
  if (!session) {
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

  currentUserId = userId;
  show("boot");

  const { data: profile, error } = await findProfile(userId);

  if (error || !profile) {
    ctx = null;
    currentUserId = null;

    showGate(
      "Perfil não encontrado",
      "Sua conta existe, mas não encontramos um perfil vinculado. Procure um administrador."
    );
    return;
  }

  const status = String(profile.status || "").toLowerCase();

  if (["pendente", "aguardando"].includes(status)) {
    ctx = null;
    showGate(
      "Cadastro em análise",
      "Sua solicitação foi recebida e aguarda aprovação de um administrador."
    );
    return;
  }

  if (status === "recusado") {
    ctx = null;
    showGate(
      "Solicitação recusada",
      "Seu cadastro não foi aprovado. Procure um administrador."
    );
    return;
  }

  if (["suspenso", "inativo"].includes(status)) {
    ctx = null;
    showGate(
      "Acesso suspenso",
      "Seu acesso está suspenso ou inativo. Procure um administrador."
    );
    return;
  }

  if (!profile.role) {
    ctx = null;
    showGate(
      "Função não definida",
      "Seu perfil ainda não possui uma função atribuída."
    );
    return;
  }

  ctx = {
    sb,
    profile,
    toast
  };

  $("#meName").textContent =
    profile.full_name || session.user.email || "Usuário";

  $("#meRole").textContent =
    `${ROLE[profile.role] || profile.role} · ${profile.sector || "Setor não informado"}`;

  buildMenu();
  show("app");
  route();
}

function allowedModules() {
  if (!ctx) return [];

  return MODULES.filter(
    (module) =>
      !module.roles || module.roles.includes(ctx.profile.role)
  );
}

function buildMenu() {
  const nav = $("#nav");
  nav.innerHTML = "";

  allowedModules().forEach((module) => {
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

  const modules = allowedModules();

  if (!modules.length) {
    $("#view").innerHTML =
      "<div class='empty'><h3>Nenhum módulo disponível</h3><p>Seu perfil ainda não possui módulos liberados.</p></div>";
    return;
  }

  const module =
    modules.find((item) => "#/" + item.id === location.hash) ||
    modules[0];

  if (location.hash !== "#/" + module.id) {
    history.replaceState(null, "", "#/" + module.id);
  }

  document.querySelectorAll("#nav a").forEach((link) => {
    link.classList.toggle("on", link.dataset.id === module.id);
  });

  $("#pageTitle").textContent = module.title || module.id;
  $("#side").classList.remove("open");

  const view = $("#view");
  view.classList.remove("in");
  view.innerHTML = '<div class="spinner"></div>';

  try {
    let renderFunction = module.render;

    if (module.load) {
      const loaded = await module.load();
      renderFunction = loaded.render;
    }

    if (typeof renderFunction !== "function") {
      throw new Error("Este módulo ainda não possui uma tela configurada.");
    }

    view.innerHTML = "";
    await renderFunction(view, ctx);
  } catch (error) {
    view.innerHTML =
      "<div class='empty'><h3>Erro ao carregar</h3><p></p></div>";

    view.querySelector("p").textContent =
      error.message || "Erro inesperado.";
  }

  requestAnimationFrame(() => view.classList.add("in"));
}

setup();
