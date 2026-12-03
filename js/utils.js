/* =========================================================
   utils.js — funciones de apoyo (formato, modales, formularios)
   ========================================================= */
'use strict';
window.App = window.App || { vistas: {}, estado: {} };

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Íconos (SVG en línea, sin internet) ---------- */
const ICONOS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.5L21 8H6"/>',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  box: '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5M12 12v9"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .7 3.2 2.5 3.5 5.2"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="m6 6 2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  minus: '<path d="M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  in: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 21h16"/>',
  adjust: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
  upload: '<path d="M12 20V8M7 13l5-5 5 5"/><path d="M4 4h16"/>',
  print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.5"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.2 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.6-.6-3-1.6M12 6v2M12 16v2"/>',
  pause: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  trendDown: '<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0M9 9.5h.01M15 9.5h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'
};
const ico = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ''}</svg>`;

/* ---------- Números y fechas ---------- */
const cfg = () => App.config || { moneda: '$', monedaNombre: 'pesos' };
/* El símbolo de moneda se limpia siempre: nunca puede meter HTML en la pantalla */
const limpiarMoneda = m => String(m ?? '').replace(/[<>&"'`\\]/g, '').trim().slice(0, 4) || '$';
function money(n) {
  const m = limpiarMoneda(cfg().moneda), v = Number(n) || 0, t = Math.abs(v).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (v < 0 ? '−' : '') + (m === '$' ? '$' + t : m + ' ' + t);
}
const num = (n, d = 0) => Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (n, d = 1) => (isFinite(n) ? (n * 100).toFixed(d) : '0') + ' %';
const plural = (n, s, p) => `${num(n)} ${n === 1 ? s : p}`;
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const r3 = n => Math.round((Number(n) || 0) * 1000) / 1000;
/* Productos que se venden a granel: aceptan cantidades con decimales (1.5 kg) */
const UNIDADES_FRACCION = ['kg', 'lb', 'litro'];
const fraccionable = p => !!p && UNIDADES_FRACCION.includes(p.unidad);
/* Convierte lo que escribió el usuario en una cantidad válida para ese producto (o null) */
function leerCantidad(v, p) {
  const n = Number(String(v ?? '').replace(',', '.'));
  if (!isFinite(n) || n <= 0) return null;
  const q = fraccionable(p) ? r3(n) : Math.floor(n);
  return q > 0 ? q : null;
}
const numCant = (n, p) => num(n, fraccionable(p) && n % 1 ? 3 : 0).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
function inicioDia(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; }
function sumarDias(t, n) { const d = new Date(t); d.setDate(d.getDate() + n); return d; }
const fFecha = t => new Date(t).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
const fCorta = t => new Date(t).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
const fFechaHora = t => new Date(t).toLocaleString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fHora = t => new Date(t).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
function isoLocal(t) { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function deIso(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
  if (!m) return new Date(NaN);
  return new Date(+m[1], +m[2] - 1, +m[3]);
}
const fechaValida = d => d instanceof Date && !isNaN(d) && d.getFullYear() >= 2000 && d.getFullYear() <= 2100;
const DIAS_SEM = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const normalizar = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿?¡!.,;:()"]/g, ' ').replace(/\s+/g, ' ').trim();
function colorDe(texto) {
  const paleta = ['#ffd84a', '#8fd3b6', '#9cc3ff', '#ffb38a', '#d3b3ff', '#f7a8c4', '#b8e07a', '#7fd6e0'];
  let h = 0; for (const c of String(texto)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return paleta[h % paleta.length];
}
const iniciales = s => String(s || '?').split(/\s+/).filter(w => /[a-záéíóúñ]/i.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';

/* ---------- Avisos (toasts) ---------- */
function toast(msg, tipo = 'ok', accion) {
  const t = document.createElement('div');
  t.className = 'toast ' + (tipo === 'ok' ? '' : tipo);
  t.innerHTML = `<span>${esc(msg)}</span>`;
  if (accion) {
    const b = document.createElement('button'); b.textContent = accion.texto;
    b.onclick = () => { accion.fn(); t.remove(); }; t.appendChild(b);
  }
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), accion ? 9000 : 3800);
}

/* ---------- Modales ---------- */
const modalesAbiertos = new Set();
function cerrarModales() { [...modalesAbiertos].forEach(c => c()); $$('#modales .modal-fondo').forEach(m => m.remove()); }
function modal({ titulo, html = '', botones = [], ancho = false, alCerrar }) {
  const fondo = document.createElement('div');
  fondo.className = 'modal-fondo';
  fondo.innerHTML = `<div class="modal ${ancho ? 'ancho' : ''}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
    <div class="modal-h"><h2>${esc(titulo)}</h2><button type="button" class="icon-btn" data-cerrar aria-label="Cerrar">${ico('x')}</button></div>
    <div class="modal-b">${html}</div>
    ${botones.length ? '<div class="modal-f"></div>' : ''}</div>`;
  const pie = $('.modal-f', fondo);
  let cerrado = false;
  const cerrar = () => {
    if (cerrado) return; cerrado = true;
    fondo.remove(); document.removeEventListener('keydown', tecla); modalesAbiertos.delete(cerrar);
    if (alCerrar) alCerrar();
  };
  // Escape cierra solo la ventana que está hasta arriba
  const tecla = e => { if (e.key === 'Escape' && $('#modales').lastElementChild === fondo) { e.stopPropagation(); cerrar(); } };
  botones.forEach(b => {
    const el = document.createElement('button');
    el.type = b.submit ? 'submit' : 'button'; el.className = 'btn ' + (b.clase || '');
    el.innerHTML = b.html || esc(b.texto);
    if (b.form) el.setAttribute('form', b.form);
    if (b.fn) el.onclick = () => b.fn(cerrar, el);
    pie.appendChild(el);
  });
  fondo.addEventListener('mousedown', e => { if (e.target === fondo) cerrar(); });
  $('[data-cerrar]', fondo).onclick = cerrar;
  document.addEventListener('keydown', tecla);
  $('#modales').appendChild(fondo);
  modalesAbiertos.add(cerrar);
  setTimeout(() => { const f = $('input:not([disabled]),select,textarea', fondo); if (f) f.focus(); }, 30);
  return { el: fondo, cerrar };
}
function confirmar(mensaje, { ok = 'Eliminar', titulo = '¿Estás seguro?', peligro = true } = {}) {
  return new Promise(res => {
    let r = false;
    modal({
      titulo, html: `<p style="margin:0">${esc(mensaje)}</p>`,
      botones: [{ texto: 'Cancelar', fn: c => c() }, { texto: ok, clase: peligro ? 'peligro' : 'pri', fn: c => { r = true; c(); } }],
      alCerrar: () => res(r)
    });
  });
}

/* ---------- Formularios genéricos (para todos los CRUD) ----------
   campos: [{k, label, type, options:[[valor,texto]], req, min, step, ayuda, half, disabled}] */
let formSeq = 0;
function formulario({ titulo, campos, valores = {}, textoOk = 'Guardar', onGuardar }) {
  const id = 'frm' + (++formSeq);
  const html = `<form id="${id}" class="form" novalidate><div class="f err oculto"></div>${campos.map(c => {
    const v = valores[c.k] ?? c.def ?? '';
    const largo = c.type === 'textarea' ? 500 : (!c.type || c.type === 'text' || c.type === 'tel') ? (c.maxlength || 120) : 0;
    const at = `id="${id}_${c.k}" name="${c.k}" ${c.req ? 'required' : ''} ${c.disabled ? 'disabled' : ''} ${c.min !== undefined ? `min="${c.min}"` : ''} ${c.step ? `step="${c.step}"` : ''} ${c.max !== undefined ? `max="${c.max}"` : ''} ${largo ? `maxlength="${largo}"` : ''} ${c.type === 'date' ? 'min="2000-01-01" max="2100-12-31"' : ''}`;
    let input;
    if (c.type === 'select') input = `<select ${at}>${c.options.map(([ov, ot]) => `<option value="${esc(ov)}" ${String(ov) === String(v) ? 'selected' : ''}>${esc(ot)}</option>`).join('')}</select>`;
    else if (c.type === 'textarea') input = `<textarea ${at} placeholder="${esc(c.ph || '')}">${esc(v)}</textarea>`;
    else if (c.type === 'checkbox') return `<div class="f ${c.half ? 'half' : ''}"><label class="chk"><input type="checkbox" ${at} ${v ? 'checked' : ''}> ${esc(c.label)}</label>${c.ayuda ? `<div class="ayuda">${esc(c.ayuda)}</div>` : ''}</div>`;
    else input = `<input type="${c.type || 'text'}" ${at} value="${esc(v)}" placeholder="${esc(c.ph || '')}" ${c.type === 'number' ? 'inputmode="decimal"' : ''}>`;
    return `<div class="f ${c.half ? 'half' : ''}"><label for="${id}_${c.k}" class="${c.req ? 'req' : ''}">${esc(c.label)}</label>${input}${c.ayuda ? `<div class="ayuda">${esc(c.ayuda)}</div>` : ''}</div>`;
  }).join('')}</form>`;
  const m = modal({ titulo, html, botones: [{ texto: 'Cancelar', fn: c => c() }, { texto: textoOk, clase: 'pri', submit: true, form: id }] });
  const form = $('#' + id, m.el);
  let enviando = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (enviando) return; // evita registros duplicados por doble clic o doble Enter
    const datos = {};
    for (const c of campos) {
      const el = form.elements[c.k];
      if (!el || c.disabled) continue;
      let v = c.type === 'checkbox' ? el.checked : el.value.trim();
      if (c.req && (v === '' || v === null)) return mostrarError(`El campo "${c.label}" es obligatorio.`, el);
      if (typeof v === 'string' && (!c.type || c.type === 'text' || c.type === 'textarea' || c.type === 'tel')) v = v.slice(0, c.type === 'textarea' ? 500 : (c.maxlength || 120));
      if (c.type === 'number' && v !== '') {
        v = Number(String(v).replace(',', '.'));
        if (!isFinite(v)) return mostrarError(`"${c.label}" debe ser un número.`, el);
        if (c.min !== undefined && v < c.min) return mostrarError(`"${c.label}" no puede ser menor que ${c.min}.`, el);
        const tope = c.max !== undefined ? c.max : 1e9;
        if (v > tope) return mostrarError(`"${c.label}" no puede ser mayor que ${num(tope)}.`, el);
      }
      if (c.type === 'date' && v !== '' && !fechaValida(deIso(v))) return mostrarError(`"${c.label}" no es una fecha válida (entre 2000 y 2100).`, el);
      if (c.type === 'number' && v === '') v = null;
      datos[c.k] = v;
    }
    const btn = $(`button[form="${id}"]`, m.el);
    enviando = true; if (btn) btn.disabled = true;
    try {
      const r = await onGuardar(datos);
      if (typeof r === 'string') return mostrarError(r);
      m.cerrar();
    } catch (err) { console.error(err); mostrarError('No se pudo guardar: ' + (err.message || err)); }
    finally { enviando = false; if (btn) btn.disabled = false; }
  });
  function mostrarError(msg, el) {
    const e = $('.err', form); e.textContent = msg; e.classList.remove('oculto');
    if (el) el.focus();
  }
  return m;
}

/* ---------- Archivos ---------- */
function descargar(nombre, contenido, tipo = 'text/plain') {
  try {
    const url = URL.createObjectURL(new Blob([contenido], { type: tipo + ';charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast('Archivo generado: ' + nombre);
  } catch (e) { toast('Este navegador no permitió descargar el archivo.', 'bad'); }
}
function aCSV(filas) {
  return '\uFEFF' + filas.map(f => f.map(c => {
    let s = String(c ?? '');
    if (typeof c === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; // protección contra inyección de fórmulas
    return /[",;\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(',')).join('\r\n');
}
function imprimir() { try { window.print(); } catch (e) { toast('No se pudo abrir la impresión.', 'bad'); } }

/* ---------- Distancia de Levenshtein (para entender errores de escritura) ---------- */
function parecido(a, b) {
  if (a === b) return 1;
  const m = a.length, n = b.length; if (!m || !n) return 0;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[n] / Math.max(m, n);
}
