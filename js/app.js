/* =========================================================
   app.js — arranque, navegación, PWA (instalación y modo sin internet)
   ========================================================= */
'use strict';
(() => {
  const NAV = [
    'Operación', ['panel', 'Inicio', 'home'], ['pos', 'Vender', 'cart'], ['ventas', 'Ventas', 'receipt'],
    'Administración', ['productos', 'Productos', 'box'], ['inventario', 'Inventario', 'layers'], ['gastos', 'Gastos', 'wallet'], ['clientes', 'Clientes', 'users'],
    'Análisis', ['reportes', 'Reportes', 'chart'], ['asistente', 'Asistente IA', 'spark'], ['config', 'Ajustes', 'gear']
  ];
  // Celular: 4 accesos + botón central "Vender"; el resto en la hoja "Más"
  const TAB = [['panel', 'Inicio', 'home'], ['asistente', 'IA', 'spark'], ['pos', 'Vender', 'cart'], ['inventario', 'Inventario', 'layers']];
  const COLOR_IC = { panel: '#e3e9ff', pos: '#c8f23b', ventas: '#dff3ff', productos: '#dcf5ea', inventario: '#fff0d6', gastos: '#ffe0e6', clientes: '#ece3ff', reportes: '#d9f6f3', asistente: '#2f5bff', config: '#e6e9f0' };
  const CONFIG_BASE = { id: 'negocio', nombre: 'Mi Negocio', tipo: '', moneda: '$', monedaNombre: 'pesos',  vozVelocidad: 0.95, tema: 'auto', noEntendidas: [] };

  App.guardarConfig = async cambios => {
    const c = { ...App.config, ...cambios };
    c.moneda = limpiarMoneda(c.moneda);
    App.config = c; await DB.put('config', c); aplicarTema();
  };
  function aplicarTema() {
    const t = App.config.tema;
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  }

  /* ---------- Navegación ---------- */
  function menu() {
    $('#nav').innerHTML = NAV.map(n => typeof n === 'string' ? `<div class="grp">${n}</div>` : `<a href="#${n[0]}" data-r="${n[0]}">${ico(n[2])}<span class="lbl">${n[1]}</span></a>`).join('');
    $('#tabbar').innerHTML = TAB.slice(0, 2).map(tab).join('') + `<a href="#pos" data-r="pos" class="fab"><span class="c">${ico('cart')}</span><span class="t">Vender</span></a>` + tab(TAB[3]) +
      `<button type="button" id="tabMas" aria-label="Más secciones">${ico('menu')}<span>Más</span></button>`;
    $('#tabMas').onclick = hojaMas;
  }
  const tab = n => `<a href="#${n[0]}" data-r="${n[0]}">${ico(n[2])}<span>${n[1]}</span></a>`;
  function hojaMas() {
    const r = ruta();
    const m = modal({
      titulo: 'Todas las secciones',
      html: `<div class="mas-grid">${NAV.filter(n => typeof n !== 'string').map(n => `<a href="#${n[0]}" class="${n[0] === r ? 'on' : ''}"><span class="ic" style="${n[0] === 'asistente' ? 'color:#c8f23b;' : ''}background:${COLOR_IC[n[0]]}">${ico(n[2])}</span>${n[1]}</a>`).join('')}</div>
        <p class="peq mut" style="margin:14px 0 0;text-align:center">${esc(App.config.nombre)} · ${navigator.onLine ? 'En línea' : 'Sin internet'} · datos guardados en este dispositivo</p>`
    });
    $$('.mas-grid a', m.el).forEach(a => a.addEventListener('click', () => m.cerrar()));
  }
  function ruta() {
    const r = (location.hash || '#panel').slice(1);
    return App.vistas[r] ? r : 'panel';
  }
  App.refrescar = function () {
    const r = ruta(), vista = App.vistas[r];
    Graf.limpiar(); Voz.parar();
    const viejo = $('#vista'), v = viejo.cloneNode(false); viejo.replaceWith(v); // limpia eventos anteriores
    $('#tituloVista').textContent = vista.titulo;
    document.title = `${vista.titulo} · ${App.config.nombre}`;
    $('#brandNombre').textContent = App.config.nombre;
    $$('#nav a,#tabbar a').forEach(a => a.classList.toggle('on', a.dataset.r === r));
    $('#bannerDemo').hidden = !Demo.hay();
    $('#btnNuevaVenta').classList.toggle('oculto', r === 'pos');
    try { vista.render(v); }
    catch (e) { console.error(e); v.innerHTML = `<div class="card"><b>Ocurrió un error al mostrar esta sección.</b><p class="mut">${esc(e.message)}</p></div>`; }
    $('#velo').classList.remove('on'); window.scrollTo(0, 0);
  };

  /* Tablas: en celular se muestran como tarjetas (cada celda lleva su etiqueta) */
  new MutationObserver(() => {
    for (const t of document.querySelectorAll('.tabla table:not([data-stk])')) {
      t.dataset.stk = '1';
      const th = t.tHead ? [...t.tHead.rows[0].cells] : null;
      if (!th || th.length < 3) continue;
      t.classList.add('stk');
      for (const row of t.tBodies[0]?.rows || []) { let i = 0; for (const c of row.cells) { c.dataset.l = th[i]?.textContent || ''; i += c.colSpan; } }
    }
  }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('scroll', () => $('#top').classList.toggle('sombra', scrollY > 4), { passive: true });
  App.vibrar = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  App.instalable = () => !!promptInstalar;
  App.instalar = async () => { if (!promptInstalar) return; promptInstalar.prompt(); await promptInstalar.userChoice; promptInstalar = null; $('#btnInstalar').hidden = true; App.refrescar(); };
  App.esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  App.instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  /* Diagnóstico: ¿por qué no se puede instalar aquí? */
  App.diagnosticoInstalar = () => {
    const ua = navigator.userAgent;
    let enMarco = false; try { enMarco = window.self !== window.top; } catch (e) { enMarco = true; }
    if (App.instalada()) return { ok: true, txt: 'La app ya está instalada y funciona sin internet.' };
    if (location.protocol === 'file:') return { ok: false, txt: 'Abriste el archivo index.html directamente (doble clic). Así el navegador no permite instalar ni usar sin internet.', pasos: ['Súbela a internet con HTTPS (Netlify, GitHub Pages o Vercel), o', 'en la computadora ábrela con un servidor local: Live Server de VS Code o "python -m http.server" y entra a http://localhost:8000.'] };
    if (enMarco) return { ok: false, txt: 'Estás viendo la app dentro de una vista previa (por ejemplo, la de Claude). Ahí el navegador bloquea la instalación y el modo sin internet.', pasos: ['Publica la carpeta del proyecto en Netlify, GitHub Pages o Vercel.', 'Abre ese enlace directamente en Chrome (Android/PC) o Safari (iPhone).'] };
    if (!window.isSecureContext) return { ok: false, txt: `La dirección ${location.origin} no es segura (sin HTTPS). Los navegadores solo instalan apps desde HTTPS o desde localhost.`, pasos: ['Publícala en un sitio con HTTPS (Netlify, GitHub Pages o Vercel) y abre ese enlace en el celular.'] };
    if (/FBAN|FBAV|Instagram|WhatsApp|Line\/|TikTok|; wv\)/i.test(ua)) return { ok: false, txt: 'Estás dentro del navegador de otra app (WhatsApp, Facebook, Instagram…). Desde ahí no se puede instalar.', pasos: ['Toca el menú ⋮ y elige "Abrir en Chrome" (o en Safari, en iPhone).'] };
    if (!('serviceWorker' in navigator)) return { ok: false, txt: 'Este navegador no permite apps sin internet.', pasos: ['Usa Chrome, Edge o Samsung Internet en Android/PC, o Safari en iPhone.'] };
    if (App.esIOS) return { ok: true, txt: 'En iPhone/iPad la instalación es manual.', pasos: ['Abre esta página en Safari.', 'Toca el botón Compartir (cuadro con flecha hacia arriba).', 'Elige "Agregar a inicio" y luego "Agregar".'] };
    if (App.instalable()) return { ok: true, txt: 'Todo listo: puedes instalar la app.', boton: true };
    if (/Firefox/i.test(ua) && !/Android/i.test(ua)) return { ok: false, txt: 'Firefox en computadora no instala apps web.', pasos: ['Abre el mismo enlace en Chrome o Edge.'] };
    return { ok: true, txt: 'El navegador todavía no ofreció el botón de instalación.', pasos: ['Recarga la página una vez y espera unos segundos.', 'Chrome/Edge: menú ⋮ → "Instalar aplicación" o "Agregar a pantalla principal".', 'Si ya la habías instalado y la desinstalaste, espera un momento o borra los datos del sitio.'] };
  };

  /* Lectura en voz alta de cualquier bloque con data-voz="#id" */
  function textoVisible(el) {
    const c = el.cloneNode(true);
    $$('details,button,.no-voz,select,input', c).forEach(x => x.remove());
    return c.innerText.replace(/\s+/g, ' ').trim();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.hablar[data-voz]'); if (!b) return;
    const el = document.querySelector(b.dataset.voz); if (el) Voz.decir(textoVisible(el), el);
  });

  /* ---------- Bienvenida (primera vez) ---------- */
  function bienvenida() {
    modal({
      titulo: 'Bienvenido a Mi Negocio IA',
      html: `<p style="margin-top:0">Un sistema para registrar productos, ventas, inventario y gastos, con un asistente que te explica tus números. <b>Todo se guarda en este dispositivo y funciona sin internet.</b></p>
        <form class="form" id="bvForm"><div class="f"><label for="bvNom" class="req">¿Cómo se llama tu negocio?</label><input id="bvNom" placeholder="Ej.: Tienda Doña Rosa"></div>
        <div class="f"><label for="bvTipo">¿Qué tipo de negocio es?</label><input id="bvTipo" placeholder="Tienda, ferretería, cafetería, farmacia…"></div></form>
        <p class="peq mut">¿Solo quieres probar? Usa los <b>datos de demostración</b>: una tienda ficticia con <b>un mes de ventas hasta hoy</b>, claramente marcada.</p>`,
      botones: [
        { texto: 'Empezar vacío', fn: async c => { await iniciarNegocio(false); c(); } },
        { texto: 'Probar con datos demo', clase: 'acc', fn: async (c, b) => { b.disabled = true; b.textContent = 'Cargando…'; await iniciarNegocio(true); c(); } }
      ]
    });
  }
  async function iniciarNegocio(demo) {
    const nom = $('#bvNom')?.value.trim(), tipo = $('#bvTipo')?.value.trim();
    await App.guardarConfig({ nombre: nom || (demo ? 'Miscelánea Demo La Esquina' : 'Mi Negocio'), tipo: tipo || (demo ? 'Miscelánea' : ''), iniciado: Date.now() });
    if (demo) { await Demo.cargar(); toast('Datos de demostración cargados. Prueba registrar una venta.'); }
    location.hash = demo ? '#panel' : '#productos';
    App.refrescar();
  }

  /* ---------- PWA ---------- */
  let promptInstalar = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstalar = e; $('#btnInstalar').hidden = false; if (ruta() === 'panel' && App.config) App.refrescar(); });
  window.addEventListener('appinstalled', () => { $('#btnInstalar').hidden = true; toast('¡App instalada!'); });
  function registrarSW() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw && nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Hay una nueva versión disponible.', 'warn', { texto: 'Actualizar', fn: () => location.reload() });
        });
      });
    }).catch(() => {});
  }
  function red() {
    const on = navigator.onLine, el = $('#estadoRed');
    el.classList.toggle('off', !on);
    el.textContent = on ? 'En línea · datos en este equipo' : 'Sin internet · todo funciona';
  }

  /* ---------- Arranque ---------- */
  async function iniciar() {
    if (!Voz.disponible) document.body.classList.add('sin-voz');
    await DB.iniciar();
    App.config = { ...CONFIG_BASE, ...(DB.get('config', 'negocio') || {}) };
    if (App.config.moneda === 'Q' && !App.config.migradoMXN) { App.config = { ...App.config, moneda: '$', monedaNombre: 'pesos', migradoMXN: true }; if (App.config.nombre === 'Tienda Demo La Esquina') App.config.nombre = 'Miscelánea Demo La Esquina'; try { await DB.put('config', App.config); } catch (e) {} }
    aplicarTema(); menu(); red();
    window.addEventListener('online', red); window.addEventListener('offline', red);
    // Al cambiar de sección se cierran las ventanas abiertas (evita guardar sobre una pantalla que ya no existe)
    window.addEventListener('hashchange', () => { cerrarModales(); App.refrescar(); });
    // Si la app está abierta en otra pestaña y allá se guardó algo, aquí se actualiza
    DB.alCambiarEnOtraPestana(tablas => {
      if (tablas.includes('config')) App.config = { ...CONFIG_BASE, ...(DB.get('config', 'negocio') || {}) };
      if (!$('#modales .modal-fondo')) App.refrescar();
    });
    $('#btnInstalar').onclick = App.instalar;
    $('#btnBorrarDemo').onclick = async () => { if (await confirmar('Se borrarán todos los registros de demostración. Tus datos reales se conservan.', { ok: 'Borrar demo' })) { await Demo.borrar(); App.refrescar(); } };
    if (!DB.persistente) toast('Este navegador no permite guardar datos: lo que registres se perderá al cerrar.', 'warn');
    App.refrescar();
    if (!App.config.iniciado) bienvenida();
    registrarSW();
  }
  iniciar().catch(e => {
    console.error(e);
    $('#vista').innerHTML = `<div class="card"><b>No se pudo iniciar la app.</b><p class="mut">${esc(e.message || e)}</p><p class="mut">Recarga la página. Si el problema sigue, abre la app en Chrome, Edge o Safari actualizados.</p></div>`;
  });
})();
