/* =========================================================
   voz.js — voz del asistente (Web Speech API del navegador, sin API externa)
   - decir(): lee en voz alta (para quien prefiere escuchar). Funciona sin internet.
   - escuchar(): dictado por micrófono para preguntar hablando.
     En Chrome/Edge el dictado usa el servicio del navegador y necesita internet.
   ========================================================= */
'use strict';
const Voz = (() => {
  const synth = window.speechSynthesis;
  const disponible = !!(synth && window.SpeechSynthesisUtterance);
  let voz = null, actual = null;

  function elegir() {
    const vs = synth.getVoices();
    voz = vs.find(v => /es[-_]MX/i.test(v.lang)) || vs.find(v => /es[-_](US|419|GT|CO)/i.test(v.lang)) || vs.find(v => /^es/i.test(v.lang)) || null;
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
    detenerEscucha();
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
    // Chrome corta los textos largos (~15 s): se lee por frases, una tras otra
    const frases = (preparar(texto).match(/[^.!?;:]+[.!?;:]*/g) || [texto]).reduce((a, f) => {
      f = f.trim(); if (!f) return a;
      if (a.length && (a[a.length - 1] + ' ' + f).length < 180) a[a.length - 1] += ' ' + f; else a.push(f);
      return a;
    }, []);
    if (el) { el.classList.add('hablando'); actual = el; }
    const fin = () => { if (el) el.classList.remove('hablando'); if (actual === el) actual = null; };
    frases.forEach((f, i) => {
      const u = new SpeechSynthesisUtterance(f);
      u.lang = voz ? voz.lang : 'es-MX'; if (voz) u.voice = voz;
      u.rate = Number(cfg().vozVelocidad) || 0.95;
      if (i === frases.length - 1) u.onend = fin;
      u.onerror = e => { if (e.error !== 'interrupted' && e.error !== 'canceled') console.warn('Voz:', e.error); fin(); };
      synth.speak(u);
    });
  }

  /* ---------- Dictado (micrófono) ---------- */
  const Reconocer = window.SpeechRecognition || window.webkitSpeechRecognition;
  const puedeEscuchar = !!Reconocer;
  let rec = null;
  function detenerEscucha() { if (rec) { try { rec.abort(); } catch (e) {} rec = null; } }
  /* escuchar({ alTexto(texto, final), alFin(), alError(mensaje) }) */
  function escuchar({ alTexto, alFin, alError } = {}) {
    if (!puedeEscuchar) { alError && alError('Este navegador no permite dictar. Usa Chrome, Edge o Safari, o escribe tu pregunta.'); return false; }
    if (disponible) synth.cancel();
    detenerEscucha();
    const r = new Reconocer(); rec = r;
    r.lang = 'es-MX'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false;
    r.onresult = e => {
      let t = ''; let final = false;
      for (let i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) final = true; }
      alTexto && alTexto(t.trim(), final);
    };
    r.onerror = e => {
      const msg = { 'not-allowed': 'No diste permiso para usar el micrófono. Actívalo en la configuración del navegador.', 'service-not-allowed': 'No diste permiso para usar el micrófono.',
        'no-speech': 'No escuché nada. Toca el micrófono e intenta de nuevo.', 'audio-capture': 'No se encontró un micrófono en este equipo.',
        network: 'El dictado necesita internet en este navegador. Puedes escribir tu pregunta.', aborted: '' }[e.error];
      if (msg !== '' && alError) alError(msg || 'No se pudo usar el micrófono.');
    };
    r.onend = () => { if (rec === r) rec = null; alFin && alFin(); };
    try { r.start(); } catch (e) { rec = null; alError && alError('No se pudo iniciar el micrófono.'); return false; }
    return true;
  }
  const boton = (attrs = '', texto = 'Escuchar', lg = false) =>
    `<button type="button" class="hablar ${lg ? 'lg' : ''}" ${attrs} aria-label="${esc(texto)} en voz alta">${ico('speaker')}<span>${esc(texto)}</span></button>`;

  return { disponible, decir, parar, boton, preparar, puedeEscuchar, escuchar, detenerEscucha };
})();
