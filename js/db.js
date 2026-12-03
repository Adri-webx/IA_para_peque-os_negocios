/* =========================================================
   db.js — base de datos local (IndexedDB)
   - Todo se guarda en el navegador del dispositivo: funciona sin internet.
   - Los datos se cargan en memoria al iniciar (rápido para reportes).
   - commit() guarda varios cambios en UNA transacción: o se guarda todo, o nada.

   ========================================================= */
   
'use strict';
const DB = (() => {
  const NOMBRE = 'mi-negocio-ia', VERSION = 1;
  const TABLAS = ['productos', 'categorias', 'clientes', 'ventas', 'movimientos', 'gastos', 'config'];
  const data = {}; TABLAS.forEach(t => (data[t] = []));
  const ultimoId = {};
  let idb = null;

  function abrir() {
    return new Promise(res => {
      try {
        const r = indexedDB.open(NOMBRE, VERSION);
        r.onupgradeneeded = () => {
          const d = r.result;
          TABLAS.forEach(t => { if (!d.objectStoreNames.contains(t)) d.createObjectStore(t, { keyPath: 'id' }); });
        };
        r.onsuccess = () => { idb = r.result; res(); };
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
  async function iniciar() {
    await abrir();
    if (idb) for (const t of TABLAS) data[t] = await leer(t);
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
    return new Promise((res, rej) => {
      if (!idb) { aplicar(); return res(); }
      const tablas = [...new Set([...(ops.clear || []), ...Object.keys(ops.del || {}), ...Object.keys(ops.put || {})])];
      if (!tablas.length) return res();
      let tx;
      try { tx = idb.transaction(tablas, 'readwrite'); } catch (e) { return rej(e); }
      try {
        (ops.clear || []).forEach(t => tx.objectStore(t).clear());
        for (const [t, ids] of Object.entries(ops.del || {})) ids.forEach(id => tx.objectStore(t).delete(id));
        for (const [t, objs] of Object.entries(ops.put || {})) objs.forEach(o => tx.objectStore(t).put(o));
      } catch (e) { try { tx.abort(); } catch (_) {} return rej(e); }
      tx.oncomplete = () => { aplicar(); res(); };
      tx.onerror = tx.onabort = () => rej(tx.error || new Error('No se pudo guardar en la base de datos'));
    });
  }

  function nuevoId(t) {
    const max = data[t].reduce((m, o) => (typeof o.id === 'number' && o.id > m ? o.id : m), 0);
    ultimoId[t] = Math.max(ultimoId[t] || 0, max) + 1;
    return ultimoId[t];
  }

  return {
    data, iniciar, commit, nuevoId, TABLAS,
    get persistente() { return !!idb; },
    get: (t, id) => data[t].find(o => o.id === id),
    put: (t, o) => commit({ put: { [t]: [o] } }),
    del: (t, id) => commit({ del: { [t]: [id] } })
  };
})();
/* =========================================================
   db.js — base de datos local (IndexedDB)
   - Todo se guarda en el navegador del dispositivo: funciona sin internet.
   - Los datos se cargan en memoria al iniciar (rápido para reportes).
   - commit() guarda varios cambios en UNA transacción: o se guarda todo, o nada.
   ========================================================= */
'use strict';
const DB = (() => {
  const NOMBRE = 'mi-negocio-ia', VERSION = 1;
  const TABLAS = ['productos', 'categorias', 'clientes', 'ventas', 'movimientos', 'gastos', 'config'];
  const data = {}; TABLAS.forEach(t => (data[t] = []));
  const ultimoId = {};
  let idb = null;

  function abrir() {
    return new Promise(res => {
      try {
        const r = indexedDB.open(NOMBRE, VERSION);
        r.onupgradeneeded = () => {
          const d = r.result;
          TABLAS.forEach(t => { if (!d.objectStoreNames.contains(t)) d.createObjectStore(t, { keyPath: 'id' }); });
        };
        r.onsuccess = () => { idb = r.result; res(); };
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
  async function iniciar() {
    await abrir();
    if (idb) for (const t of TABLAS) data[t] = await leer(t);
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
    return new Promise((res, rej) => {
      if (!idb) { aplicar(); return res(); }
      const tablas = [...new Set([...(ops.clear || []), ...Object.keys(ops.del || {}), ...Object.keys(ops.put || {})])];
      if (!tablas.length) return res();
      let tx;
      try { tx = idb.transaction(tablas, 'readwrite'); } catch (e) { return rej(e); }
      try {
        (ops.clear || []).forEach(t => tx.objectStore(t).clear());
        for (const [t, ids] of Object.entries(ops.del || {})) ids.forEach(id => tx.objectStore(t).delete(id));
        for (const [t, objs] of Object.entries(ops.put || {})) objs.forEach(o => tx.objectStore(t).put(o));
      } catch (e) { try { tx.abort(); } catch (_) {} return rej(e); }
      tx.oncomplete = () => { aplicar(); res(); };
      tx.onerror = tx.onabort = () => rej(tx.error || new Error('No se pudo guardar en la base de datos'));
    });
  }

  function nuevoId(t) {
    const max = data[t].reduce((m, o) => (typeof o.id === 'number' && o.id > m ? o.id : m), 0);
    ultimoId[t] = Math.max(ultimoId[t] || 0, max) + 1;
    return ultimoId[t];
  }

  return {
    data, iniciar, commit, nuevoId, TABLAS,
    get persistente() { return !!idb; },
    get: (t, id) => data[t].find(o => o.id === id),
    put: (t, o) => commit({ put: { [t]: [o] } }),
    del: (t, id) => commit({ del: { [t]: [id] } })
  };
})();
