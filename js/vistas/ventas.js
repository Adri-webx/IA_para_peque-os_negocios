/* Historial de ventas: consultar, ver detalle, anular (repone inventario) */
'use strict';
const PERIODOS = [['hoy', 'Hoy'], ['ayer', 'Ayer'], ['semana', 'Esta semana (desde el lunes)'], ['semAnt', 'Semana pasada'], ['mes', 'Este mes (desde el día 1)'], ['mesAnt', 'Mes pasado'], ['anio', 'Este año (desde enero)'], ['7d', 'Últimos 7 días'], ['30d', 'Últimos 30 días'], ['90d', 'Últimos 90 días'], ['custom', 'Personalizado…']];
const nombreCliente = id => id ? (DB.get('clientes', id)?.nombre || 'Cliente eliminado') : 'Consumidor final';
const inicioMesIso = () => { const h = new Date(); return isoLocal(new Date(h.getFullYear(), h.getMonth(), 1)); };
const selPeriodo = (id, val) => `<select id="${id}" aria-label="Periodo">${PERIODOS.map(([k, t]) => `<option value="${k}" ${k === val ? 'selected' : ''}>${t}</option>`).join('')}</select>`;

App.vistas.ventas = {
  titulo: 'Ventas', p: 'mes', q: '', est: 'todas', desde: inicioMesIso(), hasta: isoLocal(Date.now()),
  render(v) {
    v.innerHTML = `<div class="toolbar">
        <div class="buscar grow">${ico('search')}<input id="vQ" type="search" placeholder="Buscar folio, cliente o producto" value="${esc(this.q)}"></div>
        <div style="width:190px">${selPeriodo('vP', this.p)}</div>
        <div id="vRango" class="${this.p === 'custom' ? '' : 'oculto'}" style="display:flex;gap:6px"><input type="date" id="vDesde" value="${this.desde}" aria-label="Desde"><input type="date" id="vHasta" value="${this.hasta}" aria-label="Hasta"></div>
        <div style="width:160px"><select id="vE" aria-label="Estado"><option value="todas">Todas</option><option value="completada">Completadas</option><option value="anulada">Anuladas</option></select></div>
        <div class="der"><button class="btn" id="vCsv">${ico('download')} CSV</button><a class="btn pri" href="#pos">${ico('plus')} Nueva venta</a></div></div>
      <div class="kpis" id="vKpis"></div><div class="tabla" id="vTabla"></div>`;
    $('#vE', v).value = this.est;
    $('#vQ', v).oninput = e => { this.q = e.target.value; this.pintar(); };
    $('#vP', v).onchange = e => { this.p = e.target.value; $('#vRango').classList.toggle('oculto', this.p !== 'custom'); this.pintar(); };
    $('#vDesde', v).onchange = e => { this.desde = e.target.value; this.pintar(); };
    $('#vHasta', v).onchange = e => { this.hasta = e.target.value; this.pintar(); };
    $('#vE', v).onchange = e => { this.est = e.target.value; this.pintar(); };
    $('#vCsv', v).onclick = () => this.csv();
    $('#vTabla', v).onclick = e => { const b = e.target.closest('button[data-a]'); if (!b) return; const venta = DB.get('ventas', +b.dataset.id); b.dataset.a === 'ver' ? this.detalle(venta) : this.anular(venta); };
    this.pintar();
  },
  lista() {
    const r = An.rango(this.p, this.desde, this.hasta), q = normalizar(this.q);
    return DB.data.ventas.filter(x => x.fecha >= r.a && x.fecha < r.b && (this.est === 'todas' || x.estado === this.est) &&
      (!q || normalizar(`${x.folio} ${DB.get('clientes', x.clienteId)?.nombre || ''} ${x.items.map(i => i.nombre).join(' ')}`).includes(q))).sort((a, b) => b.fecha - a.fecha);
  },
  pintar() {
    const l = this.lista(), ok = l.filter(x => x.estado !== 'anulada'), tot = ok.reduce((s, x) => s + x.total, 0);
    $('#vKpis').innerHTML = `<div class="kpi key"><div class="l">Total vendido</div><div class="v"><span>${money(tot)}</span></div></div><div class="kpi"><div class="l">Ventas</div><div class="v">${num(ok.length)}</div></div><div class="kpi"><div class="l">Ticket promedio</div><div class="v">${money(ok.length ? tot / ok.length : 0)}</div></div><div class="kpi"><div class="l">Anuladas</div><div class="v">${num(l.length - ok.length)}</div></div>`;
    const max = 300;
    $('#vTabla').innerHTML = l.length ? `<table><thead><tr><th>Folio</th><th>Fecha</th><th>Cliente</th><th>Productos</th><th>Pago</th><th class="n">Total</th><th>Estado</th><th></th></tr></thead><tbody>
      ${l.slice(0, max).map(x => `<tr><td><b>${esc(x.folio)}</b>${x.demo ? ' <span class="badge demo">demo</span>' : ''}</td><td>${esc(fFechaHora(x.fecha))}</td><td>${esc(nombreCliente(x.clienteId))}</td>
        <td><span title="${esc(x.items.map(i => i.cantidad + ' ' + i.nombre).join(', '))}">${esc(x.items.slice(0, 2).map(i => i.cantidad + ' ' + i.nombre).join(', '))}${x.items.length > 2 ? ` +${x.items.length - 2}` : ''}</span></td>
        <td>${esc(x.metodo)}</td><td class="n"><b>${money(x.total)}</b></td><td><span class="badge ${x.estado === 'anulada' ? 'bad' : 'ok'}">${x.estado === 'anulada' ? 'Anulada' : 'Completada'}</span></td>
        <td class="acc"><button class="icon-btn" data-a="ver" data-id="${x.id}" aria-label="Ver detalle" title="Ver detalle">${ico('eye')}</button> ${x.estado !== 'anulada' ? `<button class="icon-btn danger" data-a="anular" data-id="${x.id}" aria-label="Anular venta" title="Anular">${ico('ban')}</button>` : ''}</td></tr>`).join('')}
      </tbody></table>${l.length > max ? `<div class="vacio">Mostrando las ${max} más recientes de ${num(l.length)}. Usa los filtros para acotar.</div>` : ''}` : '<div class="vacio"><b>No hay ventas</b>No se encontraron ventas con estos filtros.</div>';
  },
  detalle(x) {
    const gan = x.items.reduce((s, i) => s + i.cantidad * (i.precio - i.costo), 0) - (x.descuento || 0);
    modal({
      titulo: `Venta ${x.folio}`, ancho: true,
      html: `<p class="mut" style="margin-top:0">${esc(fFechaHora(x.fecha))} · ${esc(x.metodo)} · ${esc(nombreCliente(x.clienteId))} · <span class="badge ${x.estado === 'anulada' ? 'bad' : 'ok'}">${x.estado === 'anulada' ? 'Anulada' : 'Completada'}</span></p>
        <div class="tabla"><table><thead><tr><th>Producto</th><th class="n">Cant.</th><th class="n">Precio</th><th class="n">Importe</th></tr></thead><tbody>
        ${x.items.map(i => `<tr><td>${esc(i.nombre)}</td><td class="n">${num(i.cantidad)}</td><td class="n">${money(i.precio)}</td><td class="n">${money(i.cantidad * i.precio)}</td></tr>`).join('')}</tbody>
        <tfoot>${x.descuento ? `<tr><td colspan="3">Descuento</td><td class="n">− ${money(x.descuento)}</td></tr>` : ''}<tr><td colspan="3">Total</td><td class="n">${money(x.total)}</td></tr></tfoot></table></div>
        <p class="mut peq">Ganancia estimada de esta venta: ${money(gan)}${x.anuladaEn ? ` · Anulada el ${esc(fFechaHora(x.anuladaEn))}: ${esc(x.motivo || '')}` : ''}</p>`,
      botones: [{ texto: 'Cerrar', fn: c => c() }]
    });
  },
  anular(x) {
    formulario({
      titulo: `Anular venta ${x.folio}`, textoOk: 'Anular venta',
      campos: [{ k: 'motivo', label: 'Motivo de la anulación', type: 'textarea', req: true, ph: 'Ej.: error al registrar, devolución del cliente…', ayuda: 'Los productos vuelven al inventario y la venta deja de contar en los reportes.' }],
      onGuardar: async d => {
        const actual = DB.get('ventas', x.id);
        if (!actual) return 'Esta venta ya no existe.';
        if (actual.estado === 'anulada') return 'Esta venta ya estaba anulada.';
        x = actual;
        const ahora = Date.now(), prods = [], movs = [];
        const stock = new Map();
        x.items.forEach(i => {
          const p = DB.get('productos', i.productoId); if (!p || p.unidad === 'servicio') return;
          const antes = stock.has(p.id) ? stock.get(p.id) : p.stock, despues = r3(antes + i.cantidad); stock.set(p.id, despues);
          movs.push({ id: DB.nuevoId('movimientos'), fecha: ahora, productoId: p.id, tipo: 'anulacion', cantidad: i.cantidad, antes, despues, nota: d.motivo, ref: x.folio });
        });
        stock.forEach((s, id) => prods.push({ ...DB.get('productos', id), stock: s }));
        await DB.commit({ put: { ventas: [{ ...x, estado: 'anulada', anuladaEn: ahora, motivo: d.motivo }], productos: prods, movimientos: movs } });
        toast(`Venta ${x.folio} anulada. Inventario repuesto.`); this.pintar();
      }
    });
  },
  csv() {
    const filas = [['Folio', 'Fecha', 'Cliente', 'Producto', 'Cantidad', 'Precio', 'Importe', 'Pago', 'Estado']];
    this.lista().forEach(x => x.items.forEach(i => filas.push([x.folio, fFechaHora(x.fecha), nombreCliente(x.clienteId), i.nombre, i.cantidad, i.precio, r2(i.cantidad * i.precio), x.metodo, x.estado])));
    descargar(`ventas_${isoLocal(Date.now())}.csv`, aCSV(filas), 'text/csv');
  }
};
