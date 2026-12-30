/**
 * Urban Logic — Servidor local sin dependencias externas
 * - Lee las variables de entorno desde .env
 * - Sirve las páginas HTML, CSS, JS e imágenes
 * - Expone /api/config y proxy REST (/api/envios) hacia Firebase Realtime Database
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = __dirname;
const ENV_PATH = path.join(ROOT_DIR, '.env');

function loadEnv(filePath) {
  const result = {};
  if (!fs.existsSync(filePath)) return result;
  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    result[key] = val;
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
  return result;
}

loadEnv(ENV_PATH);

const PORT = Number(process.env.PORT) || 3000;
const FIREBASE_DATABASE_URL = (process.env.FIREBASE_DATABASE_URL || '').replace(/\/+$/, '');
const FIREBASE_COLLECTION = (process.env.FIREBASE_COLLECTION || 'envios').replace(/^\/+|\/+$/g, '');
const FIREBASE_AUTH_SECRET = process.env.FIREBASE_AUTH_SECRET || '';

function isFirebaseConfigured() {
  if (!FIREBASE_DATABASE_URL) return false;
  if (FIREBASE_DATABASE_URL.includes('tu-proyecto')) return false;
  return /^https:\/\/.+\.(firebaseio\.com|firebasedatabase\.app)$/i.test(FIREBASE_DATABASE_URL);
}

function buildFirebaseUrl(subPath = '') {
  const cleanSub = subPath ? `/${subPath.replace(/^\/+/, '')}` : '';
  const authQuery = FIREBASE_AUTH_SECRET ? `?auth=${encodeURIComponent(FIREBASE_AUTH_SECRET)}` : '';
  return `${FIREBASE_DATABASE_URL}/${FIREBASE_COLLECTION}${cleanSub}.json${authQuery}`;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString('utf8');
      if (body.length > 1e6) {
        reject(new Error('Payload demasiado grande'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

async function handleApi(req, res, pathname) {
  // Configuración pública derivada de .env
  if (pathname === '/api/config' && req.method === 'GET') {
    return sendJson(res, 200, {
      configured: isFirebaseConfigured(),
      viaServerProxy: true,
      databaseURL: isFirebaseConfigured() ? FIREBASE_DATABASE_URL : '',
      collection: FIREBASE_COLLECTION,
      firebaseConfig: {
        apiKey: process.env.FIREBASE_API_KEY || '',
        authDomain: process.env.FIREBASE_AUTH_DOMAIN || '',
        databaseURL: isFirebaseConfigured() ? FIREBASE_DATABASE_URL : '',
        projectId: process.env.FIREBASE_PROJECT_ID || '',
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
        messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
        appId: process.env.FIREBASE_APP_ID || '',
      },
    });
  }

  // Proxy REST hacia Firebase Realtime Database
  if (pathname === '/api/envios' || pathname.startsWith('/api/envios/')) {
    if (!isFirebaseConfigured()) {
      return sendJson(res, 503, {
        error: 'FIREBASE_NOT_CONFIGURED',
        message: 'Configurá FIREBASE_DATABASE_URL en tu archivo .env y reiniciá el servidor.',
      });
    }

    try {
      // GET /api/envios -> Lista completa
      if (pathname === '/api/envios' && req.method === 'GET') {
        const fbRes = await fetch(buildFirebaseUrl());
        const data = await fbRes.json();
        if (!fbRes.ok) {
          return sendJson(res, fbRes.status, { error: 'FIREBASE_ERROR', details: data });
        }
        return sendJson(res, 200, data || {});
      }

      // POST /api/envios -> Crear pedido/envío
      if (pathname === '/api/envios' && req.method === 'POST') {
        const rawBody = await readRequestBody(req);
        const fbRes = await fetch(buildFirebaseUrl(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: rawBody,
        });
        const data = await fbRes.json();
        if (!fbRes.ok) {
          return sendJson(res, fbRes.status, { error: 'FIREBASE_ERROR', details: data });
        }
        return sendJson(res, 201, data);
      }

      // Operaciones sobre /api/envios/:id
      const id = decodeURIComponent(pathname.replace('/api/envios/', '')).trim();
      if (!id || id.includes('/') || id.includes('..')) {
        return sendJson(res, 400, { error: 'ID inválido' });
      }

      if (req.method === 'GET') {
        const fbRes = await fetch(buildFirebaseUrl(id));
        const data = await fbRes.json();
        return sendJson(res, fbRes.status, data);
      }

      if (req.method === 'PATCH' || req.method === 'PUT') {
        const rawBody = await readRequestBody(req);
        const fbRes = await fetch(buildFirebaseUrl(id), {
          method: req.method,
          headers: { 'Content-Type': 'application/json' },
          body: rawBody,
        });
        const data = await fbRes.json();
        return sendJson(res, fbRes.status, data);
      }

      if (req.method === 'DELETE') {
        const fbRes = await fetch(buildFirebaseUrl(id), { method: 'DELETE' });
        const data = await fbRes.json();
        return sendJson(res, fbRes.status, data);
      }

      return sendJson(res, 405, { error: 'Método no permitido' });
    } catch (err) {
      return sendJson(res, 502, {
        error: 'FIREBASE_NETWORK_ERROR',
        message: 'No se pudo conectar con Firebase Realtime Database.',
        details: err.message,
      });
    }
  }

  return sendJson(res, 404, { error: 'Endpoint no encontrado' });
}

function serveStatic(req, res, pathname) {
  let cleanPath = pathname === '/' ? '/index.html' : pathname;
  try {
    cleanPath = decodeURIComponent(cleanPath);
  } catch {
    res.writeHead(400);
    return res.end('Bad Request');
  }

  // Bloquear acceso a .env o archivos ocultos desde el navegador
  const baseName = path.basename(cleanPath);
  if (baseName.startsWith('.') || cleanPath.includes('..')) {
    res.writeHead(403);
    return res.end('Acceso denegado');
  }

  const filePath = path.resolve(ROOT_DIR, '.' + cleanPath);
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    return res.end('Acceso denegado');
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 — Archivo no encontrado');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (reqUrl.pathname.startsWith('/api/')) {
    return handleApi(req, res, reqUrl.pathname);
  }
  return serveStatic(req, res, reqUrl.pathname);
});

server.listen(PORT, () => {
  console.log(`\n🚚 Urban Logic servidor activo en: http://localhost:${PORT}`);
  console.log(`   · Inicio:      http://localhost:${PORT}/index.html`);
  console.log(`   · Seguimiento: http://localhost:${PORT}/tracking.html`);
  console.log(`   · Panel Admin: http://localhost:${PORT}/admin.html`);
  if (isFirebaseConfigured()) {
    console.log(`   · Firebase DB: ${FIREBASE_DATABASE_URL} (nodo: /${FIREBASE_COLLECTION}) [CONECTADO]\n`);
  } else {
    console.log('   · Firebase DB: NO CONFIGURADO (usando Modo Demo local hasta completar .env)\n');
  }
});
