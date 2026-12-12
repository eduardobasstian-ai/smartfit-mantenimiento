const { app, BrowserWindow, Menu, net, protocol, session, dialog, ipcMain, shell } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const origin = "mantencion://app";
const resourceRoot = app.isPackaged
  ? path.join(process.resourcesPath, "app")
  : path.resolve(__dirname, "contenido");

protocol.registerSchemesAsPrivileged([{
  scheme: "mantencion",
  privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true },
}]);

let mainWindow;
let cameraApproved = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow?.isMinimized()) mainWindow.restore();
    mainWindow?.show();
    mainWindow?.focus();
  });

  app.whenReady().then(async () => {
    app.setAppUserModelId("cl.smartfit.mantenimiento.beta");
    protocol.handle("mantencion", async request => {
      try {
        const url = new URL(request.url);
        if (url.hostname !== "app") return new Response("Recurso no disponible", { status: 404 });
        const relative = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
        const file = path.resolve(resourceRoot, relative);
        if (!file.startsWith(resourceRoot + path.sep)) return new Response("Acceso denegado", { status: 403 });
        return await net.fetch(pathToFileURL(file).href);
      } catch {
        return new Response("Recurso no disponible", { status: 404 });
      }
    });

    session.defaultSession.setPermissionRequestHandler(async (contents, permission, answer, details) => {
      const trustedOrigin = contents.getURL().startsWith(origin + "/");
      const wantsCamera = permission === "media" && details.mediaTypes?.includes("video");
      if (!trustedOrigin || !wantsCamera) return answer(false);
      if (cameraApproved) return answer(true);
      const choice = await dialog.showMessageBox(mainWindow, {
        type: "question",
        title: "Permitir cámara",
        message: "Mantenimiento SmartFit quiere usar la cámara para leer códigos QR.",
        buttons: ["No permitir", "Permitir"],
        defaultId: 0,
        cancelId: 0,
      });
      cameraApproved = choice.response === 1;
      answer(cameraApproved);
    });
    session.defaultSession.setPermissionCheckHandler((_contents, permission) => permission === "media" && cameraApproved);
    Menu.setApplicationMenu(null);

    const displayVersion = app.getVersion().split("-")[0];
    mainWindow = new BrowserWindow({
      width: 1440,
      height: 960,
      minWidth: 800,
      minHeight: 600,
      show: false,
      title: `Mantenimiento SmartFit Beta · ${displayVersion}`,
      backgroundColor: "#101116",
      icon: path.join(resourceRoot, "IMG/favicon.ico"),
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        devTools: false,
        preload: path.join(__dirname, "preload.cjs"),
      },
    });

    mainWindow.webContents.setWindowOpenHandler(({ url, frameName }) => {
      const isBlankReportPopup = (url === "" || url === "about:blank") && (!frameName || frameName === "_blank");
      if (isBlankReportPopup) {
        return {
          action: "allow",
          overrideBrowserWindowOptions: {
            parent: mainWindow,
            width: 1100,
            height: 900,
            autoHideMenuBar: true,
            backgroundColor: "#ffffff",
            webPreferences: {
              nodeIntegration: false,
              contextIsolation: true,
              sandbox: true,
              webSecurity: true,
              allowRunningInsecureContent: false,
              devTools: false,
            },
          },
        };
      }
      if (url.startsWith("https://")) shell.openExternal(url).catch(() => {});
      return { action: "deny" };
    });
    mainWindow.webContents.on("did-create-window", reportWindow => {
      reportWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
      reportWindow.webContents.on("will-navigate", (event, url) => {
        if (url !== "about:blank" && !url.startsWith(origin + "/")) event.preventDefault();
      });
    });
    mainWindow.webContents.on("will-navigate", (event, url) => {
      if (!url.startsWith(origin + "/")) event.preventDefault();
    });
    mainWindow.once("ready-to-show", () => mainWindow.show());

    const updates = require("./actualizaciones.cjs").createUpdates({
      app,
      ipcMain,
      getWindow: () => mainWindow,
      dialog,
      loadUpdater: () => require("electron-updater").autoUpdater,
    });
    app.once("before-quit", () => updates.dispose());
    await mainWindow.loadURL(origin + "/index.html");
  }).catch(error => {
    // Una restauración de sesión puede cancelar la carga inicial de index.html
    // al navegar a cpadmin/cpsedes/etc. Electron reporta esa transición como -3;
    // no es un error fatal si la ventana sigue viva.
    if (String(error?.message || "").includes("ERR_ABORTED (-3)") && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      return;
    }
    dialog.showErrorBox("No se pudo abrir Mantenimiento SmartFit", error.message);
    app.quit();
  });

  app.on("window-all-closed", () => app.quit());
}
