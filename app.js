
import { MODULES } from "./registry.js";

const CONFIG = window.QI_CONFIG;
const $ = (selector) => document.querySelector(selector);

const ROLE_NAMES = {
  ps: "PS",
  tl: "TL",
  rep: "REP",
  gestor: "Gestor",
  qualidade: "Qualidade",
  administrador: "Administrador"
};

let supabaseClient;
let context = null;
let currentUserId = null;

function showScreen(screenId) {
  ["boot", "auth", "gate", "app"].forEach((id) => {
    const element = $("#" + id);
    if (element) {
      element.classList.toggle("hidden", id !== screenId);
    }
  });
}

function showMessage(message, success = false) {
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

  setTimeout(() => {
    element.classList.remove("on");
  }, 3500);
}

function setGate(title, message) {
  $("#gateTitle").textContent = title;
  $("#gateText").textContent = message;
  showScreen("gate");
}

function changeTab(login) {
  $("#loginForm")?.classList.toggle("hidden", !login);
  $("#signupForm")?.classList.toggle("hidden", login);

  $("#tabLogin")?.classList.toggle("on", login);
  $("#tabSignup")?.classList.toggle("on", !login);

  showMessage("");
}

function initialize() {
  if (!CONFIG || !CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY) {
    showScreen("boot");
    $("#boot").innerHTML = `
      <div class="card auth-card">
        <h2>Configuração pendente</h2>
        <p>Verifique os dados de conexão no arquivo config.js.</p>
      </div>
    `;
    return;
  }

  if (!window.supabase?.createClient) {
    showScreen("boot");
    $("#boot").textContent = "Não foi possível carregar o Supabase.";
    return;
  }

  supabaseClient = window.supabase.createClient(
    CONFIG.SUPABASE_URL,
    CONFIG.SUPABASE_ANON_KEY
  );

  loadSectors();
  setupForms();
  setupNavigation();
  setupAuthentication();
}

function loadSectors() {
  const field = $("#sectors");
  if (!field || !Array.isArray(CONFIG.SECTORS)) return;

  field.innerHTML = CONFIG.SECTORS
    .map((sector) => `<option value="${sector}">`)
    .join("");
}

function setupForms() {
  $("#tabLogin")?.addEventListener("click", () => changeTab(true));
  $("#tabSignup")?.addEventListener("click", () => changeTab(false));

  $("#loginForm")?.addEventListener("submit", login);
  $("#signupForm")?.addEventListener("submit", signup);
}

async function login(event) {
  event.preventDefault();

  const email = $("#lEmail").value.trim();
  const password = $("#lPass").value;

  if (!email || !password) {
    showMessage("Preencha o e-mail e a senha.");
    return;
  }

  showMessage("Entrando...", true);

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    showMessage(
      "Não foi possível entrar. Verifique o e-mail, a senha e a confirmação do cadastro."
    );
  }
}

async function signup(event) {
  event.preventDefault();

  const fullName = $("#sName").value.trim();
  const email = $("#sEmail").value.trim();
  const password = $("#sPass").value;
  const corpId = $("#sCorp").value.trim();
  const sector = $("#sSector").value.trim();
  const requestedRole = $("#sRole").value;

  if (!fullName || !email || !password || !corpId || !sector || !requestedRole) {
    showMessage("Preencha todos os campos do cadastro.");
    return;
  }

  if (password.length < 6) {
    showMessage("A senha precisa ter pelo menos 6 caracteres.");
    return;
  }

  showMessage("Enviando solicitação...", true);

  const { data, error } = await supabaseClient.auth.signUp({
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
    const errorText = error.message || "";

    if (/duplicate|unique|already registered/i.test(errorText)) {
      showMessage("Este e-mail já está cadastrado.");
    } else {
      showMessage("Erro no cadastro: " + errorText);
    }

    return;
  }

  if (data?.session) {
    showMessage("Cadastro realizado. Verificando seu perfil...", true);
    await startApplication(data.session);
    return;
  }

  changeTab(true);
  showMessage(
    "Cadastro enviado! Confirme seu e-mail e aguarde a aprovação do administrador.",
    true
  );
}

function setupNavigation() {
  $("#logout")?.addEventListener("click", logout);
  $("#gateOut")?.addEventListener("click", logout);

  $("#menuBtn")?.addEventListener("click", () => {
    $("#side")?.classList.toggle("open");
  });

  window.addEventListener("hashchange", renderRoute);
}

async function logout() {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    toast("Não foi possível sair da conta.");
  }
}

function setupAuthentication() {
  supabaseClient.auth.onAuthStateChange((_event, session) => {
    setTimeout(() => {
      startApplication(session);
    }, 0);
  });

  supabaseClient.auth.getSession().then(({ data, error }) => {
    if (error) {
      showScreen("auth");
      return;
    }

    startApplication(data.session);
  });
}

async function findProfile(userId) {
  // Primeiro tenta localizar o perfil pelo campo id.
  const firstResult = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (firstResult.data) {
    return firstResult;
  }

  // Se não encontrou, tenta pelo campo uid.
  const secondResult = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("uid", userId)
    .maybeSingle();

  if (secondResult.data) {
    return secondResult;
  }

  return {
    data: null,
    error: secondResult.error || firstResult.error
  };
}

async function startApplication(session) {
  if (!session) {
    context = null;
    currentUserId = null;
    showScreen("auth");
    return;
  }

  const userId = session.user.id;

  // Evita consultas repetidas para o mesmo usuário.
  if (currentUserId === userId && context) {
    showScreen("app");
    return;
  }

  currentUserId = userId;
  showScreen("boot");

  const { data: profile, error } = await findProfile(userId);

  if (error || !profile) {
    context = null;

    setGate(
      "Perfil não encontrado",
      "Sua conta existe, mas não encontramos um perfil vinculado a ela. Verifique o cadastro ou solicite ajuda ao administrador."
    );

    return;
  }

  const status = String(profile.status || "").toLowerCase();

  if (status === "pendente" || status === "aguardando") {
    context = null;

    setGate(
      "Cadastro em análise",
      "Sua solicitação foi recebida e aguarda aprovação de um administrador."
    );

    return;
  }

  if (status === "recusado") {
    context = null;

    setGate(
      "Solicitação recusada",
      "Seu cadastro não foi aprovado. Procure um administrador."
    );

    return;
  }

  if (status === "suspenso" || status === "inativo") {
    context = null;

    setGate(
      "Acesso indisponível",
      "Seu acesso está suspenso ou inativo. Procure um administrador."
    );

    return;
  }

  if (!profile.role) {
    context = null;

    setGate(
      "Permissão não definida",
      "Seu perfil ainda não possui uma função atribuída. Procure um administrador."
    );

    return;
  }

  context = {
    sb: supabaseClient,
    profile,
    toast
  };

  const name = profile.full_name || session.user.email || "Usuário";
  const role = ROLE_NAMES[profile.role] || profile.role;
  const sector = profile.sector || "Setor não informado";

  $("#meName").textContent = name;
  $("#meRole").textContent = `${role} · ${sector}`;

  buildMenu();
  showScreen("app");
  renderRoute();
}

function getAllowedModules() {
  if (!context) return [];

  return MODULES.filter((module) => {
    return !module.roles || module.roles.includes(context.profile.role);
  });
}

function buildMenu() {
  const navigation = $("#nav");
  if (!navigation) return;

  navigation.innerHTML = "";

  const modules = getAllowedModules();

  modules.forEach((module) => {
    const link = document.createElement("a");

    link.href = "#/" + module.id;
    link.dataset.id = module.id;

    const icon = document.createElement("i");
    const title = document.createElement("span");

    icon.textContent = module.icon || "•";
    title.textContent = module.title || module.id;

    link.append(icon, title);
    navigation.appendChild(link);
  });
}

async function renderRoute() {
  if (!context) return;

  const modules = getAllowedModules();

  if (!modules.length) {
    $("#view").innerHTML = `
      <div class="empty">
        <h3>Nenhum módulo disponível</h3>
        <p>Seu perfil ainda não possui módulos liberados.</p>
      </div>
    `;
    return;
  }

  const selectedModule = modules.find(
    (module) => "#/" + module.id === window.location.hash
  );

  const module = selectedModule || modules[0];

  if (!selectedModule) {
    window.history.replaceState(null, "", "#/" + module.id);
  }

  document.querySelectorAll("#nav a").forEach((link) => {
    link.classList.toggle("on", link.dataset.id === module.id);
  });

  $("#pageTitle").textContent = module.title || module.id;
  $("#side")?.classList.remove("open");

  const view = $("#view");

  view.classList.remove("in");
  view.innerHTML = '<div class="spinner"></div>';

  try {
    let renderFunction = module.render;

    if (module.load) {
      const loadedModule = await module.load();
      renderFunction = loadedModule.render;
    }

    if (typeof renderFunction !== "function") {
      throw new Error("Este módulo ainda não possui uma tela configurada.");
    }

    view.innerHTML = "";
    await renderFunction(view, context);
  } catch (error) {
    view.innerHTML = `
      <div class="empty">
        <h3>Erro ao carregar o módulo</h3>
        <p></p>
      </div>
    `;

    view.querySelector("p").textContent =
      error.message || "Erro inesperado.";
  }

  requestAnimationFrame(() => {
    view.classList.add("in");
  });
}

initialize();
