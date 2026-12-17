
:root {
  --or: #ee4d2d;
  --or2: #ff7337;
  --gr: #2b2d33;
  --g1: #f5f6f8;
  --g2: #e4e6ea;
  --g3: #8a8f98;
  --white: #fff;
  --green: #16864a;
  --red: #c0392b;
  --r: 12px;
  --sh: 0 2px 10px rgba(30,32,40,.07);
}

* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  font: 15px/1.5 Inter, system-ui, Segoe UI, Roboto, sans-serif;
  color: var(--gr);
  background: var(--g1);
}

button,
input,
select {
  font: inherit;
}

button {
  cursor: pointer;
}

.hidden {
  display: none !important;
}

/* CARREGAMENTO */

.screen {
  min-height: 100vh;
}

#boot {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.loading-box {
  text-align: center;
  background: white;
  padding: 36px;
  border-radius: 18px;
  box-shadow: var(--sh);
}

.loading-box h2 {
  margin: 12px 0 4px;
}

/* IDENTIDADE */

.brand-symbol {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg,var(--or),var(--or2));
  color: white;
  font-size: 25px;
  font-weight: 800;
  border-radius: 13px;
}

.brand-symbol.small {
  width: 38px;
  height: 38px;
  font-size: 20px;
}

/* LOGIN E CADASTRO */

#auth {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 30px 18px;
  background:
    radial-gradient(circle at top left,rgba(238,77,45,.10),transparent 35%),
    var(--g1);
}

.auth-layout {
  width: 100%;
  max-width: 1000px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: white;
  border: 1px solid var(--g2);
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 15px 45px rgba(30,32,40,.09);
}

.auth-brand {
  background: linear-gradient(145deg,#ee4d2d,#ff7337);
  color: white;
  padding: 55px 38px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 18px;
}

.auth-brand h1 {
  font-size: 29px;
  line-height: 1.2;
  margin: 0;
}

.auth-brand p {
  color: rgba(255,255,255,.85);
  margin: 8px 0;
}

.brand-footer {
  margin-top: 55px;
  font-size: 11px;
  letter-spacing: 2px;
  opacity: .8;
}

.auth-panel {
  padding: 38px;
}

.auth-heading h2 {
  font-size: 25px;
  margin: 8px 0;
}

.auth-heading p {
  color: var(--g3);
  margin: 0 0 22px;
}

.eyebrow,
.topbar-label {
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 1.5px;
  color: var(--or);
}

.auth-tabs {
  display: flex;
  background: var(--g1);
  border-radius: 10px;
  padding: 4px;
  margin-bottom: 20px;
}

.auth-tabs button {
  flex: 1;
  border: 0;
  background: transparent;
  padding: 10px;
  border-radius: 8px;
  color: var(--g3);
  transition: .2s;
}

.auth-tabs button.on {
  background: white;
  color: var(--or);
  font-weight: 700;
  box-shadow: var(--sh);
}

#loginForm,
#signupForm {
  display: flex;
  flex-direction: column;
}

#loginForm.hidden,
#signupForm.hidden {
  display: none;
}

label {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
  font-size: 13px;
}

input,
select {
  width: 100%;
  margin: 4px 0 15px;
  padding: 11px 12px;
  border: 1px solid var(--g2);
  border-radius: 9px;
  background: white;
  color: var(--gr);
  transition: .2s;
}

input:focus,
select:focus {
  outline: none;
  border-color: var(--or);
  box-shadow: 0 0 0 3px rgba(238,77,45,.12);
}

.primary-btn,
.secondary-btn {
  width: 100%;
  padding: 12px;
  border: 0;
  border-radius: 9px;
  font-weight: 700;
  transition: .2s;
}

.primary-btn {
  background: var(--or);
  color: white;
}

.primary-btn:hover {
  background: #d63f21;
  transform: translateY(-1px);
}

.secondary-btn {
  background: white;
  color: var(--gr);
  border: 1px solid var(--g2);
}

.form-note {
  font-size: 12px;
  color: var(--g3);
  margin-top: 12px;
}

.auth-security {
  margin-top: 25px;
  padding-top: 15px;
  border-top: 1px solid var(--g2);
  color: var(--g3);
  font-size: 12px;
  text-align: center;
}

/* MENSAGENS */

.msg {
  min-height: 20px;
  margin: 12px 0 0;
  font-size: 13px;
}

.msg.err {
  color: var(--red);
}

.msg.ok {
  color: var(--green);
}

/* ACESSO BLOQUEADO */

#gate {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.gate-card {
  width: 100%;
  max-width: 430px;
  background: white;
  padding: 35px;
  text-align: center;
  border-radius: 16px;
  box-shadow: var(--sh);
}

.gate-card .brand-symbol {
  margin: 0 auto 18px;
}

.gate-card p {
  color: var(--g3);
  margin-bottom: 25px;
}

/* APLICAÇÃO */

#app {
  min-height: 100vh;
}

.app-layout {
  display: flex;
  min-height: 100vh;
}

/* MENU LATERAL */

.sidebar,
#side {
  width: 250px;
  min-width: 250px;
  background: var(--gr);
  color: white;
  padding: 18px 14px;
  display: flex;
  flex-direction: column;
  position: sticky;
  top: 0;
  height: 100vh;
  z-index: 5;
  transition: transform .25s;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 5px 5px 25px;
}

.sidebar-brand strong {
  display: block;
  font-size: 15px;
}

.sidebar-brand span {
  display: block;
  font-size: 9px;
  letter-spacing: 1.5px;
  color: #aeb2bb;
}

.sidebar-label {
  font-size: 10px;
  color: #9398a2;
  letter-spacing: 1.3px;
  padding: 12px 10px;
}

#nav {
  flex: 1;
  overflow-y: auto;
}

#nav a {
  display: flex;
  gap: 10px;
  align-items: center;
  color: #c9ccd2;
  text-decoration: none;
  padding: 11px 12px;
  border-radius: 9px;
  margin-bottom: 3px;
  transition: .2s;
  font-size: 13px;
}

#nav a:hover {
  background: #3a3d45;
  color: white;
}

#nav a.on {
  background: var(--or);
  color: white;
}

#nav i {
  font-style: normal;
  width: 20px;
  text-align: center;
}

.sidebar-bottom {
  border-top: 1px solid #44474f;
  padding-top: 14px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.user-avatar {
  width: 35px;
  height: 35px;
  display: grid;
  place-items: center;
  background: var(--or);
  border-radius: 50%;
  font-weight: 700;
}

.user-details {
  min-width: 0;
}

.user-details strong,
.user-details span {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-details strong {
  font-size: 12px;
}

.user-details span {
  font-size: 10px;
  color: #aeb2bb;
}

.logout-btn {
  width: 100%;
  border: 1px solid #555963;
  background: transparent;
  color: #ddd;
  padding: 9px;
  border-radius: 8px;
}

.logout-btn:hover {
  background: #41444d;
}

/* CONTEÚDO */

.main-content,
main {
  flex: 1;
  min-width: 0;
}

.topbar,
header {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 17px 25px;
  background: white;
  border-bottom: 1px solid var(--g2);
}

.topbar h1,
header h1 {
  font-size: 20px;
  margin: 2px 0 0;
}

.topbar-status {
  margin-left: auto;
  font-size: 12px;
  color: var(--green);
}

.status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  background: var(--green);
  border-radius: 50%;
  margin-right: 5px;
}

.menu-btn,
.ghost-icon {
  display: none;
  border: 0;
  background: transparent;
  font-size: 23px;
  color: var(--gr);
}

.view-content,
.view {
  padding: 25px;
  opacity: 0;
  transform: translateY(6px);
  transition: .3s;
}

.view-content.in,
.view.in {
  opacity: 1;
  transform: none;
}

.app-footer {
  padding: 15px 25px;
  color: var(--g3);
  font-size: 11px;
  border-top: 1px solid var(--g2);
  margin-top: 25px;
}

/* DASHBOARD */

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 22px;
}

.dashboard-header h2 {
  margin: 0;
  font-size: 21px;
}

.dashboard-header p {
  margin: 5px 0 0;
  color: var(--g3);
  font-size: 13px;
}

.dashboard-badge {
  color: var(--green);
  background: #e9f6ee;
  padding: 7px 12px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit,minmax(210px,1fr));
  gap: 16px;
}

.card {
  background: white;
  border: 1px solid var(--g2);
  border-radius: var(--r);
  box-shadow: var(--sh);
  padding: 20px;
}

.kpi {
  transition: .2s;
}

.kpi:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(30,32,40,.12);
}

.kpi small {
  display: block;
  color: var(--g3);
  font-size: 12px;
}

.kpi b {
  display: block;
  font-size: 32px;
  color: var(--or);
  margin: 8px 0;
}

.kpi span {
  display: block;
  color: var(--g3);
  font-size: 11px;
}

.dashboard-info {
  margin-top: 20px;
}

.dashboard-info h3 {
  margin: 0 0 8px;
  font-size: 15px;
}

.dashboard-info p {
  color: var(--g3);
  font-size: 13px;
  margin: 0;
}

/* ESTADOS */

.empty {
  text-align: center;
  padding: 48px 16px;
  color: var(--g3);
}

.empty h3 {
  color: var(--gr);
}

.spinner {
  width: 30px;
  height: 30px;
  border: 3px solid var(--g2);
  border-top-color: var(--or);
  border-radius: 50%;
  animation: spin .8s linear infinite;
  margin: 25px auto;
}

.toast {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translate(-50%,30px);
  background: var(--gr);
  color: white;
  padding: 11px 18px;
  border-radius: 10px;
  opacity: 0;
  transition: .3s;
  pointer-events: none;
  z-index: 20;
  max-width: 90%;
  text-align: center;
}

.toast.on {
  opacity: 1;
  transform: translate(-50%,0);
}

/* ANIMAÇÕES */

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes up {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}

/* RESPONSIVIDADE */

@media(max-width: 850px) {
  .auth-layout {
    grid-template-columns: 1fr;
    max-width: 480px;
  }

  .auth-brand {
    padding: 28px;
  }

  .brand-footer {
    margin-top: 15px;
  }

  .sidebar,
  #side {
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    transform: translateX(-100%);
  }

  .sidebar.open,
  #side.open {
    transform: translateX(0);
  }

  .menu-btn,
  .ghost-icon {
    display: block;
  }

  .view-content,
  .view {
    padding: 16px;
  }

  .topbar,
  header {
    padding: 14px 16px;
  }
}

@media(max-width: 480px) {
  .auth-panel {
    padding: 25px 20px;
  }

  .auth-brand h1 {
    font-size: 24px;
  }

  .topbar-status {
    display: none;
  }

  .grid {
    grid-template-columns: 1fr;
  }

  .card {
    padding: 16px;
  }
}

@media(prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}

