const fs = require('node:fs');
const path = require('node:path');
const { TextDecoder } = require('node:util');

const root = path.resolve(__dirname, '..', 'catalogo');
const textExtensions = new Set(['.js', '.cjs', '.mjs', '.html', '.css', '.json', '.svg', '.xml', '.txt']);
const decoder = new TextDecoder('utf-8', { fatal: true });
const invalidFiles = [];

function visit(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      visit(file);
      continue;
    }
    if (!entry.isFile() || !textExtensions.has(path.extname(entry.name).toLowerCase())) continue;

    let text;
    try {
      text = decoder.decode(fs.readFileSync(file));
    } catch {
      invalidFiles.push(`${path.relative(root, file)}: no es UTF-8 válido`);
      continue;
    }
    const replacementCount = [...text].filter(character => character === '\uFFFD').length;
    if (replacementCount) invalidFiles.push(`${path.relative(root, file)}: ${replacementCount} carácter(es) de reemplazo`);
  }
}

visit(root);
if (invalidFiles.length) {
  console.error('Publicación detenida: se detectó texto con codificación dañada en el catálogo.');
  for (const file of invalidFiles) console.error(`- ${file}`);
  process.exitCode = 1;
} else {
  console.log('Codificación UTF-8 del catálogo verificada.');
}
