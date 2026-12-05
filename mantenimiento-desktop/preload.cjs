const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("smartfitDesktop", Object.freeze({
  version: process.env.npm_package_version || "0.0.1",
  updates: Object.freeze({
    get: () => ipcRenderer.invoke("mantenimiento-updates:get"),
    check: () => ipcRenderer.invoke("mantenimiento-updates:check"),
    download: () => ipcRenderer.invoke("mantenimiento-updates:download"),
    install: () => ipcRenderer.invoke("mantenimiento-updates:install"),
    onState: callback => {
      if (typeof callback !== "function") return () => {};
      const listener = (_event, state) => callback(state);
      ipcRenderer.on("mantenimiento-updates:state", listener);
      return () => ipcRenderer.removeListener("mantenimiento-updates:state", listener);
    },
  }),
}));

const REMIND_EVERY = 10 * 60 * 1000;
const HIDE_AFTER = 12000;
let state = { stage: "idle" };
let panel;
let title;
let text;
let action;
let hideTimer;

function reveal() {
  if (!panel || !["available", "downloading", "ready"].includes(state.stage)) return;
  panel.hidden = false;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => { panel.hidden = true; }, HIDE_AFTER);
}

function paint(next) {
  if (!next || !panel) return;
  const changed = next.stage !== state.stage || next.version !== state.version || next.message !== state.message;
  state = next;
  if (state.stage === "idle") { panel.hidden = true; return; }
  title.textContent = state.stage === "ready" ? "Actualizaci�n lista" : state.stage === "downloading" ? "Descargando actualizaci�n" : "Actualizaci�n disponible";
  text.textContent = state.message || (state.stage === "downloading"
    ? `${state.percent || 0} % � Puedes seguir trabajando.`
    : `Versi�n ${state.version}. Puedes seguir trabajando.`);
  action.textContent = state.stage === "ready" ? "Reiniciar y actualizar" : state.stage === "downloading" ? "Descargando." : "Actualizar";
  action.disabled = state.stage === "downloading";
  if (changed) reveal();
}

window.addEventListener("DOMContentLoaded", () => {
  if (!window.smartfitDesktop?.updates) return;
  const style = document.createElement("style");
  style.textContent = ".smartfit-desktop-update{position:fixed;right:18px;bottom:18px;z-index:100000;box-sizing:border-box;width:min(350px,calc(100vw - 36px));padding:14px 38px 14px 15px;border:1px solid #6b5524;border-radius:12px;background:#202128;color:#f4f4f6;box-shadow:0 5px 24px #0005;font:13px/1.4 system-ui,sans-serif}.smartfit-desktop-update[hidden]{display:none}.smartfit-desktop-update strong{display:block;color:#ffba17}.smartfit-desktop-update p{margin:6px 0 10px;color:#c3c6cf}.smartfit-desktop-update button{cursor:pointer;font:inherit}.smartfit-desktop-update-action{padding:7px 11px;border:0;border-radius:7px;background:#ffba17;color:#151515;font-weight:700}.smartfit-desktop-update-action:disabled{opacity:.7;cursor:default}.smartfit-desktop-update-close{position:absolute;top:8px;right:8px;border:0;background:transparent;color:#d2d4dc;font-size:20px!important}";
  document.head.append(style);
  panel = document.createElement("aside");
  panel.className = "smartfit-desktop-update";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Actualizaciones de Mantenimiento SmartFit");
  title = document.createElement("strong");
  title.setAttribute("role", "status");
  text = document.createElement("p");
  action = document.createElement("button");
  action.type = "button";
  action.className = "smartfit-desktop-update-action";
  const close = document.createElement("button");
  close.type = "button";
  close.className = "smartfit-desktop-update-close";
  close.textContent = "�";
  close.setAttribute("aria-label", "Ocultar aviso de actualizaci�n");
  close.onclick = () => { panel.hidden = true; clearTimeout(hideTimer); };
  action.onclick = () => {
    const method = state.stage === "ready" ? "install" : "download";
    window.smartfitDesktop.updates[method]().catch(() => {});
  };
  panel.append(title, text, action, close);
  document.body.append(panel);
  window.smartfitDesktop.updates.onState(paint);
  window.smartfitDesktop.updates.get().then(paint).catch(() => {});
  const reminder = setInterval(() => {
    if (!document.hidden && ["available", "ready"].includes(state.stage)) reveal();
  }, REMIND_EVERY);
  window.addEventListener("beforeunload", () => { clearInterval(reminder); clearTimeout(hideTimer); }, { once: true });
});

