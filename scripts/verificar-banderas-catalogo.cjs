const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const desktopPackage = require(path.join(root, "catalogo-desktop", "package.json"));
const localFlags = path.join(root, "catalogo-desktop", "node_modules", "flag-icons", "flags", "4x3");
const regionScript = fs.readFileSync(path.join(root, "catalogo", "Menu_Lateral_SoftWorld", "region.js"), "utf8");
const desktopPreparer = fs.readFileSync(path.join(root, "catalogo-desktop", "preparar.cjs"), "utf8");
const pagesWorkflow = fs.readFileSync(path.join(root, ".github", "workflows", "pages.yml"), "utf8");

if (desktopPackage.devDependencies?.["flag-icons"] !== "7.9.0") {
  throw new Error("La versión del paquete local de banderas del escritorio no coincide.");
}
if (!regionScript.includes("window.location.protocol === 'catalogo:'")) {
  throw new Error("La app de escritorio no selecciona su ruta local de banderas.");
}
if (!desktopPreparer.includes('"flags", "4x3"') || !desktopPreparer.includes('"flags-LICENSE.txt"')) {
  throw new Error("El empaquetado no copia las banderas locales y su licencia.");
}
if (!pagesWorkflow.includes("catalogo/Menu_Lateral_SoftWorld/region.js")) {
  throw new Error("La publicación web no incluye el detector de país compartido.");
}

const files = fs.readdirSync(localFlags).filter(file => file.endsWith(".svg"));
const requiredCountries = ["cl", "us", "ca", "mx", "br", "ar", "gb", "fr", "de", "jp", "cn", "in", "au", "nz", "za"];
if (files.length < 250) throw new Error(`El paquete de escritorio solo tiene ${files.length} banderas SVG.`);
for (const code of requiredCountries) {
  if (!files.includes(`${code}.svg`)) throw new Error(`Falta la bandera local ${code.toUpperCase()}.`);
}
if (!fs.existsSync(path.join(root, "catalogo-desktop", "node_modules", "flag-icons", "LICENSE"))) {
  throw new Error("Falta la licencia del paquete de banderas.");
}

console.log(`OK: ${files.length} banderas locales ISO verificadas para escritorio; web mantiene su ruta de detección compartida.`);
