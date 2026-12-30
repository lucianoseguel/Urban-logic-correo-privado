/**
 * Urban Logic — Cliente de conexión a Firebase Realtime Database
 *
 * Modos de operación (resueltos automáticamente):
 * 1. Servidor local con .env (server.js -> /api/config y /api/envios)
 * 2. Conexión directa REST a Firebase Realtime Database usando scripts/env-config.js (generado con `npm run build:env`)
 * 3. Modo Demo local (localStorage) cuando aún no se configuró FIREBASE_DATABASE_URL en .env
 */

export const SHIPMENT_STATUSES = [
  { key: 'pendiente', label: 'Pedido recibido', step: 1 },
  { key: 'en_preparacion', label: 'En centro logístico', step: 2 },
  { key: 'en_transito', label: 'En tránsito', step: 3 },
  { key: 'en_reparto', label: 'En reparto', step: 4 },
  { key: 'entregado', label: 'Entregado', step: 5 },
  { key: 'incidencia', label: 'Reprogramado / Incidencia', step: 0 },
];

export const STATUS_MAP = Object.fromEntries(SHIPMENT_STATUSES.map((s) => [s.key, s]));

const DEMO_STORAGE_KEY = 'urban_logic_demo_envios_v1';

const SEED_DEMO_SHIPMENTS = [
  {
    id: 'demo-1',
    trackingNumber: 'UL-2026-1001',
    cliente: 'Lucía Fernández',
    destinatario: 'Estudio Contable Cuyo',
    telefono: '+54 9 261 512-3344',
    servicio: 'Paquetería',
    origen: 'Mendoza',
    destino: 'Godoy Cruz',
    bultos: 2,
    pesoKg: 4.5,
    estado: 'en_reparto',
    ubicacionActual: 'Sucursal Godoy Cruz — Unidad móvil #04',
    fechaEstimada: 'Hoy 18:00 hs',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    historial: [
      {
        estado: 'pendiente',
        fecha: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
        ubicacion: 'Mendoza Capital',
        nota: 'Pedido registrado e ingresado al sistema.',
      },
      {
        estado: 'en_preparacion',
        fecha: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
        ubicacion: 'Centro Logístico Urban Logic',
        nota: 'Paquete clasificado y etiquetado.',
      },
      {
        estado: 'en_transito',
        fecha: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
        ubicacion: 'Ruta Acceso Sur',
        nota: 'Despachado hacia zona de entrega.',
      },
      {
        estado: 'en_reparto',
        fecha: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
        ubicacion: 'Godoy Cruz',
        nota: 'El repartidor está en camino al domicilio.',
      },
    ],
  },
  {
    id: 'demo-2',
    trackingNumber: 'UL-2026-1002',
    cliente: 'Bodega Los Andes',
    destinatario: 'Martín Quiroga',
    telefono: '+54 9 261 488-9012',
    servicio: 'Paquetería',
    origen: 'Luján de Cuyo',
    destino: 'San Juan',
    bultos: 1,
    pesoKg: 12,
    estado: 'en_transito',
    ubicacionActual: 'En ruta hacia San Juan (RN 40)',
    fechaEstimada: 'Mañana 14:00 hs',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    historial: [
      {
        estado: 'pendiente',
        fecha: new Date(Date.now() - 1000 * 60 * 60 * 14).toISOString(),
        ubicacion: 'Luján de Cuyo',
        nota: 'Orden de retiro confirmada.',
      },
      {
        estado: 'en_preparacion',
        fecha: new Date(Date.now() - 1000 * 60 * 60 * 9).toISOString(),
        ubicacion: 'Centro Logístico Urban Logic',
        nota: 'Control de peso y despacho interprovincial.',
      },
      {
        estado: 'en_transito',
        fecha: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
        ubicacion: 'RN 40 — Tramo Norte',
        nota: 'En viaje hacia centro de distribución San Juan.',
      },
    ],
  },
  {
    id: 'demo-3',
    trackingNumber: 'UL-2026-1003',
    cliente: 'Escribanía Morales',
    destinatario: 'Carlos Benítez',
    telefono: '+54 9 261 301-7788',
    servicio: 'Postal',
    origen: 'Mendoza',
    destino: 'Guaymallén',
    bultos: 1,
    pesoKg: 0.3,
    estado: 'entregado',
    ubicacionActual: 'Entregado con acuse de recibo firmado',
    fechaEstimada: 'Entregado',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
    historial: [
      {
        estado: 'pendiente',
        fecha: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
        ubicacion: 'Mendoza Capital',
        nota: 'Pieza postal con acuse recibida.',
      },
      {
        estado: 'en_reparto',
        fecha: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
        ubicacion: 'Guaymallén',
        nota: 'Cartero asignado a recorrido.',
      },
      {
        estado: 'entregado',
        fecha: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
        ubicacion: 'Guaymallén',
        nota: 'Entregado en mano con firma de conformidad.',
      },
    ],
  },
];

let connectionInfo = null;

function isValidFirebaseUrl(url) {
  if (!url || typeof url !== 'string') return false;
  if (url.includes('tu-proyecto')) return false;
  return /^https:\/\/.+\.(firebaseio\.com|firebasedatabase\.app)$/i.test(url.trim());
}

/**
 * Detecta la configuración desde /api/config (.env en server.js) o window.__URBAN_LOGIC_ENV__
 */
export async function getConnectionInfo(forceRefresh = false) {
  if (connectionInfo && !forceRefresh) return connectionInfo;

  // 1. Intentar leer configuración desde server.js (/api/config lee el .env)
  if (window.location.protocol.startsWith('http')) {
    try {
      const res = await fetch('/api/config', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.configured) {
          connectionInfo = {
            mode: 'proxy',
            configured: true,
            databaseURL: data.databaseURL,
            collection: data.collection || 'envios',
          };
          return connectionInfo;
        }
        // El servidor respondió pero .env aún no tiene URL real
        connectionInfo = {
          mode: 'demo',
          configured: false,
          databaseURL: '',
          collection: data.collection || 'envios',
          reason: 'Completa FIREBASE_DATABASE_URL en el archivo .env y reinicia el servidor.',
        };
        return connectionInfo;
      }
    } catch {
      // No está corriendo server.js; probamos fallback estático
    }
  }

  // 2. Fallback: window.__URBAN_LOGIC_ENV__ (generado por scripts/build-env.js desde .env)
  const staticEnv = window.__URBAN_LOGIC_ENV__ || {};
  if (isValidFirebaseUrl(staticEnv.FIREBASE_DATABASE_URL)) {
    connectionInfo = {
      mode: 'direct',
      configured: true,
      databaseURL: staticEnv.FIREBASE_DATABASE_URL.replace(/\/+$/, ''),
      collection: (staticEnv.FIREBASE_COLLECTION || 'envios').replace(/^\/+|\/+$/g, ''),
    };
    return connectionInfo;
  }

  // 3. Fallback: Modo Demo local (sin Firebase configurado todavía)
  connectionInfo = {
    mode: 'demo',
    configured: false,
    databaseURL: '',
    collection: 'envios',
    reason: 'Ejecutá "npm start" con tu FIREBASE_DATABASE_URL en .env para conectar con Firebase Realtime Database.',
  };
  return connectionInfo;
}

/* ---------- Almacenamiento Demo (localStorage) ---------- */
function readDemoShipments() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(SEED_DEMO_SHIPMENTS));
      return [...SEED_DEMO_SHIPMENTS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [...SEED_DEMO_SHIPMENTS];
  }
}

function writeDemoShipments(list) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

/* ---------- Utilidades ---------- */
export function generateTrackingNumber() {
  const year = new Date().getFullYear();
  const random = Math.floor(1000 + Math.random() * 9000);
  return `UL-${year}-${random}`;
}

export function getStatusMeta(statusKey) {
  return STATUS_MAP[statusKey] || { key: statusKey || 'pendiente', label: statusKey || 'Pendiente', step: 1 };
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return isoString;
  }
}

function normalizeFirebaseObject(obj) {
  if (!obj || typeof obj !== 'object') return [];
  return Object.entries(obj)
    .filter(([, value]) => value && typeof value === 'object')
    .map(([id, value]) => ({
      id,
      ...value,
      historial: Array.isArray(value.historial) ? value.historial : [],
    }))
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
}

/* ============================================================
   OPERACIONES CRUD (GET / POST / PATCH / DELETE)
   ============================================================ */

/**
 * GET — Obtiene todos los envíos desde Firebase Realtime Database
 */
export async function getShipments() {
  const conn = await getConnectionInfo();

  if (conn.mode === 'demo') {
    const list = readDemoShipments();
    return list.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
  }

  const endpoint =
    conn.mode === 'proxy'
      ? '/api/envios'
      : `${conn.databaseURL}/${conn.collection}.json`;

  const response = await fetch(endpoint, { method: 'GET', cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Error al obtener envíos (${response.status})`);
  }
  const data = await response.json();
  return normalizeFirebaseObject(data);
}

/**
 * GET — Busca un envío puntual por su número de tracking
 */
export async function getShipmentByTracking(trackingCode) {
  const cleanCode = String(trackingCode || '').trim().toUpperCase();
  if (!cleanCode) return null;

  const all = await getShipments();
  return (
    all.find((item) => String(item.trackingNumber || '').trim().toUpperCase() === cleanCode) || null
  );
}

/**
 * POST — Crea un nuevo pedido/envío en Firebase Realtime Database
 */
export async function createShipment(payload) {
  const conn = await getConnectionInfo();
  const now = new Date().toISOString();
  const trackingNumber = (payload.trackingNumber || generateTrackingNumber()).trim().toUpperCase();
  const initialStatus = payload.estado || 'pendiente';
  const initialLocation = payload.ubicacionActual || payload.origen || 'Centro Logístico Mendoza';

  const newShipment = {
    trackingNumber,
    cliente: (payload.cliente || '').trim(),
    destinatario: (payload.destinatario || '').trim(),
    telefono: (payload.telefono || '').trim(),
    servicio: payload.servicio || 'Paquetería',
    origen: payload.origen || 'Mendoza',
    destino: payload.destino || 'Mendoza',
    bultos: Number(payload.bultos) || 1,
    pesoKg: Number(payload.pesoKg) || 1,
    estado: initialStatus,
    ubicacionActual: initialLocation,
    fechaEstimada: (payload.fechaEstimada || '24 - 48 hs hábiles').trim(),
    notas: (payload.notas || '').trim(),
    createdAt: now,
    updatedAt: now,
    historial: [
      {
        estado: initialStatus,
        fecha: now,
        ubicacion: initialLocation,
        nota: payload.notas?.trim() || 'Pedido registrado en Urban Logic.',
      },
    ],
  };

  if (conn.mode === 'demo') {
    const list = readDemoShipments();
    const created = { id: `demo-${Date.now()}`, ...newShipment };
    list.unshift(created);
    writeDemoShipments(list);
    return created;
  }

  const endpoint =
    conn.mode === 'proxy'
      ? '/api/envios'
      : `${conn.databaseURL}/${conn.collection}.json`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(newShipment),
  });

  if (!response.ok) {
    throw new Error(`Error al guardar el envío en Firebase (${response.status})`);
  }

  const result = await response.json();
  return { id: result.name, ...newShipment };
}

/**
 * PATCH — Actualiza el estado y agrega un nuevo evento al historial del envío
 */
export async function updateShipmentStatus(id, { estado, ubicacion, nota }) {
  const conn = await getConnectionInfo();
  const now = new Date().toISOString();
  const existingList = await getShipments();
  const current = existingList.find((item) => item.id === id);

  if (!current) {
    throw new Error('No se encontró el envío especificado.');
  }

  const nextLocation = (ubicacion || '').trim() || current.ubicacionActual || current.destino || 'Mendoza';
  const statusLabel = getStatusMeta(estado).label;
  const nextNote = (nota || '').trim() || `Estado actualizado a "${statusLabel}".`;

  const nextHistory = [
    ...(Array.isArray(current.historial) ? current.historial : []),
    {
      estado,
      fecha: now,
      ubicacion: nextLocation,
      nota: nextNote,
    },
  ];

  const patchData = {
    estado,
    ubicacionActual: nextLocation,
    updatedAt: now,
    historial: nextHistory,
  };

  if (conn.mode === 'demo') {
    const list = readDemoShipments().map((item) =>
      item.id === id ? { ...item, ...patchData } : item
    );
    writeDemoShipments(list);
    return { ...current, ...patchData };
  }

  const endpoint =
    conn.mode === 'proxy'
      ? `/api/envios/${encodeURIComponent(id)}`
      : `${conn.databaseURL}/${conn.collection}/${encodeURIComponent(id)}.json`;

  const response = await fetch(endpoint, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patchData),
  });

  if (!response.ok) {
    throw new Error(`Error al actualizar el estado (${response.status})`);
  }

  return { ...current, ...patchData };
}

/**
 * DELETE — Elimina un envío por ID
 */
export async function deleteShipment(id) {
  const conn = await getConnectionInfo();

  if (conn.mode === 'demo') {
    const list = readDemoShipments().filter((item) => item.id !== id);
    writeDemoShipments(list);
    return true;
  }

  const endpoint =
    conn.mode === 'proxy'
      ? `/api/envios/${encodeURIComponent(id)}`
      : `${conn.databaseURL}/${conn.collection}/${encodeURIComponent(id)}.json`;

  const response = await fetch(endpoint, { method: 'DELETE' });
  if (!response.ok) {
    throw new Error(`Error al eliminar el envío (${response.status})`);
  }
  return true;
}
