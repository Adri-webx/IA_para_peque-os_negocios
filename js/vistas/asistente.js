/* Asistente IA: chat local + recomendaciones + límites */
'use strict';
App.vistas.asistente = {
  titulo: 'Asistente IA', historial: null,
  render(v) {
    if (!this.historial) this.historial = [IA.html(IA.R.saludo())];
    const recs = An.recomendaciones();
    v.innerHTML = `<div class="asis">
      <div class="card chat">
        <div class="chat-h"><div class="av-ia">IA</div><div style="flex:1"><b>Asistente IA</b><div class="mut peq">Funciona sin internet · usa solo tus datos</div></div><button class="btn sm" id="aLimpiar">Nueva conversación</button></div>
        <div class="msgs" id="aMsgs" aria-live="polite">${this.historial.join('')}</div>
        <div class="chat-in"><div class="chips" id="aChips">${IA.SUGERIDAS.map(s => `<button type="button" class="chip" data-preg="${esc(s)}">${esc(s)}</button>`).join('')}</div>
          <form id="aForm">${Voz.puedeEscuchar ? `<button type="button" class="btn mic" id="aMic" aria-label="Preguntar con la voz" title="Preguntar con la voz">${ico('mic')}</button>` : ''}<input id="aIn" type="text" maxlength="300" placeholder="Escribe o dicta tu pregunta… ej.: ¿cuánto café me queda?" autocomplete="off" aria-label="Pregunta"><button class="btn pri" type="submit" aria-label="Enviar">${ico('send')}</button></form></div>
      </div>
      <div class="stack">
        <div class="card"><div class="card-h"><h3>Recomendaciones de hoy</h3>${recs.length ? Voz.boton('id="aVozRecs"', 'Escuchar todas') : ''}</div>
          ${recs.length ? recs.map((x, i) => An.htmlRec(x, 'a' + i)).join('') : '<div class="vacio"><b>Sin avisos</b>Todo se ve bien con los datos actuales.</div>'}</div>
        <div class="card" id="aLim"><div class="card-h"><h3>Lo que debes saber de esta IA</h3>${Voz.boton('data-voz="#aLim"')}</div>
          <ul style="margin:0;padding-left:20px;line-height:1.7">
            <li><b>Qué hace:</b> analiza tus ventas, inventario y gastos, y te explica los resultados en palabras sencillas.</li>
            <li><b>Cómo funciona:</b> reglas y cálculos estadísticos (promedios, tendencias, puntos de reorden). Cada recomendación muestra "¿Cómo lo calculé?".</li>
            <li><b>No inventa:</b> todos los números salen de lo que registras. Si no hay datos suficientes, te lo dice.</li>
            <li><b>No decide por ti:</b> sus consejos son ideas para considerar; la decisión siempre es tuya.</li>
            <li><b>No da asesoría</b> de impuestos, préstamos, inversiones ni temas legales: consulta a un profesional.</li>
            <li><b>Privacidad:</b> funciona dentro de tu dispositivo; tus datos no salen a internet.</li>
            <li><b>Estimaciones:</b> las proyecciones son aproximadas; fechas especiales o cambios del mercado pueden alterarlas.</li>
          </ul></div>
      </div></div>`;
    const msgs = $('#aMsgs'); msgs.scrollTop = msgs.scrollHeight;
    $('#aForm').onsubmit = e => { e.preventDefault(); const q = $('#aIn').value.trim(); if (q) { $('#aIn').value = ''; this.preguntar(q); } };
    // onclick (no addEventListener): al reiniciar la conversación no se duplican las preguntas
    v.onclick = e => {
      const c = e.target.closest('[data-preg]'); if (c) return this.preguntar(c.dataset.preg);
      const b = e.target.closest('[data-venta]'); if (b) this.pasarAVender(b.dataset.venta);
    };
    $('#aLimpiar').onclick = () => { Voz.parar(); this.historial = [IA.html(IA.R.saludo())]; this.render(v); };
    const mic = $('#aMic');
    if (mic) mic.onclick = () => {
      if (mic.classList.contains('escuchando')) { Voz.detenerEscucha(); return; }
      const inp = $('#aIn'); let texto = '';
      const ok = Voz.escuchar({
        alTexto: (t, final) => { texto = t; inp.value = t; if (final) { Voz.detenerEscucha(); } },
        alFin: () => { mic.classList.remove('escuchando'); inp.placeholder = 'Escribe o dicta tu pregunta…'; if (texto.trim()) { inp.value = ''; this.preguntar(texto.trim()); } },
        alError: m => { mic.classList.remove('escuchando'); toast(m, 'warn'); }
      });
      if (ok) { mic.classList.add('escuchando'); inp.placeholder = 'Te escucho… habla ahora'; }
    };
    const br = $('#aVozRecs'); if (br) br.onclick = () => Voz.decir(recs.map(An.textoRec).join(' '), br);
  },
  /* "Pasar a Vender": agrega al carrito lo que se dictó (respetando existencias). Se cobra en Vender. */
  pasarAVender(json) {
    let items = []; try { items = JSON.parse(json); } catch (e) { return; }
    const pos = App.vistas.pos; let n = 0;
    (Array.isArray(items) ? items : []).forEach(({ productoId, cantidad }) => {
      const p = DB.get('productos', +productoId); if (!p || p.activo === false) return;
      const it = pos.carrito.find(i => i.productoId === p.id);
      let q = r3((it ? it.cantidad : 0) + (+cantidad || 0));
      if (p.unidad !== 'servicio') q = Math.min(q, fraccionable(p) ? r3(p.stock) : Math.floor(p.stock));
      if (!(q > 0)) return;
      if (it) it.cantidad = q; else pos.carrito.push({ productoId: p.id, cantidad: q });
      n++;
    });
    if (!n) return toast('No hay existencias de esos productos.', 'bad');
    toast('Venta preparada. Revisa y toca "Cobrar" para registrarla.');
    location.hash = '#pos';
  },
  preguntar(q) {
    q = String(q || '').slice(0, 300);
    const msgs = $('#aMsgs'); if (!msgs) return;
    const yo = `<div class="m yo">${esc(q)}</div>`;
    msgs.insertAdjacentHTML('beforeend', yo + '<div class="escribiendo" id="aEsc"><i></i><i></i><i></i> Analizando tus datos</div>');
    msgs.scrollTop = msgs.scrollHeight;
    setTimeout(() => {
      let res;
      try { res = IA.responder(q); } catch (e) { console.error(e); res = { intro: 'Tuve un problema al analizar esa pregunta. Intenta con otra forma de preguntarlo.' }; }
      const h = IA.html(res);
      $('#aEsc')?.remove();
      msgs.insertAdjacentHTML('beforeend', h);
      this.historial.push(yo, h);
      if (this.historial.length > 80) this.historial = this.historial.slice(-80); // no crece sin límite
      const last = msgs.lastElementChild; msgs.scrollTop = last.offsetTop - 12;
    }, 350);
  }
};
