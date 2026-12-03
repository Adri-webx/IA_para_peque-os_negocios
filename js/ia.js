/* =========================================================
   ia.js — "Asistente IA" local (sin internet, sin API)
   1) Entiende la pregunta: diccionario de intenciones + tolerancia a errores.
   2) Detecta periodo ("hoy", "mes pasado", "últimos 15 días", "noviembre") y producto.
   3) Calcula con el motor de análisis (analitica.js).
   4) Responde con plantillas en lenguaje sencillo: datos → sugerencias → límites.
   NUNCA genera cifras que no salgan de los datos.
   ========================================================= */
'use strict';
const IA = (() => {
  /* Diccionario de intenciones: frases y palabras (sin tildes). Puedes agregar más aquí. */
  const INTENCIONES = {
    saludo: ['hola', 'holi', 'buenos dias', 'buen dia', 'buenas tardes', 'buenas noches', 'buenas', 'que tal', 'que onda', 'saludos', 'hey', 'que hay', 'como estas', 'quiubo'],
    despedida: ['adios', 'hasta luego', 'nos vemos', 'bye', 'chao', 'chau', 'me voy', 'hasta manana', 'hasta pronto', 'cuidate'],
    gracias: ['gracias', 'muchas gracias', 'te agradezco', 'excelente', 'perfecto', 'genial', 'muy bien', 'buenisimo', 'de acuerdo', 'entendido', 'ok', 'vale', 'listo', 'chilero', 'que bueno'],
    identidad: ['quien eres', 'como te llamas', 'que eres', 'eres humano', 'eres persona', 'eres robot', 'eres una ia', 'tu nombre', 'quien te hizo', 'quien te creo', 'que es esto'],
    ayuda: ['ayuda', 'ayudame', 'que puedes hacer', 'que sabes', 'como funcionas', 'que te puedo preguntar', 'que puedo preguntar', 'opciones', 'menu', 'no se que preguntar', 'para que sirves', 'instrucciones'],
    limites: ['limites', 'inventas', 'inventado', 'puedo confiar', 'confiable', 'de donde sacas', 'como sabes', 'eres seguro', 'privacidad', 'mis datos', 'te equivocas', 'precision', 'que tan exacto', 'internet'],
    resumen: ['como me fue', 'como voy', 'como va', 'como van', 'como estuvo', 'resumen', 'cuanto vendi', 'cuanto he vendido', 'cuanto llevo', 'cuanto hice', 'cuanto saque', 'cuanto entro', 'cuanto cayo', 'cuanto facture', 'facturacion', 'ventas', 'vendi', 'vendido', 'ingresos', 'ingreso', 'entradas de dinero', 'balance', 'como estoy', 'que tal las ventas', 'total vendido', 'pisto', 'plata', 'dinero'],
    ganancia: ['ganancia', 'ganancias', 'gane', 'ganando', 'me gane', 'utilidad', 'utilidades', 'margen', 'margenes', 'rentable', 'rentabilidad', 'cuanto me queda', 'cuanto me quedo', 'beneficio', 'perdiendo', 'perdida', 'perdidas', 'limpio', 'ganancia limpia', 'neto', 'me conviene', 'deja mas', 'deja menos'],
    gastos: ['gasto', 'gastos', 'gaste', 'gastando', 'egreso', 'egresos', 'salidas', 'pague', 'pagos', 'en que se me va', 'se me va el dinero', 'se me va el pisto', 'donde se va', 'cuentas', 'costos fijos', 'renta', 'luz', 'agua', 'sueldos', 'planilla', 'servicios'],
    comprar: ['comprar', 'compro', 'pedir', 'pido', 'pedido', 'surtir', 'resurtir', 'reponer', 'reabastecer', 'reabastecimiento', 'acabando', 'agotando', 'agotado', 'agotados', 'se acaba', 'se acabo', 'se termino', 'falta', 'me falta', 'faltan', 'queda poco', 'quedan', 'queda', 'stock', 'existencia', 'existencias', 'inventario bajo', 'bodega', 'proveedor', 'lista de compras', 'lista de pedido', 'que tengo que comprar', 'sin existencias', 'abastecer', 'inventario'],
    top: ['mas vendido', 'mas vendidos', 'mas se vende', 'mas se venden', 'top', 'estrella', 'estrellas', 'mejores productos', 'salen mas', 'sale mas', 'lo que mas sale', 'mas movimiento', 'populares', 'lo que mas', 'mas pedido', 'favoritos', 'lo mas vendido', 'mas compran', 'mejor producto', 'mejor vendido'],
    lentos: ['no se vende', 'no se venden', 'menos vendido', 'menos vendidos', 'lo que menos', 'estancado', 'estancados', 'lento', 'lentos', 'parado', 'no sale', 'no salen', 'sin movimiento', 'quieto', 'no rota', 'no se mueve', 'rezagado', 'dinero parado', 'producto muerto', 'peor producto', 'menos sale'],
    dias: ['mejor dia', 'mejores dias', 'que dia', 'dia mas flojo', 'dias flojos', 'dias malos', 'que hora', 'horario', 'horarios', 'hora pico', 'hora fuerte', 'horas fuertes', 'dias fuertes', 'cuando vendo', 'a que hora', 'cuando hay mas clientes', 'cuando viene la gente', 'dia de la semana'],
    tendencia: ['tendencia', 'pronostico', 'proxima semana', 'voy a vender', 'futuro', 'crecer', 'subiendo', 'bajando', 'estimado', 'estimacion', 'proyeccion', 'proyectar', 'creciendo', 'como voy a cerrar', 'va a subir', 'va a bajar', 'prediccion', 'predecir', 'cuanto vendere'],
    plan: ['mejorar', 'vender mas', 'como vendo mas', 'consejo', 'consejos', 'recomienda', 'recomiendas', 'recomendacion', 'recomendaciones', 'sugerencia', 'sugerencias', 'plan', 'que hago', 'que debo hacer', 'ideas', 'estrategia', 'ayudame a crecer', 'tips', 'aumentar ventas', 'atraer clientes', 'como crezco', 'como mejoro', 'que me aconsejas'],
    clientes: ['cliente', 'clientes', 'mejores clientes', 'mejor cliente', 'quien me compra', 'quien compra', 'comprador', 'compradores', 'clientela', 'frecuentes', 'fieles'],
    metodo: ['efectivo', 'tarjeta', 'transferencia', 'metodo de pago', 'metodos de pago', 'como me pagan', 'como pagan', 'forma de pago', 'formas de pago', 'medio de pago'],
    informe: ['informe', 'reporte completo', 'analisis completo', 'analisis del mes', 'todo el mes', 'resumen completo', 'resumen general', 'informe mensual', 'dame todo', 'reporte del mes', 'analisis general'],
    comparar: ['compara', 'comparar', 'comparacion', 'comparame', 'versus', 'vs', 'contra', 'diferencia', 'mejor o peor', 'comparado', 'la anterior', 'el anterior', 'frente a', 'vs la anterior', 'contra la anterior'],
    valor: ['cuanto vale mi inventario', 'valor del inventario', 'valor de inventario', 'dinero en mercaderia', 'cuanto tengo invertido', 'invertido', 'mercaderia', 'capital', 'cuanto tengo en bodega', 'cuanto dinero hay en productos'],
    ticket: ['ticket promedio', 'ticket', 'cuanto gasta cada cliente', 'compra promedio', 'gasto promedio', 'promedio por venta', 'cuanto compra la gente', 'venta promedio'],
    categorias: ['categoria', 'categorias', 'que categoria', 'por categoria', 'rubro', 'rubros', 'linea de productos', 'tipo de producto'],
    equilibrio: ['punto de equilibrio', 'cuanto necesito vender', 'para no perder', 'cubrir gastos', 'cubrir mis gastos', 'minimo que debo vender', 'meta de ventas', 'meta', 'cuanto debo vender', 'para no tener perdidas'],
    salud: ['como esta mi negocio', 'como esta el negocio', 'salud', 'calificacion', 'califica', 'puntaje', 'diagnostico', 'estado del negocio', 'va bien mi negocio', 'mi negocio va bien', 'evaluacion', 'nota'],
    precio: ['precio sugerido', 'a cuanto vendo', 'a cuanto lo vendo', 'que precio', 'cuanto cobrar', 'cuanto cobro', 'subir precio', 'subir el precio', 'poner precio', 'cuanto deberia vender', 'precio', 'precios', 'cuanto cuesta', 'cuanto vale'],
    anuladas: ['anulada', 'anuladas', 'anulacion', 'anulaciones', 'devolucion', 'devoluciones', 'cancelada', 'canceladas'],
    descuentos: ['descuento', 'descuentos', 'rebaja', 'rebajas', 'promociones dadas'],
    caja: ['caja', 'corte de caja', 'cuanto efectivo', 'cuanto hay en caja', 'cierre de caja', 'cuadrar caja', 'arqueo'],
    fecha: ['que dia es hoy', 'que fecha es', 'fecha de hoy', 'que hora es']
  };
  const SUGERIDAS = ['¿Cómo me fue este mes?', '¿Qué debo comprar?', '¿Cómo está mi negocio?', '¿Qué es lo que más se vende?', '¿Qué no se vende?', '¿En qué estoy gastando más?', '¿Cuánto necesito vender para no perder?', 'Compara este mes con el anterior', '¿Cuánto vale mi inventario?', '¿Cuál es mi mejor día?', 'Dame un plan para vender más', 'Informe del mes'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const NUMEROS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, quince: 15, veinte: 20, treinta: 30, sesenta: 60, noventa: 90 };
  const STOP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'con', 'para', 'por', 'unidad', 'bolsa', 'litro', 'rollos', 'paquete', 'kg', 'lb', 'ml', 'g', '1', 'l', 'mas', 'que', 'como']);
  const DEBILES = new Set(['ventas', 'vendi', 'vendido', 'queda', 'quedan', 'cliente', 'horas', 'top', 'cuentas', 'precio', 'precios', 'pisto', 'plata', 'dinero', 'meta', 'nota', 'contra', 'ok', 'vale', 'listo', 'luz', 'agua', 'renta', 'ticket', 'caja', 'limpio', 'neto', 'falta', 'stock', 'servicios', 'categoria']);
  /* Glosario: términos que la IA puede explicar */
  const TERMINOS = [
    ['punto de equilibrio', 'equilibrio'], ['punto de reorden', 'reorden'], ['ganancia bruta', 'bruta'], ['utilidad bruta', 'bruta'], ['ganancia neta', 'neta'], ['utilidad neta', 'neta'],
    ['ticket promedio', 'ticket'], ['clasificacion abc', 'abc'], ['stock minimo', 'minimo'], ['flujo de caja', 'flujo'], ['margen', 'margen'], ['utilidad', 'neta'], ['ganancia', 'neta'],
    ['rotacion', 'rotacion'], ['abc', 'abc'], ['reorden', 'reorden'], ['equilibrio', 'equilibrio'], ['merma', 'merma'], ['inventario', 'inventario'], ['costo', 'costo'], ['ticket', 'ticket'], ['tendencia', 'tendencia'], ['minimo', 'minimo']
  ];
  /* Cómo usar la app: palabras → guía de pasos */
  const GUIAS = [
    [/anul|devol|cancel/, 'anular'], [/respald|copia de seguridad|backup|recuperar mis datos|guardar mis datos/, 'respaldo'], [/instal|descargar la app|poner en el celular/, 'instalar'],
    [/categor/, 'categoria'], [/entrada|mercaderia|llego|compra a proveedor|surtido/, 'entrada'], [/ajust|conteo|merma/, 'ajuste'], [/gasto|pago de/, 'gasto'], [/cliente/, 'cliente'],
    [/precio/, 'precio'], [/report|export|imprim|csv|excel/, 'reporte'], [/demo|ficticio|prueba/, 'demo'], [/producto|articulo/, 'producto'], [/venta|vender|cobr/, 'venta'], [/voz|escuchar|hablar|leer/, 'voz']
  ];
  let ultimo = null, ultimoProd = null; // contexto de la pregunta anterior

  /* ---------- 1. Entender ---------- */
  function intencion(t) {
    const pal = t.split(' ');
    let mejor = { k: null, p: 0 };
    for (const [k, claves] of Object.entries(INTENCIONES)) {
      let p = 0;
      for (const c of claves) {
        if (c.includes(' ')) { if ((' ' + t + ' ').includes(' ' + c + ' ')) p += 2 + c.split(' ').length; }
        else if (pal.includes(c)) p += DEBILES.has(c) ? 1 : 2;
        else if (c.length >= 6 && pal.some(w => w.length >= 5 && parecido(w, c) >= 0.85)) p += 1;
      }
      if (p > mejor.p) mejor = { k, p };
    }
    return mejor;
  }
  function producto(t) {
    const pal = t.split(' ').filter(w => w.length >= 3 && !STOP.has(w));
    let mejor = null, mp = 0;
    for (const p of DB.data.productos) {
      const toks = normalizar(p.nombre).split(' ').filter(w => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w));
      let s = 0;
      toks.forEach(tk => { if (pal.some(w => w === tk || w === tk + 's' || tk === w + 's' || w === tk + 'es' || (tk.length >= 5 && w.length >= 4 && parecido(w, tk) >= 0.8))) s++; });
      const sc = s / Math.max(1, toks.length) + s;
      if (s > 0 && sc > mp) { mp = sc; mejor = p; }
    }
    return mejor;
  }
  function periodo(t) {
    let m;
    t = t.split(' ').map(w => NUMEROS[w] !== undefined ? String(NUMEROS[w]) : w).join(' ');
    if (/\b(anteayer|antier)\b/.test(t)) { const d = isoLocal(sumarDias(Date.now(), -2)); const r = An.rango('custom', d, d); r.etq = 'Anteayer'; return r; }
    if (/\bhoy\b|\beste dia\b/.test(t)) return An.rango('hoy');
    if (/\bayer\b/.test(t)) return An.rango('ayer');
    if (/semana pasada|semana anterior/.test(t)) return An.rango('semAnt');
    if ((m = t.match(/ultim[oa]s? (\d+) (dias?|semanas?|meses?)/))) {
      const n = Math.max(1, Math.min(365, +m[1] * (m[2].startsWith('semana') ? 7 : m[2].startsWith('mes') ? 30 : 1)));
      const r = An.rango('custom', isoLocal(sumarDias(Date.now(), -(n - 1))), isoLocal(Date.now())); r.etq = `Últimos ${n} días`; return r;
    }
    if (/quincena/.test(t)) { const r = An.rango('custom', isoLocal(sumarDias(Date.now(), -14)), isoLocal(Date.now())); r.etq = 'Últimos 15 días'; return r; }
    if (/ultima semana|7 dias/.test(t)) return An.rango('7d');
    if (/esta semana|\bsemana\b/.test(t)) return An.rango('semana');
    if (/mes pasado|mes anterior/.test(t)) return An.rango('mesAnt');
    if (/ultimo mes|30 dias/.test(t)) return An.rango('30d');
    if (/trimestre|3 meses|90 dias/.test(t)) return An.rango('90d');
    if (/\bano\b|este ano/.test(t)) return An.rango('anio');
    for (let i = 0; i < 12; i++) if (new RegExp('\\b' + MESES[i] + '\\b').test(t)) {
      const hoy = new Date(); let y = hoy.getFullYear(); if (i > hoy.getMonth()) y--;
      const a = new Date(y, i, 1), b = new Date(y, i + 1, 0);
      const r = An.rango('custom', isoLocal(a), isoLocal(b)); r.etq = MESES[i][0].toUpperCase() + MESES[i].slice(1) + ' ' + y; return r;
    }
    if (/\bmes\b|lo que va del mes/.test(t)) return An.rango('mes');
    return null;
  }
  function termino(t) {
    const tt = ' ' + t + ' ';
    for (const [f, k] of TERMINOS) if (tt.includes(' ' + f + ' ')) return k;
    return null;
  }
  function guia(t) {
    if (!/\b(como|donde|pasos|ensename|explicame como|quiero|necesito)\b/.test(t)) return null;
    if (!/(registr|agreg|anot|crear|creo|ingres|instal|anul|borr|elimin|cambi|edit|modific|respald|export|imprim|cobr|hago una|hacer una|hago un|hacer un|meter|meto|pongo|poner|subir|descarg|devuelv|cancel|activar|uso|usar|funciona la voz|escuch)/.test(t)) return null;
    for (const [re, k] of GUIAS) if (re.test(t)) return k;
    return null;
  }

  /* ---------- 2. Responder ---------- */
  // Cada respuesta: { intro, datos:[], sug:[], lim, calc, tabla:{cols, filas} }
  const R = {};
  const pnom = r => r.etq.toLowerCase();
  const enP = r => { const e = r.etq.toLowerCase(); return /^(hoy|ayer|anteayer)$/.test(e) ? e : /^últimos/.test(e) ? 'en los ' + e : /^(mes anterior)$/.test(e) ? 'en el mes anterior' : /^semana anterior$/.test(e) ? 'en la semana anterior' : 'en ' + e; };
  const flecha = c => c === null ? '' : c >= 0 ? `${pct(c, 0)} más` : `${pct(-c, 0)} menos`;

  R.saludo = () => {
    const h = new Date().getHours(), s = h < 12 ? '¡Buenos días!' : h < 19 ? '¡Buenas tardes!' : '¡Buenas noches!';
    const hoy = An.resumen(An.rango('hoy')), recs = An.recomendaciones().filter(r => r.nivel === 'alta');
    return { intro: `${s} Soy tu Asistente IA. ${hoy.tickets ? `Hoy llevas ${money(hoy.ingresos)} en ${plural(hoy.tickets, 'venta', 'ventas')}.` : 'Hoy todavía no hay ventas registradas.'} ${recs.length ? `Tengo ${plural(recs.length, 'aviso importante', 'avisos importantes')} para ti; pregúntame "¿qué debo comprar?" o "dame un plan".` : '¿En qué te ayudo?'}` };
  };
  R.gracias = () => ({ intro: '¡Con mucho gusto! Aquí estoy cuando necesites revisar tus números.' });
  R.ayuda = () => ({ intro: 'Puedo explicarte tus números en palabras sencillas. Por ejemplo, pregúntame:', datos: ['Cómo te fue hoy, esta semana, este mes o en un mes específico.', 'Qué productos debes comprar y cuántos.', 'Qué es lo que más se vende y qué no se vende.', 'Cuánto ganaste y qué productos te dejan poca ganancia.', 'En qué estás gastando más.', 'Cuáles son tus mejores días y horas.', 'Cómo va un producto: "¿cómo va el café?"', 'Un plan con ideas para vender más, o el informe completo del mes.', 'Cómo está tu negocio (calificación), cuánto necesitas vender para no perder y cuánto vale tu inventario.', 'Comparar periodos, precios sugeridos, corte de caja y qué significa un término ("¿qué es el margen?").', 'Cómo usar la app: "¿cómo registro una venta?", "¿cómo hago un respaldo?".', 'Preparar una venta hablando o escribiendo: "vendí 3 cafés y 2 leches" (tú confirmas y cobras).'], lim: 'Solo trabajo con lo que registras en el sistema. Toca "Escuchar" para oír mis respuestas, o el micrófono para preguntarme hablando.' });
  R.limites = () => ({ intro: 'Te cuento con honestidad cómo trabajo:', datos: ['Todos los números que te doy salen de las ventas, productos y gastos que registras. No invento cifras.', 'Funciono dentro de tu dispositivo: tus datos no se envían a internet.', 'Mis estimaciones del futuro son aproximadas: se basan en cómo vendiste en las últimas semanas.', 'Mis consejos son ideas para considerar. La decisión siempre es tuya.', 'No doy asesoría de impuestos, préstamos, inversiones ni temas legales. Para eso consulta a un profesional.'], lim: 'Si registras todo, mis respuestas serán más precisas.' });

  R.resumen = (r) => {
    r = r || An.rango('mes');
    const ant = An.anterior(r), a = An.resumen(r), b = An.resumen(ant), c = An.cambio(a.ingresos, b.ingresos);
    if (!a.tickets) return { intro: `No encontré ventas registradas ${enP(r)}.`, sug: ['Prueba con otro periodo, por ejemplo "últimos 30 días".'] };
    const top = An.porProducto(r)[0];
    return {
      intro: `${r.etq}: vendiste ${money(a.ingresos)} en ${plural(a.tickets, 'venta', 'ventas')}${c !== null ? `, ${flecha(c)} que en ${ant.etq} (${money(b.ingresos)})` : ''}.`,
      datos: [`Ganancia sobre lo vendido: ${money(a.utilBruta)} (margen de ${pct(a.margen, 0)}).`, `Gastos del negocio: ${money(a.gastos)}.`, `Lo que te queda después de gastos: ${money(a.utilNeta)}.`, `Cada cliente gastó en promedio ${money(a.ticketProm)}.`, top ? `Tu producto que más dinero trajo: ${top.nombre} (${money(top.ingresos)}).` : ''].filter(Boolean),
      sug: a.utilNeta < 0 ? ['Tus gastos fueron mayores que tu ganancia en este periodo. Podrías revisar los gastos más grandes y los productos con poca ganancia.'] : c !== null && c < -0.1 ? ['Tus ventas bajaron. Podrías revisar si faltaron productos de los que más se venden.'] : ['Vas bien. Podrías asegurarte de no quedarte sin tus productos más vendidos.'],
      calc: `Ventas = suma de ventas completadas (${fFecha(r.a)} a ${fFecha(r.b - 1)}). Ganancia = ventas − costo de lo vendido. Lo que te queda = ganancia − gastos. Se compara con ${ant.etq}.`,
      lim: [r.b > Date.now() ? 'El periodo incluye el día de hoy, que todavía no termina.' : '', a.gastos === 0 ? 'No hay gastos registrados en este periodo; si tuviste gastos, regístralos para que el cálculo sea real.' : ''].filter(Boolean).join(' ')
    };
  };
  R.ganancia = (r) => {
    r = r || An.rango('mes');
    const a = An.resumen(r);
    if (!a.tickets) return { intro: `No hay ventas ${enP(r)} para calcular ganancias.` };
    const pp = An.porProducto(r), mej = [...pp].sort((x, y) => y.ganancia - x.ganancia).slice(0, 5), bajos = pp.filter(x => x.margen < 0.15 && x.unidades > 0);
    return {
      intro: `${r.etq}: tu ganancia sobre lo vendido fue de ${money(a.utilBruta)}. De cada ${money(100)} que vendes, te quedan ${money(a.margen * 100)} antes de gastos.`,
      datos: [`Después de pagar ${money(a.gastos)} de gastos, te quedan ${money(a.utilNeta)}.`, ...mej.map(x => `${x.nombre}: te dejó ${money(x.ganancia)} (margen ${pct(x.margen, 0)}).`)],
      sug: bajos.length ? [`${bajos.map(x => x.nombre).join(', ')} te ${bajos.length > 1 ? 'dejan' : 'deja'} menos del 15 % de ganancia. Podrías revisar su precio o su costo de compra.`] : ['Tus márgenes se ven sanos. Podrías dar más visibilidad a los productos que más ganancia te dejan.'],
      calc: 'Ganancia por producto = (precio de venta − costo) × unidades vendidas. Margen = ganancia ÷ ventas.'
    };
  };
  R.gastos = (r, t = '') => {
    const dado = !!r;
    r = r || An.rango('mes');
    const cat = [...new Set(DB.data.gastos.map(g => g.categoria))].find(c => normalizar(c).split(' ').some(w => w.length >= 3 && (' ' + t + ' ').includes(' ' + w + ' ')));
    if (cat) {
      if (!dado && !An.gastos(r).some(g => g.categoria === cat)) r = An.rango('30d'); // sin periodo y nada este mes: últimos 30 días
      const gs = An.gastos(r).filter(g => g.categoria === cat), tot = gs.reduce((s, g) => s + g.monto, 0), ant = An.gastos(An.anterior(r)).filter(g => g.categoria === cat).reduce((s, g) => s + g.monto, 0);
      if (!gs.length) return { intro: `No hay gastos de ${cat.toLowerCase()} ${enP(r)}.` };
      return { intro: `${r.etq}: pagaste ${money(tot)} en ${cat.toLowerCase()} (${plural(gs.length, 'pago', 'pagos')})${ant ? `; en el periodo anterior fueron ${money(ant)}` : ''}.`, tabla: { cols: ['Fecha', 'Descripción', 'Monto'], filas: gs.sort((a, b) => b.fecha - a.fecha).slice(0, 8).map(g => [fCorta(g.fecha), g.descripcion || '—', money(g.monto)]) }, sug: ant && tot > ant * 1.2 ? [`Subió ${pct((tot - ant) / ant, 0)}; podrías revisar a qué se debe.`] : [], calc: 'Suma de los gastos registrados en esa categoría.' };
    }
    const g = An.gastosPorCategoria(r), tot = g.reduce((s, x) => s + x.v, 0), ant = An.gastosPorCategoria(An.anterior(r)), tAnt = ant.reduce((s, x) => s + x.v, 0);
    if (!tot) return { intro: `No hay gastos registrados ${enP(r)}.`, sug: ['Registra renta, luz, sueldos y otros gastos para conocer tu ganancia real.'] };
    const ing = An.resumen(r).ingresos, mA = new Map(ant.map(x => [x.etq, x.v]));
    const subidas = g.filter(x => (mA.get(x.etq) || 0) > 0 && (x.v - mA.get(x.etq)) / mA.get(x.etq) >= 0.2);
    return {
      intro: `${r.etq}: gastaste ${money(tot)}${tAnt ? `, ${flecha(An.cambio(tot, tAnt))} que en el periodo anterior` : ''}.${ing ? ` Eso equivale al ${pct(tot / ing, 0)} de lo que vendiste.` : ''}`,
      tabla: { cols: ['Categoría', 'Monto', '% del total'], filas: g.map(x => [x.etq, money(x.v), pct(x.v / tot, 0)]) },
      sug: subidas.length ? subidas.map(x => `El gasto en ${x.etq.toLowerCase()} subió de ${money(mA.get(x.etq))} a ${money(x.v)}. Podrías revisar a qué se debe.`) : [`Tu gasto más grande es ${g[0].etq.toLowerCase()}. Si quieres ahorrar, ahí es donde más se nota.`],
      calc: 'Suma de gastos registrados por categoría en el periodo, comparada con el mismo número de días anteriores.'
    };
  };
  R.comprar = () => {
    const recs = An.recomendaciones().filter(x => x.tipo === 'stock');
    const bajos = DB.data.productos.filter(p => p.activo !== false && p.unidad !== 'servicio' && p.stock <= (p.stockMin ?? 0));
    if (!recs.length && !bajos.length) return { intro: '¡Buenas noticias! Con el ritmo de ventas actual, ningún producto necesita pedido urgente.', sug: ['Revisa de nuevo en unos días o después de ventas grandes.'], calc: 'Se compara el stock de cada producto con su punto de reorden (venta diaria promedio × días que tarda el proveedor + stock mínimo).' };
    const filas = recs.map(x => { const p = DB.get('productos', x.pid), d = An.datosProducto(p); return [p.nombre, num(p.stock), num(d.prom, 1) + '/día', isFinite(d.diasRest) ? '≈ ' + Math.round(d.diasRest) + ' días' : '—', num(d.sugerido)]; });
    const urg = recs.filter(x => x.nivel === 'alta');
    return {
      intro: urg.length ? `Hay ${plural(urg.length, 'producto que necesita', 'productos que necesitan')} pedido pronto: ${urg.map(x => DB.get('productos', x.pid).nombre).join(', ')}.` : `Te recomiendo revisar ${recs.length === 1 ? '1 producto que se está' : num(recs.length) + ' productos que se están'} acercando a su punto de pedido.`,
      tabla: filas.length ? { cols: ['Producto', 'Quedan', 'Vendes', 'Alcanza', 'Pedir'], filas } : null,
      datos: bajos.filter(p => !recs.some(r => r.pid === p.id)).map(p => `${p.nombre} está en su mínimo (${p.stock}), pero no ha tenido ventas recientes; quizá no urge pedirlo.`),
      sug: ['La cantidad a pedir cubre lo que tarda tu proveedor más una semana de ventas. Ajústala según tu espacio y tu dinero disponible.'],
      calc: 'Promedio diario = unidades vendidas en los últimos 30 días ÷ 30. Alcanza = stock ÷ promedio. Pedir = promedio × (días de entrega + 7) − stock.',
      lim: 'Si viene una temporada especial (fiestas, inicio de clases), podrías necesitar más de lo sugerido.'
    };
  };
  R.top = (r) => {
    r = r || An.rango('mes');
    const pp = An.porProducto(r).sort((a, b) => b.unidades - a.unidades).slice(0, 5);
    if (!pp.length) return { intro: `No hay ventas ${enP(r)}.` };
    return {
      intro: `${r.etq}: tu producto estrella es ${pp[0].nombre}, con ${plural(pp[0].unidades, 'unidad vendida', 'unidades vendidas')}.`,
      tabla: { cols: ['#', 'Producto', 'Unidades', 'Ventas', 'Ganancia'], filas: pp.map((x, i) => [i + 1, x.nombre, num(x.unidades), money(x.ingresos), money(x.ganancia)]) },
      sug: ['Podrías tener estos productos siempre a la vista y cerca de la caja, y nunca dejar que se agoten.', 'También podrías combinarlos con productos que se venden poco, en un combo.'],
      calc: 'Ordenado por unidades vendidas en el periodo.'
    };
  };
  R.lentos = (r) => {
    r = r || An.rango('30d');
    const vend = new Map(An.porProducto(r).map(x => [x.productoId, x]));
    const act = DB.data.productos.filter(p => p.activo !== false && p.unidad !== 'servicio');
    const cero = act.filter(p => !vend.has(p.id) && p.stock > 0);
    const pocos = act.filter(p => vend.has(p.id)).map(p => ({ p, u: vend.get(p.id).unidades })).sort((a, b) => a.u - b.u).slice(0, 3);
    const parado = cero.reduce((s, p) => s + p.stock * p.costo, 0);
    return {
      intro: cero.length ? `${plural(cero.length, 'producto no tuvo', 'productos no tuvieron')} ninguna venta ${enP(r)}. Tienes ${money(parado)} de dinero parado en ellos.` : `Todos tus productos tuvieron al menos una venta ${enP(r)}.`,
      datos: [...cero.map(p => `${p.nombre}: 0 ventas, ${plural(p.stock, 'unidad', 'unidades')} en bodega (${money(p.stock * p.costo)}).`), ...pocos.map(x => `${x.p.nombre}: solo ${plural(x.u, 'unidad vendida', 'unidades vendidas')}.`)],
      sug: cero.length ? ['Podrías hacer una oferta (por ejemplo, 2×1 o descuento), armar un combo con tu producto estrella, o dejar de comprarlos hasta vender lo que tienes.'] : ['Podrías revisar los que menos se venden antes de volver a comprarlos.'],
      calc: 'Productos activos sin unidades vendidas en el periodo. Dinero parado = stock × costo.'
    };
  };
  R.dias = (r) => {
    r = r || An.rango('90d');
    const ds = An.porDiaSemana(r).filter(d => d.dias), hs = An.porHora(r).filter(h => h.n);
    if (!hs.length) return { intro: `No hay ventas ${enP(r)} para analizar días y horas.` };
    const mejor = [...ds].sort((a, b) => b.prom - a.prom)[0], peor = [...ds].sort((a, b) => a.prom - b.prom)[0];
    const hTop = [...hs].sort((a, b) => b.n - a.n).slice(0, 3).sort((a, b) => a.h - b.h);
    return {
      intro: `Tu mejor día es el ${DIAS_SEM[mejor.d].toLowerCase()}, con ${money(mejor.prom)} de venta promedio. El más flojo es el ${DIAS_SEM[peor.d].toLowerCase()} (${money(peor.prom)}).`,
      datos: [`Las horas con más clientes: ${hTop.map(h => `${h.h}:00 a ${h.h + 1}:00`).join(', ')}.`, ...ds.map(d => `${DIAS_SEM[d.d]}: ${money(d.prom)} en promedio.`)],
      sug: [`Podrías reforzar la atención y tener todo surtido en esas horas pico.`, `El ${DIAS_SEM[peor.d].toLowerCase()} podría ser buen día para una promoción.`],
      calc: `Venta promedio por día de la semana = ventas de ese día ÷ número de veces que hubo ese día en el periodo (${r.etq.toLowerCase()}). Horas: número de ventas por hora.`
    };
  };
  R.tendencia = () => {
    if (An.diasConDatos() < 21) return { intro: 'Necesito al menos 3 semanas de ventas para ver una tendencia.', lim: 'Sigue registrando tus ventas cada día.' };
    const t = An.tendencia(28), sube = t.porSemana > 0.02, baja = t.porSemana < -0.02;
    return {
      intro: sube ? `Tus ventas van en aumento: crecen alrededor de ${pct(t.porSemana, 0)} por semana.` : baja ? `Tus ventas vienen bajando: alrededor de ${pct(-t.porSemana, 0)} por semana.` : 'Tus ventas se mantienen estables en las últimas 4 semanas.',
      datos: [`Vendes en promedio ${money(t.promDiario)} al día.`, `Si todo sigue igual, en los próximos 7 días podrías vender alrededor de ${money(t.estimado7)}.`],
      sug: baja ? ['Podrías revisar si faltan productos, si cambió algo cerca de tu negocio, o probar una promoción.'] : ['Podrías aprovechar para asegurar inventario de tus productos estrella.'],
      calc: 'Tendencia: línea recta ajustada a las ventas diarias de las últimas 4 semanas. Estimación: promedio de cada día de la semana de las últimas 4 semanas.',
      lim: 'Es una estimación, no una garantía. Fechas especiales, clima o competencia pueden cambiar el resultado.'
    };
  };
  R.clientes = (r) => {
    r = r || An.rango('90d');
    const cs = An.porCliente(r).slice(0, 5), vs = An.ventas(r), con = vs.filter(v => v.clienteId).length;
    if (!cs.length) return { intro: `No hay ventas con cliente registrado ${enP(r)}.`, sug: ['Al cobrar, puedes elegir el cliente para conocer a tus compradores frecuentes.'] };
    return {
      intro: `${r.etq}: tu mejor cliente es ${cs[0].nombre}, con ${money(cs[0].total)} en ${plural(cs[0].n, 'compra', 'compras')}.`,
      tabla: { cols: ['Cliente', 'Compras', 'Total', 'Última'], filas: cs.map(c => [c.nombre, num(c.n), money(c.total), fCorta(c.ultima)]) },
      sug: ['Podrías premiar a tus clientes frecuentes (un pequeño descuento o un regalo) para que sigan volviendo.'],
      lim: `Solo ${pct(vs.length ? con / vs.length : 0, 0)} de las ventas tienen cliente registrado; el análisis incluye solo esas.`
    };
  };
  R.metodo = (r) => {
    r = r || An.rango('mes');
    const m = An.porMetodo(r), tot = m.reduce((s, x) => s + x.v, 0);
    if (!tot) return { intro: `No hay ventas ${enP(r)}.` };
    return { intro: `${r.etq}: la mayoría de tus ventas se pagan con ${m[0].etq.toLowerCase()} (${pct(m[0].v / tot, 0)}).`, datos: m.map(x => `${x.etq}: ${money(x.v)} (${pct(x.v / tot, 0)}).`), sug: ['Si casi todo es en efectivo, haz cortes de caja frecuentes para mayor seguridad.'] };
  };
  R.producto = (p, r) => {
    r = r || An.rango('mes');
    const d = An.datosProducto(p), pp = An.porProducto(r), x = pp.find(o => o.productoId === p.id), rank = [...pp].sort((a, b) => b.unidades - a.unidades).findIndex(o => o.productoId === p.id) + 1;
    const est = An.estadoStock(p);
    const datos = [`Existencias: ${plural(p.stock, 'unidad', 'unidades')} (mínimo ${p.stockMin ?? 0}) — ${est.txt.toLowerCase()}.`, `Precio ${money(p.precio)}, costo ${money(p.costo)}: ganas ${money(p.precio - p.costo)} por unidad (${pct(d.margen, 0)}).`];
    if (x) datos.push(`${r.etq}: ${plural(x.unidades, 'unidad vendida', 'unidades vendidas')}, ${money(x.ingresos)} en ventas y ${money(x.ganancia)} de ganancia. Es el #${rank} en unidades.`);
    else datos.push(`${r.etq}: no tuvo ventas.`);
    if (d.prom > 0) datos.push(`Vendes como ${num(d.prom, 1)} al día; lo que tienes alcanza para unos ${Math.round(d.diasRest)} días.`);
    const sug = [];
    if (d.prom > 0 && p.stock <= d.punto) sug.push(`Podrías pedir unas ${d.sugerido} unidades pronto.`);
    if (d.margen < 0.15) sug.push('Su ganancia es baja; podrías revisar el precio o el costo.');
    if (!x && p.stock > 0) sug.push('No se está vendiendo; podrías ponerlo en oferta o en un combo.');
    if (!sug.length) sug.push('Este producto va bien; mantén su inventario arriba del mínimo.');
    return { intro: `Esto es lo que sé de ${p.nombre}:`, datos, sug, calc: `Promedio diario = unidades vendidas en ${d.dias} días ÷ ${d.dias}. Días que alcanza = stock ÷ promedio. Punto de reorden = ${d.prom.toFixed(2)} × ${d.repo} + ${d.min} = ${d.punto.toFixed(1)}.` };
  };
  R.plan = () => {
    const recs = An.recomendaciones(), r = An.rango('30d'), pp = An.porProducto(r).sort((a, b) => b.unidades - a.unidades), ds = An.porDiaSemana(An.rango('90d')).filter(d => d.dias);
    const pasos = [];
    recs.filter(x => x.nivel === 'alta').slice(0, 3).forEach(x => pasos.push(x.sug.replace(/^Podrías /, '') + ` (${x.titulo.toLowerCase()})`));
    if (pp[0]) pasos.push(`cuidar tu producto estrella, ${pp[0].nombre}: que siempre esté visible y nunca se agote`);
    const quietos = recs.filter(x => x.tipo === 'quieto');
    if (quietos.length && pp[0]) pasos.push(`armar un combo de ${pp[0].nombre} con ${DB.get('productos', quietos[0].pid).nombre} para mover lo que no se vende`);
    const bajos = recs.filter(x => x.tipo === 'margen'); if (bajos.length) pasos.push(`revisar el precio de ${bajos.map(x => DB.get('productos', x.pid)?.nombre).filter(Boolean).join(', ')}`);
    if (ds.length) { const peor = [...ds].sort((a, b) => a.prom - b.prom)[0]; pasos.push(`hacer una promoción los ${DIAS_SEM[peor.d].toLowerCase()}, que es tu día más flojo`); }
    const g = recs.filter(x => x.tipo === 'gasto'); if (g.length) pasos.push(g[0].sug.replace(/^Podrías /, '').replace(/\.$/, '') + ` (${g[0].titulo.toLowerCase()})`);
    pasos.push('registrar todas las ventas y gastos, para que mis consejos sean más precisos');
    return { intro: 'Este es un plan sencillo basado en tus datos. Son ideas para que tú decidas:', sug: pasos.map((p, i) => `${i + 1}. ${p[0].toUpperCase()}${p.slice(1).replace(/\.$/, '')}.`), lim: 'Cada idea sale de una regla aplicada a tus números; abre "Recomendaciones" para ver el cálculo de cada una. La decisión final siempre es tuya.' };
  };
  R.informe = (r) => {
    r = r || An.rango('mes');
    const res = R.resumen(r), top = R.top(r), gas = R.gastos(r), recs = An.recomendaciones();
    return {
      intro: `Informe de ${pnom(r)}. ${res.intro}`,
      datos: [...(res.datos || []), top.intro, gas.intro],
      sug: recs.slice(0, 5).map(x => `${x.titulo}: ${x.sug}`),
      calc: res.calc,
      lim: 'Este informe resume solo los datos registrados. No sustituye la revisión de un contador.'
    };
  };

  /* ---------- Respuestas adicionales ---------- */
  R.despedida = () => ({ intro: '¡Hasta pronto! Que te vaya muy bien con las ventas. Aquí estaré cuando quieras revisar tus números.' });
  R.identidad = () => ({ intro: 'Soy el Asistente IA de tu negocio: un asistente que funciona dentro de esta app, sin internet.', datos: ['Leo tus ventas, productos, inventario y gastos registrados.', 'Calculo promedios, tendencias, márgenes y puntos de reorden.', 'Te explico los resultados en palabras sencillas y en voz alta si lo necesitas.'], lim: 'No soy una persona ni un asesor financiero: mis respuestas son orientativas y la decisión siempre es tuya.' });
  R.fecha = () => ({ intro: `Hoy es ${new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} y son las ${fHora(Date.now()).replace(/\.$/, '')}.` });

  R.comparar = (r) => {
    r = r || An.rango('mes');
    const ant = An.anterior(r);
    const a = An.resumen(r), b = An.resumen(ant);
    if (!a.tickets && !b.tickets) return { intro: `No hay ventas ${enP(r)} ni en el periodo anterior para comparar.` };
    const fila = (n, x, y, f = money) => { const c = An.cambio(x, y); return [n, f(x), f(y), c === null ? '—' : (c >= 0 ? '+' : '−') + pct(Math.abs(c), 0)]; };
    const c = An.cambio(a.ingresos, b.ingresos);
    return {
      intro: `${r.etq} contra ${ant.etq} (${fFecha(ant.a)} – ${fFecha(ant.b - 1)}): ${c === null ? 'no había ventas antes para comparar.' : c >= 0 ? `vendiste ${pct(c, 0)} más.` : `vendiste ${pct(-c, 0)} menos.`}`,
      tabla: { cols: ['Indicador', 'Ahora', 'Antes', 'Cambio'], filas: [fila('Ventas', a.ingresos, b.ingresos), fila('Ganancia bruta', a.utilBruta, b.utilBruta), fila('Gastos', a.gastos, b.gastos), fila('Ganancia neta', a.utilNeta, b.utilNeta), fila('Número de ventas', a.tickets, b.tickets, num), fila('Ticket promedio', a.ticketProm, b.ticketProm)] },
      sug: [c !== null && c < 0 ? 'Podrías revisar qué productos vendieron menos que antes y si alguno estuvo agotado.' : 'Podrías mantener surtidos los productos que impulsaron el crecimiento.'],
      calc: r.tipo === 'mes' ? 'Se compara lo que va del mes (desde el día 1) con los mismos días del mes pasado.' : r.tipo === 'semana' ? 'Se compara lo que va de la semana (desde el lunes) con los mismos días de la semana pasada.' : 'Se compara el periodo elegido con el mismo número de días justo antes.',
      lim: r.b > Date.now() ? 'El periodo actual incluye hoy, que todavía no termina.' : ''
    };
  };
  R.valor = () => {
    const ps = DB.data.productos.filter(p => p.activo !== false && p.unidad !== 'servicio');
    if (!ps.length) return { intro: 'Todavía no tienes productos con inventario registrados.' };
    const vc = ps.reduce((s, p) => s + Math.max(0, p.stock) * p.costo, 0), vp = ps.reduce((s, p) => s + Math.max(0, p.stock) * p.precio, 0);
    const top = [...ps].sort((a, b) => b.stock * b.costo - a.stock * a.costo).slice(0, 5);
    return {
      intro: `Tu inventario vale ${money(vc)} a precio de costo. Si lo vendieras todo a tu precio actual, serían ${money(vp)}.`,
      datos: [`Tienes ${plural(ps.reduce((s, p) => s + Math.max(0, p.stock), 0), 'unidad', 'unidades')} en ${plural(ps.length, 'producto', 'productos')}.`, `Ganancia posible si vendes todo: ${money(vp - vc)}.`],
      tabla: { cols: ['Producto', 'Unidades', 'Valor al costo'], filas: top.map(p => [p.nombre, num(p.stock), money(p.stock * p.costo)]) },
      sug: ['Los productos con más dinero invertido y pocas ventas son los primeros a revisar para no tener dinero parado.'],
      calc: 'Valor al costo = existencia × costo de cada producto. Valor a precio = existencia × precio de venta.'
    };
  };
  R.ticket = (r) => {
    r = r || An.rango('mes');
    const a = An.resumen(r), b = An.resumen(An.anterior(r));
    if (!a.tickets) return { intro: `No hay ventas ${enP(r)}.` };
    const c = An.cambio(a.ticketProm, b.ticketProm);
    return { intro: `${r.etq}: cada venta fue en promedio de ${money(a.ticketProm)}${c === null ? '' : `, ${flecha(c)} que antes (${money(b.ticketProm)})`}.`, datos: [`Ventas: ${num(a.tickets)}, con ${plural(a.unidades, 'artículo', 'artículos')} en total (${num(a.unidades / a.tickets, 1)} por venta).`], sug: ['Para subir el ticket promedio podrías ofrecer un producto complementario al cobrar o armar combos.'], calc: 'Ticket promedio = total vendido ÷ número de ventas.' };
  };
  R.categorias = (r) => {
    r = r || An.rango('mes');
    const cs = An.porCategoria(r), tot = cs.reduce((s, c) => s + c.ingresos, 0);
    if (!tot) return { intro: `No hay ventas ${enP(r)}.` };
    const mg = [...cs].sort((a, b) => (b.ganancia / (b.ingresos || 1)) - (a.ganancia / (a.ingresos || 1)))[0];
    return { intro: `${r.etq}: la categoría que más vende es ${cs[0].etq} (${pct(cs[0].ingresos / tot, 0)} de tus ventas).`, tabla: { cols: ['Categoría', 'Ventas', '% del total', 'Ganancia'], filas: cs.map(c => [c.etq, money(c.ingresos), pct(c.ingresos / tot, 0), money(c.ganancia)]) }, sug: [`La categoría con mejor margen es ${mg.etq}; podrías darle más espacio o visibilidad.`], calc: 'Suma de ventas y ganancia de los productos de cada categoría.' };
  };
  R.equilibrio = () => {
    const r = An.rango('30d'), a = An.resumen(r);
    if (!a.tickets) return { intro: 'Necesito ventas registradas para calcular cuánto debes vender.' };
    if (!a.gastos) return { intro: 'No hay gastos registrados en los últimos 30 días, así que no puedo calcular tu punto de equilibrio.', sug: ['Registra renta, luz, sueldos y otros gastos para poder calcularlo.'] };
    if (a.margen <= 0) return { intro: 'Tu margen es cero o negativo: con los precios actuales ninguna cantidad de ventas cubre los gastos.', sug: ['Podrías revisar tus precios y costos cuanto antes.'] };
    const nec = a.gastos / a.margen, dia = nec / 30, ok = a.ingresos >= nec;
    return {
      intro: `Para cubrir tus gastos necesitas vender alrededor de ${money(nec)} al mes (unos ${money(dia)} al día).`,
      datos: [`Gastos de los últimos 30 días: ${money(a.gastos)}.`, `De cada ${money(100)} que vendes te quedan ${money(a.margen * 100)} para cubrir gastos (margen ${pct(a.margen, 0)}).`, `En los últimos 30 días vendiste ${money(a.ingresos)}: ${ok ? `${money(a.ingresos - nec)} por encima del mínimo. ¡Vas cubriendo tus gastos!` : `te faltaron ${money(nec - a.ingresos)} para cubrirlos.`}`],
      sug: [ok ? 'Podrías usar lo que sobra para reforzar el inventario de tus productos estrella o ahorrar.' : 'Podrías combinar dos caminos: vender un poco más (promociones, combos) y revisar los gastos más grandes.'],
      calc: `Punto de equilibrio = gastos ÷ margen = ${money(a.gastos)} ÷ ${pct(a.margen)} = ${money(nec)}.`,
      lim: 'Es una aproximación con los últimos 30 días; si tus gastos cambian mucho de un mes a otro, el resultado también.'
    };
  };
  R.salud = () => {
    const dd = An.diasConDatos();
    if (dd < 7) return { intro: 'Necesito al menos 7 días de ventas para darte un diagnóstico del negocio.' };
    const a = An.resumen(An.rango('30d')), ps = DB.data.productos.filter(p => p.activo !== false && p.unidad !== 'servicio');
    const recs = An.recomendaciones(), alert = new Set(recs.filter(x => x.tipo === 'stock').map(x => x.pid)); ps.forEach(p => { if (p.stock <= (p.stockMin ?? 0)) alert.add(p.id); });
    const quietos = recs.filter(x => x.tipo === 'quieto').length, tnd = dd >= 21 ? An.tendencia(28).porSemana : null;
    const pts = [];
    pts.push(['Margen de ganancia', a.margen >= 0.3 ? 25 : a.margen >= 0.2 ? 18 : a.margen >= 0.1 ? 10 : 3, 25, pct(a.margen, 0)]);
    pts.push(['Ganancia después de gastos', a.utilNeta > 0 ? 25 : 5, 25, money(a.utilNeta)]);
    pts.push(['Tendencia de ventas', tnd === null ? 12 : tnd >= 0 ? 20 : tnd > -0.05 ? 12 : 5, 20, tnd === null ? 'pocos datos' : (tnd >= 0 ? '+' : '−') + pct(Math.abs(tnd), 0) + '/semana']);
    const pa = ps.length ? alert.size / ps.length : 0, pq = ps.length ? quietos / ps.length : 0;
    pts.push(['Inventario sin faltantes', pa <= 0.1 ? 15 : pa <= 0.25 ? 10 : 5, 15, `${alert.size} con alerta`]);
    pts.push(['Productos que sí se venden', pq <= 0.1 ? 15 : pq <= 0.25 ? 10 : 4, 15, `${quietos} sin ventas`]);
    const total = pts.reduce((s, x) => s + x[1], 0), et = total >= 80 ? 'muy bien' : total >= 60 ? 'bien, con detalles por mejorar' : total >= 40 ? 'requiere atención' : 'en riesgo';
    const peor = [...pts].sort((x, y) => x[1] / x[2] - y[1] / y[2])[0];
    return {
      intro: `Tu negocio tiene una calificación de ${total} de 100: va ${et}.`,
      tabla: { cols: ['Aspecto', 'Dato', 'Puntos'], filas: pts.map(x => [x[0], x[3], `${x[1]} / ${x[2]}`]) },
      sug: [`Lo que más puede mejorar tu calificación: ${peor[0].toLowerCase()}.`, 'Pregúntame "dame un plan" para ver ideas concretas.'],
      calc: 'Margen (25 pts), ganancia neta positiva (25), tendencia de 4 semanas (20), productos con alerta de inventario (15) y productos sin ventas (15), con los últimos 30 días.',
      lim: 'Es un indicador orientativo del sistema, no una evaluación financiera profesional.'
    };
  };
  R.precio = (p) => {
    if (p) {
      const m = p.precio > 0 ? (p.precio - p.costo) / p.precio : 0, sug = [0.2, 0.3, 0.4].map(x => [`${pct(x, 0)} de margen`, money(Math.ceil(p.costo / (1 - x) * 2) / 2)]);
      return { intro: `${p.nombre}: lo vendes a ${money(p.precio)} y te cuesta ${money(p.costo)}. Ganas ${money(p.precio - p.costo)} por unidad (${pct(m, 0)} de margen).`, tabla: { cols: ['Si quisieras ganar…', 'El precio sería'], filas: sug }, sug: ['Antes de cambiar el precio, compáralo con lo que cobran negocios cercanos: si subes mucho, podrías vender menos.'], calc: 'Precio = costo ÷ (1 − margen deseado), redondeado a 50 centavos.', lim: 'Son opciones de referencia; el precio final lo decides tú.' };
    }
    const bajos = DB.data.productos.filter(x => x.activo !== false && x.precio > 0 && (x.precio - x.costo) / x.precio < 0.15);
    if (!bajos.length) return { intro: 'Todos tus productos tienen al menos 15 % de margen. Si quieres ver el precio de uno, pregúntame por ejemplo "¿a cuánto vendo el café?".' };
    return { intro: `${plural(bajos.length, 'producto tiene', 'productos tienen')} menos del 15 % de ganancia:`, tabla: { cols: ['Producto', 'Costo', 'Precio actual', 'Con 25 % de margen'], filas: bajos.map(x => [x.nombre, money(x.costo), money(x.precio), money(Math.ceil(x.costo / 0.75 * 2) / 2)]) }, sug: ['Podrías ajustar el precio o negociar un mejor costo con tu proveedor.'], calc: 'Precio con 25 % de margen = costo ÷ 0.75.', lim: 'Son referencias; considera también los precios de la competencia.' };
  };
  R.anuladas = (r) => {
    r = r || An.rango('mes');
    const vs = DB.data.ventas.filter(v => v.estado === 'anulada' && v.fecha >= r.a && v.fecha < r.b), tot = vs.reduce((s, v) => s + v.total, 0);
    if (!vs.length) return { intro: `No hay ventas anuladas ${enP(r)}.` };
    return { intro: `${r.etq}: ${plural(vs.length, 'venta anulada', 'ventas anuladas')} por ${money(tot)}.`, tabla: { cols: ['Folio', 'Fecha', 'Total', 'Motivo'], filas: vs.slice(0, 8).map(v => [v.folio, fCorta(v.fecha), money(v.total), v.motivo || '—']) }, sug: ['Si se repiten los motivos, podrías revisar el proceso de cobro.'] };
  };
  R.descuentos = (r) => {
    r = r || An.rango('mes');
    const vs = An.ventas(r).filter(v => v.descuento > 0), tot = vs.reduce((s, v) => s + v.descuento, 0), a = An.resumen(r);
    if (!vs.length) return { intro: `No diste descuentos ${enP(r)}.` };
    return { intro: `${r.etq}: diste ${money(tot)} en descuentos en ${plural(vs.length, 'venta', 'ventas')}.`, datos: [`Equivale al ${pct(a.ingresos ? tot / (a.ingresos + tot) : 0, 1)} de lo que habrías vendido sin descuentos.`], sug: ['Los descuentos ayudan a mover productos, pero úsalos sobre todo con lo que no se vende.'] };
  };
  R.caja = (r) => {
    r = r || An.rango('hoy');
    const vs = An.ventas(r), m = {}; vs.forEach(v => { m[v.metodo] = (m[v.metodo] || 0) + v.total; });
    const gEf = An.gastos(r).filter(g => g.metodo === 'Efectivo').reduce((s, g) => s + g.monto, 0), ef = m.Efectivo || 0;
    return { intro: `${r.etq}: entraron ${money(ef)} en efectivo por ventas${gEf ? ` y salieron ${money(gEf)} en gastos pagados en efectivo` : ''}.`, datos: [`Efectivo que debería haber de las ventas (sin contar tu fondo inicial): ${money(ef - gEf)}.`, ...Object.entries(m).map(([k, v]) => `${k}: ${money(v)}.`)], sug: ['Cuenta el efectivo y compáralo con este número; si hay diferencia, revisa las ventas del día.'], lim: 'El sistema no registra el fondo inicial de caja; súmalo tú al contar.' };
  };
  const DEF = {
    margen: 'El margen es la parte del precio que te queda como ganancia. Si vendes algo a $10 y te costó $7, ganas $3: un margen del 30 %.',
    bruta: 'La ganancia bruta es lo que vendiste menos lo que te costaron esos productos, antes de pagar gastos como renta o luz.',
    neta: 'La ganancia neta es lo que realmente te queda: ventas, menos el costo de los productos, menos los gastos del negocio.',
    ticket: 'El ticket promedio es cuánto gasta en promedio cada cliente por compra: total vendido ÷ número de ventas.',
    rotacion: 'La rotación indica qué tan rápido vendes tu inventario. Rotación alta: el producto se vende rápido. Baja: se queda en bodega.',
    abc: 'La clasificación ABC ordena tus productos por importancia: los A hacen el 80 % de tus ventas, los B el siguiente 15 % y los C el 5 % restante.',
    reorden: 'El punto de reorden es la cantidad a la que conviene volver a pedir: lo que vendes al día × los días que tarda tu proveedor + tu stock mínimo.',
    minimo: 'El stock mínimo es la cantidad más baja que quieres tener de un producto. Cuando llegas a él, el sistema te avisa.',
    equilibrio: 'El punto de equilibrio es cuánto necesitas vender para cubrir todos tus gastos sin ganar ni perder.',
    merma: 'La merma es producto que se pierde: se daña, se vence o se rompe. Se registra en Inventario → Ajuste.',
    inventario: 'El inventario es la mercadería que tienes para vender. El sistema lo descuenta solo con cada venta.',
    costo: 'El costo es lo que pagas por un producto a tu proveedor. Sirve para calcular cuánto ganas al venderlo.',
    flujo: 'El flujo de caja es el dinero que entra y sale del negocio en un periodo. Si sale más de lo que entra, falta efectivo.',
    tendencia: 'La tendencia muestra si tus ventas van subiendo, bajando o se mantienen, comparando las últimas semanas.'
  };
  R.definicion = (k) => {
    const extra = { margen: () => `Tu margen en los últimos 30 días es ${pct(An.resumen(An.rango('30d')).margen, 0)}.`, ticket: () => `Tu ticket promedio de los últimos 30 días es ${money(An.resumen(An.rango('30d')).ticketProm)}.`, neta: () => `Tu ganancia neta de los últimos 30 días es ${money(An.resumen(An.rango('30d')).utilNeta)}.`, bruta: () => `Tu ganancia bruta de los últimos 30 días es ${money(An.resumen(An.rango('30d')).utilBruta)}.` };
    const d = DB.data.ventas.length && extra[k] ? [extra[k]()] : [];
    return { intro: DEF[k] || 'Ese término no lo tengo en mi glosario.', datos: d };
  };
  const PASOS = {
    venta: ['Toca "Vender" (botón central abajo o en el menú).', 'Toca los productos para agregarlos. En "Ver venta" puedes cambiar cantidades.', 'Elige la forma de pago; si es efectivo, escribe lo que te dieron para ver el cambio.', 'Toca "Cobrar". El inventario se descuenta solo y verás el recibo.'],
    producto: ['Ve a Productos y toca "Nuevo producto".', 'Escribe nombre, costo, precio y la existencia inicial.', 'Pon el stock mínimo y los días que tarda tu proveedor (sirven para los avisos).', 'Toca "Guardar".'],
    gasto: ['Ve a Gastos y toca "Registrar gasto".', 'Elige la fecha, la categoría (renta, luz, sueldos…) y escribe el monto.', 'Toca "Guardar".'],
    cliente: ['Ve a Clientes y toca "Nuevo cliente".', 'Escribe el nombre y, si quieres, teléfono y RFC.', 'Al cobrar una venta podrás elegirlo en "Cliente".'],
    entrada: ['Ve a Inventario y toca "Entrada de mercadería".', 'Elige el producto, escribe cuántas unidades llegaron y el costo.', 'Toca "Registrar entrada". La existencia sube y queda en el historial.'],
    ajuste: ['Ve a Inventario y toca "Ajuste".', 'Elige "Conteo físico" para escribir lo que realmente hay, o "Merma" para restar lo dañado o vencido.', 'Escribe el motivo y guarda.'],
    anular: ['Ve a Ventas y busca la venta (por folio, cliente o producto).', 'Toca el botón de anular (círculo tachado).', 'Escribe el motivo. Los productos regresan al inventario y la venta deja de contar.'],
    respaldo: ['Ve a Ajustes → "Descargar respaldo" y guarda el archivo en otro lugar (correo, nube, USB).', 'Para recuperar tus datos: Ajustes → "Restaurar respaldo" y elige ese archivo.'],
    instalar: ['Android o computadora: toca "Instalar app" en el menú, o el ícono de instalar en la barra del navegador.', 'iPhone o iPad: abre la página en Safari, toca Compartir y luego "Agregar a inicio".', 'Después de abrirla una vez, funciona sin internet.'],
    categoria: ['Ve a Productos → pestaña "Categorías".', 'Toca "Nueva categoría", escribe el nombre y guarda.'],
    precio: ['Ve a Productos y busca el producto.', 'Toca el lápiz (editar), cambia el precio y guarda.', 'Las ventas anteriores conservan el precio con el que se vendieron.'],
    reporte: ['Ve a Reportes y elige el periodo.', 'Toca "CSV por producto" para descargar una hoja que se abre en Excel, o "Imprimir".'],
    demo: ['Ve a Ajustes → "Borrar datos demo", o toca "Borrar demo" en el aviso "DATOS DEMO · FICTICIOS". Tus datos reales no se tocan.'],
    voz: ['Toca cualquier botón "Escuchar" y leeré el mensaje en voz alta. La app nunca habla sola.', 'En el Asistente IA toca el micrófono y haz tu pregunta hablando (en Chrome el dictado necesita internet).', 'En Ajustes puedes cambiar la velocidad de la voz.']
  };
  R.guia = k => ({ intro: 'Claro, así se hace:', datos: (PASOS[k] || []).map((p, i) => `${i + 1}. ${p}`) });

  /* ---------- Venta dictada: "vendí 3 cafés y 2 leches" ----------
     Solo PREPARA la venta: el usuario la revisa en Vender y confirma con "Cobrar". */
  const VERBO_VENTA = /^(vendi|vende|vender|vendo|registra|registrar|registre|cobra|cobrar|cobre|agrega|agregar|anota|anotar|pon|ponme|venta de)\b/;
  const PREGUNTA = /\b(cuanto|cuantos|cuantas|que|como|cual|cuales|cuando|donde|por que)\b/;
  function pedidoVenta(t) {
    if (!VERBO_VENTA.test(t) || PREGUNTA.test(t)) return null;
    const cuerpo = t.replace(VERBO_VENTA, ' ').replace(/\buna venta de\b|\bventa de\b/, ' ');
    const partes = cuerpo.split(/,| y | mas | tambien /).map(x => x.trim()).filter(Boolean);
    const items = [];
    for (const parte of partes) {
      const pal = parte.split(' ').map(w => (w === 'medio' || w === 'media') ? '0.5' : NUMEROS[w] !== undefined ? String(NUMEROS[w]) : w);
      const n = pal.find(w => /^\d+([.,]\d+)?$/.test(w));
      const p = producto(pal.filter(w => w !== n).join(' '));
      if (!p || p.activo === false) continue;
      const q = leerCantidad(n || 1, p);
      if (!q) continue;
      const ya = items.find(i => i.p.id === p.id); if (ya) ya.q = r3(ya.q + q); else items.push({ p, q });
    }
    if (!items.length) return null;
    const total = items.reduce((s, i) => s + i.q * i.p.precio, 0);
    const faltan = items.filter(i => i.p.unidad !== 'servicio' && i.q > i.p.stock);
    return {
      intro: `Entendí esta venta por ${money(total)}. Revísala y, si está bien, pásala a Vender para cobrarla.`,
      tabla: { cols: ['Producto', 'Cantidad', 'Precio', 'Importe'], filas: items.map(i => [i.p.nombre, numCant(i.q, i.p), money(i.p.precio), money(i.q * i.p.precio)]) },
      datos: faltan.map(i => `De ${i.p.nombre} solo hay ${numCant(i.p.stock, i.p)}: se agregará esa cantidad.`),
      lim: 'Todavía no se registra nada: la venta se guarda solo cuando tocas "Cobrar".',
      venta: items.map(i => ({ productoId: i.p.id, cantidad: i.q }))
    };
  }

  /* ---------- 3. Orquestador ---------- */
  const SIN_PRODUCTO = ['gastos', 'dias', 'ayuda', 'limites', 'gracias', 'clientes', 'metodo', 'informe', 'plan', 'comparar', 'valor', 'equilibrio', 'salud', 'caja', 'anuladas', 'descuentos', 'categorias', 'fecha', 'despedida', 'identidad', 'saludo', 'tendencia', 'ticket'];
  function responder(pregunta) {
    pregunta = String(pregunta || '').slice(0, 300); // límite: evita que un texto enorme congele el equipo
    const t = normalizar(pregunta);
    if (!t) return null;
    const g = guia(t); if (g) { ultimo = null; return R.guia(g); }
    const pv = pedidoVenta(t); if (pv) { ultimo = null; return pv; }
    if (/\b(que es|que son|que significa|significado|explicame que|define|definicion|a que se refiere|que quiere decir)\b/.test(t)) { const d = termino(t); if (d) return R.definicion(d); }
    const it = intencion(t); let k = it.k;
    const r = periodo(t), p = producto(t);
    if (p && it.p <= 1) k = null; // una palabra débil no gana contra un producto mencionado
    if (!k && r && !p && ultimoProd) return R.producto(ultimoProd, r); // "¿y el mes pasado?" sobre el mismo producto
    if (!k && r && ultimo) k = ultimo; // "¿y el mes pasado?" → repite la pregunta anterior
    ultimoProd = null;
    if (p && k === 'precio') { ultimo = null; return R.precio(p); }
    if (p && !SIN_PRODUCTO.includes(k)) { ultimo = null; ultimoProd = p; return R.producto(p, r); }
    if (!k) { registrarNoEntendida(pregunta); return { intro: 'Perdón, no estoy seguro de haber entendido. Puedes escribirlo de otra forma o elegir una de estas preguntas:', chips: SUGERIDAS.slice(0, 8), noEntendida: true }; }
    if (!['saludo', 'despedida', 'gracias', 'ayuda', 'limites', 'identidad', 'fecha'].includes(k)) ultimo = k;
    if (k === 'precio') return R.precio(null);
    return R[k](r, t);
  }
  async function registrarNoEntendida(q) {
    const c = { ...App.config }; c.noEntendidas = [...(c.noEntendidas || []), { q: String(q).slice(0, 200), fecha: Date.now() }].slice(-50);
    App.config = c; try { await DB.put('config', c); } catch (e) {}
  }

  /* ---------- 4. Presentación ---------- */
  let n = 0;
  function html(res) {
    const id = 'mia' + (++n);
    const lista = a => a && a.length ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    const tabla = res.tabla ? `<div class="tabla"><table><thead><tr>${res.tabla.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${res.tabla.filas.map(f => `<tr>${f.map((c, i) => `<td class="${i ? 'n' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    return `<div class="m ia" id="${id}"><div class="voz-txt"><p style="margin:0">${esc(res.intro)}</p>
      ${res.datos && res.datos.length ? `<h4>Lo que dicen tus datos</h4>${lista(res.datos)}` : ''}
      ${tabla}
      ${res.sug && res.sug.length ? `<h4>Te sugiero considerar</h4>${lista(res.sug)}` : ''}
      ${res.lim ? `<div class="lim">${esc(res.lim)}</div>` : ''}</div>
      ${res.calc ? `<details><summary>¿Cómo lo calculé?</summary><p>${esc(res.calc)}</p></details>` : ''}
      ${res.venta ? `<div style="margin-top:10px"><button type="button" class="btn acc" data-venta="${esc(JSON.stringify(res.venta))}">${ico('cart')} Pasar a Vender</button></div>` : ''}
      ${res.chips ? `<div class="chips" style="margin-top:10px">${res.chips.map(c => `<button type="button" class="chip" data-preg="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
      <div class="acc-m">${Voz.boton(`data-voz="#${id}"`)}</div></div>`;
  }
  function textoVoz(res) {
    return [res.intro, ...(res.datos || []), res.tabla ? res.tabla.filas.map(f => f.join(', ')).join('. ') : '', ...(res.sug || []), res.lim || ''].filter(Boolean).join('. ').replace(/\.\./g, '.');
  }
  return { responder, html, textoVoz, SUGERIDAS, R };
})();
