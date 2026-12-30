/**
 * Urban Logic — Panel de Control (GET / POST / PATCH / DELETE con Firebase Realtime Database)
 */
import {
  SHIPMENT_STATUSES,
  getConnectionInfo,
  getShipments,
  createShipment,
  updateShipmentStatus,
  deleteShipment,
  generateTrackingNumber,
  getStatusMeta,
  formatDateTime,
} from './firebase.js';

const createForm = document.getElementById('create-shipment-form');
const trackingInput = document.getElementById('f-tracking');
const genTrackingBtn = document.getElementById('gen-tracking-btn');
const createSubmitBtn = document.getElementById('create-submit-btn');
const refreshBtn = document.getElementById('refresh-btn');
const searchInput = document.getElementById('search-input');
const statusFilter = document.getElementById('status-filter');
const listContainer = document.getElementById('shipments-list');
const listCountBadge = document.getElementById('list-count-badge');
const connectionPill = document.getElementById('connection-pill');
const connectionLabel = document.getElementById('connection-label');
const adminEnvBanner = document.getElementById('admin-env-banner');

const kpiTotal = document.getElementById('kpi-total');
const kpiPending = document.getElementById('kpi-pending');
const kpiTransit = document.getElementById('kpi-transit');
const kpiDelivered = document.getElementById('kpi-delivered');

let allShipments = [];

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function notify(message, type = 'info') {
  if (typeof window.showToast === 'function') {
    window.showToast(message, type);
  }
}

function updateKPIs(items) {
  const total = items.length;
  const pending = items.filter((i) => i.estado === 'pendiente' || i.estado === 'en_preparacion').length;
  const transit = items.filter((i) => i.estado === 'en_transito' || i.estado === 'en_reparto').length;
  const delivered = items.filter((i) => i.estado === 'entregado').length;

  kpiTotal.textContent = total;
  kpiPending.textContent = pending;
  kpiTransit.textContent = transit;
  kpiDelivered.textContent = delivered;
}

function buildStatusOptions(currentStatus) {
  return SHIPMENT_STATUSES.map(
    (s) =>
      `<option value="${escapeHtml(s.key)}" ${s.key === currentStatus ? 'selected' : ''}>${escapeHtml(s.label)}</option>`
  ).join('');
}

function renderList() {
  const query = (searchInput.value || '').trim().toLowerCase();
  const statusVal = statusFilter.value;

  const filtered = allShipments.filter((item) => {
    const matchesStatus = statusVal === 'all' || item.estado === statusVal;
    if (!matchesStatus) return false;
    if (!query) return true;
    const haystack = [
      item.trackingNumber,
      item.cliente,
      item.destinatario,
      item.origen,
      item.destino,
      item.ubicacionActual,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(query);
  });

  listCountBadge.textContent = `${filtered.length} ${filtered.length === 1 ? 'envío' : 'envíos'}`;

  if (!filtered.length) {
    listContainer.innerHTML = `
      <div class="empty-list-state">
        <h4>Sin envíos para mostrar</h4>
        <p>${allShipments.length ? 'Probá ajustando los filtros de búsqueda.' : 'Registrá tu primer pedido desde el formulario de la izquierda.'}</p>
      </div>
    `;
    return;
  }

  listContainer.innerHTML = filtered
    .map((item) => {
      const meta = getStatusMeta(item.estado);
      const trackingUrl = `tracking.html?code=${encodeURIComponent(item.trackingNumber)}`;
      return `
        <article class="shipment-row" data-shipment-id="${escapeHtml(item.id)}">
          <div class="shipment-top">
            <div class="shipment-tracking-group">
              <span class="shipment-tracking-code">${escapeHtml(item.trackingNumber)}</span>
              <span class="shipment-service-tag">${escapeHtml(item.servicio || 'Paquetería')}</span>
              <span class="status-badge status-badge--${escapeHtml(item.estado)}">${escapeHtml(meta.label)}</span>
            </div>
            <span class="shipment-updated-text">
              Actualizado: ${escapeHtml(formatDateTime(item.updatedAt || item.createdAt))}
            </span>
          </div>

          <div class="shipment-meta">
            <div>
              <strong>Cliente / Destinatario</strong>
              <span>${escapeHtml(item.cliente || '—')} → ${escapeHtml(item.destinatario || '—')}</span>
            </div>
            <div>
              <strong>Ruta y Bultos</strong>
              <span>${escapeHtml(item.origen || 'Mendoza')} → ${escapeHtml(item.destino || '—')} (${escapeHtml(item.bultos || 1)} bulto/s · ${escapeHtml(item.pesoKg || 1)} kg)</span>
            </div>
            <div>
              <strong>Ubicación actual</strong>
              <span>${escapeHtml(item.ubicacionActual || 'Centro Logístico')}</span>
            </div>
          </div>

          <div class="shipment-controls">
            <div class="status-update-group">
              <select class="status-select" data-role="status-select" aria-label="Cambiar estado">
                ${buildStatusOptions(item.estado)}
              </select>
              <input
                type="text"
                class="status-note-input"
                data-role="status-note"
                placeholder="Nota o ubicación actual (opcional)"
              >
              <button type="button" class="btn btn-primary btn-sm" data-action="save-status">
                Actualizar estado
              </button>
            </div>

            <div class="shipment-actions">
              <a href="${trackingUrl}" target="_blank" class="btn btn-ghost btn-sm" title="Ver tracking público">
                Ver
              </a>
              <button type="button" class="btn btn-ghost btn-sm" data-action="copy-code" data-code="${escapeHtml(item.trackingNumber)}" title="Copiar link de seguimiento">
                Copiar link
              </button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" title="Eliminar envío">
                Eliminar
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

async function loadShipments(showFeedback = false) {
  try {
    allShipments = await getShipments();
    updateKPIs(allShipments);
    renderList();
    if (showFeedback) {
      notify(`Listado actualizado (${allShipments.length} envíos)`, 'success');
    }
  } catch (err) {
    connectionPill.classList.add('is-error');
    connectionLabel.textContent = 'Error de conexión';
    listContainer.innerHTML = `
      <div class="empty-list-state">
        <h4>Error al conectar con Firebase</h4>
        <p>${escapeHtml(err.message)}</p>
      </div>
    `;
    notify(err.message, 'error');
  }
}

async function setupConnectionIndicator() {
  const conn = await getConnectionInfo(true);
  connectionPill.classList.remove('is-demo', 'is-error');

  if (conn.configured) {
    connectionLabel.textContent =
      conn.mode === 'proxy'
        ? `Firebase conectado (.env · /${conn.collection})`
        : `Firebase conectado (/${conn.collection})`;
    adminEnvBanner.hidden = true;
  } else {
    connectionPill.classList.add('is-demo');
    connectionLabel.textContent = 'Modo Demo Local';
    adminEnvBanner.hidden = false;
    adminEnvBanner.innerHTML = `
      <div class="env-banner env-banner--warning">
        <div>
          <strong>Conexión Firebase pendiente:</strong> Editá el archivo <code>.env</code> con tu variable <code>FIREBASE_DATABASE_URL</code> (ej. <code>https://tu-proyecto-default-rtdb.firebaseio.com</code>) y ejecutá <code>npm start</code>. Mientras tanto, podés probar todas las acciones GET/POST/PATCH en modo demo local.
        </div>
      </div>
    `;
  }
}

/* ---------- Eventos ---------- */
genTrackingBtn.addEventListener('click', () => {
  trackingInput.value = generateTrackingNumber();
});

createForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const formData = new FormData(createForm);
  const payload = Object.fromEntries(formData.entries());

  createSubmitBtn.disabled = true;
  createSubmitBtn.textContent = 'Guardando...';

  try {
    const created = await createShipment(payload);
    notify(`Pedido ${created.trackingNumber} creado correctamente`, 'success');
    createForm.reset();
    trackingInput.value = generateTrackingNumber();
    await loadShipments();
  } catch (err) {
    notify(err.message || 'No se pudo crear el pedido', 'error');
  } finally {
    createSubmitBtn.disabled = false;
    createSubmitBtn.textContent = '+ Registrar Pedido';
  }
});

listContainer.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const row = btn.closest('.shipment-row');
  const id = row?.getAttribute('data-shipment-id');
  const action = btn.getAttribute('data-action');

  if (action === 'copy-code') {
    const code = btn.getAttribute('data-code');
    const fullUrl = new URL(`tracking.html?code=${encodeURIComponent(code)}`, window.location.href).href;
    try {
      await navigator.clipboard.writeText(fullUrl);
      notify(`Link de seguimiento copiado (${code})`, 'success');
    } catch {
      notify(`Código: ${code}`, 'info');
    }
    return;
  }

  if (action === 'save-status' && id) {
    const select = row.querySelector('[data-role="status-select"]');
    const noteInput = row.querySelector('[data-role="status-note"]');
    const estado = select.value;
    const noteVal = noteInput.value.trim();

    btn.disabled = true;
    btn.textContent = 'Guardando...';

    try {
      await updateShipmentStatus(id, {
        estado,
        ubicacion: noteVal || undefined,
        nota: noteVal || undefined,
      });
      notify(`Estado actualizado a "${getStatusMeta(estado).label}"`, 'success');
      await loadShipments();
    } catch (err) {
      notify(err.message || 'No se pudo actualizar el estado', 'error');
      btn.disabled = false;
      btn.textContent = 'Actualizar estado';
    }
    return;
  }

  if (action === 'delete' && id) {
    const codeEl = row.querySelector('.shipment-tracking-code');
    const code = codeEl ? codeEl.textContent : id;
    if (!window.confirm(`¿Eliminar el envío ${code}? Esta acción no se puede deshacer.`)) {
      return;
    }

    btn.disabled = true;
    try {
      await deleteShipment(id);
      notify(`Envío ${code} eliminado`, 'success');
      await loadShipments();
    } catch (err) {
      notify(err.message || 'Error al eliminar', 'error');
      btn.disabled = false;
    }
  }
});

refreshBtn.addEventListener('click', () => loadShipments(true));
searchInput.addEventListener('input', renderList);
statusFilter.addEventListener('change', renderList);

/* ---------- Inicialización ---------- */
async function init() {
  trackingInput.value = generateTrackingNumber();
  await setupConnectionIndicator();
  await loadShipments();
}

init();
