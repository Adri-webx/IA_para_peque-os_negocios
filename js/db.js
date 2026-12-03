/* =========================================================
   db.js — base de datos local (IndexedDB)
   - Todo se guarda en el navegador del dispositivo: funciona sin internet.
   - Los datos se cargan en memoria al iniciar (rápido para reportes).
   - commit() guarda varios cambios en UNA transacción: o se guarda todo, o nada.
   - sanear() revisa cada registro (al abrir y al restaurar un respaldo):
     los registros dañados se descartan para que la app nunca se rompa.
   - Si la app está abierta en varias pestañas, se avisan entre sí de cada cambio.
   ========================================================= */
'use strict';
const DB = (() => {
  const NOMBRE = 'mi-negocio-ia', VERSION = 1;
  const TABLAS = ['productos', 'categorias', 'clientes', 'ventas', 'movimientos', 'gastos', 'config'];
  const data = {}; TABLAS.forEach(t => (data[t] = []));
  const ultimoId = {};
  let idb = null;
  const canal = 'BroadcastChannel' in window ? new BroadcastChannel('mi-negocio-ia') : null;
  const oyentes = [];

  function abrir() {
    return new Promise(res => {
      try {
        const r = indexedDB.open(NOMBRE, VERSION);
        r.onupgradeneeded = () => {
          const d = r.result;
          TABLAS.forEach(t => { if (!d.objectStoreNames.contains(t)) d.createObjectStore(t, { keyPath: 'id' }); });
        };
        r.onsuccess = () => {
          idb = r.result;
          idb.onversionchange = () => { idb.close(); idb = null; };
          res();
        };
        r.onerror = r.onblocked = () => res();
      } catch (e) { res(); }
    });
  }
  function leer(t) {
    return new Promise(res => {
      try {
        const q = idb.transaction(t).objectStore(t).getAll();
        q.onsuccess = () => res(q.result || []);
        q.onerror = () => res([]);
      } catch (e) { res([]); }
    });
  }
  async function cargarTablas(tablas = TABLAS) {
    if (!idb) return;
    for (const t of tablas) data[t] = sanearTabla(t, await leer(t)).lista;
  }
  async function iniciar() {
    await abrir();
    await cargarTablas();
    // Pide al navegador que no borre los datos cuando el teléfono tenga poco espacio
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
  }

  /* ---------- Validación de registros ---------- */
  const txt = (v, max = 120) => (v === null || v === undefined ? '' : String(v)).slice(0, max);
  const nro = (v, def = 0, min = -Infinity, max = 1e12) => { const n = Number(v); return isFinite(n) && n >= min && n <= max ? n : def; };
  const idOk = v => typeof v === 'number' && Number.isInteger(v) && v > 0 && v < 1e15;
  const idONull = v => (v === null || v === undefined || v === '' ? null : idOk(Number(v)) ? Number(v) : null);
  const fechaOk = v => { const n = Number(v); return isFinite(n) && n > 946684800000 && n < 4102444800000 ? n : null; }; // 2000–2100
  const UNIDADES_OK = ['unidad', 'kg', 'lb', 'litro', 'paquete', 'caja', 'servicio'];
  const METODOS = ['Efectivo', 'Tarjeta', 'Transferencia'];
  const TIPOS = ['venta', 'entrada', 'ajuste', 'merma', 'anulacion'];

  const REGLAS = {
    productos: o => ({ ...o, nombre: txt(o.nombre).trim() || 'Producto sin nombre', sku: txt(o.sku, 40), categoriaId: idONull(o.categoriaId),
      unidad: UNIDADES_OK.includes(o.unidad) ? o.unidad : 'unidad', costo: nro(o.costo, 0, 0), precio: nro(o.precio, 0, 0), stock: r3(nro(o.stock, 0, -1e9, 1e9)),
      stockMin: nro(o.stockMin, 0, 0, 1e9), diasRepo: Math.round(nro(o.diasRepo, 3, 0, 365)), activo: o.activo !== false, creado: fechaOk(o.creado) || undefined, demo: o.demo === true }),
    categorias: o => ({ id: o.id, nombre: txt(o.nombre, 60).trim() || 'Sin nombre', demo: o.demo === true }),
    clientes: o => ({ ...o, nombre: txt(o.nombre).trim() || 'Cliente sin nombre', telefono: txt(o.telefono, 20), nit: txt(o.nit, 20), nota: txt(o.nota, 500), creado: fechaOk(o.creado) || undefined, demo: o.demo === true }),
    ventas: o => {
      const fecha = fechaOk(o.fecha); if (!fecha || !Array.isArray(o.items)) return null;
      const items = o.items.filter(i => i && typeof i === 'object' && idOk(Number(i.productoId)) && nro(i.cantidad, 0, 0) > 0)
        .map(i => ({ productoId: Number(i.productoId), nombre: txt(i.nombre) || 'Producto', cantidad: r3(nro(i.cantidad, 0, 0)), precio: nro(i.precio, 0, 0), costo: nro(i.costo, 0, 0) }));
      if (!items.length) return null;
      const sub = r2(items.reduce((s, i) => s + i.cantidad * i.precio, 0));
      const subtotal = nro(o.subtotal, sub, 0), descuento = Math.min(subtotal, nro(o.descuento, 0, 0)), total = nro(o.total, r2(subtotal - descuento), 0);
      return { ...o, fecha, items, subtotal, descuento, total, folio: txt(o.folio, 20) || 'V-' + String(o.id).padStart(6, '0'), metodo: METODOS.includes(o.metodo) ? o.metodo : 'Efectivo',
        clienteId: idONull(o.clienteId), recibido: o.recibido == null ? null : nro(o.recibido, null, 0), estado: o.estado === 'anulada' ? 'anulada' : 'completada',
        motivo: txt(o.motivo, 500), anuladaEn: fechaOk(o.anuladaEn) || undefined, demo: o.demo === true };
    },
    movimientos: o => {
      const fecha = fechaOk(o.fecha); if (!fecha || !idOk(Number(o.productoId))) return null;
      return { ...o, fecha, productoId: Number(o.productoId), tipo: TIPOS.includes(o.tipo) ? o.tipo : 'ajuste', cantidad: r3(nro(o.cantidad)), antes: r3(nro(o.antes)), despues: r3(nro(o.despues)),
        nota: txt(o.nota, 500), ref: txt(o.ref, 40), costoUnit: o.costoUnit == null ? undefined : nro(o.costoUnit, 0, 0), demo: o.demo === true };
    },
    gastos: o => {
      const fecha = fechaOk(o.fecha), monto = nro(o.monto, NaN, 0); if (!fecha || !isFinite(monto)) return null;
      return { ...o, fecha, monto: r2(monto), categoria: txt(o.categoria, 60).trim() || 'Otros', descripcion: txt(o.descripcion), metodo: METODOS.includes(o.metodo) ? o.metodo : 'Efectivo', demo: o.demo === true };
    },
    config: o => o.id !== 'negocio' ? null : ({
      ...o, nombre: txt(o.nombre, 80).trim() || 'Mi Negocio', tipo: txt(o.tipo, 80), moneda: limpiarMoneda(o.moneda), monedaNombre: txt(o.monedaNombre, 30).replace(/[<>&"'`]/g, '') || 'pesos',
      vozVelocidad: nro(o.vozVelocidad, 0.95, 0.5, 2), tema: ['auto', 'light', 'dark'].includes(o.tema) ? o.tema : 'auto',
      noEntendidas: (Array.isArray(o.noEntendidas) ? o.noEntendidas : []).filter(x => x && typeof x === 'object').map(x => ({ q: txt(x.q, 200), fecha: fechaOk(x.fecha) || Date.now() })).slice(-50),
      iniciado: fechaOk(o.iniciado) || (o.iniciado ? Date.now() : undefined), ocultarInstalar: o.ocultarInstalar === true
    })
  };
  /* Devuelve { lista, omitidos } con solo los registros válidos (sin ids repetidos) */
  function sanearTabla(t, arr) {
    const lista = [], vistos = new Set(); let omitidos = 0;
    for (const o of Array.isArray(arr) ? arr : []) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) { omitidos++; continue; }
      const id = t === 'config' ? o.id : Number(o.id);
      if (t !== 'config' && !idOk(id)) { omitidos++; continue; }
      if (vistos.has(id)) { omitidos++; continue; }
      let limpio = null;
      try { limpio = REGLAS[t] ? REGLAS[t]({ ...o, id }) : null; } catch (e) { limpio = null; }
      if (!limpio) { omitidos++; continue; }
      Object.keys(limpio).forEach(k => limpio[k] === undefined && delete limpio[k]);
      vistos.add(id); lista.push(limpio);
    }
    return { lista, omitidos };
  }
  function sanear(datos) {
    const out = {}; let omitidos = 0;
    TABLAS.forEach(t => { const r = sanearTabla(t, datos && datos[t]); out[t] = r.lista; omitidos += r.omitidos; });
    return { datos: out, omitidos };
  }

  /* ops = { put: {tabla: [objetos]}, del: {tabla: [ids]}, clear: [tablas] } */
  function commit(ops) {
    const aplicar = () => {
      (ops.clear || []).forEach(t => { data[t] = []; });
      for (const [t, ids] of Object.entries(ops.del || {})) { const s = new Set(ids); data[t] = data[t].filter(o => !s.has(o.id)); }
      for (const [t, objs] of Object.entries(ops.put || {})) {
        const idx = new Map(data[t].map((o, i) => [o.id, i]));
        objs.forEach(o => { const i = idx.get(o.id); if (i !== undefined) data[t][i] = o; else { idx.set(o.id, data[t].length); data[t].push(o); } });
      }
    };
    const tablas = [...new Set([...(ops.clear || []), ...Object.keys(ops.del || {}), ...Object.keys(ops.put || {})])];
    return new Promise((res, rej) => {
      if (!idb) { aplicar(); return res(); }
      if (!tablas.length) return res();
      let tx;
      try { tx = idb.transaction(tablas, 'readwrite'); } catch (e) { return rej(e); }
      try {
        (ops.clear || []).forEach(t => tx.objectStore(t).clear());
        for (const [t, ids] of Object.entries(ops.del || {})) ids.forEach(id => tx.objectStore(t).delete(id));
        for (const [t, objs] of Object.entries(ops.put || {})) objs.forEach(o => tx.objectStore(t).put(o));
      } catch (e) { try { tx.abort(); } catch (_) {} return rej(e); }
      tx.oncomplete = () => { aplicar(); avisar(tablas); res(); };
      tx.onerror = tx.onabort = () => rej(tx.error || new Error('No se pudo guardar en la base de datos'));
    });
  }

  /* ---------- Varias pestañas abiertas ---------- */
  function avisar(tablas) { try { canal && canal.postMessage({ tablas }); } catch (e) {} }
  if (canal) canal.onmessage = async e => {
    const tablas = (e.data && e.data.tablas || []).filter(t => TABLAS.includes(t));
    if (!tablas.length) return;
    await cargarTablas(tablas);
    oyentes.forEach(fn => { try { fn(tablas); } catch (err) { console.error(err); } });
  };
  const alCambiarEnOtraPestana = fn => oyentes.push(fn);

  function nuevoId(t) {
    const max = data[t].reduce((m, o) => (typeof o.id === 'number' && o.id > m ? o.id : m), 0);
    ultimoId[t] = Math.max(ultimoId[t] || 0, max) + 1;
    return ultimoId[t];
  }
  /* Mayor id usado en una tabla (para que la demo nunca choque con datos reales) */
  const maxId = (t, filtro = () => true) => data[t].reduce((m, o) => (typeof o.id === 'number' && filtro(o) && o.id > m ? o.id : m), 0);

  return {
    data, iniciar, commit, nuevoId, maxId, sanear, cargarTablas, alCambiarEnOtraPestana, TABLAS,
    get persistente() { return !!idb; },
    get: (t, id) => data[t].find(o => o.id === id),
    put: (t, o) => commit({ put: { [t]: [o] } }),
    del: (t, id) => commit({ del: { [t]: [id] } })
  };
})();
