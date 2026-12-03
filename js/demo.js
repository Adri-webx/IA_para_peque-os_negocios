/* =========================================================
   demo.js — datos de DEMOSTRACIÓN (ficticios)
   Todo lo que se crea aquí lleva demo:true y se puede borrar.
   ========================================================= */
'use strict';
const Demo = (() => {
  function azar(seed) {
    return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const CATS = ['Abarrotes', 'Bebidas', 'Lácteos', 'Panadería', 'Limpieza y hogar'];
  // [nombre, categoría, unidad, costo, precio, stock actual, mínimo, días de reposición, ventas promedio por día]
  // Precios de referencia en pesos mexicanos (MXN). Ficticios.
  const PRODS = [
    ['Café 500 g', 0, 'unidad', 85, 115, 22, 5, 3, 4],
    ['Azúcar 1 kg', 0, 'unidad', 26, 34, 40, 10, 3, 3],
    ['Arroz 1 kg', 0, 'unidad', 28, 36, 50, 10, 3, 2.5],
    ['Frijol negro 1 kg', 0, 'unidad', 32, 42, 45, 10, 3, 3],
    ['Aceite 900 ml', 0, 'unidad', 38, 48, 9, 6, 4, 1.5],
    ['Pasta para sopa 200 g', 0, 'unidad', 9, 13, 60, 15, 5, 2.5],
    ['Harina de maíz 1 kg', 0, 'unidad', 20, 26, 30, 8, 4, 2],
    ['Agua natural 600 ml', 1, 'unidad', 7, 12, 80, 24, 2, 8],
    ['Refresco 600 ml', 1, 'unidad', 13, 19, 48, 24, 2, 6],
    ['Jugo de naranja 1 L', 1, 'unidad', 26, 34, 20, 6, 3, 1.2],
    ['Bebida energizante', 1, 'unidad', 22, 32, 24, 6, 5, 0.8],
    ['Leche 1 L', 2, 'unidad', 25, 30, 30, 10, 2, 5],
    ['Queso fresco 1 kg', 2, 'kg', 120, 160, 12, 4, 2, 1.5],
    ['Yogur 1 L', 2, 'unidad', 32, 42, 10, 4, 2, 1],
    ['Mantequilla 90 g', 2, 'unidad', 22, 29, 8, 3, 4, 0.6],
    ['Pan dulce', 3, 'unidad', 6, 10, 60, 20, 1, 12],
    ['Bolillo (bolsa)', 3, 'paquete', 15, 22, 25, 8, 1, 3],
    ['Galletas surtidas', 3, 'paquete', 14, 19, 40, 10, 5, 2.5],
    ['Jabón de tocador', 4, 'unidad', 16.5, 18, 35, 8, 5, 1],
    ['Detergente 1 kg', 4, 'unidad', 42, 55, 18, 5, 5, 1],
    ['Papel higiénico 4 rollos', 4, 'paquete', 34, 44, 22, 6, 5, 1.3],
    ['Cloro 1 L', 4, 'unidad', 16, 22, 20, 5, 5, 0.9],
    ['Velas aromáticas', 4, 'unidad', 35, 55, 14, 3, 7, 0],
    ['Escoba', 4, 'unidad', 55, 80, 6, 2, 10, 0]
  ];
  const CLIENTES = [['María López', '722 000 0101'], ['José Pérez', '722 000 0102'], ['Ana García', '722 000 0103'], ['Carlos Méndez', '722 000 0104'], ['Lucía Ramírez', '722 000 0105'], ['Pedro Castillo', '722 000 0106']];

  /* D = días de historia (30 = un mes, 90 = tres meses). Incluye las ventas de HOY hasta la hora actual. */
  function generar(D = 30) {
    const r = azar(20261203 + D), hoy = inicioDia(Date.now()), ahora = Date.now();
    const categorias = CATS.map((n, i) => ({ id: 1001 + i, nombre: n, demo: true }));
    const productos = PRODS.map((p, i) => ({ id: 1001 + i, nombre: p[0], sku: 'P' + String(i + 1).padStart(3, '0'), categoriaId: 1001 + p[1], unidad: p[2], costo: p[3], precio: p[4], stock: p[5], stockMin: p[6], diasRepo: p[7], activo: true, creado: +sumarDias(hoy, -D - 5), demo: true }));
    const clientes = CLIENTES.map((c, i) => ({ id: 1001 + i, nombre: c[0], telefono: c[1], nota: '', creado: +sumarDias(hoy, -D), demo: true }));
    const ventas = []; let vid = 100001;
    for (let d = D - 1; d >= 0; d--) {
      const dia = sumarDias(hoy, -d), dow = dia.getDay();
      const f = (dow === 0 || dow === 6 ? 1.3 : dow === 5 ? 1.15 : 1) * (0.9 + 0.2 * (D - d) / D);
      const items = [];
      PRODS.forEach((p, i) => {
        let q = Math.round(p[8] * f * (0.55 + r() * 0.9));
        while (q > 0) { const c = Math.min(q, 1 + Math.floor(r() * 3)); items.push({ i, c }); q -= c; }
      });
      for (let k = items.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [items[k], items[j]] = [items[j], items[k]]; }
      while (items.length) {
        const n = 1 + Math.floor(r() * 4), lote = items.splice(0, n);
        const h = r() < 0.45 ? 11 + Math.floor(r() * 3) : r() < 0.6 ? 17 + Math.floor(r() * 3) : 7 + Math.floor(r() * 13);
        const fecha = new Date(dia); fecha.setHours(h, Math.floor(r() * 60), Math.floor(r() * 60));
        if (+fecha > ahora) continue; // hoy: solo ventas hasta la hora actual
        const agr = new Map(); lote.forEach(({ i, c }) => agr.set(i, (agr.get(i) || 0) + c)); // un renglón por producto
        const its = [...agr].map(([i, c]) => ({ productoId: productos[i].id, nombre: productos[i].nombre, cantidad: c, precio: productos[i].precio, costo: productos[i].costo }));
        const subtotal = r2(its.reduce((s, x) => s + x.cantidad * x.precio, 0));
        const descuento = subtotal >= 150 && r() < 0.06 ? r2(Math.round(subtotal * 0.05)) : 0;
        const x = r(), metodo = x < 0.62 ? 'Efectivo' : x < 0.82 ? 'Tarjeta' : 'Transferencia';
        ventas.push({ id: vid, folio: 'V-' + String(vid - 100000).padStart(6, '0'), fecha: +fecha, items: its, subtotal, descuento, total: r2(subtotal - descuento), metodo, clienteId: r() < 0.18 ? clientes[Math.floor(r() * clientes.length)].id : null, estado: 'completada', demo: true });
        vid++;
      }
    }
    ventas.sort((a, b) => a.fecha - b.fecha);
    ventas.forEach((v, i) => { v.id = 100001 + i; v.folio = 'V-' + String(i + 1).padStart(6, '0'); });
    // Dos ventas anuladas de ejemplo (no afectan inventario ni reportes)
    [Math.floor(ventas.length * 0.4), Math.floor(ventas.length * 0.8)].forEach((k, j) => { const v = ventas[k]; if (v) Object.assign(v, { estado: 'anulada', anuladaEn: v.fecha + 600e3, motivo: j ? 'El cliente devolvió el producto' : 'Error al registrar la cantidad' }); });

    // Café 500 g: existencia justo arriba de su punto de pedido, para que al vender 3 aparezca la recomendación (prueba del jurado)
    { const c = productos[0], dW = Math.min(30, D), desde = +sumarDias(hoy, -(dW - 1)); let u = 0;
      ventas.filter(v => v.estado !== 'anulada' && v.fecha >= desde).forEach(v => v.items.forEach(it => { if (it.productoId === c.id) u += it.cantidad; }));
      c.stock = Math.floor(u / dW * c.diasRepo + c.stockMin) + 2; }
    // Movimientos: se reconstruyen hacia atrás desde el stock actual, con compras periódicas
    const movimientos = []; let mid = 100001;
    const porProd = new Map(productos.map(p => [p.id, []]));
    ventas.filter(v => v.estado !== 'anulada').forEach(v => v.items.forEach(it => porProd.get(it.productoId).push({ fecha: v.fecha, q: it.cantidad, ref: v.folio })));
    productos.forEach((p, i) => {
      let run = p.stock; const tope = Math.max(p.stock * 2, PRODS[i][8] * 18, 12);
      const lista = porProd.get(p.id).sort((a, b) => b.fecha - a.fecha);
      for (const s of lista) {
        movimientos.push({ id: mid++, fecha: s.fecha, productoId: p.id, tipo: 'venta', cantidad: -s.q, antes: run + s.q, despues: run, nota: '', ref: s.ref, demo: true });
        run += s.q;
        if (run > tope) {
          const e = Math.round(tope * 0.7);
          movimientos.push({ id: mid++, fecha: s.fecha - 3600e3, productoId: p.id, tipo: 'entrada', cantidad: e, antes: run - e, despues: run, nota: 'Compra a proveedor (demo)', ref: '', costoUnit: p.costo, demo: true });
          run -= e;
        }
      }
      movimientos.push({ id: mid++, fecha: +sumarDias(hoy, -D - 1), productoId: p.id, tipo: 'entrada', cantidad: run, antes: 0, despues: run, nota: 'Inventario inicial (demo)', ref: '', costoUnit: p.costo, demo: true });
    });

    // Gastos (luz sube en el último mes para que el sistema lo detecte)
    const gastos = []; let gid = 100001;
    const g = (dias, categoria, descripcion, monto, metodo = 'Efectivo') => dias < D && gastos.push({ id: gid++, fecha: +sumarDias(hoy, -dias) + 10 * 3600e3, categoria, descripcion, monto, metodo, demo: true });
    [85, 55, 25].forEach(d => g(d, 'Renta', 'Renta del local', 3500, 'Transferencia'));
    [[80, 650], [50, 700], [20, 930]].forEach(([d, m]) => g(d, 'Luz', 'Factura de energía eléctrica', m));
    [[75, 220], [45, 210], [15, 230]].forEach(([d, m]) => g(d, 'Agua', 'Servicio de agua', m));
    [72, 42, 12].forEach(d => g(d, 'Internet y teléfono', 'Plan de internet', 399, 'Tarjeta'));
    [78, 63, 48, 33, 18, 3].forEach(d => g(d, 'Sueldos', 'Pago quincenal de ayudante', 3800, 'Transferencia'));
    for (let d = 88; d >= 1; d -= 7) g(d, 'Transporte', 'Flete de mercancía', 180 + Math.round(r() * 80));
    for (let d = 86; d >= 1; d -= 10) g(d, 'Insumos', 'Bolsas y empaques', 120 + Math.round(r() * 60));
    g(40, 'Mantenimiento', 'Reparación de refrigerador', 850);

    return { categorias, productos, clientes, ventas, movimientos, gastos };
  }

  /* Los ids y folios de la demo empiezan DESPUÉS de los datos reales: así cargar o recargar
     la demo nunca sobrescribe una venta, gasto o producto real. */
  function reubicar(d) {
    const mapa = {};
    ['categorias', 'productos', 'clientes', 'ventas', 'movimientos', 'gastos'].forEach(t => {
      const base = DB.maxId(t, o => !o.demo); mapa[t] = new Map();
      d[t].forEach((o, i) => { mapa[t].set(o.id, base + i + 1); o.id = base + i + 1; });
    });
    const m = (t, id) => (id == null ? id : mapa[t].get(id) ?? id);
    d.productos.forEach(p => { p.categoriaId = m('categorias', p.categoriaId); });
    d.movimientos.forEach(x => { x.productoId = m('productos', x.productoId); });
    const folioBase = DB.data.ventas.filter(v => !v.demo).reduce((mx, v) => Math.max(mx, +String(v.folio || '').replace(/\D/g, '') || 0), 0);
    const nuevoFolio = new Map();
    d.ventas.forEach((v, i) => {
      v.clienteId = m('clientes', v.clienteId);
      v.items.forEach(it => { it.productoId = m('productos', it.productoId); });
      const f = 'V-' + String(folioBase + i + 1).padStart(6, '0'); nuevoFolio.set(v.folio, f); v.folio = f;
    });
    d.movimientos.forEach(x => { if (x.ref && nuevoFolio.has(x.ref)) x.ref = nuevoFolio.get(x.ref); });
    return d;
  }
  async function cargar(dias = 30) {
    await borrar(true);
    const d = reubicar(generar(dias));
    await DB.commit({ put: d });
  }
  async function borrar(silencioso) {
    const del = {};
    ['productos', 'categorias', 'clientes', 'ventas', 'movimientos', 'gastos'].forEach(t => { del[t] = DB.data[t].filter(o => o.demo).map(o => o.id); });
    await DB.commit({ del });
    if (!silencioso) toast('Datos de demostración eliminados.');
  }
  const hay = () => ['productos', 'ventas', 'gastos'].some(t => DB.data[t].some(o => o.demo));
  return { cargar, borrar, hay };
})();
