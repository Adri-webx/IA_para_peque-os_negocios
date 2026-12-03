/* Configuración: negocio, voz, datos demo, respaldo */
'use strict';
App.vistas.config = {
  titulo: 'Configuración',
  render(v) {
    const c = App.config, cuenta = t => num(DB.data[t].length);
    v.innerHTML = `<div class="grid g2">
      <div class="card"><h3>Datos del negocio</h3>
        <form id="cfForm" class="form">
          <div class="f"><label for="cfNom" class="req">Nombre del negocio</label><input id="cfNom" value="${esc(c.nombre)}" required maxlength="80"></div>
          <div class="f half"><label for="cfTipo">Tipo de negocio</label><input id="cfTipo" value="${esc(c.tipo || '')}" maxlength="80" placeholder="Tienda, ferretería, cafetería…"></div>
          <div class="f half"><label for="cfMon">Símbolo de moneda</label><input id="cfMon" value="${esc(c.moneda)}" maxlength="4"></div>
          <div class="f half"><label for="cfMonN">Nombre de la moneda (para la voz)</label><input id="cfMonN" value="${esc(c.monedaNombre)}" maxlength="30"></div>
          <div class="f half"><label for="cfTema">Apariencia</label><select id="cfTema"><option value="auto">Automática</option><option value="light">Clara</option><option value="dark">Oscura</option></select></div>
          <div class="f"><button class="btn pri" type="submit">Guardar cambios</button></div>
        </form></div>
      <div class="card"><h3>Voz y accesibilidad</h3>
        <p class="mut" style="margin-top:0">Para personas que prefieren escuchar en lugar de leer. Usa la voz del dispositivo; no necesita internet en la mayoría de equipos.</p>
        <div class="form">
          <div class="f"><p class="mut" style="margin:0">La app <b>nunca habla sola</b>: solo lee en voz alta cuando tocas un botón verde <b>Escuchar</b>.</p></div>
          <div class="f half"><label for="cfVel">Velocidad de la voz</label><select id="cfVel"><option value="0.8">Lenta</option><option value="0.95">Normal</option><option value="1.1">Rápida</option></select></div>
          <div class="f half" style="align-self:end">${Voz.boton('id="cfProbar"', 'Probar voz')}</div>
        </div>${Voz.disponible ? '' : '<p class="err">Este navegador no tiene lectura en voz alta.</p>'}</div>
      <div class="card" id="cfInstalar"><h3>Instalar la app (uso sin internet)</h3>${(() => { const d = App.diagnosticoInstalar(); return `<p style="margin-top:0"><span class="badge ${d.ok ? 'ok' : 'bad'}">${d.ok ? 'Se puede' : 'No se puede aquí'}</span> ${esc(d.txt)}</p>${d.pasos ? `<ol style="margin:0 0 12px;padding-left:20px;line-height:1.7">${d.pasos.map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : ''}${d.boton ? '<button class="btn acc" id="cfInst">Instalar ahora</button>' : ''}`; })()}
        <p class="peq mut" style="margin-bottom:0">Una vez instalada y abierta una vez con internet, funciona sin conexión. Tus datos se guardan en el dispositivo.</p></div>
      <div class="card"><h3>Datos de demostración</h3>
        <p class="mut" style="margin-top:0">Carga un negocio ficticio ("Miscelánea Demo La Esquina", precios en pesos mexicanos) para probar el sistema: 24 productos, 6 clientes, ventas día por día <b>hasta la hora actual de hoy</b>, gastos del periodo, algunos descuentos y 2 ventas anuladas. Todo queda marcado como <span class="badge demo">demo</span> y se borra sin tocar tus datos reales.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn acc" id="cfDemo" data-dias="30">Demo de 1 mes</button><button class="btn" id="cfDemo90" data-dias="90">Demo de 3 meses</button><button class="btn" id="cfDemoDel" ${Demo.hay() ? '' : 'disabled'}>Borrar datos demo</button></div></div>
      <div class="card"><h3>Respaldo de información</h3>
        <p class="mut" style="margin-top:0">Tus datos viven en este dispositivo${DB.persistente ? '' : ' <b class="down">(este navegador no permite guardarlos: se perderán al cerrar)</b>'}. Descarga un respaldo con frecuencia y guárdalo en otro lugar.</p>
        <p class="peq">Productos: ${cuenta('productos')} · Ventas: ${cuenta('ventas')} · Gastos: ${cuenta('gastos')} · Clientes: ${cuenta('clientes')} · Movimientos: ${cuenta('movimientos')}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" id="cfExp">${ico('download')} Descargar respaldo</button><label class="btn" for="cfImp">${ico('upload')} Restaurar respaldo</label><input type="file" id="cfImp" accept=".json,application/json" class="oculto"></div></div>
      <div class="card"><h3>Preguntas que la IA no entendió</h3><p class="mut" style="margin-top:0">Sirven para mejorar el diccionario del asistente (archivo js/ia.js).</p>
        ${(c.noEntendidas || []).length ? `<ul>${c.noEntendidas.slice(-10).reverse().map(x => `<li>${esc(x.q)} <span class="mut peq">· ${esc(fFechaHora(x.fecha))}</span></li>`).join('')}</ul>` : '<p class="mut">Ninguna por ahora.</p>'}</div>
      <div class="card"><h3>Zona de cuidado</h3><p class="mut" style="margin-top:0">Elimina toda la información de este dispositivo. No se puede deshacer.</p><button class="btn peligro" id="cfBorrar">${ico('trash')} Borrar todos los datos</button></div>
    </div>`;
    $('#cfInst')?.addEventListener('click', App.instalar);
    $('#cfTema').value = c.tema || 'auto'; $('#cfVel').value = String(c.vozVelocidad || 0.95);
    $('#cfForm').onsubmit = async e => {
      e.preventDefault();
      const nom = $('#cfNom').value.trim().slice(0, 80); if (!nom) return toast('Escribe el nombre del negocio.', 'bad');
      await App.guardarConfig({ nombre: nom, tipo: $('#cfTipo').value.trim().slice(0, 80), moneda: limpiarMoneda($('#cfMon').value), monedaNombre: $('#cfMonN').value.replace(/[<>&"'`]/g, '').trim().slice(0, 30) || 'pesos', tema: $('#cfTema').value });
      toast('Configuración guardada.'); App.refrescar();
    };
    $('#cfVel').onchange = e => App.guardarConfig({ vozVelocidad: +e.target.value });
    $('#cfProbar').onclick = e => Voz.decir(`Hola, soy el asistente de ${App.config.nombre}. Así sueno al leer tus ventas: hoy vendiste 150 ${App.config.monedaNombre}.`, e.currentTarget);
    const cargarDemo = async e => {
      const dias = +e.currentTarget.dataset.dias, txt = dias === 30 ? 'un mes' : 'tres meses';
      if (!(await confirmar(`Se cargará una tienda ficticia con ${txt} de ventas hasta hoy, marcada como demostración. Si ya había datos demo, se reemplazan. Tus datos reales no se tocan.`, { ok: 'Cargar demo', titulo: 'Datos de demostración', peligro: false }))) return;
      await Demo.cargar(dias); toast(`Demo de ${txt} cargada.`); App.refrescar();
    };
    $('#cfDemo').onclick = cargarDemo; $('#cfDemo90').onclick = cargarDemo;
    $('#cfDemoDel').onclick = async () => { if (await confirmar('Se borrarán todos los registros marcados como demo.', { ok: 'Borrar demo' })) { await Demo.borrar(); App.refrescar(); } };
    $('#cfExp').onclick = () => { const d = { app: 'mi-negocio-ia', version: 1, fecha: new Date().toISOString(), datos: {} }; DB.TABLAS.forEach(t => (d.datos[t] = DB.data[t])); descargar(`respaldo_${isoLocal(Date.now())}.json`, JSON.stringify(d), 'application/json'); };
    $('#cfImp').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      try {
        if (f.size > 50 * 1024 * 1024) throw new Error('el archivo es demasiado grande (máximo 50 MB).');
        let d; try { d = JSON.parse(await f.text()); } catch (_) { throw new Error('el archivo no es un respaldo válido (JSON dañado).'); }
        if (!d || d.app !== 'mi-negocio-ia' || !d.datos || typeof d.datos !== 'object') throw new Error('el archivo no es un respaldo de esta app.');
        // Se revisa cada registro: los dañados se omiten para que la app nunca se rompa
        const { datos, omitidos } = DB.sanear(d.datos);
        const total = DB.TABLAS.filter(t => t !== 'config').reduce((s, t) => s + datos[t].length, 0);
        if (!total && !datos.config.length) throw new Error('el respaldo no contiene datos válidos.');
        if (!(await confirmar(`Restaurar reemplazará TODOS los datos actuales por los del respaldo (${num(total)} registros${omitidos ? `; se omitirán ${num(omitidos)} registros dañados` : ''}).`, { ok: 'Restaurar' }))) return;
        // Si el respaldo no trae configuración, se conserva la actual
        if (!datos.config.length) datos.config = [{ ...App.config }];
        datos.config[0].iniciado = datos.config[0].iniciado || App.config.iniciado || Date.now(); // no volver a pedir la bienvenida
        await DB.commit({ clear: DB.TABLAS, put: datos });
        App.config = { ...App.config, ...(DB.get('config', 'negocio') || {}) };
        App.vistas.pos.carrito = [];
        toast(omitidos ? `Respaldo restaurado. Se omitieron ${num(omitidos)} registros dañados.` : 'Respaldo restaurado.', omitidos ? 'warn' : 'ok'); App.refrescar();
      } catch (err) { console.warn(err); toast('No se pudo restaurar: ' + (err.message || err), 'bad'); }
    };
    $('#cfBorrar').onclick = async () => {
      if (!(await confirmar('Se eliminarán productos, ventas, gastos, clientes y movimientos de este dispositivo. ¿Seguro? Te recomendamos descargar un respaldo antes.', { ok: 'Borrar todo' }))) return;
      await DB.commit({ clear: ['productos', 'categorias', 'clientes', 'ventas', 'movimientos', 'gastos'] });
      App.vistas.pos.carrito = [];
      toast('Se borraron todos los datos.'); App.refrescar();
    };
  }
};
