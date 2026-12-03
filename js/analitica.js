/* =========================================================
   analitica.js — motor de análisis y recomendaciones
   TODO número sale de los datos registrados. Nada se inventa.
   ========================================================= */
'use strict';
const An = (() => {
  const D = () => DB.data;
  const DIA = 864e5;

  /* ---------- Periodos ---------- */
  function rango(p, desde, hasta) {
    const hoy = inicioDia(Date.now());
    let a, b = sumarDias(hoy, 1), etq, tipo = '';
    switch (p) {
      case 'hoy': a = hoy; etq = 'Hoy'; break;
      case 'ayer': a = sumarDias(hoy, -1); b = hoy; etq = 'Ayer'; break;
      case '7d': a = sumarDias(hoy, -6); etq = 'Últimos 7 días'; break;
      case 'semana': a = lunes(hoy); etq = 'Esta semana'; tipo = 'semana'; break;
      case 'semAnt': a = sumarDias(lunes(hoy), -7); b = lunes(hoy); etq = 'Semana pasada'; break;
      case '90d': a = sumarDias(hoy, -89); etq = 'Últimos 90 días'; break;
      case 'mes': a = new Date(hoy.getFullYear(), hoy.getMonth(), 1); etq = 'Este mes'; tipo = 'mes'; break;
      case 'mesAnt': a = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1); b = new Date(hoy.getFullYear(), hoy.getMonth(), 1); etq = 'Mes anterior'; break;
      case 'anio': a = new Date(hoy.getFullYear(), 0, 1); etq = 'Este año'; tipo = 'anio'; break;
      case 'custom': {
        // Fechas vacías o inválidas → hoy; si vienen al revés se acomodan; máximo 10 años para no congelar el equipo
        let d1 = deIso(desde), d2 = deIso(hasta);
        if (!fechaValida(d1)) d1 = fechaValida(d2) ? d2 : hoy;
        if (!fechaValida(d2)) d2 = d1;
        if (d1 > d2) [d1, d2] = [d2, d1];
        if ((d2 - d1) / DIA > 3660) d1 = sumarDias(d2, -3660);
        a = inicioDia(d1); b = sumarDias(inicioDia(d2), 1); etq = `${fFecha(a)} – ${fFecha(sumarDias(b, -1))}`; break;
      }
      default: a = sumarDias(hoy, -29); etq = 'Últimos 30 días';
    }
    return { a: +a, b: +b, etq, tipo, dias: Math.max(1, Math.round((b - a) / DIA)) };
  }
  function lunes(d) { const x = inicioDia(d); const k = (x.getDay() + 6) % 7; return sumarDias(x, -k); }
  /* Periodo de comparación: mismo tramo del calendario anterior
     (este mes del 1 a hoy → mes pasado del 1 al mismo día; esta semana → semana pasada del lunes al mismo día) */
  function anterior(r) {
    const A = new Date(r.a);
    if (r.tipo === 'mes') {
      const a = new Date(A.getFullYear(), A.getMonth() - 1, 1), ult = new Date(A.getFullYear(), A.getMonth(), 0).getDate();
      const b = new Date(A.getFullYear(), A.getMonth() - 1, Math.min(r.dias, ult) + 1);
      return { a: +a, b: +b, etq: 'los mismos días del mes pasado', dias: r.dias };
    }
    if (r.tipo === 'semana') return { a: +sumarDias(A, -7), b: +sumarDias(A, -7 + r.dias), etq: 'los mismos días de la semana pasada', dias: r.dias };
    if (r.tipo === 'anio') return { a: +new Date(A.getFullYear() - 1, 0, 1), b: +sumarDias(new Date(A.getFullYear() - 1, 0, 1), r.dias), etq: 'el mismo tramo del año pasado', dias: r.dias };
    return { a: r.a - (r.b - r.a), b: r.a, etq: 'el periodo anterior', dias: r.dias };
  }
  /* Ventas acumuladas día a día de un mes (para comparar con el mes pasado) */
  function acumuladoMes(offset = 0) {
    const h = new Date(), a = new Date(h.getFullYear(), h.getMonth() + offset, 1), n = new Date(a.getFullYear(), a.getMonth() + 1, 0).getDate();
    const hasta = offset === 0 ? h.getDate() : n, r = { a: +a, b: +new Date(a.getFullYear(), a.getMonth(), hasta + 1) };
    let s = 0; return porDia(r).map(d => (s += d.v));
  }
  const cambio = (act, ant) => (ant > 0 ? (act - ant) / ant : null);

  /* ---------- Consultas base ---------- */
  const ventas = r => D().ventas.filter(v => v.estado !== 'anulada' && v.fecha >= r.a && v.fecha < r.b);
  const gastos = r => D().gastos.filter(g => g.fecha >= r.a && g.fecha < r.b);

  function resumen(r) {
    const vs = ventas(r);
    let ing = 0, cos = 0, uni = 0, desc = 0;
    vs.forEach(v => { ing += v.total; desc += v.descuento || 0; v.items.forEach(i => { cos += i.cantidad * i.costo; uni += i.cantidad; }); });
    const gas = gastos(r).reduce((s, g) => s + g.monto, 0);
    return { ingresos: ing, costo: cos, utilBruta: ing - cos, gastos: gas, utilNeta: ing - cos - gas, margen: ing ? (ing - cos) / ing : 0, tickets: vs.length, ticketProm: vs.length ? ing / vs.length : 0, unidades: uni, descuentos: desc };
  }

  function porProducto(r) {
    const m = new Map();
    ventas(r).forEach(v => {
      const f = v.subtotal ? v.total / v.subtotal : 1;
      v.items.forEach(i => {
        const o = m.get(i.productoId) || { productoId: i.productoId, nombre: i.nombre, unidades: 0, ingresos: 0, costo: 0, tickets: 0 };
        o.unidades += i.cantidad; o.ingresos += i.cantidad * i.precio * f; o.costo += i.cantidad * i.costo; o.tickets++;
        m.set(i.productoId, o);
      });
    });
    const lista = [...m.values()].map(o => {
      const p = DB.get('productos', o.productoId);
      return { ...o, nombre: p ? p.nombre : o.nombre, categoriaId: p ? p.categoriaId : null, ganancia: o.ingresos - o.costo, margen: o.ingresos ? (o.ingresos - o.costo) / o.ingresos : 0 };
    }).sort((x, y) => y.ingresos - x.ingresos);
    // Clasificación ABC (por ingresos: A = 80 %, B = 15 %, C = 5 %)
    const tot = lista.reduce((s, o) => s + o.ingresos, 0); let acum = 0;
    lista.forEach(o => { acum += o.ingresos; o.abc = tot && acum / tot <= 0.8 ? 'A' : tot && acum / tot <= 0.95 ? 'B' : 'C'; });
    if (lista.length && lista[0].abc !== 'A') lista[0].abc = 'A';
    return lista;
  }
  function porCategoria(r) {
    const m = new Map();
    porProducto(r).forEach(o => {
      const c = DB.get('categorias', o.categoriaId); const k = c ? c.nombre : 'Sin categoría';
      const x = m.get(k) || { etq: k, ingresos: 0, ganancia: 0, unidades: 0 };
      x.ingresos += o.ingresos; x.ganancia += o.ganancia; x.unidades += o.unidades; m.set(k, x);
    });
    return [...m.values()].sort((a, b) => b.ingresos - a.ingresos);
  }
  function porDia(r) {
    const dias = [];
    for (let t = r.a; t < r.b; t = +sumarDias(t, 1)) dias.push({ t, v: 0, n: 0 });
    ventas(r).forEach(v => { const k = Math.round((+inicioDia(v.fecha) - r.a) / DIA); if (dias[k]) { dias[k].v += v.total; dias[k].n++; } });
    return dias;
  }
  function porHora(r) {
    const h = Array.from({ length: 24 }, (_, i) => ({ h: i, v: 0, n: 0 }));
    ventas(r).forEach(v => { const x = h[new Date(v.fecha).getHours()]; x.v += v.total; x.n++; });
    return h;
  }
  function porDiaSemana(r) {
    const d = Array.from({ length: 7 }, (_, i) => ({ d: i, v: 0, n: 0, dias: 0 }));
    for (let t = r.a; t < r.b; t = +sumarDias(t, 1)) d[new Date(t).getDay()].dias++;
    ventas(r).forEach(v => { const x = d[new Date(v.fecha).getDay()]; x.v += v.total; x.n++; });
    d.forEach(x => (x.prom = x.dias ? x.v / x.dias : 0));
    return [1, 2, 3, 4, 5, 6, 0].map(i => d[i]); // lunes primero
  }
  function porMetodo(r) {
    const m = {}; ventas(r).forEach(v => { m[v.metodo] = (m[v.metodo] || 0) + v.total; });
    return Object.entries(m).map(([etq, v]) => ({ etq, v })).sort((a, b) => b.v - a.v);
  }
  function gastosPorCategoria(r) {
    const m = {}; gastos(r).forEach(g => { m[g.categoria] = (m[g.categoria] || 0) + g.monto; });
    return Object.entries(m).map(([etq, v]) => ({ etq, v })).sort((a, b) => b.v - a.v);
  }
  function porCliente(r) {
    const m = new Map();
    ventas(r).filter(v => v.clienteId).forEach(v => {
      const o = m.get(v.clienteId) || { clienteId: v.clienteId, total: 0, n: 0, ultima: 0 };
      o.total += v.total; o.n++; o.ultima = Math.max(o.ultima, v.fecha); m.set(v.clienteId, o);
    });
    return [...m.values()].map(o => ({ ...o, nombre: DB.get('clientes', o.clienteId)?.nombre || 'Cliente eliminado' })).sort((a, b) => b.total - a.total);
  }
  function diasConDatos() {
    const vs = D().ventas.filter(v => v.estado !== 'anulada');
    if (!vs.length) return 0;
    const min = vs.reduce((m, v) => Math.min(m, v.fecha), Infinity);
    return Math.max(1, Math.round((+inicioDia(Date.now()) - +inicioDia(min)) / DIA) + 1);
  }

  /* ---------- Datos por producto (para inventario e IA) ---------- */
  function datosProducto(p, ventana) {
    const dd = diasConDatos(); const dias = ventana || Math.max(1, Math.min(30, dd));
    const r = { a: +inicioDia(Date.now()) - (dias - 1) * DIA, b: +sumarDias(inicioDia(Date.now()), 1) };
    let u = 0; ventas(r).forEach(v => v.items.forEach(i => { if (i.productoId === p.id) u += i.cantidad; }));
    const prom = u / dias;
    const repo = p.diasRepo ?? 3, min = p.stockMin ?? 0;
    const punto = prom * repo + min;
    const diasRest = prom > 0 ? p.stock / prom : Infinity;
    const sugerido = Math.max(0, Math.ceil(prom * (repo + 7)) - p.stock);
    const margen = p.precio > 0 ? (p.precio - p.costo) / p.precio : 0;
    return { u, dias, prom, punto, diasRest, sugerido, margen, repo, min };
  }
  function estadoStock(p) {
    if (p.unidad === 'servicio') return { k: 'na', txt: 'Servicio', cls: 'info' };
    if (p.stock <= 0) return { k: 'agotado', txt: 'Agotado', cls: 'bad' };
    if (p.stock <= (p.stockMin ?? 0)) return { k: 'bajo', txt: 'Bajo', cls: 'warn' };
    return { k: 'ok', txt: 'Normal', cls: 'ok' };
  }

  /* ---------- Recomendaciones (reglas explicables) ----------
     Cada una trae: titulo, texto (lo que dicen los datos), sug (idea), calc (fórmula) */
  function recomendaciones() {
    const out = [], dd = diasConDatos();
    if (dd < 7) {
      out.push({ tipo: 'info', nivel: 'info', titulo: 'Todavía tengo pocos datos', texto: `Llevas ${plural(dd, 'día', 'días')} con ventas registradas. Necesito al menos 7 días para darte recomendaciones confiables.`, sug: 'Registra cada venta y cada gasto; con eso podré ayudarte mejor.', calc: 'Días con datos = desde la primera venta registrada hasta hoy.' });
      if (!dd) return out;
    }
    const activos = D().productos.filter(p => p.activo !== false && p.unidad !== 'servicio');
    for (const p of activos) {
      const x = datosProducto(p);
      if (p.precio > 0 && p.precio < p.costo) {
        out.push({ tipo: 'margen', nivel: 'alta', pid: p.id, titulo: `Estás perdiendo dinero con ${p.nombre}`, texto: `Lo compras a ${money(p.costo)} y lo vendes a ${money(p.precio)}: pierdes ${money(p.costo - p.precio)} en cada uno.`, sug: 'Podrías revisar el precio de venta cuanto antes.', calc: `Precio ${money(p.precio)} < costo ${money(p.costo)}.` });
      }
      if (dd < 7) continue;
      if (p.stock <= 0 && x.prom > 0) {
        out.push({ tipo: 'stock', nivel: 'alta', pid: p.id, titulo: `Se acabó el ${p.nombre}`, texto: `Ya no tienes existencias, y se vende como ${num(x.prom, x.prom < 10 ? 1 : 0)} al día. Cada día sin producto es una venta que se pierde.`, sug: `Podrías pedir unas ${x.sugerido} unidades.`, calc: `Vendidas en ${x.dias} días: ${x.u} → ${x.prom.toFixed(2)}/día. Sugerido = ⌈${x.prom.toFixed(2)} × (${x.repo} + 7)⌉ − ${p.stock} = ${x.sugerido}.` });
      } else if (x.prom > 0 && p.stock <= x.punto) {
        const dr = Math.round(x.diasRest), urgente = x.diasRest <= x.repo;
        out.push({ tipo: 'stock', nivel: urgente ? 'alta' : 'media', pid: p.id,
          titulo: urgente ? `Se te está acabando el ${p.nombre}` : `Pronto tendrás que pedir ${p.nombre}`,
          texto: `Te ${p.stock === 1 ? 'queda' : 'quedan'} ${plural(p.stock, 'unidad', 'unidades')} y vendes como ${num(x.prom, x.prom < 10 ? 1 : 0)} al día, así que te alcanza para unos ${plural(dr, 'día', 'días')}. Tu proveedor tarda ${plural(x.repo, 'día', 'días')} en traerlo${urgente ? ', así que ya es momento de pedir' : ''}.`,
          sug: `Podrías pedir unas ${x.sugerido} unidades; con eso cubres la entrega y una semana más de ventas.`,
          calc: `Vendidas en ${x.dias} días: ${x.u} → promedio ${x.prom.toFixed(2)}/día. Punto de reorden = ${x.prom.toFixed(2)} × ${x.repo} días + mínimo ${x.min} = ${x.punto.toFixed(1)}. Stock ${p.stock} ≤ ${x.punto.toFixed(1)}. Sugerido = ⌈${x.prom.toFixed(2)} × (${x.repo} + 7)⌉ − ${p.stock} = ${x.sugerido}.` });
      }
      if (x.u === 0 && p.stock > 0 && dd >= 30) {
        out.push({ tipo: 'quieto', nivel: 'media', pid: p.id, titulo: `${p.nombre} no se ha vendido en 30 días`, texto: `Tienes ${plural(p.stock, 'unidad guardada', 'unidades guardadas')}. Es dinero parado: te costaron ${money(p.stock * p.costo)}.`, sug: 'Podrías ponerlo en oferta, hacer un combo con un producto que se venda mucho o dejar de comprarlo por un tiempo.', calc: `Unidades vendidas en los últimos 30 días = 0. Valor al costo = ${p.stock} × ${money(p.costo)}.` });
      }
      if (p.precio >= p.costo && p.precio > 0 && x.margen < 0.15) {
        out.push({ tipo: 'margen', nivel: 'media', pid: p.id, titulo: `${p.nombre} casi no te deja ganancia`, texto: `Lo compras a ${money(p.costo)} y lo vendes a ${money(p.precio)}. Por cada uno ganas solo ${money(p.precio - p.costo)} (${pct(x.margen, 0)}).`, sug: 'Podrías subir un poco el precio o pedir a tu proveedor un mejor precio de compra.', calc: `Margen = (${money(p.precio)} − ${money(p.costo)}) ÷ ${money(p.precio)} = ${pct(x.margen)} (menor al 15 %).` });
      }
    }
    if (dd >= 14) {
      const hoy0 = +inicioDia(Date.now()), r7 = { a: hoy0 - 7 * DIA, b: hoy0, dias: 7 }, a7 = resumen(r7).ingresos, b7 = resumen(anterior(r7)).ingresos, c = cambio(a7, b7);
      if (c !== null && c <= -0.15) out.push({ tipo: 'baja', nivel: 'alta', titulo: 'Tus ventas bajaron en los últimos 7 días', texto: `En los últimos 7 días completos vendiste ${money(a7)}, contra ${money(b7)} de la semana anterior: ${pct(Math.abs(c), 0)} menos.`, sug: 'Podrías revisar si faltó algún producto que se vende mucho, o lanzar una promoción para atraer clientes.', calc: `Cambio = (${money(a7)} − ${money(b7)}) ÷ ${money(b7)} = ${pct(c)}.` });
      if (c !== null && c >= 0.15) out.push({ tipo: 'sube', nivel: 'bien', titulo: '¡Tus ventas subieron en los últimos 7 días!', texto: `Vendiste ${money(a7)} en los últimos 7 días completos, ${pct(c, 0)} más que la semana anterior (${money(b7)}).`, sug: 'Podrías asegurarte de tener suficiente de tus productos más vendidos para no perder ventas.', calc: `Cambio = (${money(a7)} − ${money(b7)}) ÷ ${money(b7)} = ${pct(c)}.` });
    }
    if (dd >= 30) {
      const r = rango('30d'), ant = new Map(gastosPorCategoria(anterior(r)).map(g => [g.etq, g.v]));
      gastosPorCategoria(r).forEach(g => {
        const prev = ant.get(g.etq) || 0, c = cambio(g.v, prev);
        if (c !== null && c >= 0.2 && g.v - prev >= 50) out.push({ tipo: 'gasto', nivel: 'media', titulo: `Tu gasto en ${g.etq.toLowerCase()} subió`, texto: `En los últimos 30 días gastaste ${money(g.v)} en ${g.etq.toLowerCase()}, contra ${money(prev)} en los 30 días anteriores: ${pct(c, 0)} más.`, sug: 'Podrías revisar a qué se debe el aumento y si hay forma de reducirlo.', calc: `Cambio = (${money(g.v)} − ${money(prev)}) ÷ ${money(prev)} = ${pct(c)}.` });
      });
    }
    const orden = { alta: 0, media: 1, bien: 2, info: 3 };
    return out.sort((a, b) => orden[a.nivel] - orden[b.nivel]);
  }

  /* ---------- Tendencia y estimación simple ---------- */
  function tendencia(dias = 28) {
    const r = { a: +inicioDia(Date.now()) - dias * DIA, b: +inicioDia(Date.now()) }; // días completos
    const serie = porDia(r).map(d => d.v), n = serie.length;
    const mx = (n - 1) / 2, my = serie.reduce((s, v) => s + v, 0) / (n || 1);
    let num_ = 0, den = 0; serie.forEach((v, i) => { num_ += (i - mx) * (v - my); den += (i - mx) ** 2; });
    const pend = den ? num_ / den : 0;
    const porSemana = my ? (pend * 7) / my : 0;
    const dsem = Array.from({ length: 7 }, () => ({ s: 0, n: 0 }));
    porDia(r).forEach(d => { const k = new Date(d.t).getDay(); dsem[k].s += d.v; dsem[k].n++; });
    let est = 0; const hoy = inicioDia(Date.now());
    for (let i = 0; i < 7; i++) { const k = sumarDias(hoy, i).getDay(); est += dsem[k].n ? dsem[k].s / dsem[k].n : 0; }
    return { promDiario: my, pendiente: pend, porSemana, estimado7: est, dias };
  }

  const ICONO_REC = { stock: 'box', quieto: 'pause', margen: 'coin', baja: 'trendDown', sube: 'trend', gasto: 'wallet', info: 'info' };
  function htmlRec(x, i) {
    return `<div class="rec ${x.nivel}" id="rec-${i}"><div class="ic">${ico(ICONO_REC[x.tipo] || 'info')}</div>
      <div class="bd"><h4>${esc(x.titulo)}</h4><p>${esc(x.texto)}</p><p class="sug">${esc(x.sug)}</p>
      <details><summary>¿Cómo lo calculé?</summary><p>${esc(x.calc)}</p></details></div>
      ${Voz.boton(`data-voz="#rec-${i}"`)}</div>`;
  }
  const textoRec = x => `${x.titulo}. ${x.texto} ${x.sug}`;

  return { rango, anterior, lunes, acumuladoMes, cambio, ventas, gastos, resumen, porProducto, porCategoria, porDia, porHora, porDiaSemana, porMetodo, gastosPorCategoria, porCliente, diasConDatos, datosProducto, estadoStock, recomendaciones, tendencia, htmlRec, textoRec };
})();
