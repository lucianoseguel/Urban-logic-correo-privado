/**
 * Genera scripts/env-config.js a partir del archivo .env
 * Útil si publicás los archivos HTML de forma estática (ej. Live Server o GitHub Pages)
 * sin ejecutar server.js.
 */
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const envPath = path.join(rootDir, '.env');
const outPath = path.join(rootDir, 'scripts', 'env-config.js');

function parseEnvFile(filePath) {
  const vars = {};
  if (!fs.existsSync(filePath)) return vars;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    vars[key] = val;
  }
  return vars;
}

const env = parseEnvFile(envPath);
const publicConfig = {
  FIREBASE_DATABASE_URL: env.FIREBASE_DATABASE_URL || '',
  FIREBASE_COLLECTION: env.FIREBASE_COLLECTION || 'envios',
  FIREBASE_API_KEY: env.FIREBASE_API_KEY || '',
  FIREBASE_AUTH_DOMAIN: env.FIREBASE_AUTH_DOMAIN || '',
  FIREBASE_PROJECT_ID: env.FIREBASE_PROJECT_ID || '',
  FIREBASE_STORAGE_BUCKET: env.FIREBASE_STORAGE_BUCKET || '',
  FIREBASE_MESSAGING_SENDER_ID: env.FIREBASE_MESSAGING_SENDER_ID || '',
  FIREBASE_APP_ID: env.FIREBASE_APP_ID || '',
};

const content = `// Archivo autogenerado desde .env por scripts/build-env.js — NO subir a Git
window.__URBAN_LOGIC_ENV__ = ${JSON.stringify(publicConfig, null, 2)};
`;

fs.writeFileSync(outPath, content, 'utf8');
console.log('✓ Archivo scripts/env-config.js generado correctamente desde .env');
