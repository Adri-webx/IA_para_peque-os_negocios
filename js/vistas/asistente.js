/* Asistente IA: chat local + recomendaciones + límites */
'use strict';
App.vistas.asistente = {
  titulo: 'Asistente IA', historial: null,
  render(v) {
    if (!this.historial) this.historial = [IA.html(IA.R.saludo())];
    const recs = An.recomendaciones();
    v.innerHTML = `<div class="asis">
      <div class="card chat">
        <div class="chat-h"><div class="av-ia">IA</div><div style="flex:1"><b>Analista IA</b><div class="mut peq">Funciona sin internet · usa solo tus datos</div></div><button class="btn sm" id="aLimpiar">Nueva conversación</button></div>
        <div class="msgs" id="aMsgs" aria-live="polite">${this.historial.join('')}</div>
        <div class="chat-in"><div class="chips" id="aChips">${IA.SUGERIDAS.map(s => `<button type="button" class="chip" data-preg="${esc(s)}">${esc(s)}</button>`).join('')}</div>
          <form id="aForm"><input id="aIn" type="text" placeholder="Escribe tu pregunta… ej.: ¿cuánto café me queda?" autocomplete="off" aria-label="Pregunta"><button class="btn pri" type="submit" aria-label="Enviar">${ico('send')}</button></form></div>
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
    v.addEventListener('click', e => { const c = e.target.closest('[data-preg]'); if (c) this.preguntar(c.dataset.preg); });
    $('#aLimpiar').onclick = () => { Voz.parar(); this.historial = [IA.html(IA.R.saludo())]; this.render(v); };
    const br = $('#aVozRecs'); if (br) br.onclick = () => Voz.decir(recs.map(An.textoRec).join(' '), br);
  },
  preguntar(q) {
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
      const last = msgs.lastElementChild; msgs.scrollTop = last.offsetTop - 12;
    }, 350);
  }
};
