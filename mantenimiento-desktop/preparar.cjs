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

// El escritorio conserva la sesi�n entre cierres de la ventana. Solo se cambia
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

const assignmentMarker = `      const coordinatorAssignment = (assignmentsBySite.get(row.id) || []).find(assignment => assignment.assignment_role === "Coordinador");
      const coordinatorProfile = coordinatorAssignment ? profileById.get(coordinatorAssignment.user_id) : null;`;
if (!data.includes(assignmentMarker)) throw new Error("No se encontr� la hidrataci�n de asignaciones de sede.");
data = data.replace(assignmentMarker, `      const profileForAssignment = role => {
        const assignment = (assignmentsBySite.get(row.id) || []).find(item => {
          const assignedRole = String(item.assignment_role || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLocaleLowerCase("es");
          return assignedRole === role;
        });
        return assignment ? profileById.get(assignment.user_id) : null;
      };
      const technicianProfile = profileForAssignment("tecnico");
      const supervisorProfile = profileForAssignment("supervisor");
      const coordinatorProfile = profileForAssignment("coordinador");`);

const siteStaffMarker = `        internalCode: row.internal_code ?? prior.internalCode,
        coordinatorUserId: coordinatorProfile?.legacy_id ? String(coordinatorProfile.legacy_id) : "",
        coordinator: coordinatorProfile?.full_name || "",`;
if (!data.includes(siteStaffMarker)) throw new Error("No se encontr� el punto de mezcla de asignaciones de sede.");
data = data.replace(siteStaffMarker, `        internalCode: row.internal_code ?? prior.internalCode,
        technicianUserId: technicianProfile?.legacy_id ? String(technicianProfile.legacy_id) : prior.technicianUserId || "",
        technician: technicianProfile?.full_name || prior.technician || "",
        supervisorUserId: supervisorProfile?.legacy_id ? String(supervisorProfile.legacy_id) : prior.supervisorUserId || "",
        supervisor: supervisorProfile?.full_name || prior.supervisor || "",
        coordinatorUserId: coordinatorProfile?.legacy_id ? String(coordinatorProfile.legacy_id) : prior.coordinatorUserId || "",
        coordinator: coordinatorProfile?.full_name || prior.coordinator || "",`);
fs.writeFileSync(dataPath, data, "utf8");

// Esta aplicaci�n de escritorio excluye exclusivamente el rol T�cnico.
// Se modifica solo la copia preparada; las vistas web y Android permanecen iguales.
const loginPath = path.join(destination, "index.html");
let login = fs.readFileSync(loginPath, "utf8");
const marker = "const destination = destinations[authenticatedUser.role];";
if (!login.includes(marker)) throw new Error("No se encontr� el punto de control de acceso en index.html.");
const restrictedCheck = `${marker}\n      const normalizedRole = String(authenticatedUser.role || \"\").normalize(\"NFD\").replace(/[\\u0300-\\u036f]/g, \"\").toLocaleLowerCase(\"es\");\n      if (normalizedRole === \"tecnico\") {\n        showMessage(\"error\", \"El rol T�cnico no tiene acceso a la aplicaci�n de escritorio. Ingresa desde la aplicaci�n web o Android.\");\n        SmartFitSupabaseAuth.clearSession();\n        return;\n      }`;
login = login.replace(marker, restrictedCheck);

const restoreMarker = '    const notificationItems = [';
if (!login.includes(restoreMarker)) throw new Error("No se encontr� el punto de restauraci�n de sesi�n en index.html.");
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
        console.warn("No se pudo restaurar la sesi�n guardada en este equipo.", error);
      }
    }
    restoreDesktopSession();
`;
login = login.replace(restoreMarker, restoreSession + restoreMarker);
fs.writeFileSync(loginPath, login, "utf8");

console.log("Contenido local preparado; Cat�logo queda excluido y el rol T�cnico est� bloqueado en Windows.");

