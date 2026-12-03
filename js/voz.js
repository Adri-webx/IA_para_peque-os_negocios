/* =========================================================
   voz.js — lectura en voz alta (para personas que no saben leer)
   Usa la voz que ya trae el navegador (Web Speech API). No necesita API.
   ========================================================= */
'use strict';
const Voz = (() => {
  const synth = window.speechSynthesis;
  const disponible = !!(synth && window.SpeechSynthesisUtterance);
  let voz = null, actual = null;

  function elegir() {
    const vs = synth.getVoices();
    voz = vs.find(v => /es[-_](GT|MX|US|419|CO)/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null;
  }
  if (disponible) { elegir(); synth.onvoiceschanged = elegir; }

  /* Convierte símbolos para que se escuchen bien: "$38.50" → "38 pesos con 50 centavos" */
  function preparar(t) {
    const sim = (cfg().moneda || '$').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const nom = cfg().monedaNombre || 'pesos';
    return String(t).replace(/−/g, 'menos ')
      .replace(new RegExp(sim + '\\s?(-?[\\d,]+)\\.(\\d{2})', 'g'), (m, e, c) => {
        e = e.replace(/,/g, ''); c = Number(c);
        return `${e} ${nom}${c ? ' con ' + c + ' centavos' : ''}`;
      })
      .replace(/(\d+)\s?kg\b/g, '$1 kilo').replace(/(\d+)\s?ml\b/g, '$1 mililitros')
      .replace(/(\d+)\s?g\b/g, '$1 gramos').replace(/(\d+)\s?lb\b/g, '$1 libra').replace(/(\d+)\s?L\b/g, '$1 litro')
      .replace(/(\d)\.(\d)\s?%/g, '$1 punto $2 %').replace(/%/g, ' por ciento')
      .replace(/→/g, ' a ').replace(/×/g, ' por ').replace(/\s+/g, ' ');
  }

  function parar() {
    if (!disponible) return;
    synth.cancel();
    $$('.hablando').forEach(e => e.classList.remove('hablando'));
    actual = null;
  }
  /* decir(texto, elemento): si se toca el mismo botón otra vez, se detiene */
  function decir(texto, el) {
    if (!disponible || !texto) return;
    const mismo = el && actual === el;
    parar();
    if (mismo) return;
    const u = new SpeechSynthesisUtterance(preparar(texto));
    u.lang = voz ? voz.lang : 'es-MX'; if (voz) u.voice = voz;
    u.rate = Number(cfg().vozVelocidad) || 0.95;
    if (el) { el.classList.add('hablando'); actual = el; }
    u.onend = u.onerror = () => { if (el) el.classList.remove('hablando'); if (actual === el) actual = null; };
    synth.speak(u);
  }
  const boton = (attrs = '', texto = 'Escuchar', lg = false) =>
    `<button type="button" class="hablar ${lg ? 'lg' : ''}" ${attrs} aria-label="${esc(texto)} en voz alta">${ico('speaker')}<span>${esc(texto)}</span></button>`;

  return { disponible, decir, parar, boton, preparar };
})();


