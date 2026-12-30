/**
 * Urban Logic — Lógica de búsqueda y visualización de Tracking
 * Conectado a Firebase Realtime Database a través de scripts/firebase.js
 */
import {
  getConnectionInfo,
  getShipmentByTracking,
  getStatusMeta,
  formatDateTime,
} from './firebase.js';

const STEPS = [
  { key: 'pendiente', label: 'Pedido recibido' },
  { key: 'en_preparacion', label: 'En centro logístico' },
  { key: 'en_transito', label: 'En tránsito' },
  { key: 'en_reparto', label: 'En reparto' },
  { key: 'entregado', label: 'Entregado' },
];

const form = document.getElementById('tracking-form');
const input = document.getElementById('tracking-input');
const resultContainer = document.getElementById('tracking-result');
const envNotice = document.getElementById('env-notice');
const examplesBar = document.getElementById('tracking-examples');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLoading(code) {
  resultContainer.innerHTML = `
    <div class="state-card">
      <div class="spinner" aria-hidden="true"></div>
      <h3>Buscando envío ${escapeHtml(code)}</h3>
      <p>Consultando el estado actualizado en Firebase Realtime Database...</p>
    </div>
  `;
}

function renderNotFound(code) {
  resultContainer.innerHTML = `
    <div class="state-card state-card--error">
      <div class="state-card-icon" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="15" y1="9" x2="9" y2="15"></line>
          <line x1="9" y1="9" x2="15" y2="15"></line>
        </svg>
      </div>
      <h3>No encontramos el código "${escapeHtml(code)}"</h3>
      <p>Verificá que el número de tracking esté bien escrito. Si acabás de despachar tu paquete, intentá nuevamente en unos minutos o consultanos por WhatsApp.</p>
    </div>
  `;
}

function renderError(message) {
  resultContainer.innerHTML = `
    <div class="state-card state-card--error">
      <div class="state-card-icon" aria-hidden="true">!</div>
      <h3>No pudimos consultar el envío</h3>
      <p>${escapeHtml(message)}</p>
    </div>
  `;
}

function renderShipment(shipment) {
  const statusMeta = getStatusMeta(shipment.estado);
  const currentStep = statusMeta.step || 0;
  const isIncident = shipment.estado === 'incidencia';

  const stepperHtml = STEPS.map((step, index) => {
    const stepNumber = index + 1;
    let stateClass = '';
    if (!isIncident) {
      if (stepNumber < currentStep) stateClass = 'is-done';
      else if (stepNumber === currentStep) stateClass = 'is-current';
    }
    const marker = stateClass === 'is-done' ? '✓' : stepNumber;
    return `
      <div class="step-item ${stateClass}">
        <div class="step-circle">${marker}</div>
        <div class="step-label">${escapeHtml(step.label)}</div>
      </div>
    `;
  }).join('');

  const incidentBanner = isIncident
    ? `<div class="incident-alert">
         <strong>Atención:</strong> Este envío presenta una reprogramación o incidencia. Revisá el último movimiento en el historial o contactanos por WhatsApp para coordinar la entrega.
       </div>`
    : '';

  const history = [...(shipment.historial || [])].sort(
    (a, b) => new Date(b.fecha || 0) - new Date(a.fecha || 0)
  );

  const historyHtml = history.length
    ? history
        .map((entry) => {
          const entryMeta = getStatusMeta(entry.estado);
          return `
            <li class="history-entry">
              <div class="history-top">
                <span class="history-status">${escapeHtml(entryMeta.label)}</span>
                <span class="history-date">${escapeHtml(formatDateTime(entry.fecha))}</span>
              </div>
              <div class="history-note">
                ${entry.ubicacion ? `<strong>${escapeHtml(entry.ubicacion)}</strong> — ` : ''}
                ${escapeHtml(entry.nota || 'Actualización de seguimiento.')}
              </div>
            </li>
          `;
        })
        .join('')
    : `<li class="history-entry"><span class="history-note">Sin movimientos registrados aún.</span></li>`;

  resultContainer.innerHTML = `
    <article class="tracking-card">
      <div class="tracking-card-header">
        <div>
          <div class="tracking-code-label">Número de Tracking</div>
          <div class="tracking-code-value">${escapeHtml(shipment.trackingNumber)}</div>
        </div>
        <div class="tracking-header-right">
          <span class="status-badge status-badge--${escapeHtml(shipment.estado)}">
            ${escapeHtml(statusMeta.label)}
          </span>
          <span class="tracking-updated">
            Actualizado: ${escapeHtml(formatDateTime(shipment.updatedAt || shipment.createdAt))}
          </span>
        </div>
      </div>

      <div class="tracking-stepper-section">
        <div class="tracking-stepper">${stepperHtml}</div>
        ${incidentBanner}
      </div>

      <div class="tracking-details-grid">
        <div>
          <div class="detail-item-label">Ruta</div>
          <div class="detail-item-value">${escapeHtml(shipment.origen || 'Mendoza')} → ${escapeHtml(shipment.destino || '—')}</div>
        </div>
        <div>
          <div class="detail-item-label">Ubicación actual</div>
          <div class="detail-item-value">${escapeHtml(shipment.ubicacionActual || 'Centro Logístico')}</div>
        </div>
        <div>
          <div class="detail-item-label">Destinatario</div>
          <div class="detail-item-value">${escapeHtml(shipment.destinatario || shipment.cliente || '—')}</div>
        </div>
        <div>
          <div class="detail-item-label">Servicio / Bultos</div>
          <div class="detail-item-value">
            ${escapeHtml(shipment.servicio || 'Paquetería')} · ${escapeHtml(shipment.bultos || 1)} bulto(s)${shipment.pesoKg ? ` (${escapeHtml(shipment.pesoKg)} kg)` : ''}
          </div>
        </div>
        <div>
          <div class="detail-item-label">Remitente</div>
          <div class="detail-item-value">${escapeHtml(shipment.cliente || '—')}</div>
        </div>
        <div>
          <div class="detail-item-label">Entrega estimada</div>
          <div class="detail-item-value">${escapeHtml(shipment.fechaEstimada || '24 - 48 hs')}</div>
        </div>
        <div>
          <div class="detail-item-label">Fecha de ingreso</div>
          <div class="detail-item-value">${escapeHtml(formatDateTime(shipment.createdAt))}</div>
        </div>
        <div>
          <div class="detail-item-label">Estado actual</div>
          <div class="detail-item-value">${escapeHtml(statusMeta.label)}</div>
        </div>
      </div>

      <div class="tracking-history-section">
        <h3 class="tracking-history-title">Historial de movimientos</h3>
        <ul class="history-list">${historyHtml}</ul>
      </div>
    </article>
  `;
}

async function performSearch(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return;

  input.value = code;
  const url = new URL(window.location.href);
  url.searchParams.set('code', code);
  window.history.replaceState({}, '', url);

  renderLoading(code);

  try {
    const shipment = await getShipmentByTracking(code);
    if (!shipment) {
      renderNotFound(code);
      return;
    }
    renderShipment(shipment);
  } catch (err) {
    renderError(err.message || 'Ocurrió un error al consultar la base de datos.');
  }
}

async function init() {
  const conn = await getConnectionInfo();
  if (!conn.configured) {
    examplesBar.hidden = false;
    envNotice.hidden = false;
    envNotice.innerHTML = `
      <div class="env-banner env-banner--warning">
        <div>
          <strong>Modo Demo activo:</strong> Aún no se configuró <code>FIREBASE_DATABASE_URL</code> en tu archivo <code>.env</code>. Podés probar los códigos de ejemplo arriba o crear nuevos envíos desde el <a href="admin.html" class="highlight-blue">Panel de Control</a>.
        </div>
      </div>
    `;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    performSearch(input.value);
  });

  document.querySelectorAll('[data-sample-code]').forEach((btn) => {
    btn.addEventListener('click', () => {
      performSearch(btn.getAttribute('data-sample-code'));
    });
  });

  const params = new URLSearchParams(window.location.search);
  const initialCode = params.get('code');
  if (initialCode) {
    performSearch(initialCode);
  }
}

init();
