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

// Esta aplicaci�n de escritorio excluye exclusivamente el rol T�cnico.
// Se modifica solo la copia preparada; las vistas web y Android permanecen iguales.
const loginPath = path.join(destination, "index.html");
let login = fs.readFileSync(loginPath, "utf8");
const marker = "const destination = destinations[authenticatedUser.role];";
if (!login.includes(marker)) throw new Error("No se encontr� el punto de control de acceso en index.html.");
const restrictedCheck = `${marker}\n      const normalizedRole = String(authenticatedUser.role || \"\").normalize(\"NFD\").replace(/[\\u0300-\\u036f]/g, \"\").toLocaleLowerCase(\"es\");\n      if (normalizedRole === \"tecnico\") {\n        showMessage(\"error\", \"El rol T�cnico no tiene acceso a la aplicaci�n de escritorio. Ingresa desde la aplicaci�n web o Android.\");\n        SmartFitSupabaseAuth.clearSession();\n        return;\n      }`;
login = login.replace(marker, restrictedCheck);
fs.writeFileSync(loginPath, login, "utf8");

console.log("Contenido local preparado; Cat�logo queda excluido y el rol T�cnico est� bloqueado en Windows.");

