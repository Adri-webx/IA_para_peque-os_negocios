/* Productos y categorías: CRUD completo */
'use strict';
const UNIDADES = [['unidad', 'Unidad'], ['kg', 'Kilogramo'], ['lb', 'Libra'], ['litro', 'Litro'], ['paquete', 'Paquete'], ['caja', 'Caja'], ['servicio', 'Servicio (sin inventario)']];

App.vistas.productos = {
  titulo: 'Productos', tab: 'prod', q: '', cat: '', inact: false,
  render(v) {
    v.innerHTML = `<div class="tabs" role="tablist"><button type="button" data-t="prod" class="${this.tab === 'prod' ? 'on' : ''}">Productos</button><button type="button" data-t="cat" class="${this.tab === 'cat' ? 'on' : ''}">Categorías</button></div><div id="prCont"></div>`;
    $('.tabs', v).onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; this.tab = b.dataset.t; this.render(v); };
    this.tab === 'prod' ? this.vistaProductos() : this.vistaCategorias();
    if (App.estado.accion === 'nuevo-producto') { App.estado.accion = null; this.form(); }
  },
  vistaProductos() {
    const c = $('#prCont');
    c.innerHTML = `<div class="toolbar"><div class="buscar grow">${ico('search')}<input id="prQ" type="search" placeholder="Buscar por nombre o código" value="${esc(this.q)}"></div>
      <div style="width:200px"><select id="prCat" aria-label="Categoría"><option value="">Todas las categorías</option>${DB.data.categorias.map(x => `<option value="${x.id}" ${String(x.id) === this.cat ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></div>
      <label class="chk peq" style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="prIn" ${this.inact ? 'checked' : ''}> Ver inactivos</label>
      <div class="der"><button class="btn" id="prCsv">${ico('download')} CSV</button><button class="btn pri" id="prNuevo">${ico('plus')} Nuevo producto</button></div></div><div class="tabla" id="prTabla"></div>`;
    $('#prQ').oninput = e => { this.q = e.target.value; this.tabla(); };
    $('#prCat').onchange = e => { this.cat = e.target.value; this.tabla(); };
    $('#prIn').onchange = e => { this.inact = e.target.checked; this.tabla(); };
    $('#prNuevo').onclick = () => this.form();
    $('#prCsv').onclick = () => descargar(`productos_${isoLocal(Date.now())}.csv`, aCSV([['Código', 'Producto', 'Categoría', 'Unidad', 'Costo', 'Precio', 'Margen %', 'Stock', 'Mínimo', 'Activo'], ...this.lista().map(p => [p.sku, p.nombre, DB.get('categorias', p.categoriaId)?.nombre || '', p.unidad, p.costo, p.precio, p.precio ? r2((p.precio - p.costo) / p.precio * 100) : 0, p.stock, p.stockMin, p.activo !== false ? 'Sí' : 'No'])]), 'text/csv');
    $('#prTabla').onclick = e => { const b = e.target.closest('button[data-a]'); if (!b) return; const p = DB.get('productos', +b.dataset.id); b.dataset.a === 'edit' ? this.form(p) : this.eliminar(p); };
    this.tabla();
  },
  lista() {
    const q = normalizar(this.q);
    return DB.data.productos.filter(p => (this.inact || p.activo !== false) && (!this.cat || String(p.categoriaId) === this.cat) && (!q || normalizar(p.nombre + ' ' + (p.sku || '')).includes(q))).sort((a, b) => a.nombre.localeCompare(b.nombre));
  },
  tabla() {
    const l = this.lista();
    $('#prTabla').innerHTML = l.length ? `<table><thead><tr><th>Producto</th><th>Categoría</th><th class="n">Costo</th><th class="n">Precio</th><th class="n">Margen</th><th class="n">Stock</th><th>Estado</th><th></th></tr></thead><tbody>
      ${l.map(p => { const e = An.estadoStock(p), m = p.precio ? (p.precio - p.costo) / p.precio : 0; return `<tr>
        <td><b>${esc(p.nombre)}</b>${p.demo ? ' <span class="badge demo">demo</span>' : ''}<span class="sub">${esc(p.sku || 'Sin código')} · ${esc(UNIDADES.find(u => u[0] === p.unidad)?.[1] || p.unidad)}</span></td>
        <td>${esc(DB.get('categorias', p.categoriaId)?.nombre || '—')}</td><td class="n">${money(p.costo)}</td><td class="n"><b>${money(p.precio)}</b></td>
        <td class="n ${m < 0.15 ? 'down' : ''}">${pct(m, 0)}</td><td class="n">${p.unidad === 'servicio' ? '—' : numCant(p.stock, p)}</td>
        <td>${p.activo === false ? '<span class="badge">Inactivo</span>' : `<span class="badge ${e.cls}">${e.txt}</span>`}</td>
        <td class="acc"><button class="icon-btn" data-a="edit" data-id="${p.id}" aria-label="Editar ${esc(p.nombre)}" title="Editar">${ico('edit')}</button> <button class="icon-btn danger" data-a="del" data-id="${p.id}" aria-label="Eliminar ${esc(p.nombre)}" title="Eliminar">${ico('trash')}</button></td></tr>`; }).join('')}
      </tbody></table>` : `<div class="vacio"><b>${DB.data.productos.length ? 'Sin resultados' : 'Aún no tienes productos'}</b>${DB.data.productos.length ? 'Cambia la búsqueda o los filtros.' : 'Crea tu primer producto con el botón "Nuevo producto".'}</div>`;
  },
  form(p) {
    const nuevo = !p;
    const cats = [['', 'Sin categoría'], ...DB.data.categorias.map(c => [c.id, c.nombre])];
    formulario({
      titulo: nuevo ? 'Nuevo producto' : 'Editar producto',
      valores: p || { unidad: 'unidad', stock: 0, stockMin: 5, diasRepo: 3, activo: true },
      campos: [
        { k: 'nombre', label: 'Nombre del producto', req: true, ph: 'Ej.: Café 500 g', maxlength: 80 },
        { k: 'sku', label: 'Código / SKU', half: true, ph: 'Opcional', maxlength: 40 },
        { k: 'categoriaId', label: 'Categoría', type: 'select', options: cats, half: true },
        { k: 'unidad', label: 'Unidad de venta', type: 'select', options: UNIDADES, half: true },
        { k: 'costo', label: 'Costo de compra', type: 'number', req: true, min: 0, max: 10000000, step: '0.01', half: true },
        { k: 'precio', label: 'Precio de venta', type: 'number', req: true, min: 0, max: 10000000, step: '0.01', half: true },
        { k: 'stock', label: nuevo ? 'Existencia inicial' : 'Existencia actual', type: 'number', min: 0, max: 1000000, step: 'any', half: true, disabled: !nuevo, ayuda: nuevo ? 'Kilos, libras o litros aceptan decimales (ej.: 2.5).' : 'Para cambiarla usa Inventario → Entrada o Ajuste (así queda registro).' },
        { k: 'stockMin', label: 'Stock mínimo', type: 'number', min: 0, max: 1000000, step: 'any', half: true, ayuda: 'Te avisaré cuando quede esta cantidad o menos.' },
        { k: 'diasRepo', label: 'Días que tarda el proveedor', type: 'number', min: 0, max: 365, step: '1', half: true, ayuda: 'Se usa para calcular cuándo pedir.' },
        { k: 'activo', label: 'Producto activo (visible en el punto de venta)', type: 'checkbox' }
      ],
      onGuardar: async d => {
        const nombre = d.nombre;
        if (DB.data.productos.some(x => normalizar(x.nombre) === normalizar(nombre) && (!p || x.id !== p.id))) return 'Ya existe un producto con ese nombre.';
        if (d.sku && DB.data.productos.some(x => x.sku && normalizar(x.sku) === normalizar(d.sku) && (!p || x.id !== p.id))) return 'Ese código ya lo usa otro producto.';
        if (!nuevo && !DB.get('productos', p.id)) return 'Este producto ya no existe.';
        if (!nuevo && p.unidad !== d.unidad && (d.unidad === 'servicio' || p.unidad === 'servicio') && p.stock) return 'No puedes cambiar a/desde "Servicio" mientras el producto tenga existencias. Ajusta la existencia a 0 primero.';
        const base = nuevo ? { id: DB.nuevoId('productos'), creado: Date.now() } : DB.get('productos', p.id);
        const o = { ...base, ...d, categoriaId: d.categoriaId ? +d.categoriaId : null, stockMin: d.stockMin ?? 0, diasRepo: Math.round(d.diasRepo ?? 3) };
        if (nuevo) o.stock = o.unidad === 'servicio' ? 0 : fraccionable(o) ? r3(d.stock || 0) : Math.floor(d.stock || 0);
        const ops = { put: { productos: [o] } };
        if (nuevo && o.stock > 0 && o.unidad !== 'servicio') ops.put.movimientos = [{ id: DB.nuevoId('movimientos'), fecha: Date.now(), productoId: o.id, tipo: 'entrada', cantidad: o.stock, antes: 0, despues: o.stock, nota: 'Existencia inicial', ref: '', costoUnit: o.costo }];
        await DB.commit(ops);
        toast(nuevo ? 'Producto creado.' : 'Producto actualizado.');
        if (o.precio < o.costo) toast('Atención: el precio es menor que el costo; pierdes dinero en cada venta.', 'warn');
        this.tabla();
      }
    });
  },
  async eliminar(p) {
    const tiene = DB.data.ventas.some(v => v.items.some(i => i.productoId === p.id));
    if (tiene) {
      const ok = await confirmar(`"${p.nombre}" tiene ventas registradas. Para no perder el historial, se recomienda desactivarlo en lugar de eliminarlo. ¿Desactivarlo?`, { ok: 'Desactivar', titulo: 'Producto con historial', peligro: false });
      if (ok) { await DB.put('productos', { ...p, activo: false }); toast('Producto desactivado.'); this.tabla(); }
      return;
    }
    if (!(await confirmar(`Se eliminará "${p.nombre}" y su historial de movimientos. Esta acción no se puede deshacer.`))) return;
    await DB.commit({ del: { productos: [p.id], movimientos: DB.data.movimientos.filter(m => m.productoId === p.id).map(m => m.id) } });
    toast('Producto eliminado.'); this.tabla();
  },

  /* ---------- Categorías ---------- */
  vistaCategorias() {
    const c = $('#prCont');
    const l = DB.data.categorias.slice().sort((a, b) => a.nombre.localeCompare(b.nombre));
    c.innerHTML = `<div class="toolbar"><span class="mut">Organiza tus productos para encontrarlos rápido y ver reportes por categoría.</span><div class="der"><button class="btn pri" id="caNuevo">${ico('plus')} Nueva categoría</button></div></div>
      <div class="tabla">${l.length ? `<table><thead><tr><th>Categoría</th><th class="n">Productos</th><th></th></tr></thead><tbody>${l.map(x => `<tr><td><b>${esc(x.nombre)}</b>${x.demo ? ' <span class="badge demo">demo</span>' : ''}</td><td class="n">${num(DB.data.productos.filter(p => p.categoriaId === x.id).length)}</td>
        <td class="acc"><button class="icon-btn" data-a="edit" data-id="${x.id}" aria-label="Editar ${esc(x.nombre)}">${ico('edit')}</button> <button class="icon-btn danger" data-a="del" data-id="${x.id}" aria-label="Eliminar ${esc(x.nombre)}">${ico('trash')}</button></td></tr>`).join('')}</tbody></table>` : '<div class="vacio"><b>Sin categorías</b>Crea categorías como "Bebidas" o "Limpieza".</div>'}</div>`;
    $('#caNuevo').onclick = () => this.formCat();
    $('.tabla', c).onclick = async e => {
      const b = e.target.closest('button[data-a]'); if (!b) return; const x = DB.get('categorias', +b.dataset.id);
      if (b.dataset.a === 'edit') return this.formCat(x);
      if (DB.data.productos.some(p => p.categoriaId === x.id)) return toast('Esta categoría tiene productos. Cámbialos de categoría antes de eliminarla.', 'bad');
      if (await confirmar(`¿Eliminar la categoría "${x.nombre}"?`)) { await DB.del('categorias', x.id); toast('Categoría eliminada.'); this.vistaCategorias(); }
    };
  },
  formCat(x) {
    formulario({
      titulo: x ? 'Editar categoría' : 'Nueva categoría', valores: x || {},
      campos: [{ k: 'nombre', label: 'Nombre', req: true, ph: 'Ej.: Bebidas', maxlength: 60 }],
      onGuardar: async d => {
        if (DB.data.categorias.some(c => normalizar(c.nombre) === normalizar(d.nombre) && (!x || c.id !== x.id))) return 'Ya existe esa categoría.';
        await DB.put('categorias', { ...(x || { id: DB.nuevoId('categorias') }), nombre: d.nombre });
        toast('Categoría guardada.'); this.vistaCategorias();
      }
    });
  }
};
