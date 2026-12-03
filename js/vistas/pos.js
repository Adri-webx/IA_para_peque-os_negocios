/* Punto de venta: registrar ventas (descuenta inventario en una sola transacción) */
'use strict';
App.vistas.pos = {
  titulo: 'Vender',
  carrito: [], cat: 'todas', buscar: '',
  /* Quita del carrito productos borrados o desactivados y ajusta cantidades a la existencia actual
     (por ejemplo, si se borró un producto, se restauró un respaldo o se vendió en otra pestaña) */
  limpiarCarrito() {
    let cambio = false;
    this.carrito = this.carrito.filter(it => {
      const p = DB.get('productos', it.productoId);
      if (!p || p.activo === false) { cambio = true; return false; }
      if (p.unidad !== 'servicio' && it.cantidad > p.stock) { it.cantidad = fraccionable(p) ? r3(Math.max(0, p.stock)) : Math.max(0, Math.floor(p.stock)); cambio = true; }
      return it.cantidad > 0;
    });
    if (cambio) toast('Se actualizó la venta en curso: algunos productos cambiaron o ya no tienen existencia.', 'warn');
  },
  render(v) {
    this.limpiarCarrito();
    const cats = DB.data.categorias;
    v.innerHTML = `<div class="pos">
      <div>
        <div class="pos-hoy" id="posHoy"></div>
        <div class="toolbar"><div class="buscar grow">${ico('search')}<input id="posBuscar" type="search" placeholder="Buscar producto o código" value="${esc(this.buscar)}" autocomplete="off" enterkeyhint="done"></div></div>
        <div class="chips desliza" id="posCats"><button type="button" class="chip ${this.cat === 'todas' ? 'on' : ''}" data-c="todas">${ico('trend')} Más vendidos</button><button type="button" class="chip ${this.cat === 'az' ? 'on' : ''}" data-c="az">A–Z</button>${cats.map(c => `<button type="button" class="chip ${String(this.cat) === String(c.id) ? 'on' : ''}" data-c="${c.id}">${esc(c.nombre)}</button>`).join('')}</div>
        <div class="prods" id="posProds"></div>
      </div>
      <div class="card carrito" id="posHoja" aria-label="Venta actual">
        <div class="cab"><h3>Venta actual</h3><div style="display:flex;gap:6px"><button type="button" class="btn sm" id="posVaciar">Vaciar</button><button type="button" class="icon-btn cerrar-hoja" id="posCerrar" aria-label="Cerrar">${ico('x')}</button></div></div>
        <div class="cuerpo" id="posItems"></div>
        <div class="pie">
        <div class="totales" id="posTot"></div>
        <div class="campos2">
          <div><label for="posDesc">Descuento (${esc(App.config.moneda)})</label><input id="posDesc" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00"></div>
          <div><label for="posMetodo">Forma de pago</label><select id="posMetodo"><option>Efectivo</option><option>Tarjeta</option><option>Transferencia</option></select></div>
          <div><label for="posCliente">Cliente (opcional)</label><select id="posCliente"><option value="">Consumidor final</option>${DB.data.clientes.slice().sort((a, b) => a.nombre.localeCompare(b.nombre)).map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join('')}</select></div>
          <div id="posRecWrap"><label for="posRecibido">Efectivo recibido</label><input id="posRecibido" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00"></div>
        </div>
        <div class="billetes" id="posBilletes" aria-label="Efectivo rápido"></div>
        <button type="button" class="btn acc lg" id="posCobrar" style="width:100%;margin-top:12px">Cobrar <span class="atajo">F9</span></button>
      </div></div></div>
      <button type="button" class="btn pri lg pos-barra oculto" id="posIr"><span><span class="n" id="posIrN"></span>Ver venta</span><span id="posIrTot"></span></button>`;
    $('#posIr', v).onclick = () => this.hoja(true);
    $('#posCerrar', v).onclick = () => this.hoja(false);
    if (!App._veloPos) { App._veloPos = () => this.hoja(false); $('#velo').addEventListener('click', App._veloPos); }
    this.pintarHoy(); this.pintarProductos(); this.pintarCarrito();
    $('#posBuscar', v).addEventListener('input', e => { this.buscar = e.target.value; this.pintarProductos(); });
    $('#posBuscar', v).addEventListener('keydown', e => {
      if (e.key !== 'Enter') return; e.preventDefault();
      if (!normalizar(this.buscar)) return;
      const l = this.filtrados(); const exacto = l.find(p => normalizar(p.sku) === normalizar(this.buscar));
      const p = exacto || (l.length === 1 ? l[0] : null);
      if (p) { this.agregar(p.id); this.buscar = ''; e.target.value = ''; this.pintarProductos(); }
    });
    $('#posCats', v).addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; this.cat = b.dataset.c; $$('#posCats .chip').forEach(x => x.classList.toggle('on', x === b)); this.pintarProductos(); });
    $('#posProds', v).addEventListener('click', e => {
      const m = e.target.closest('[data-menos-p]'); if (m) { this.quitarUno(+m.dataset.menosP); return; }
      const b = e.target.closest('[data-p]'); if (b) this.agregar(+b.dataset.p);
    });
    $('#posBilletes', v).addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; $('#posRecibido').value = b.dataset.v; this.pintarTotales(); });
    if (!App._atajosPos) {
      App._atajosPos = true;
      document.addEventListener('keydown', e => {
        if (location.hash !== '#pos' || $('.modal-fondo')) return;
        if (e.key === 'F2' || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) { e.preventDefault(); $('#posBuscar')?.focus(); }
        if (e.key === 'F9' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); App.vistas.pos.cobrar(); }
      });
    }
    $('#posVaciar', v).onclick = () => { this.carrito = []; this.pintarCarrito(); };
    ['posDesc', 'posRecibido'].forEach(id => $('#' + id, v).addEventListener('input', () => this.pintarTotales()));
    $('#posMetodo', v).addEventListener('change', () => { $('#posRecWrap').classList.toggle('oculto', $('#posMetodo').value !== 'Efectivo'); this.pintarTotales(); });
    $('#posCobrar', v).onclick = () => this.cobrar();
    setTimeout(() => { if (matchMedia('(min-width: 1000px)').matches) $('#posBuscar')?.focus(); }, 50);
  },
  popularidad() {
    // unidades vendidas en los últimos 30 días: los más vendidos aparecen primero
    if (this._pop && this._popT === DB.data.ventas.length) return this._pop;
    const m = new Map(); An.porProducto(An.rango('30d')).forEach(x => m.set(x.productoId, x.unidades));
    this._pop = m; this._popT = DB.data.ventas.length; return m;
  },
  filtrados() {
    const q = normalizar(this.buscar), pop = this.popularidad();
    const porCat = this.cat !== 'todas' && this.cat !== 'az';
    return DB.data.productos.filter(p => p.activo !== false && (!porCat || String(p.categoriaId) === String(this.cat)) && (!q || normalizar(p.nombre + ' ' + (p.sku || '')).includes(q)))
      .sort((a, b) => this.cat === 'az' ? a.nombre.localeCompare(b.nombre) : (pop.get(b.id) || 0) - (pop.get(a.id) || 0) || a.nombre.localeCompare(b.nombre));
  },
  pintarProductos() {
    const l = this.filtrados(), c = $('#posProds');
    if (!c) return;
    c.innerHTML = l.length ? l.map(p => {
      const serv = p.unidad === 'servicio', ag = !serv && p.stock <= 0, est = An.estadoStock(p);
      const enC = this.carrito.find(i => i.productoId === p.id);
      return `<div class="prod ${ag ? 'agot' : ''} ${enC ? 'en' : ''}"><button type="button" class="prod-add" data-p="${p.id}" ${ag ? 'disabled' : ''} aria-label="Agregar ${esc(p.nombre)}${enC ? ', van ' + numCant(enC.cantidad, p) : ''}">
        <span class="av" style="background:${colorDe(p.nombre)}">${esc(iniciales(p.nombre))}</span>
        ${enC ? `<span class="cnt">${numCant(enC.cantidad, p)}</span>` : !serv && est.k !== 'ok' ? `<span class="bd badge ${est.cls}">${est.txt}</span>` : ''}
        <b>${esc(p.nombre)}</b><span class="pr">${money(p.precio)}</span><span class="st">${serv ? 'Servicio' : 'Disponible: ' + numCant(r3(p.stock - (enC ? enC.cantidad : 0)), p)}</span></button>
        ${enC ? `<button type="button" class="prod-menos" data-menos-p="${p.id}" aria-label="Quitar uno de ${esc(p.nombre)}">${ico('minus')}</button>` : ''}</div>`;
    }).join('') : `<div class="vacio" style="grid-column:1/-1"><b>Sin productos</b>${DB.data.productos.length ? 'Ningún producto coincide con la búsqueda.' : 'Agrega productos en el apartado Productos.'}</div>`;
  },
  agregar(id) {
    const p = DB.get('productos', id); if (!p) return;
    if (p.activo === false) return toast(`${p.nombre} está desactivado.`, 'bad');
    const it = this.carrito.find(i => i.productoId === id), q = r3((it ? it.cantidad : 0) + 1);
    if (p.unidad !== 'servicio' && q > p.stock) return toast(`Solo hay ${numCant(p.stock, p)} de ${p.nombre}.`, 'bad');
    if (it) it.cantidad = q; else this.carrito.push({ productoId: id, cantidad: 1 });
    App.vibrar(12);
    this.pintarCarrito();
  },
  quitarUno(id) {
    const i = this.carrito.findIndex(x => x.productoId === id); if (i < 0) return;
    this.carrito[i].cantidad = r3(this.carrito[i].cantidad - 1); if (this.carrito[i].cantidad <= 0) this.carrito.splice(i, 1);
    App.vibrar(8); this.pintarCarrito();
  },
  pintarHoy() {
    const h = An.resumen(An.rango('hoy')), c = $('#posHoy'); if (!c) return;
    c.innerHTML = `<span>${ico('receipt')} Hoy: <b>${money(h.ingresos)}</b> en ${plural(h.tickets, 'venta', 'ventas')}</span><span class="mut peq atajos">F2 buscar · F9 cobrar</span>`;
  },
  hoja(abrir) {
    const h = $('#posHoja'); if (!h) return;
    const movil = matchMedia('(max-width: 1000px)').matches;
    h.classList.toggle('abierta', abrir && movil);
    $('#velo').classList.toggle('on', abrir && movil);
  },
  pintarCarrito() {
    const c = $('#posItems'); if (!c) return;
    this.carrito = this.carrito.filter(it => DB.get('productos', it.productoId) && it.cantidad > 0);
    c.innerHTML = this.carrito.length ? this.carrito.map((it, i) => {
      const p = DB.get('productos', it.productoId), fr = fraccionable(p);
      return `<div class="ci"><div><div class="nm">${esc(p.nombre)}</div><div class="pu">${money(p.precio)} ${fr ? 'por ' + esc(p.unidad) : 'c/u'}</div></div><div class="tot">${money(p.precio * it.cantidad)}</div>
        <div class="qty"><button type="button" class="icon-btn" data-menos="${i}" aria-label="Quitar uno">${ico('minus')}</button><input type="number" min="${fr ? '0.001' : '1'}" step="${fr ? '0.001' : '1'}" value="${it.cantidad}" data-q="${i}" inputmode="${fr ? 'decimal' : 'numeric'}" aria-label="Cantidad de ${esc(p.nombre)}"><button type="button" class="icon-btn" data-mas="${i}" aria-label="Agregar uno">${ico('plus')}</button></div>
        <div class="der"><button type="button" class="icon-btn danger" data-quitar="${i}" aria-label="Quitar ${esc(p.nombre)}">${ico('trash')}</button></div></div>`;
    }).join('') : '<div class="vacio"><b>Carrito vacío</b>Toca un producto para agregarlo.</div>';
    c.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const i = +(b.dataset.menos ?? b.dataset.mas ?? b.dataset.quitar); const it = this.carrito[i]; if (!it) return;
      if (b.dataset.quitar !== undefined) this.carrito.splice(i, 1);
      else if (b.dataset.menos !== undefined) { it.cantidad = r3(it.cantidad - 1); if (it.cantidad <= 0) this.carrito.splice(i, 1); }
      else { const p = DB.get('productos', it.productoId); if (!p) return; if (p.unidad !== 'servicio' && r3(it.cantidad + 1) > p.stock) return toast(`Solo hay ${numCant(p.stock, p)} de ${p.nombre}.`, 'bad'); it.cantidad = r3(it.cantidad + 1); }
      this.pintarCarrito();
    };
    c.onchange = e => {
      const inp = e.target.closest('[data-q]'); if (!inp) return;
      const i = +inp.dataset.q, it = this.carrito[i], p = it && DB.get('productos', it.productoId);
      if (!p) { this.pintarCarrito(); return; }
      let q = leerCantidad(inp.value, p);
      if (q === null) q = it.cantidad; // valor no válido: se conserva la cantidad anterior
      if (p.unidad !== 'servicio' && q > p.stock) { toast(`Solo hay ${numCant(p.stock, p)} de ${p.nombre}.`, 'bad'); q = fraccionable(p) ? r3(p.stock) : Math.floor(p.stock); }
      if (q > 0) it.cantidad = q; else this.carrito.splice(i, 1);
      this.pintarCarrito();
    };
    this.pintarTotales(); this.pintarProductos();
  },
  calcular() {
    const sub = r2(this.carrito.reduce((s, it) => s + (DB.get('productos', it.productoId)?.precio || 0) * it.cantidad, 0));
    const leer = id => { const n = Number($(id)?.value || 0); return isFinite(n) && n > 0 ? Math.min(n, 1e8) : 0; };
    const desc = Math.min(sub, leer('#posDesc'));
    return { sub, desc: r2(desc), total: r2(sub - desc), recibido: r2(leer('#posRecibido')) };
  },
  pintarTotales() {
    const t = this.calcular(), ef = $('#posMetodo')?.value === 'Efectivo';
    const uni = this.carrito.reduce((s, i) => s + (fraccionable(DB.get('productos', i.productoId)) ? 1 : i.cantidad), 0);
    $('#posTot').innerHTML = `<div class="f"><span class="mut">Subtotal (${plural(uni, 'artículo', 'artículos')})</span><span>${money(t.sub)}</span></div>
      ${t.desc ? `<div class="f"><span class="mut">Descuento</span><span>− ${money(t.desc)}</span></div>` : ''}
      <div class="f gran"><span>Total</span><span>${money(t.total)}</span></div>
      ${ef && t.recibido ? `<div class="f"><span class="mut">Cambio</span><b class="${t.recibido < t.total ? 'down' : ''}">${t.recibido < t.total ? 'Falta ' + money(t.total - t.recibido) : money(t.recibido - t.total)}</b></div>` : ''}`;
    $('#posCobrar').disabled = !this.carrito.length;
    const bl = $('#posBilletes');
    if (bl) {
      const op = [t.total, ...[10, 20, 50, 100, 200, 500].map(b => Math.ceil(t.total / b) * b)].filter((x, i, a) => x > 0 && a.indexOf(x) === i).slice(0, 5);
      bl.classList.toggle('oculto', !ef || !t.total);
      bl.innerHTML = op.map((x, i) => `<button type="button" class="chip ${t.recibido === x ? 'on' : ''}" data-v="${x}">${i === 0 ? 'Exacto' : money(x)}</button>`).join('');
    }
    const ir = $('#posIr');
    if (ir) { ir.classList.toggle('oculto', !uni); $('#posIrN').textContent = uni; $('#posIrTot').textContent = money(t.total); $('#vista').classList.toggle('con-barra', !!uni); }
    if (!uni) this.hoja(false);
  },
  /* Evita cobrar dos veces la misma venta (doble clic, F9 repetido, Ctrl+Enter) */
  async cobrar() {
    if (this._cobrando || !this.carrito.length || !$('#posCobrar')) return;
    this._cobrando = true; $('#posCobrar').disabled = true;
    try { await this._cobrar(); }
    finally { this._cobrando = false; if ($('#posCobrar')) $('#posCobrar').disabled = !this.carrito.length; }
  },
  async _cobrar() {
    const t = this.calcular(), metodo = $('#posMetodo').value, cid = $('#posCliente').value ? +$('#posCliente').value : null;
    if (metodo === 'Efectivo' && t.recibido && t.recibido < t.total) return toast('El efectivo recibido no alcanza para el total.', 'bad');
    // 1) Validar existencias con los datos más recientes (por si se vendió en otra pestaña)
    try { await DB.cargarTablas(['productos']); } catch (e) {}
    for (const it of this.carrito) {
      const p = DB.get('productos', it.productoId);
      if (!p || p.activo === false) { this.limpiarCarrito(); this.pintarCarrito(); return toast('Un producto del carrito ya no está disponible. Revisa la venta.', 'bad'); }
      if (p.unidad !== 'servicio' && it.cantidad > p.stock) return toast(`No hay suficiente ${p.nombre}: quedan ${numCant(p.stock, p)}.`, 'bad');
    }
    // 2) Preparar venta, productos actualizados y movimientos
    const ahora = Date.now(), id = DB.nuevoId('ventas');
    const nFolio = DB.data.ventas.reduce((m, v) => Math.max(m, +String(v.folio || '').replace(/\D/g, '') || 0), 0) + 1;
    const folio = 'V-' + String(nFolio).padStart(6, '0');
    const items = this.carrito.map(it => { const p = DB.get('productos', it.productoId); return { productoId: p.id, nombre: p.nombre, cantidad: it.cantidad, precio: p.precio, costo: p.costo }; });
    const venta = { id, folio, fecha: ahora, items, subtotal: t.sub, descuento: t.desc, total: t.total, metodo, clienteId: cid, recibido: metodo === 'Efectivo' ? t.recibido || t.total : null, estado: 'completada' };
    const prods = [], movs = [], cambios = [];
    items.forEach(it => {
      const p = DB.get('productos', it.productoId);
      if (p.unidad === 'servicio') return;
      const np = { ...p, stock: r3(p.stock - it.cantidad) }; prods.push(np);
      movs.push({ id: DB.nuevoId('movimientos'), fecha: ahora, productoId: p.id, tipo: 'venta', cantidad: -it.cantidad, antes: p.stock, despues: np.stock, nota: '', ref: folio });
      cambios.push({ nombre: p.nombre, antes: p.stock, despues: np.stock, id: p.id });
    });
    // 3) Guardar TODO en una sola transacción
    try { await DB.commit({ put: { ventas: [venta], productos: prods, movimientos: movs } }); }
    catch (e) { console.error(e); return toast('No se pudo registrar la venta. No se descontó nada del inventario.', 'bad'); }
    this.carrito = []; $('#posDesc').value = ''; $('#posRecibido').value = ''; $('#posMetodo').value = 'Efectivo'; $('#posRecWrap').classList.remove('oculto'); $('#posCliente').value = '';
    this._pop = null; this.pintarHoy();
    this.hoja(false); App.vibrar([20, 40, 20]);
    this.pintarProductos(); this.pintarCarrito();
    this.recibo(venta, cambios);
  },
  recibo(v, cambios) {
    const ganancia = v.items.reduce((s, i) => s + i.cantidad * (i.precio - i.costo), 0) - v.descuento;
    const hoy = An.resumen(An.rango('hoy'));
    const recs = An.recomendaciones().filter(r => cambios.some(c => c.id === r.pid));
    const det = v.items.map(i => `${numCant(i.cantidad, DB.get('productos', i.productoId))} ${i.nombre}`).join(', ');
    const msg = `¡Listo! Vendiste ${det} por ${money(v.total)} y ganaste ${money(ganancia)}. ${cambios.map(c => `De ${c.nombre} te ${c.despues === 1 ? 'queda' : 'quedan'} ${numCant(c.despues, DB.get('productos', c.id))}.`).join(' ')} Hoy llevas ${money(hoy.ingresos)} en ${plural(hoy.tickets, 'venta', 'ventas')}.`;
    const m = modal({
      titulo: `Venta ${v.folio} registrada`, ancho: true,
      html: `<div class="exito">${ico('check')}</div>${v.metodo === 'Efectivo' && v.recibido > v.total ? `<div class="cambio-grande"><span>Cambio a entregar</span><b>${money(v.recibido - v.total)}</b></div>` : ''}<div class="burbuja" id="burbujaVenta"><div class="av-ia">IA</div><div class="bd">${esc(msg)}</div>${Voz.boton('data-voz="#burbujaVenta"')}</div>
        <div class="grid g2">
          <div class="recibo"><b>${esc(App.config.nombre)}</b><div class="mut peq">${esc(fFechaHora(v.fecha))} · ${esc(v.metodo)}${v.clienteId ? ' · ' + esc(DB.get('clientes', v.clienteId)?.nombre || '') : ''}</div><hr style="border:0;border-top:1px dashed var(--line)">
            ${v.items.map(i => `<div class="f"><span>${i.cantidad} × ${esc(i.nombre)}</span><span>${money(i.cantidad * i.precio)}</span></div>`).join('')}
            ${v.descuento ? `<div class="f mut"><span>Descuento</span><span>− ${money(v.descuento)}</span></div>` : ''}
            <div class="f" style="font-weight:800;font-size:18px;margin-top:6px"><span>Total</span><span>${money(v.total)}</span></div>
            ${v.metodo === 'Efectivo' && v.recibido > v.total ? `<div class="f"><span>Recibido</span><span>${money(v.recibido)}</span></div><div class="f"><b>Cambio</b><b>${money(v.recibido - v.total)}</b></div>` : ''}</div>
          <div><h3 style="margin:0 0 8px;font-size:15px">Inventario actualizado</h3><div class="tabla"><table><thead><tr><th>Producto</th><th class="n">Antes</th><th class="n">Ahora</th></tr></thead><tbody>${cambios.map(c => `<tr><td>${esc(c.nombre)}</td><td class="n">${numCant(c.antes, DB.get('productos', c.id))}</td><td class="n"><b>${numCant(c.despues, DB.get('productos', c.id))}</b></td></tr>`).join('') || '<tr><td colspan="3" class="mut">Servicios: no manejan inventario.</td></tr>'}</tbody></table></div></div>
        </div>
        ${recs.length ? `<h3 style="margin:16px 0 8px;font-size:15px">Recomendación basada en tus datos</h3>${recs.map((x, i) => An.htmlRec(x, 'm' + i)).join('')}<p class="peq mut" style="margin:0">Orientativo: se basa solo en tus datos registrados. La decisión es tuya.</p>` : ''}`,
      botones: [
        { texto: 'Ver reporte de hoy', fn: c => { c(); App.estado.reporte = { p: 'hoy' }; location.hash = '#reportes'; } },
        { texto: 'Nueva venta', clase: 'pri', fn: c => { c(); Voz.parar(); $('#posBuscar')?.focus(); } }
      ],
      alCerrar: () => Voz.parar()
    });
    setTimeout(() => $('.modal-f .btn.pri', m.el)?.focus(), 80); // Enter = nueva venta
  }
};
