/* =========================================================
   charts.js — gráficas propias en SVG/HTML (sin librerías, offline)
   ========================================================= */
'use strict';
const Graf = (() => {
  let observadores = [], gid = 0;
  const limpiar = () => { observadores.forEach(o => o.disconnect()); observadores = []; };
  const corto = v => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.abs(v) >= 1e3 ? (v / 1e3).toFixed(v >= 1e4 ? 0 : 1) + 'k' : Math.round(v).toString()).replace('.0', '');
  /* Escala "bonita": pasos de 1, 2, 2.5 o 5 × 10ⁿ, hasta 5 líneas */
  function escala(maxRaw) {
    if (!(maxRaw > 0)) return { max: 1, paso: 0.25, n: 4 };
    const bruto = maxRaw / 5, p = Math.pow(10, Math.floor(Math.log10(bruto)));
    const paso = [1, 2, 2.5, 5, 10].map(m => m * p).find(x => x >= bruto);
    const n = Math.max(1, Math.ceil(maxRaw / paso));
    return { max: paso * n, paso, n };
  }
  function techo(v) {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  }

  /* Línea: puntos = [{etq, v, titulo}] */
  function linea(cont, puntos, { fmt = money } = {}) {
    cont.classList.add('fig');
    cont.innerHTML = '<svg role="img"></svg>';
    const s = cont.firstChild, g0 = 'gA' + (++gid);
    s.setAttribute('aria-label', 'Gráfica de líneas: ' + puntos.map(p => `${p.etq} ${fmt(p.v)}`).slice(0, 40).join(', '));
    const dibujar = () => {
      const W = s.clientWidth || 600, H = s.clientHeight || 260;
      const angosto = W < 520, L = angosto ? 38 : 52, R = 10, T = 12, B = 26;
      const E = escala(Math.max(...puntos.map(p => p.v), 0)), max = E.max, n = puntos.length;
      const x = i => L + (n <= 1 ? (W - L - R) / 2 : i * (W - L - R) / (n - 1));
      const y = v => T + (H - T - B) * (1 - v / max);
      let g = `<defs><linearGradient id="${g0}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f5bff" stop-opacity=".28"/><stop offset="1" stop-color="#2f5bff" stop-opacity="0"/></linearGradient></defs>`;
      for (let k = 0; k <= E.n; k++) {
        const v = E.paso * k, yy = y(v);
        g += `<line class="eje" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 6}" y="${yy + 4}" text-anchor="end">${corto(v)}</text>`;
      }
      const paso = Math.max(1, Math.ceil(n / (angosto ? 4 : 8)));
      puntos.forEach((p, i) => { if ((i % paso === 0 && (n - 1 - i >= paso * 0.7 || n === 1)) || i === n - 1) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc(p.etq)}</text>`; });
      if (n) {
        const d = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
        g += `<path fill="url(#${g0})" d="${d}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z"/><path class="lin" d="${d}"/>`;
        if (n <= 40) puntos.forEach((p, i) => { g += `<circle class="pt" cx="${x(i)}" cy="${y(p.v)}" r="${angosto ? 2.5 : 3.5}"><title>${esc(p.titulo || p.etq)}: ${esc(fmt(p.v))}</title></circle>`; });
      }
      s.innerHTML = g;
    };
    dibujar();
    const ro = new ResizeObserver(dibujar); ro.observe(s); observadores.push(ro);
  }

  /* Barras horizontales: filas = [{etq, v, txt}] */
  function barras(cont, filas, { fmt = money, max, acento = 0, vacio = 'Sin datos en este periodo.' } = {}) {
    if (!filas.length) { cont.innerHTML = `<div class="vacio">${esc(vacio)}</div>`; return; }
    const m = max || Math.max(...filas.map(f => f.v), 1);
    cont.innerHTML = `<div class="hb">${filas.map((f, i) => `<span class="lb" title="${esc(f.etq)}">${esc(f.etq)}</span><div class="tr"><i class="${i < acento ? 'a' : ''}" style="width:${Math.max(1.5, f.v / m * 100)}%"></i></div><span class="vv">${esc(f.txt ?? fmt(f.v))}</span>`).join('')}</div>`;
  }

  /* Columnas: filas = [{etq, v, txt}] — resalta la más alta */
  function columnas(cont, filas, { fmt = money } = {}) {
    const m = Math.max(...filas.map(f => f.v), 0);
    if (!m) { cont.innerHTML = '<div class="vacio">Sin datos en este periodo.</div>'; return; }
    cont.innerHTML = `<div class="cols">${filas.map(f => `<div class="c" title="${esc(f.etq)}: ${esc(fmt(f.v))}"><em>${f.v ? esc(f.txt ?? corto(f.v)) : ''}</em><i class="${f.v === m ? 'top' : ''}" style="height:${f.v / m * 100}%"></i><span>${esc(f.etq)}</span></div>`).join('')}</div>`;
  }
  /* Mini línea decorativa (tarjeta del día) */
  function spark(cont, vals) {
    if (!cont) return;
    cont.innerHTML = '<svg></svg>'; const s = cont.firstChild, id = 'gS' + (++gid);
    const dibujar = () => {
      const W = s.clientWidth || 300, H = s.clientHeight || 60, n = vals.length, max = Math.max(...vals, 1);
      if (n < 2) { s.innerHTML = ''; return; }
      const x = i => i * W / (n - 1), y = v => H - 4 - (H - 8) * v / max;
      const d = vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
      s.innerHTML = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8f23b" stop-opacity=".35"/><stop offset="1" stop-color="#c8f23b" stop-opacity="0"/></linearGradient></defs><path d="${d}L${W},${H}L0,${H}Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="#c8f23b" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(n - 1)}" cy="${y(vals[n - 1])}" r="4.5" fill="#c8f23b"/>`;
    };
    dibujar(); const ro = new ResizeObserver(dibujar); ro.observe(s); observadores.push(ro);
  }
  /* Acumulado del mes: este mes (línea con área) contra el mes pasado (punteada) */
  function acumulado(cont, actual, pasado) {
    cont.classList.add('fig');
    cont.innerHTML = '<svg role="img"></svg>';
    const s = cont.firstChild, g0 = 'gC' + (++gid);
    s.setAttribute('aria-label', `Ventas acumuladas: este mes ${money(actual[actual.length - 1] || 0)}; mes pasado al mismo día ${money(pasado[Math.min(actual.length, pasado.length) - 1] || 0)}`);
    const dibujar = () => {
      const W = s.clientWidth || 600, H = s.clientHeight || 260, angosto = W < 520;
      const L = angosto ? 40 : 54, R = 12, T = 14, B = 26, n = Math.max(pasado.length, actual.length, 2);
      const E = escala(Math.max(...actual, ...pasado, 0)), max = E.max;
      const x = i => L + i * (W - L - R) / (n - 1), y = v => T + (H - T - B) * (1 - v / max);
      let g = `<defs><linearGradient id="${g0}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f5bff" stop-opacity=".28"/><stop offset="1" stop-color="#2f5bff" stop-opacity="0"/></linearGradient></defs>`;
      for (let k = 0; k <= E.n; k++) { const v = E.paso * k, yy = y(v); g += `<line class="eje" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 6}" y="${yy + 4}" text-anchor="end">${corto(v)}</text>`; }
      const paso = angosto ? 7 : 5;
      for (let i = 0; i < n; i++) if (i === 0 || (i + 1) % paso === 0 || i === n - 1) { if (i !== n - 1 && n - 1 - i < paso * 0.6) continue; g += `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${i + 1}</text>`; }
      const path = arr => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
      if (pasado.length > 1) g += `<path d="${path(pasado)}" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="2" stroke-dasharray="5 5"/>`;
      if (actual.length) {
        const d = path(actual), k = actual.length - 1;
        if (actual.length > 1) g += `<path fill="url(#${g0})" d="${d}L${x(k)},${y(0)}L${x(0)},${y(0)}Z"/><path class="lin" d="${d}"/>`;
        g += `<circle cx="${x(k)}" cy="${y(actual[k])}" r="5" fill="#2f5bff" stroke="#fff" stroke-width="2"><title>Día ${k + 1}: ${esc(money(actual[k]))}</title></circle>`;
      }
      s.innerHTML = g; s.style.color = 'var(--mut)';
    };
    dibujar(); const ro = new ResizeObserver(dibujar); ro.observe(s); observadores.push(ro);
  }
  return { linea, barras, columnas, spark, acumulado, limpiar };
})();
