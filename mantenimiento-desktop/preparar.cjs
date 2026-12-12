const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const destination = path.join(__dirname, "contenido");
fs.rmSync(destination, { recursive: true, force: true });
fs.mkdirSync(destination, { recursive: true });

const files = [
  "index.html", "cpadmin.html", "cpsedes.html", "cplider.html", "coordinador.html",
  "change-password.html", "fallas-comunes-local.html", "common-failures.css",
  "common-failures-embed.js", "admin-store.js", "supabase-auth.js", "supabase-data.js",
  "mobile-back-navigation.js", "online-only.js", "form-drafts.js", "qr-scanner.js",
  "record-photo-carousel.js", "pdf-report.js", "inventory-export.js",
  "inspection-reports.js", "infrastructure-reports.js", "infrastructure-technician.js",
  "telemetry.js", "machine-detail-photos.js", "manifest.webmanifest",
];
for (const file of files) {
  const source = path.join(root, file);
  if (!fs.existsSync(source)) throw new Error(`Falta un archivo requerido: ${file}`);
  fs.copyFileSync(source, path.join(destination, file));
}

for (const [folder, names] of Object.entries({
  IMG: ["favicon.ico", "favicon.png", "logo-header.png", "logo-header.webp", "pwa-180.png", "pwa-192.png", "pwa-512.png"],
  vendor: ["jsQR.min.js", "jsQR.LICENSE", "sentry-browser-tracing-11.16.0.min.js", "sentry.LICENSE"],
})) {
  const targetFolder = path.join(destination, folder);
  fs.mkdirSync(targetFolder, { recursive: true });
  for (const name of names) {
    const source = path.join(root, folder, name);
    if (!fs.existsSync(source)) throw new Error(`Falta un recurso requerido: ${folder}/${name}`);
    fs.copyFileSync(source, path.join(targetFolder, name));
  }
}
fs.cpSync(path.join(root, "EQU"), path.join(destination, "EQU"), { recursive: true });

// El escritorio conserva la sesión entre cierres de la ventana. Solo se cambia
// la copia empaquetada: las vistas web y Android mantienen su sessionStorage.
const persistentSessionFiles = [
  "index.html", "cpadmin.html", "cpsedes.html", "cplider.html",
  "coordinador.html", "change-password.html", "supabase-auth.js",
];
for (const file of persistentSessionFiles) {
  const filePath = path.join(destination, file);
  const content = fs.readFileSync(filePath, "utf8");
  fs.writeFileSync(filePath, content.replace(/\bsessionStorage\b/g, "localStorage"), "utf8");
}

const dataPath = path.join(destination, "supabase-data.js");
let data = fs.readFileSync(dataPath, "utf8");
data = data
  .replaceAll('sessionStorage.getItem("smartfit.supabase.auth")', 'localStorage.getItem("smartfit.supabase.auth")')
  .replaceAll('sessionStorage.setItem("smartfit.supabase.auth"', 'localStorage.setItem("smartfit.supabase.auth"')
  .replaceAll('sessionStorage.getItem(key)', 'localStorage.getItem(key)')
  .replaceAll('sessionStorage.setItem(key, JSON.stringify(session))', 'localStorage.setItem(key, JSON.stringify(session))');
data = data.replace(/\r\n/g, "\n");

fs.writeFileSync(dataPath, data, "utf8");

// Esta aplicación excluye al rol Técnico y no contiene el Catálogo requerido por Bodega.
// Se modifica solo la copia preparada; las vistas web y Android permanecen iguales.
const loginPath = path.join(destination, "index.html");
let login = fs.readFileSync(loginPath, "utf8");
const marker = "const destination = destinations[authenticatedUser.role];";
if (!login.includes(marker)) throw new Error("No se encontró el punto de control de acceso en index.html.");
const restrictedCheck = `${marker}\n      const normalizedRole = String(authenticatedUser.role || \"\").normalize(\"NFD\").replace(/[\\u0300-\\u036f]/g, \"\").toLocaleLowerCase(\"es\");\n      if ([\"tecnico\", \"bodega\"].includes(normalizedRole)) {\n        showMessage(\"error\", normalizedRole === \"bodega\" ? \"El rol Bodega debe ingresar desde el Catálogo SmartFit. Esta aplicación de escritorio es para Mantenimiento.\" : \"El rol Técnico no tiene acceso a la aplicación de escritorio. Ingresa desde la aplicación web o Android.\");\n        SmartFitSupabaseAuth.clearSession();\n        return;\n      }`;
login = login.replace(marker, restrictedCheck);

const restoreMarker = '    const notificationItems = [';
if (!login.includes(restoreMarker)) throw new Error("No se encontró el punto de restauración de sesión en index.html.");
const restoreSession = `    function restoreDesktopSession() {
      try {
        const auth = JSON.parse(localStorage.getItem("smartfit.supabase.auth") || "null");
        if (!auth?.access_token || !auth?.refresh_token) return;
        const encoded = auth.access_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const authId = JSON.parse(atob(encoded)).sub;
        const sessionKeys = ["smartfit.admin.session", "smartfit.leader.session", "smartfit.site.session"];
        const savedSession = sessionKeys
          .map(key => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch (error) { return null; } })
          .find(session => session?.authId && session.authId === authId);
        if (!savedSession) return;
        const role = String(savedSession.role || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLocaleLowerCase("es");
        if (role === "tecnico") {
          sessionKeys.forEach(key => localStorage.removeItem(key));
          SmartFitSupabaseAuth.clearSession();
          return;
        }
        const routes = { administrador: "cpadmin.html", lider: "cplider.html", supervisor: "cpsedes.html", coordinador: "coordinador.html" };
        const route = savedSession.mustChangePassword ? "change-password.html" : routes[role];
        if (route) window.location.replace(route);
      } catch (error) {
        console.warn("No se pudo restaurar la sesión guardada en este equipo.", error);
      }
    }
    // Espera a que Electron complete la carga inicial de index.html. Una
    // redirección inmediata puede cancelar esa navegación con ERR_ABORTED.
    window.addEventListener("load", () => {
      window.setTimeout(restoreDesktopSession, 0);
    }, { once: true });
`;
login = login.replace(restoreMarker, restoreSession + restoreMarker);
fs.writeFileSync(loginPath, login, "utf8");

console.log("Contenido local preparado; Catálogo queda excluido y los roles Técnico y Bodega están bloqueados en Windows.");
