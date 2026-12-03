/* Panel principal */
'use strict';
App.vistas.panel = {
  titulo: 'Inicio',
  render(v) {
    const h = new Date().getHours(), saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
    const rH = An.rango('hoy'), rA = An.rango('ayer'), rM = An.rango('mes'), r30 = An.rango('30d');
    const topMes = An.porProducto(rM).length ? rM : r30;
    const acA = An.acumuladoMes(0), acP = An.acumuladoMes(-1), alDia = acP[Math.min(acA.length, acP.length) - 1] || 0, cMes = An.cambio(acA[acA.length - 1] || 0, alDia);
    const hoy = An.resumen(rH), ayer = An.resumen(rA), mes = An.resumen(rM), mAnt = An.resumen(An.anterior(rM));
    const prods = DB.data.productos.filter(p => p.activo !== false && p.unidad !== 'servicio');
    const recs = An.recomendaciones();
    const pedir = new Set(recs.filter(x => x.tipo === 'stock').map(x => x.pid));
    const alertas = prods.filter(p => p.stock <= (p.stockMin ?? 0) || pedir.has(p.id)).sort((a, b) => a.stock - b.stock);
    const cH = An.cambio(hoy.ingresos, ayer.ingresos);
    const top = recs[0];
    const iaMsg = top ? `<b>${esc(top.titulo)}.</b> ${esc(top.texto)}` : (hoy.tickets ? `Hoy llevas <b>${money(hoy.ingresos)}</b>. Todo se ve en orden.` : 'Aún no hay ventas hoy. Registra la primera desde <b>Vender</b>.');
    const delta = (a, b, txt) => { const c = An.cambio(a, b); return c === null ? `<div class="d">${txt}: sin datos</div>` : `<div class="d ${c >= 0 ? 'up' : 'down'}">${c >= 0 ? '▲' : '▼'} ${pct(Math.abs(c), 0)} ${txt}</div>`; };
    const diag = App.diagnosticoInstalar(), mostrarInstalar = !App.instalada() && !App.config.ocultarInstalar;

    v.innerHTML = `
      ${mostrarInstalar ? `<div class="banner-instalar"><span class="logo" style="width:44px;height:44px">${$('.logo').innerHTML}</span><div class="bd"><b>${App.instalable() ? 'Instala la app en este equipo' : 'Instalar la app'}</b><span class="mut">${App.instalable() ? 'Ábrela como app y úsala sin internet.' : esc(diag.txt)}</span></div>${App.instalable() ? '<button class="btn acc sm" id="pInst">Instalar</button>' : '<a class="btn sm" href="#config">Cómo hacerlo</a>'}<button class="icon-btn" id="pInstX" aria-label="Ocultar aviso">${ico('x')}</button></div>` : ''}
      <section class="hero">
        <div class="izq">
          <div class="fecha">${esc(new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }))}</div>
          <h2>${saludo}, ${esc(App.config.nombre)}</h2>
          <div class="lbl">Ventas de hoy</div>
          <div class="cifra">${money(hoy.ingresos)}</div>
          <div class="chips-h">
            <span class="ch">${plural(hoy.tickets, 'venta', 'ventas')}</span>
            ${cH === null ? '' : `<span class="ch ${cH >= 0 ? 'up' : 'down'}">${cH >= 0 ? '▲' : '▼'} ${pct(Math.abs(cH), 0)} vs. ayer</span>`}
            <span class="ch">Ganancia ${money(hoy.utilBruta)}</span>
          </div>
          <div class="spark" id="pSpark" aria-hidden="true"></div>
        </div>
        <div class="lado">
          <div class="ia-t"><span class="av-ia">IA</span>Tu asistente dice</div>
          <div class="ia-msg" id="pIaMsg">${iaMsg}</div>
          <div class="ia-acc">${Voz.boton('id="vozPanel"', 'Escuchar')}<a class="btn sm" href="#asistente">Preguntar a la IA</a></div>
        </div>
      </section>
      <div class="acciones-rap no-print">
        <a href="#pos"><span class="ic" style="background:#c8f23b;color:#0f1424">${ico('cart')}</span>Nueva venta</a>
        <a href="#gastos" data-accion="nuevo-gasto"><span class="ic" style="background:#ffe0e6;color:#c2185b">${ico('wallet')}</span>Registrar gasto</a>
        <a href="#productos" data-accion="nuevo-producto"><span class="ic" style="background:#dcf5ea;color:#0b7a50">${ico('box')}</span>Nuevo producto</a>
        <a href="#inventario" data-accion="entrada"><span class="ic" style="background:#e3e9ff;color:#2f5bff">${ico('in')}</span>Entrada de mercadería</a>
      </div>
      <div class="kpis">
        <div class="kpi key"><div class="l">${ico('receipt')} Ventas del mes</div><div class="v">${money(mes.ingresos)}</div>${delta(mes.ingresos, mAnt.ingresos, 'vs. mismos días del mes pasado')}</div>
        <div class="kpi"><div class="l">${ico('coin')} Ganancia neta del mes</div><div class="v ${mes.utilNeta < 0 ? 'down' : ''}">${money(mes.utilNeta)}</div><div class="d">Ventas − costo − gastos</div></div>
        <div class="kpi"><div class="l">${ico('users')} Ticket promedio</div><div class="v">${money(mes.ticketProm)}</div><div class="d">${plural(mes.tickets, 'venta', 'ventas')} este mes</div></div>
        <div class="kpi"><div class="l">${ico('alert')} Inventario</div><div class="v ${alertas.length ? 'down' : 'up'}">${alertas.length ? plural(alertas.length, 'alerta', 'alertas') : 'En orden'}</div><div class="d">bajo el mínimo o por pedir</div></div>
      </div>
      <div class="grid g-2-1">
        <div class="card"><div class="card-h"><div><h3>Ventas acumuladas del mes</h3><div class="peq mut">Del día 1 a hoy · línea punteada: mes pasado${cMes === null ? '' : ` · <b class="${cMes >= 0 ? 'up' : 'down'}">${cMes >= 0 ? '▲' : '▼'} ${pct(Math.abs(cMes), 0)}</b> vs. el mismo día`}</div></div><a class="btn sm" href="#reportes">Reportes</a></div><div id="gVentas"></div></div>
        <div class="card"><div class="card-h"><h3>Requiere atención</h3><a class="btn sm" href="#inventario">Inventario</a></div>
          ${alertas.length ? alertas.slice(0, 6).map(p => `<div class="alerta-li"><span class="nm"><span class="av" style="background:${colorDe(p.nombre)}">${esc(iniciales(p.nombre))}</span><span>${esc(p.nombre)}<span class="sub">Mínimo ${p.stockMin ?? 0}</span></span></span><span class="badge ${p.stock <= 0 ? 'bad' : p.stock <= (p.stockMin ?? 0) ? 'warn' : 'info'}">${p.stock <= 0 ? 'Agotado' : p.stock <= (p.stockMin ?? 0) ? 'Bajo · ' + num(p.stock) : 'Pedir · ' + num(p.stock)}</span></div>`).join('') : '<div class="vacio"><b>Todo en orden</b>Ningún producto necesita pedido.</div>'}
        </div>
      </div>
      <div class="grid g2" style="margin-top:16px">
        <div class="card"><div class="card-h"><h3>Más vendidos · ${topMes === rM ? 'este mes' : 'últimos 30 días'}</h3></div><div id="gTop"></div></div>
        <div class="card"><div class="card-h"><h3>Recomendaciones</h3><a class="btn sm" href="#asistente">Ver todas</a></div>
          <div id="recsPanel">${recs.length ? recs.slice(0, 3).map((x, i) => An.htmlRec(x, 'p' + i)).join('') : '<div class="vacio"><b>Sin avisos</b>Con los datos actuales todo se ve bien.</div>'}</div>
          <p class="peq mut" style="margin:8px 0 0">Orientativas: se basan solo en tus datos registrados. La decisión es tuya.</p></div>
      </div>`;

    const dias = An.porDia(r30);
    Graf.acumulado($('#gVentas', v), acA, acP);
    Graf.spark($('#pSpark', v), dias.slice(-14).map(d => d.v));
    Graf.barras($('#gTop', v), An.porProducto(topMes).sort((a, b) => b.unidades - a.unidades).slice(0, 6).map(x => ({ etq: x.nombre, v: x.unidades, txt: num(x.unidades) + ' u' })), { acento: 1 });
    $$('[data-accion]', v).forEach(a => a.addEventListener('click', () => { App.estado.accion = a.dataset.accion; }));
    $('#pInst', v)?.addEventListener('click', App.instalar);
    $('#pInstX', v)?.addEventListener('click', async () => { await App.guardarConfig({ ocultarInstalar: true }); App.refrescar(); });
    const b = $('#vozPanel', v);
    b.onclick = () => Voz.decir(`${saludo}. Hoy llevas ${money(hoy.ingresos)} en ${plural(hoy.tickets, 'venta', 'ventas')}. En el mes vas en ${money(mes.ingresos)}. ` + (recs.length ? recs.slice(0, 3).map(An.textoRec).join(' ') : 'Todo se ve en orden.'), b);
  }
};
