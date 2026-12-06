const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("smartfitDesktop", Object.freeze({
  updates: Object.freeze({
    get: () => ipcRenderer.invoke("mantenimiento-updates:get"),
    check: () => ipcRenderer.invoke("mantenimiento-updates:check"),
    download: () => ipcRenderer.invoke("mantenimiento-updates:download"),
    install: () => ipcRenderer.invoke("mantenimiento-updates:install"),
  }),
}));

const REMIND_EVERY = 10 * 60 * 1000;
let state = { stage: "idle" };
let panel;
let title;
let message;
let action;

function paint(next) {
  if (!next || !panel) return;
  state = next;
  if (state.stage === "idle") {
    panel.hidden = true;
    return;
  }

  const version = String(state.version || "").split("-")[0];
  title.textContent = state.stage === "ready"
    ? "Actualizaci�n lista"
    : state.stage === "downloading"
      ? "Descargando actualizaci�n"
      : state.stage === "error"
        ? "No se pudo revisar actualizaciones"
        : "Actualizaci�n disponible";
  message.textContent = state.stage === "downloading"
    ? `${state.percent || 0} % � Puedes seguir trabajando.`
    : state.stage === "ready"
      ? `Mantenimiento SmartFit Beta ${version} ya se descarg�. Reinicia para instalarla.`
      : state.stage === "error"
        ? (state.message || "Comprueba tu conexi�n e int�ntalo de nuevo.")
        : `Mantenimiento SmartFit ya tiene disponible la Beta ${version}. Desc�rgala para actualizar la aplicaci�n.`;
  action.textContent = state.stage === "ready"
    ? "Reiniciar y actualizar"
    : state.stage === "downloading"
      ? "Descargando."
      : state.stage === "error"
        ? "Reintentar"
        : "Descargar actualizaci�n";
  action.disabled = state.stage === "downloading";
  panel.hidden = false;
}

window.addEventListener("DOMContentLoaded", () => {
  const style = document.createElement("style");
  style.textContent = ".smartfit-desktop-update{position:fixed;right:18px;bottom:18px;z-index:100000;box-sizing:border-box;width:min(390px,calc(100vw - 36px));padding:15px 40px 15px 16px;border:1px solid #6b5524;border-radius:12px;background:#202128;color:#f4f4f6;box-shadow:0 5px 24px #0005;font:14px/1.45 system-ui,sans-serif}.smartfit-desktop-update[hidden]{display:none}.smartfit-desktop-update strong{display:block;color:#ffba17;font-size:15px}.smartfit-desktop-update p{margin:7px 0 12px;color:#d3d5dc}.smartfit-desktop-update button{cursor:pointer;font:inherit}.smartfit-desktop-update-action{padding:8px 12px;border:0;border-radius:7px;background:#ffba17;color:#151515;font-weight:700}.smartfit-desktop-update-action:disabled{opacity:.7;cursor:default}.smartfit-desktop-update-close{position:absolute;top:8px;right:8px;border:0;background:transparent;color:#d2d4dc;font-size:20px!important}";
  document.head.append(style);
  panel = document.createElement("aside");
  panel.className = "smartfit-desktop-update";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Actualizaci�n de Mantenimiento SmartFit");
  title = document.createElement("strong");
  title.setAttribute("role", "status");
  message = document.createElement("p");
  action = document.createElement("button");
  action.type = "button";
  action.className = "smartfit-desktop-update-action";
  const close = document.createElement("button");
  close.type = "button";
  close.className = "smartfit-desktop-update-close";
  close.textContent = "�";
  close.setAttribute("aria-label", "Cerrar aviso");
  close.onclick = () => { panel.hidden = true; };
  action.onclick = () => {
    const method = state.stage === "ready" ? "install" : state.stage === "error" ? "check" : "download";
    ipcRenderer.invoke(`mantenimiento-updates:${method}`).catch(() => {});
  };
  panel.append(title, message, action, close);
  document.body.append(panel);
  ipcRenderer.on("mantenimiento-updates:state", (_event, next) => paint(next));
  ipcRenderer.invoke("mantenimiento-updates:get").then(paint).catch(() => {});
  ipcRenderer.invoke("mantenimiento-updates:check").catch(() => {});
  const reminder = setInterval(() => {
    if (!document.hidden && ["available", "ready", "error"].includes(state.stage)) panel.hidden = false;
  }, REMIND_EVERY);
  window.addEventListener("beforeunload", () => clearInterval(reminder), { once: true });
});

