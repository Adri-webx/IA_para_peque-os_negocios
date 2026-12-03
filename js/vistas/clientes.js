/* Clientes: CRUD e historial de compras */
'use strict';
App.vistas.clientes = {
  titulo: 'Clientes', q: '',
  render(v) {
    v.innerHTML = `<div class="toolbar"><div class="buscar grow">${ico('search')}<input id="cQ" type="search" placeholder="Buscar cliente o teléfono" value="${esc(this.q)}"></div>
      <div class="der"><button class="btn pri" id="cNuevo">${ico('plus')} Nuevo cliente</button></div></div><div class="tabla" id="cTabla"></div>
      <p class="peq mut">Registrar el cliente al cobrar es opcional; te ayuda a conocer a tus compradores frecuentes.</p>`;
    $('#cQ').oninput = e => { this.q = e.target.value; this.pintar(); };
    $('#cNuevo').onclick = () => this.form();
    $('#cTabla').onclick = async e => {
      const b = e.target.closest('button[data-a]'); if (!b) return; const c = DB.get('clientes', +b.dataset.id);
      if (b.dataset.a === 'edit') return this.form(c);
      if (b.dataset.a === 'ver') return this.historial(c);
      if (await confirmar(`¿Eliminar a "${c.nombre}"? Sus ventas se conservan como "Cliente eliminado".`)) { await DB.del('clientes', c.id); toast('Cliente eliminado.'); this.pintar(); }
    };
    this.pintar();
  },
  stats() {
    const m = new Map();
    DB.data.ventas.filter(x => x.clienteId && x.estado !== 'anulada').forEach(x => { const o = m.get(x.clienteId) || { n: 0, t: 0, u: 0 }; o.n++; o.t += x.total; o.u = Math.max(o.u, x.fecha); m.set(x.clienteId, o); });
    return m;
  },
  pintar() {
    const q = normalizar(this.q), st = this.stats();
    const l = DB.data.clientes.filter(c => !q || normalizar(c.nombre + ' ' + (c.telefono || '')).includes(q)).sort((a, b) => (st.get(b.id)?.t || 0) - (st.get(a.id)?.t || 0));
    $('#cTabla').innerHTML = l.length ? `<table><thead><tr><th>Cliente</th><th>Teléfono</th><th class="n">Compras</th><th class="n">Total comprado</th><th>Última compra</th><th></th></tr></thead><tbody>
      ${l.map(c => { const s = st.get(c.id) || { n: 0, t: 0, u: 0 }; return `<tr><td><b>${esc(c.nombre)}</b>${c.demo ? ' <span class="badge demo">demo</span>' : ''}${c.nota ? `<span class="sub">${esc(c.nota)}</span>` : ''}</td><td>${esc(c.telefono || '—')}</td><td class="n">${num(s.n)}</td><td class="n"><b>${money(s.t)}</b></td><td>${s.u ? esc(fFecha(s.u)) : '—'}</td>
        <td class="acc"><button class="icon-btn" data-a="ver" data-id="${c.id}" aria-label="Historial">${ico('eye')}</button> <button class="icon-btn" data-a="edit" data-id="${c.id}" aria-label="Editar">${ico('edit')}</button> <button class="icon-btn danger" data-a="del" data-id="${c.id}" aria-label="Eliminar">${ico('trash')}</button></td></tr>`; }).join('')}
      </tbody></table>` : '<div class="vacio"><b>Sin clientes</b>Agrega a tus clientes frecuentes.</div>';
  },
  form(c) {
    formulario({
      titulo: c ? 'Editar cliente' : 'Nuevo cliente', valores: c || {},
      campos: [{ k: 'nombre', label: 'Nombre', req: true, maxlength: 80 }, { k: 'telefono', label: 'Teléfono', type: 'tel', half: true, maxlength: 20, ph: 'Ej.: 722 123 4567' }, { k: 'nit', label: 'RFC / documento', half: true, ph: 'Opcional', maxlength: 20 }, { k: 'nota', label: 'Nota', type: 'textarea', ph: 'Preferencias, dirección…' }],
      onGuardar: async d => {
        if (d.telefono && !/^[\d\s()+-]{7,20}$/.test(d.telefono)) return 'El teléfono solo puede llevar números, espacios, +, - y paréntesis.';
        if (c && !DB.get('clientes', c.id)) return 'Este cliente ya no existe.'; await DB.put('clientes', { ...(c || { id: DB.nuevoId('clientes'), creado: Date.now() }), ...d }); toast('Cliente guardado.'); this.pintar(); }
    });
  },
  historial(c) {
    const vs = DB.data.ventas.filter(x => x.clienteId === c.id).sort((a, b) => b.fecha - a.fecha);
    const pp = new Map(); vs.filter(x => x.estado !== 'anulada').forEach(x => x.items.forEach(i => pp.set(i.nombre, (pp.get(i.nombre) || 0) + i.cantidad)));
    const fav = [...pp.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    modal({
      titulo: c.nombre, ancho: true,
      html: `${fav.length ? `<p style="margin-top:0">Lo que más compra: <b>${fav.map(([n, q]) => `${esc(n)} (${num(q)})`).join(', ')}</b></p>` : ''}
        <div class="tabla">${vs.length ? `<table><thead><tr><th>Folio</th><th>Fecha</th><th>Productos</th><th class="n">Total</th></tr></thead><tbody>${vs.slice(0, 100).map(x => `<tr><td>${esc(x.folio)}${x.estado === 'anulada' ? ' <span class="badge bad">Anulada</span>' : ''}</td><td>${esc(fFechaHora(x.fecha))}</td><td>${esc(x.items.map(i => i.cantidad + ' ' + i.nombre).join(', '))}</td><td class="n">${money(x.total)}</td></tr>`).join('')}</tbody></table>` : '<div class="vacio">Sin compras registradas.</div>'}</div>`,
      botones: [{ texto: 'Cerrar', fn: x => x() }]
    });
  }
};
