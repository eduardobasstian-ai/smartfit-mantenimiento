const INTERVAL = 10 * 60 * 1000;
const CHANNEL = "mantenimiento-updates:";

function createUpdates({ app, ipcMain, getWindow, dialog, loadUpdater, timers = globalThis }) {
  let updater;
  let checking;
  let downloading;
  let installing = false;
  let state = { stage: "idle" };
  let lastProgress = 0;

  const publish = next => {
    state = next;
    const window = getWindow();
    if (window && !window.isDestroyed()) window.webContents.send(CHANNEL + "state", state);
  };

  function trusted(event) {
    const window = getWindow();
    return window && event.sender === window.webContents &&
      event.senderFrame === window.webContents.mainFrame &&
      event.senderFrame.url.startsWith("mantencion://app/");
  }

  function getUpdater() {
    if (updater) return updater;
    updater = loadUpdater();
    updater.autoDownload = false;
    updater.autoInstallOnAppQuit = false;
    updater.allowPrerelease = true;
    updater.channel = "mantenimiento";
    updater.allowDowngrade = false;
    updater.disableWebInstaller = true;
    updater.on("update-available", info => {
      if (!["downloading", "ready"].includes(state.stage)) publish({ stage: "available", version: info.version });
    });
    updater.on("update-not-available", () => {
      if (!["downloading", "ready"].includes(state.stage)) publish({ stage: "idle" });
    });
    updater.on("download-progress", progress => {
      if (state.stage !== "downloading" || Date.now() - lastProgress < 1000) return;
      lastProgress = Date.now();
      publish({ stage: "downloading", version: state.version, percent: Math.max(0, Math.min(100, Math.round(progress.percent))) });
    });
    updater.on("update-downloaded", info => publish({ stage: "ready", version: info.version }));
    updater.on("error", error => {
      console.error("No se pudo comprobar o descargar una actualizaci\u00f3n de Mantenimiento SmartFit:", error);
      if (state.stage === "downloading") publish({ stage: "available", version: state.version, message: "No se pudo descargar. Puedes reintentar." });
      else publish({ stage: "error", message: "No se pudo comprobar si hay actualizaciones. Comprueba la conexi\u00f3n e int\u00e9ntalo de nuevo." });
    });
    return updater;
  }

  async function check() {
    if (!app.isPackaged || checking || ["downloading", "ready"].includes(state.stage)) return checking;
    checking = Promise.resolve().then(() => getUpdater().checkForUpdates()).catch(error => {
      console.error("Fall\u00f3 la consulta del canal de actualizaciones de Mantenimiento SmartFit:", error);
      publish({ stage: "error", message: "No se pudo comprobar si hay actualizaciones. Comprueba la conexi\u00f3n e int\u00e9ntalo de nuevo." });
    }).finally(() => { checking = null; });
    return checking;
  }

  ipcMain.handle(CHANNEL + "get", event => trusted(event) ? state : null);
  ipcMain.handle(CHANNEL + "check", event => trusted(event) ? check() : null);
  ipcMain.handle(CHANNEL + "download", async event => {
    if (!trusted(event)) throw Error("Origen no permitido.");
    if (downloading) return downloading;
    if (state.stage !== "available") return state;
    publish({ stage: "downloading", version: state.version, percent: 0 });
    downloading = Promise.resolve().then(() => getUpdater().downloadUpdate()).catch(() => {
      publish({ stage: "available", version: state.version, message: "No se pudo descargar. Puedes reintentar." });
    }).finally(() => { downloading = null; });
    await downloading;
    return state;
  });
  ipcMain.handle(CHANNEL + "install", async event => {
    if (!trusted(event)) throw Error("Origen no permitido.");
    if (state.stage !== "ready" || installing) return false;
    installing = true;
    try {
      const answer = await dialog.showMessageBox(getWindow(), {
        type: "question",
        title: "Actualizar Mantenimiento SmartFit",
        message: "La actualizaci�n est� lista. �Reiniciar e instalar ahora?",
        detail: "Guarda los cambios que tengas abiertos antes de continuar. Los registros sincronizados con Supabase se conservar�n.",
        buttons: ["Seguir trabajando", "Reiniciar y actualizar"],
        defaultId: 0,
        cancelId: 0,
      });
      if (answer.response !== 1) return false;
      getUpdater().quitAndInstall(false, true);
      return true;
    } finally {
      installing = false;
    }
  });

  const first = timers.setTimeout(check, 15000);
  const interval = timers.setInterval(check, INTERVAL);
  first.unref?.();
  interval.unref?.();
  return {
    check,
    getState: () => state,
    dispose() {
      timers.clearTimeout(first);
      timers.clearInterval(interval);
      for (const action of ["get", "check", "download", "install"]) ipcMain.removeHandler(CHANNEL + action);
    },
  };
}

module.exports = { createUpdates, INTERVAL };

