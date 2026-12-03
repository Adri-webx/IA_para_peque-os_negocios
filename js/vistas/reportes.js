/* Reportes: ventas por periodo y producto, gráficas, estado de resultados */
'use strict';
App.vistas.reportes = {
  titulo: 'Reportes', p: 'mes', desde: inicioMesIso(), hasta: isoLocal(Date.now()), orden: 'ingresos',
  render(v) {
    if (App.estado.reporte) { this.p = App.estado.reporte.p; App.estado.reporte = null; }
    v.innerHTML = `<div class="toolbar"><div style="width:200px">${selPeriodo('rP', this.p)}</div>
      <div id="rRango" class="${this.p === 'custom' ? '' : 'oculto'}" style="display:flex;gap:6px"><input type="date" id="rDesde" value="${this.desde}" aria-label="Desde"><input type="date" id="rHasta" value="${this.hasta}" aria-label="Hasta"></div>
      <span class="mut peq" id="rEtq"></span>
      <div class="der"><button class="btn" id="rCsv">${ico('download')} CSV por producto</button><button class="btn" id="rPrint">${ico('print')} Imprimir</button></div></div>
      <div id="rCont"></div>`;
    $('#rP').onchange = e => { this.p = e.target.value; $('#rRango').classList.toggle('oculto', this.p !== 'custom'); this.pintar(); };
    $('#rDesde').onchange = e => { this.desde = e.target.value; this.pintar(); };
    $('#rHasta').onchange = e => { this.hasta = e.target.value; this.pintar(); };
    $('#rPrint').onclick = imprimir;
    $('#rCsv').onclick = () => { const r = this.r(); descargar(`ventas_por_producto_${isoLocal(r.a)}_${isoLocal(r.b - 1)}.csv`, aCSV([['Producto', 'Categoría', 'Unidades', 'Ventas', 'Costo', 'Ganancia', 'Margen %', 'Clase ABC'], ...An.porProducto(r).map(x => [x.nombre, DB.get('categorias', x.categoriaId)?.nombre || '', x.unidades, r2(x.ingresos), r2(x.costo), r2(x.ganancia), r2(x.margen * 100), x.abc])]), 'text/csv'); };
    this.pintar();
  },
  r() { return An.rango(this.p, this.desde, this.hasta); },
  pintar() {
    Graf.limpiar();
    const r = this.r(), ant = An.anterior(r), a = An.resumen(r), b = An.resumen(ant);
    $('#rEtq').textContent = `${fFecha(r.a)} – ${fFecha(r.b - 1)} · comparado con ${r.dias === 1 && !r.tipo ? 'el día anterior' : ant.etq} (${fFecha(ant.a)} – ${fFecha(ant.b - 1)})`;
    const k = (l, val, act, ant, fmt = money, key = false, inv = false) => {
      const c = An.cambio(act, ant), bueno = c !== null && (inv ? c <= 0 : c >= 0);
      return `<div class="kpi ${key ? 'key' : ''}"><div class="l">${l}</div><div class="v">${key ? `<span>${val}</span>` : val}</div><div class="d ${c === null ? '' : bueno ? 'up' : 'down'}">${c === null ? 'Sin periodo anterior' : `${c >= 0 ? '▲' : '▼'} ${pct(Math.abs(c), 0)} vs. anterior (${fmt(ant)})`}</div></div>`;
    };
    const pp = An.porProducto(r), sinMov = DB.data.productos.filter(p => p.activo !== false && p.unidad !== 'servicio' && !pp.some(x => x.productoId === p.id));
    $('#rCont').innerHTML = `<div class="kpis">
        ${k('Ventas', money(a.ingresos), a.ingresos, b.ingresos, money, true)}
        ${k('Ganancia bruta', money(a.utilBruta), a.utilBruta, b.utilBruta)}
        ${k('Gastos', money(a.gastos), a.gastos, b.gastos, money, false, true)}
        ${k('Ganancia neta', money(a.utilNeta), a.utilNeta, b.utilNeta)}
        ${k('Número de ventas', num(a.tickets), a.tickets, b.tickets, num)}
        ${k('Ticket promedio', money(a.ticketProm), a.ticketProm, b.ticketProm)}
        <div class="kpi"><div class="l">Margen bruto</div><div class="v">${pct(a.margen)}</div><div class="d">${num(a.unidades)} unidades vendidas</div></div></div>
      <div class="grid g-2-1">
        <div class="card"><h3>${r.dias === 1 ? 'Ventas por hora' : 'Ventas por día'}</h3><div id="rLinea"></div></div>
        <div class="card"><h3>Estado de resultados</h3><div class="tabla"><table><tbody>
          <tr><td>Ventas</td><td class="n">${money(a.ingresos)}</td></tr>
          <tr><td>(−) Costo de lo vendido</td><td class="n">${money(a.costo)}</td></tr>
          <tr><td><b>Ganancia bruta</b></td><td class="n"><b>${money(a.utilBruta)}</b></td></tr>
          ${An.gastosPorCategoria(r).map(g => `<tr><td class="mut">(−) ${esc(g.etq)}</td><td class="n mut">${money(g.v)}</td></tr>`).join('')}
          <tr><td>(−) Total gastos</td><td class="n">${money(a.gastos)}</td></tr></tbody>
          <tfoot><tr><td>Ganancia neta</td><td class="n ${a.utilNeta < 0 ? 'down' : ''}">${money(a.utilNeta)}</td></tr></tfoot></table></div>
          ${a.descuentos ? `<p class="peq mut">Incluye ${money(a.descuentos)} de descuentos otorgados.</p>` : ''}</div>
      </div>
      <div class="grid g2" style="margin-top:16px">
        <div class="card"><h3>Productos de mayor movimiento (unidades)</h3><div id="rTop"></div></div>
        <div class="card"><h3>Ventas por categoría</h3><div id="rCat"></div></div>
        <div class="card"><h3>Venta promedio por día de la semana</h3><div id="rDow"></div></div>
        <div class="card"><h3>Gastos por categoría</h3><div id="rGas"></div></div>
        <div class="card"><h3>Formas de pago</h3><div id="rMet"></div></div>
        <div class="card"><h3>Sin ventas en el periodo</h3>${sinMov.length ? sinMov.map(p => `<div class="alerta-li"><span>${esc(p.nombre)}</span><span class="mut peq">${num(p.stock)} en bodega · ${money(p.stock * p.costo)}</span></div>`).join('') : '<div class="vacio">Todos los productos tuvieron ventas.</div>'}</div>
      </div>
      <div class="card" style="margin-top:16px"><div class="card-h"><h3>Ventas por producto</h3><select id="rOrden" style="width:200px" aria-label="Ordenar"><option value="ingresos">Ordenar por ventas</option><option value="unidades">Ordenar por unidades</option><option value="ganancia">Ordenar por ganancia</option><option value="margen">Ordenar por margen</option></select></div>
        <div class="tabla" id="rProd"></div><p class="peq mut">Clase ABC: A = productos que juntos hacen el 80 % de tus ventas (los más importantes), B = siguiente 15 %, C = último 5 %.</p></div>`;
    if (r.dias === 1) { const h = An.porHora(r).filter((x, i) => i >= 6 && i <= 21); Graf.columnas($('#rLinea'), h.map(x => ({ etq: x.h + 'h', v: x.v }))); }
    else Graf.linea($('#rLinea'), An.porDia(r).map(d => ({ etq: fCorta(d.t), titulo: fFecha(d.t), v: d.v })));
    Graf.barras($('#rTop'), [...pp].sort((x, y) => y.unidades - x.unidades).slice(0, 10).map(x => ({ etq: x.nombre, v: x.unidades, txt: `${num(x.unidades)} u · ${money(x.ingresos)}` })), { acento: 3 });
    Graf.barras($('#rCat'), An.porCategoria(r).map(c => ({ etq: c.etq, v: c.ingresos })), { acento: 1 });
    Graf.columnas($('#rDow'), An.porDiaSemana(r).map(d => ({ etq: DIAS_SEM[d.d].slice(0, 3), v: d.prom })));
    Graf.barras($('#rGas'), An.gastosPorCategoria(r), { acento: 1 });
    Graf.barras($('#rMet'), An.porMetodo(r));
    $('#rOrden').value = this.orden;
    $('#rOrden').onchange = e => { this.orden = e.target.value; this.tablaProd(pp); };
    this.tablaProd(pp);
  },
  tablaProd(pp) {
    const l = [...pp].sort((a, b) => b[this.orden] - a[this.orden]), t = l.reduce((s, x) => s + x.ingresos, 0);
    $('#rProd').innerHTML = l.length ? `<table><thead><tr><th>Producto</th><th>ABC</th><th class="n">Unidades</th><th class="n">Ventas</th><th class="n">% del total</th><th class="n">Ganancia</th><th class="n">Margen</th></tr></thead><tbody>
      ${l.map(x => `<tr><td><b>${esc(x.nombre)}</b><span class="sub">${esc(DB.get('categorias', x.categoriaId)?.nombre || '')}</span></td><td><span class="badge ${x.abc === 'A' ? 'ok' : x.abc === 'B' ? 'info' : ''}">${x.abc}</span></td><td class="n">${num(x.unidades)}</td><td class="n">${money(x.ingresos)}</td><td class="n">${pct(t ? x.ingresos / t : 0)}</td><td class="n">${money(x.ganancia)}</td><td class="n ${x.margen < 0.15 ? 'down' : ''}">${pct(x.margen)}</td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="2">Total</td><td class="n">${num(l.reduce((s, x) => s + x.unidades, 0))}</td><td class="n">${money(t)}</td><td class="n">100 %</td><td class="n">${money(l.reduce((s, x) => s + x.ganancia, 0))}</td><td></td></tr></tfoot></table>` : '<div class="vacio"><b>Sin ventas</b>No hay ventas en este periodo.</div>';
  }
};
