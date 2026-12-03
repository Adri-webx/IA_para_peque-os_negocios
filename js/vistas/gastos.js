/* Gastos: CRUD con filtros por periodo y categoría */
'use strict';
const CAT_GASTOS = ['Renta', 'Luz', 'Agua', 'Internet y teléfono', 'Sueldos', 'Transporte', 'Insumos', 'Mantenimiento', 'Impuestos y trámites', 'Publicidad', 'Otros'];

App.vistas.gastos = {
  titulo: 'Gastos', p: 'mes', cat: '', q: '', desde: inicioMesIso(), hasta: isoLocal(Date.now()),
  render(v) {
    v.innerHTML = `<div class="toolbar"><div class="buscar grow">${ico('search')}<input id="gQ" type="search" placeholder="Buscar descripción" value="${esc(this.q)}"></div>
      <div style="width:190px">${selPeriodo('gP', this.p)}</div>
      <div id="gRango" class="${this.p === 'custom' ? '' : 'oculto'}" style="display:flex;gap:6px"><input type="date" id="gDesde" value="${this.desde}" aria-label="Desde"><input type="date" id="gHasta" value="${this.hasta}" aria-label="Hasta"></div>
      <div style="width:200px"><select id="gC" aria-label="Categoría"><option value="">Todas las categorías</option>${this.categorias().map(c => `<option ${c === this.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
      <div class="der"><button class="btn" id="gCsv">${ico('download')} CSV</button><button class="btn pri" id="gNuevo">${ico('plus')} Registrar gasto</button></div></div>
      <div class="grid g-2-1"><div class="tabla" id="gTabla"></div><div class="card"><h3>Por categoría</h3><div id="gCats"></div></div></div>`;
    $('#gQ').oninput = e => { this.q = e.target.value; this.pintar(); };
    $('#gP').onchange = e => { this.p = e.target.value; $('#gRango').classList.toggle('oculto', this.p !== 'custom'); this.pintar(); };
    $('#gDesde').onchange = e => { this.desde = e.target.value; this.pintar(); };
    $('#gHasta').onchange = e => { this.hasta = e.target.value; this.pintar(); };
    $('#gC').onchange = e => { this.cat = e.target.value; this.pintar(); };
    $('#gNuevo').onclick = () => this.form();
    $('#gCsv').onclick = () => descargar(`gastos_${isoLocal(Date.now())}.csv`, aCSV([['Fecha', 'Categoría', 'Descripción', 'Forma de pago', 'Monto'], ...this.lista().map(g => [isoLocal(g.fecha), g.categoria, g.descripcion, g.metodo, g.monto])]), 'text/csv');
    $('#gTabla').onclick = async e => {
      const b = e.target.closest('button[data-a]'); if (!b) return; const g = DB.get('gastos', +b.dataset.id);
      if (b.dataset.a === 'edit') return this.form(g);
      if (await confirmar(`¿Eliminar el gasto "${g.descripcion || g.categoria}" de ${money(g.monto)}?`)) { await DB.del('gastos', g.id); toast('Gasto eliminado.'); this.pintar(); }
    };
    this.pintar();
    if (App.estado.accion === 'nuevo-gasto') { App.estado.accion = null; this.form(); }
  },
  categorias() { return [...new Set([...CAT_GASTOS, ...DB.data.gastos.map(g => g.categoria)])]; },
  lista() {
    const r = An.rango(this.p, this.desde, this.hasta), q = normalizar(this.q);
    return DB.data.gastos.filter(g => g.fecha >= r.a && g.fecha < r.b && (!this.cat || g.categoria === this.cat) && (!q || normalizar(g.descripcion + ' ' + g.categoria).includes(q))).sort((a, b) => b.fecha - a.fecha);
  },
  pintar() {
    const l = this.lista(), tot = l.reduce((s, g) => s + g.monto, 0);
    $('#gTabla').innerHTML = l.length ? `<table><thead><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th>Pago</th><th class="n">Monto</th><th></th></tr></thead><tbody>
      ${l.map(g => `<tr><td>${esc(fFecha(g.fecha))}</td><td><span class="badge">${esc(g.categoria)}</span>${g.demo ? ' <span class="badge demo">demo</span>' : ''}</td><td>${esc(g.descripcion || '—')}</td><td>${esc(g.metodo || '')}</td><td class="n"><b>${money(g.monto)}</b></td>
        <td class="acc"><button class="icon-btn" data-a="edit" data-id="${g.id}" aria-label="Editar gasto">${ico('edit')}</button> <button class="icon-btn danger" data-a="del" data-id="${g.id}" aria-label="Eliminar gasto">${ico('trash')}</button></td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="4">Total (${plural(l.length, 'gasto', 'gastos')})</td><td class="n">${money(tot)}</td><td></td></tr></tfoot></table>` : '<div class="vacio"><b>Sin gastos</b>No hay gastos en este periodo. Registra renta, luz, sueldos, etc.</div>';
    const m = {}; l.forEach(g => { m[g.categoria] = (m[g.categoria] || 0) + g.monto; });
    Graf.barras($('#gCats'), Object.entries(m).map(([etq, v]) => ({ etq, v, txt: money(v) })).sort((a, b) => b.v - a.v), { acento: 1 });
  },
  form(g) {
    formulario({
      titulo: g ? 'Editar gasto' : 'Registrar gasto',
      valores: g ? { ...g, fecha: isoLocal(g.fecha) } : { fecha: isoLocal(Date.now()), categoria: 'Otros', metodo: 'Efectivo' },
      campos: [
        { k: 'fecha', label: 'Fecha', type: 'date', req: true, half: true },
        { k: 'categoria', label: 'Categoría', type: 'select', options: this.categorias().map(c => [c, c]), half: true },
        { k: 'descripcion', label: 'Descripción', ph: 'Ej.: Factura de luz de noviembre' },
        { k: 'monto', label: 'Monto', type: 'number', req: true, min: 0.01, max: 100000000, step: '0.01', half: true },
        { k: 'metodo', label: 'Forma de pago', type: 'select', options: [['Efectivo', 'Efectivo'], ['Tarjeta', 'Tarjeta'], ['Transferencia', 'Transferencia']], half: true }
      ],
      onGuardar: async d => {
        const f = deIso(d.fecha); const hoy = new Date();
        if (!fechaValida(f)) return 'Escribe una fecha válida.';
        if (g && !DB.get('gastos', g.id)) return 'Este gasto ya no existe.'; f.setHours(g ? new Date(g.fecha).getHours() : hoy.getHours(), g ? new Date(g.fecha).getMinutes() : hoy.getMinutes());
        if (f > sumarDias(inicioDia(Date.now()), 1)) return 'La fecha no puede ser futura.';
        await DB.put('gastos', { ...(g || { id: DB.nuevoId('gastos') }), ...d, fecha: +f, monto: r2(d.monto) });
        toast(g ? 'Gasto actualizado.' : 'Gasto registrado.'); this.pintar();
      }
    });
  }
};
