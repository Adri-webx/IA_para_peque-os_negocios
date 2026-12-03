/* Inventario: existencias, entradas de mercadería, ajustes y movimientos */
'use strict';
const TIPOS_MOV = { venta: ['Venta', 'info'], entrada: ['Entrada', 'ok'], ajuste: ['Ajuste', 'warn'], merma: ['Merma', 'bad'], anulacion: ['Anulación', 'info'] };

App.vistas.inventario = {
  titulo: 'Inventario', tab: 'exist', q: '', filtro: 'todos', mp: '', mt: '',
  render(v) {
    const ps = DB.data.productos.filter(p => p.activo !== false && p.unidad !== 'servicio');
    const valCosto = ps.reduce((s, p) => s + Math.max(0, p.stock) * p.costo, 0), valPrecio = ps.reduce((s, p) => s + Math.max(0, p.stock) * p.precio, 0);
    const bajos = ps.filter(p => p.stock > 0 && p.stock <= (p.stockMin ?? 0)).length, agot = ps.filter(p => p.stock <= 0).length;
    v.innerHTML = `<div class="kpis">
        <div class="kpi"><div class="l">Productos con inventario</div><div class="v">${num(ps.length)}</div><div class="d">${num(ps.reduce((s, p) => s + Math.max(0, p.stock), 0))} unidades</div></div>
        <div class="kpi key"><div class="l">Valor al costo</div><div class="v"><span>${money(valCosto)}</span></div><div class="d">Dinero invertido en mercadería</div></div>
        <div class="kpi"><div class="l">Valor a precio de venta</div><div class="v">${money(valPrecio)}</div><div class="d">Ganancia potencial ${money(valPrecio - valCosto)}</div></div>
        <div class="kpi"><div class="l">Bajo el mínimo</div><div class="v ${bajos ? 'down' : ''}">${num(bajos)}</div></div>
        <div class="kpi"><div class="l">Agotados</div><div class="v ${agot ? 'down' : ''}">${num(agot)}</div></div></div>
      <div class="tabs"><button type="button" data-t="exist" class="${this.tab === 'exist' ? 'on' : ''}">Existencias</button><button type="button" data-t="mov" class="${this.tab === 'mov' ? 'on' : ''}">Movimientos</button></div>
      <div id="invCont"></div>`;
    $('.tabs', v).onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; this.tab = b.dataset.t; this.render(v); };
    this.tab === 'exist' ? this.existencias() : this.movimientos();
    if (App.estado.accion === 'entrada') { App.estado.accion = null; this.entrada(); }
  },
  existencias() {
    const c = $('#invCont');
    c.innerHTML = `<div class="toolbar"><div class="buscar grow">${ico('search')}<input id="iQ" type="search" placeholder="Buscar producto" value="${esc(this.q)}"></div>
      <div style="width:190px"><select id="iF" aria-label="Filtro"><option value="todos">Todos</option><option value="bajo">Bajo el mínimo</option><option value="agotado">Agotados</option><option value="ok">Normales</option></select></div>
      <div class="der"><button class="btn" id="iAj">${ico('adjust')} Ajuste</button><button class="btn pri" id="iEnt">${ico('in')} Entrada de mercadería</button></div></div><div class="tabla" id="iTabla"></div>`;
    $('#iF').value = this.filtro;
    $('#iQ').oninput = e => { this.q = e.target.value; this.tablaEx(); };
    $('#iF').onchange = e => { this.filtro = e.target.value; this.tablaEx(); };
    $('#iEnt').onclick = () => this.entrada(); $('#iAj').onclick = () => this.ajuste();
    $('#iTabla').onclick = e => { const b = e.target.closest('button[data-a]'); if (!b) return; const p = DB.get('productos', +b.dataset.id); b.dataset.a === 'ent' ? this.entrada(p) : b.dataset.a === 'aj' ? this.ajuste(p) : (this.tab = 'mov', this.mp = String(p.id), this.render($('#vista'))); };
    this.tablaEx();
  },
  tablaEx() {
    const q = normalizar(this.q);
    const l = DB.data.productos.filter(p => p.activo !== false && p.unidad !== 'servicio' && (!q || normalizar(p.nombre + ' ' + (p.sku || '')).includes(q)))
      .filter(p => { const k = An.estadoStock(p).k; return this.filtro === 'todos' || this.filtro === k; })
      .sort((a, b) => (a.stock / Math.max(1, a.stockMin || 1)) - (b.stock / Math.max(1, b.stockMin || 1)));
    const max = Math.max(1, ...l.map(p => p.stock));
    $('#iTabla').innerHTML = l.length ? `<table><thead><tr><th>Producto</th><th class="n">Existencia</th><th class="n">Mínimo</th><th>Nivel</th><th class="n">Alcanza para</th><th class="n">Valor (costo)</th><th>Estado</th><th></th></tr></thead><tbody>
      ${l.map(p => { const e = An.estadoStock(p), d = An.datosProducto(p); return `<tr><td><b>${esc(p.nombre)}</b><span class="sub">${esc(DB.get('categorias', p.categoriaId)?.nombre || 'Sin categoría')}</span></td>
        <td class="n"><b>${numCant(p.stock, p)}</b></td><td class="n">${numCant(p.stockMin ?? 0, p)}</td><td><div class="nivel ${e.k !== 'ok' ? 'bajo' : ''}"><i style="width:${Math.max(0, p.stock) / max * 100}%"></i></div></td>
        <td class="n">${d.prom > 0 ? '≈ ' + plural(Math.round(d.diasRest), 'día', 'días') : '<span class="mut">sin ventas</span>'}</td><td class="n">${money(Math.max(0, p.stock) * p.costo)}</td>
        <td><span class="badge ${e.cls}">${e.txt}</span></td>
        <td class="acc"><button class="icon-btn" data-a="ent" data-id="${p.id}" title="Entrada" aria-label="Entrada de ${esc(p.nombre)}">${ico('in')}</button> <button class="icon-btn" data-a="aj" data-id="${p.id}" title="Ajustar" aria-label="Ajustar ${esc(p.nombre)}">${ico('adjust')}</button> <button class="icon-btn" data-a="mov" data-id="${p.id}" title="Ver movimientos" aria-label="Movimientos de ${esc(p.nombre)}">${ico('receipt')}</button></td></tr>`; }).join('')}
      </tbody></table>` : '<div class="vacio"><b>Sin productos</b>No hay productos con estos filtros.</div>';
  },
  opcionesProd: sel => DB.data.productos.filter(p => p.activo !== false && p.unidad !== 'servicio').sort((a, b) => a.nombre.localeCompare(b.nombre)).map(p => [p.id, `${p.nombre} (existencia: ${numCant(p.stock, p)})`]),
  entrada(p) {
    const ops = this.opcionesProd();
    if (!ops.length) return toast('Primero crea productos.', 'bad');
    formulario({
      titulo: 'Entrada de mercadería', textoOk: 'Registrar entrada', valores: { productoId: p ? p.id : ops[0][0], costoUnit: p ? p.costo : '' },
      campos: [
        { k: 'productoId', label: 'Producto', type: 'select', options: ops, req: true },
        { k: 'cantidad', label: 'Cantidad que llegó', type: 'number', req: true, min: 0.001, max: 1000000, step: 'any', half: true, ayuda: 'Kilos, libras o litros aceptan decimales.' },
        { k: 'costoUnit', label: 'Costo por unidad', type: 'number', min: 0, max: 10000000, step: '0.01', half: true, ayuda: 'Si cambió, se actualizará el costo del producto.' },
        { k: 'nota', label: 'Proveedor / nota', ph: 'Opcional' }
      ],
      onGuardar: async d => {
        const pr = DB.get('productos', +d.productoId);
        if (!pr) return 'El producto ya no existe.';
        const q = leerCantidad(d.cantidad, pr);
        if (!q) return fraccionable(pr) ? 'La cantidad debe ser mayor que 0.' : 'La cantidad debe ser un número entero mayor que 0.';
        const np = { ...pr, stock: r3(pr.stock + q), costo: d.costoUnit != null && d.costoUnit !== '' ? d.costoUnit : pr.costo };
        await DB.commit({ put: { productos: [np], movimientos: [{ id: DB.nuevoId('movimientos'), fecha: Date.now(), productoId: pr.id, tipo: 'entrada', cantidad: q, antes: pr.stock, despues: np.stock, nota: d.nota || '', ref: '', costoUnit: np.costo }] } });
        toast(`Entrada registrada: ${pr.nombre} ${numCant(pr.stock, pr)} → ${numCant(np.stock, pr)}.`);
        this.render($('#vista'));
      }
    });
  },
  ajuste(p) {
    const ops = this.opcionesProd();
    if (!ops.length) return toast('Primero crea productos.', 'bad');
    formulario({
      titulo: 'Ajuste de inventario', textoOk: 'Guardar ajuste', valores: { productoId: p ? p.id : ops[0][0], tipo: 'conteo' },
      campos: [
        { k: 'productoId', label: 'Producto', type: 'select', options: ops, req: true },
        { k: 'tipo', label: 'Tipo de ajuste', type: 'select', options: [['conteo', 'Conteo físico (escribo lo que hay)'], ['merma', 'Merma / daño / vencido (resta)']], half: true },
        { k: 'cantidad', label: 'Cantidad', type: 'number', req: true, min: 0, max: 1000000, step: 'any', half: true, ayuda: 'Conteo: existencia real contada. Merma: unidades perdidas.' },
        { k: 'nota', label: 'Motivo', type: 'textarea', req: true, ph: 'Ej.: conteo de fin de mes, producto vencido…' }
      ],
      onGuardar: async d => {
        const pr = DB.get('productos', +d.productoId);
        if (!pr) return 'El producto ya no existe.';
        const q = fraccionable(pr) ? r3(d.cantidad) : Math.floor(d.cantidad);
        if (!(q >= 0)) return 'Escribe una cantidad válida.';
        if (d.tipo === 'merma' && q === 0) return 'Escribe cuántas unidades se perdieron.';
        const nuevo = d.tipo === 'conteo' ? q : r3(pr.stock - q);
        if (nuevo < 0) return `No puedes restar más de lo que hay (${numCant(pr.stock, pr)}).`;
        if (nuevo === pr.stock) return 'La existencia no cambia con este ajuste.';
        await DB.commit({ put: { productos: [{ ...pr, stock: nuevo }], movimientos: [{ id: DB.nuevoId('movimientos'), fecha: Date.now(), productoId: pr.id, tipo: d.tipo === 'conteo' ? 'ajuste' : 'merma', cantidad: r3(nuevo - pr.stock), antes: pr.stock, despues: nuevo, nota: d.nota, ref: '' }] } });
        toast(`Ajuste guardado: ${pr.nombre} ${numCant(pr.stock, pr)} → ${numCant(nuevo, pr)}.`);
        this.render($('#vista'));
      }
    });
  },
  movimientos() {
    const c = $('#invCont');
    c.innerHTML = `<div class="toolbar"><div style="flex:1 1 240px"><select id="mP" aria-label="Producto"><option value="">Todos los productos</option>${DB.data.productos.slice().sort((a, b) => a.nombre.localeCompare(b.nombre)).map(p => `<option value="${p.id}">${esc(p.nombre)}</option>`).join('')}</select></div>
      <div style="width:180px"><select id="mT" aria-label="Tipo"><option value="">Todos los tipos</option>${Object.entries(TIPOS_MOV).map(([k, [t]]) => `<option value="${k}">${t}</option>`).join('')}</select></div></div><div class="tabla" id="mTabla"></div>`;
    $('#mP').value = this.mp; $('#mT').value = this.mt;
    $('#mP').onchange = e => { this.mp = e.target.value; this.tablaMov(); };
    $('#mT').onchange = e => { this.mt = e.target.value; this.tablaMov(); };
    this.tablaMov();
  },
  tablaMov() {
    const l = DB.data.movimientos.filter(m => (!this.mp || String(m.productoId) === this.mp) && (!this.mt || m.tipo === this.mt)).sort((a, b) => b.fecha - a.fecha || b.id - a.id);
    const max = 300;
    $('#mTabla').innerHTML = l.length ? `<table><thead><tr><th>Fecha</th><th>Producto</th><th>Tipo</th><th class="n">Cantidad</th><th class="n">Antes → Después</th><th>Referencia / nota</th></tr></thead><tbody>
      ${l.slice(0, max).map(m => { const [t, cls] = TIPOS_MOV[m.tipo] || [m.tipo, '']; return `<tr><td>${esc(fFechaHora(m.fecha))}</td><td>${esc(DB.get('productos', m.productoId)?.nombre || 'Producto eliminado')}</td><td><span class="badge ${cls}">${t}</span></td>
        <td class="n ${m.cantidad < 0 ? 'down' : 'up'}"><b>${m.cantidad > 0 ? '+' : ''}${numCant(m.cantidad, DB.get('productos', m.productoId))}</b></td><td class="n">${numCant(m.antes, DB.get('productos', m.productoId))} → ${numCant(m.despues, DB.get('productos', m.productoId))}</td><td>${esc([m.ref, m.nota].filter(Boolean).join(' · ') || '—')}</td></tr>`; }).join('')}
      </tbody></table>${l.length > max ? `<div class="vacio">Mostrando los ${max} más recientes de ${num(l.length)}.</div>` : ''}` : '<div class="vacio"><b>Sin movimientos</b>Aquí verás cada venta, entrada y ajuste.</div>';
  }
};
