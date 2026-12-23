// Pantalla "Redes industriales": índice con buscador y una ficha por tema, con dibujos, datos clave, herramienta, fallas
// típicas y lo que pide el RIC. Cada ficha se puede guardar o compartir como lámina. Los textos están en redes.js, las
// cuentas en redes-calculo.js, los dibujos en redes-dibujos.js y las tablas en redes-datos.js.
import * as R from './redes.js';
import * as C from './redes-calculo.js';
import * as D from './redes-dibujos.js';
import * as T from './redes-datos.js';
import { subred } from './automatizacion.js';
import { hoja } from './esquemas-svg.js';
import { etiqueta, marcar } from './diagramas.js';
import { exportarSvgPng } from './exportar-svg.js';
import { unido } from './filas.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Texto de las fichas: **negrita**, las etiquetas «Criterio:», «Analogía:» y «En la app:», y cada número con su unidad
const rico = (t) => unido(marcar(t)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const lista = (ts, tag = 'ul') => `<${tag}>${ts.map((t) => `<li>${rico(t)}</li>`).join('')}</${tag}>`;
const tabla = ({ cab, filas }) => `<table class="grid"><tr>${cab.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${filas.map((f) => `<tr>${f.map((c) => `<td>${rico(c)}</td>`).join('')}</tr>`).join('')}</table>`;
const datosClave = (ds) => `<dl class="rd-datos">${ds.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${rico(v)}</dd></div>`).join('')}</dl>`;
const figura = (d, extra = '') => `<div class="esq-fig"${extra}>${hoja(d)}</div>`;
const parte = (p, abierta) => `<details class="rd-parte"${abierta ? ' open' : ''}><summary>${esc(p.t)}</summary>${(p.p || []).slice(0, p.tabla ? 0 : undefined).map((x) => `<p>${rico(x)}</p>`).join('')}${p.ol ? lista(p.ol, 'ol') : ''}${p.ul ? lista(p.ul) : ''}${p.tabla ? tabla(p.tabla) + (p.p || []).map((x) => `<p>${rico(x)}</p>`).join('') : ''}</details>`;
const fallas = (fs) => `<ul class="rd-fallas">${fs.map(([s, c, q]) => `<li><b>${esc(s)}</b><span><i>Causa:</i> ${esc(c)}.</span><span><i>Qué hacer:</i> ${esc(q)}.</span></li>`).join('')}</ul>`;
const listaNorma = (ts) => lista(ts).replace(/<li>([^:.(<]{2,60}): /g, '<li><b>$1:</b> ');
// Las instrucciones RGR de la SEC no son parte del RIC, y el título lo dice
const tituloNorma = (ts) => `<h4>${ts.some((t) => t.includes('RGR N°')) ? 'Lo que piden el RIC y las RGR' : 'Lo que pide el RIC'}</h4>`;
const nombreFuente = (k) => T.FUENTES[k].nombre;
const fuentesHTML = (ks) => `<ul class="rd-fuentes">${[...new Set(ks)].map((k) => { const f = T.FUENTES[k]; return `<li>${f.url ? `<a href="${f.url}" target="_blank" rel="noopener">${esc(f.nombre)}</a>` : esc(f.nombre)}</li>`; }).join('')}</ul>`;
const opciones = (xs, sel) => xs.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(sel) ? ' selected' : ''}>${esc(t)}</option>`).join('');
const campo = (id, txt, control, ayuda = '') => `<label class="field"><span>${txt}</span>${control}${ayuda ? `<small>${ayuda}</small>` : ''}</label>`;
const selector = (id, ops, sel) => `<select id="${id}">${opciones(ops, sel)}</select>`;
const entrada = (id, valor, extra = 'inputmode="numeric"') => `<input id="${id}" value="${esc(valor)}" autocomplete="off" ${extra}>`;
const num = (el) => { const t = el.value.trim().replace(/\./g, '').replace(',', '.'); return t === '' ? NaN : Number(t); };
const kv = (fs) => `<table class="kv">${fs.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}</table>`;

export function rutaRedes(app, sub, { setTitle }) {
  const r = R.redPorId(sub);
  if (r) return ficha(app, r, setTitle);
  return indice(app, setTitle);
}

// ============================== ÍNDICE ==============================
function indice(app, setTitle) {
  setTitle('Redes industriales');
  const tarjeta = (r) => `<a class="tile rd-tile" href="#/redes/${r.id}" data-id="${r.id}"><span class="rd-cab"><span class="rd-n">${r.n}</span><b>${esc(r.titulo)}</b></span><span class="rd-mini">${D.miniatura(r.id)}</span><small>${esc(r.sub)}</small></a>`;
  app.innerHTML = `<p class="intro">Fichas con dibujos para armar, revisar y reparar la red de un PLC. Cada una se puede guardar o compartir como lámina.</p>
    <input id="rd-q" placeholder="Buscar: terminador, GSD, 169.254…" aria-label="Buscar ficha de redes">
    <div id="rd-lista">${R.GRUPOS_REDES.map((g) => `<section data-g="${g.id}"><h3 class="grupo">${esc(g.titulo)}</h3><div class="tiles">${R.REDES.filter((r) => r.grupo === g.id).map(tarjeta).join('')}</div></section>`).join('')}</div>
    <p class="note" id="rd-nada" hidden>No hay fichas con esas palabras. Prueba con otra.</p>
    <h3 class="grupo">También te sirve</h3>
    <p><a class="linkbtn" href="#/redes-ip">🧮 Calcular subred y registros Modbus ›</a><br><a class="linkbtn" href="#/plc">🖲️ PLC: entradas, salidas y programas ›</a><br><a class="linkbtn" href="#/senal-analogica">🧮 Escalar una señal 4-20 mA ›</a></p>
    <p class="disclaimer">Material de apoyo con dibujos propios. PROFINET, PROFIBUS, Modbus y los otros nombres son marcas de sus dueños. El manual del equipo manda sobre la ficha.</p>`;
  app.querySelector('#rd-q').addEventListener('input', (ev) => {
    const ids = new Set(R.buscarRedes(ev.target.value).map((r) => r.id));
    app.querySelectorAll('.rd-tile').forEach((a) => { a.hidden = !ids.has(a.dataset.id); });
    app.querySelectorAll('#rd-lista section').forEach((s) => { s.hidden = !s.querySelector('.rd-tile:not([hidden])'); });
    app.querySelector('#rd-nada').hidden = ids.size > 0;
  });
}

// ============================== FICHA ==============================
const boton = (clave, txt) => `<div class="actions"><button type="button" class="ghost" data-lamina="${clave}">🖼 ${txt}</button></div>`;
function ficha(app, r, setTitle) {
  setTitle(r.titulo);
  const i = R.REDES.indexOf(r); const vecinas = [R.REDES[i - 1], R.REDES[i + 1]];
  const enPantalla = r.enPantalla ? r.enPantalla.map((k) => r.dibujos[k]) : r.dibujos;
  const casos = (r.casos || []).map((c) => `<section class="result rd-caso" id="caso-${c.id}"><h3>${esc(c.titulo)}</h3><p>${esc(c.intro)}</p>${figura(c.dibujo())}${boton(c.id, 'Guardar o compartir lámina')}
      ${tabla(c.tabla)}<h4>Paso a paso</h4>${lista(c.pasos, 'ol')}<h4>Errores que se repiten</h4>${lista(c.errores)}${tituloNorma(c.ric)}${listaNorma(c.ric)}</section>`).join('');
  app.innerHTML = `<p class="intro">${esc(r.resumen)}</p>
    ${r.casos ? `<p class="chips rd-ir">${r.casos.map((c) => `<button type="button" class="chip" data-ir="caso-${c.id}">${esc(c.corto[0].toUpperCase() + c.corto.slice(1))}</button>`).join('')}</p>` : ''}
    ${r.herramienta ? `<section class="calc rd-herr" id="rd-herr"></section>` : ''}
    ${enPantalla.length ? `<section class="result">${enPantalla.map(([pie, d]) => `${pie ? `<h4>${esc(pie)}</h4>` : ''}${figura(d())}`).join('')}</section>` : ''}
    ${r.datos.length ? `<section class="result"><h4>Datos clave</h4>${datosClave(r.datos)}${boton('ficha', 'Guardar o compartir lámina')}</section>` : ''}
    <p class="note" id="rd-msg" role="status"></p>
    ${casos}
    ${r.partes.length ? `<section class="result rd-partes">${r.partes.map((p, k) => parte(p, k === 0)).join('')}</section>` : ''}
    ${r.revision ? `<section class="result rd-rev"><h4>Lista de revisión de una red</h4>${T.REVISION.map(([t, xs]) => `<h5>${esc(t)}</h5>${xs.map((x) => `<label class="chk"><input type="checkbox"> ${esc(x)}</label>`).join('')}`).join('')}<p class="note">${etiqueta('app')} las marcas se borran al salir de la ficha.</p></section>` : ''}
    ${r.fallas.length ? `<section class="result"><h4>Fallas típicas</h4>${fallas(r.fallas)}</section>` : ''}
    ${r.ric.length ? `<section class="result">${tituloNorma(r.ric)}${listaNorma(r.ric)}</section>` : ''}
    <p>${r.enlaces.map(([ruta, t]) => `<a class="linkbtn" href="#/${ruta}">${ruta.startsWith('redes/') ? '📡' : '🧮'} ${esc(t)} ›</a>`).join('<br>')}</p>
    <p class="note">Sin etiqueta: resumen del texto del RIC con su punto. ${etiqueta('ana')} regla de otra sección aplicada por similitud. ${etiqueta('cri')} interpretación o práctica recomendada. El manual del equipo y el texto vigente del RIC mandan sobre la ficha.</p>
    <details class="esq-det"><summary>Fuentes de esta ficha</summary>${fuentesHTML([...r.fuentes, ...(r.casos || []).flatMap((c) => c.fuentes)])}</details>
    <nav class="rd-nav" aria-label="Otras fichas">${vecinas[0] ? `<a href="#/redes/${vecinas[0].id}">‹ ${esc(vecinas[0].titulo)}</a>` : '<span></span>'}<a href="#/redes">Ver todas</a>${vecinas[1] ? `<a href="#/redes/${vecinas[1].id}">${esc(vecinas[1].titulo)} ›</a>` : '<span></span>'}</nav>`;
  if (r.herramienta) HERRAMIENTAS[r.herramienta](app.querySelector('#rd-herr'));
  app.querySelectorAll('[data-ir]').forEach((b) => b.addEventListener('click', () => app.querySelector(`#${b.dataset.ir}`).scrollIntoView({ behavior: 'smooth', block: 'start' })));
  app.querySelectorAll('[data-lamina]').forEach((b) => b.addEventListener('click', () => {
    const c = (r.casos || []).find((x) => x.id === b.dataset.lamina);
    exportarSvgPng(hoja(laminaDe(r, c)), `redes-${r.n}-${c ? c.id : r.id}.png`, c ? c.titulo : r.titulo, app.querySelector('#rd-msg'));
  }));
}
// La lámina de una ficha, o de uno de sus casos
export function laminaDe(r, c = null) {
  const claves = (c || r).fuentes; // en la lámina caben tres
  const fuentes = claves.slice(0, 3).map(nombreFuente).join('; ') + (claves.length > 3 ? '. Las demás están en la ficha' : '');
  if (c) return D.lamina({ n: r.n, titulo: c.titulo, sub: c.intro, dibujos: [['', c.dibujo()]], datos: c.tabla.filas.map(([k, ...v]) => [k, v.join(' · ')]), fuentes });
  return D.lamina({ n: r.n, titulo: r.titulo, sub: r.sub, dibujos: r.dibujos.map(([pie, d]) => [pie, d()]), datos: r.datos, fuentes });
}

// ============================== HERRAMIENTAS ==============================
const alCambiar = (caja, f) => { caja.querySelectorAll('input,select').forEach((e) => e.addEventListener('input', f)); f(); };
const HERRAMIENTAS = {
  // Toca un cable o un equipo y mira a quién afecta
  falla(caja) {
    let id = 'estrella'; let mal = new Set();
    caja.innerHTML = `<h3>Prueba una falla</h3><p class="note">Toca un cable o un equipo del dibujo para que falle. Tócalo otra vez para repararlo.</p>
      <div class="seg" role="group" aria-label="Topología">${C.TOPOLOGIAS.map((t) => `<button type="button" data-t="${t.id}">${t.nombre}</button>`).join('')}</div>
      <div class="esq-fig" id="rd-topo"></div><p id="rd-quien" role="status"></p><div class="actions"><button type="button" class="ghost" id="rd-reparar">Reparar todo</button></div>`;
    const pinta = (foco) => {
      caja.querySelectorAll('[data-t]').forEach((b) => { b.classList.toggle('on', b.dataset.t === id); b.setAttribute('aria-pressed', b.dataset.t === id); });
      caja.querySelector('#rd-topo').innerHTML = hoja(D.dibujoTopologia(id, [...mal], { tocable: true })).replace(' role="img"', ' role="group"');
      caja.querySelector('#rd-quien').textContent = C.resumenFalla(id, [...mal]);
      caja.querySelector('#rd-reparar').disabled = !mal.size;
      if (foco) caja.querySelector(`[data-falla="${foco}"]`)?.focus({ preventScroll: true });
    };
    const cambia = (el) => { const k = el?.dataset.falla; if (!k) return; if (mal.has(k)) mal.delete(k); else mal.add(k); pinta(k); };
    caja.querySelector('#rd-topo').addEventListener('click', (e) => cambia(e.target.closest('[data-falla]')));
    caja.querySelector('#rd-topo').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const el = e.target.closest('[data-falla]'); if (el) { e.preventDefault(); cambia(el); } } });
    caja.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { id = b.dataset.t; mal = new Set(); pinta(); }));
    caja.querySelector('#rd-reparar').addEventListener('click', () => { mal = new Set(); pinta(); });
    pinta();
  },
  // Dos equipos: se ven o no
  ip(caja) {
    const mascaras = [[16, '/16 · 255.255.0.0'], [23, '/23 · 255.255.254.0'], [24, '/24 · 255.255.255.0'], [25, '/25 · 255.255.255.128'], [26, '/26 · 255.255.255.192'], [27, '/27 · 255.255.255.224'], [28, '/28 · 255.255.255.240'], [29, '/29 · 255.255.255.248'], [30, '/30 · 255.255.255.252']];
    caja.innerHTML = `<h3>¿Se ven estos dos equipos?</h3><div class="g2"><label class="field"><span>IP del PLC</span>${entrada('rd-ip1', '192.168.0.10', 'inputmode="decimal" spellcheck="false"')}</label><label class="field"><span>IP del notebook</span>${entrada('rd-ip2', '192.168.0.200', 'inputmode="decimal" spellcheck="false"')}</label></div>
      ${campo('rd-mask', 'Máscara de los dos', selector('rd-mask', mascaras, 24))}<p id="rd-ve" role="status"></p><div class="esq-fig" id="rd-ipfig"></div><div id="rd-rango"></div>`;
    const de = (id) => caja.querySelector(id);
    alCambiar(caja, () => {
      const a = de('#rd-ip1').value.trim().replace(/,/g, '.'); const b = de('#rd-ip2').value.trim().replace(/,/g, '.'); const p = Number(de('#rd-mask').value);
      const v = C.seVen(a, b, p); const s = subred({ ip: a, prefijo: p });
      de('#rd-ve').innerHTML = v ? `<span class="badge ${v.ok ? 'ok' : 'bad'}">${v.ok ? 'Se ven' : 'No se ven'}</span> ${esc(v.motivo)}` : 'Escribe las dos IP completas: cuatro números de 0 a 255 separados por puntos.';
      de('#rd-ipfig').hidden = !v; if (v) de('#rd-ipfig').innerHTML = hoja(D.dibujoIP({ ip: a, prefijo: p, ip2: b }));
      de('#rd-rango').innerHTML = v && s ? kv([['Red', `${s.red}/${p}`], ['Direcciones para equipos', `${s.primera} a ${s.ultima}`], ['Difusión (no se usa)', s.broadcast]]) : '';
    });
  },
  separacion(caja) {
    caja.innerHTML = `<h3>¿A qué distancia de la fuerza?</h3><p class="note">Para cables de datos que corren en paralelo con cables de fuerza sin pantalla por un tramo largo.</p>
      ${campo('rd-pan', 'Pantalla del cable de datos', selector('rd-pan', Object.entries(C.PANTALLAS_DATOS), 'doble'))}
      ${campo('rd-bar', 'Por dónde van', selector('rd-bar', Object.entries(C.BARRERAS), 'malla'), 'Si van sin canalización metálica, elige la primera.')}
      <div class="g2"><label class="field"><span>Circuitos monofásicos</span>${entrada('rd-mono', '2')}</label><label class="field"><span>Circuitos trifásicos</span>${entrada('rd-tri', '2')}</label></div>
      ${campo('rd-amp', 'Corriente de cada circuito', selector('rd-amp', [[20, 'Hasta 20 A'], [40, 'Hasta 40 A'], [63, 'Hasta 63 A'], [100, 'Hasta 100 A'], [200, 'Hasta 200 A']], 20))}
      <div id="rd-sep" role="status"></div><div class="esq-fig" id="rd-sepfig"></div>
      <p class="note">${etiqueta('cri')} el RIC pide separar y distanciar adecuadamente, sin dar una medida (RIC N°04, 7.1.7). Esta es la de la guía de montaje PROFINET. En tramos cortos o con cable de fuerza apantallado puede bastar menos, y en un tablero sin espacio se usan canaletas ranuradas separadas. Si van en la misma bandeja, escalerilla o canastillo, revisa más abajo lo que pide el RIC.</p>`;
    const de = (id) => caja.querySelector(id);
    alCambiar(caja, () => {
      const datos = { pantalla: de('#rd-pan').value, barrera: de('#rd-bar').value, mono: num(de('#rd-mono')) || 0, tri: num(de('#rd-tri')) || 0, A: Number(de('#rd-amp').value) };
      const r = C.separacionDatos(datos);
      de('#rd-sepfig').hidden = !r;
      if (!r) { de('#rd-sep').innerHTML = '<p>Escribe al menos un circuito de fuerza.</p>'; return; }
      de('#rd-sep').innerHTML = `<div class="big">${C.miles(r.recomendado)} mm</div>${kv([['Separación recomendada', `${C.miles(r.recomendado)}\u00a0mm`], ['Mínima', `${C.miles(r.minimo)}\u00a0mm`], ['Circuitos equivalentes de 20\u00a0A', String(r.circuitos)]])}${r.s === 0 ? '<p>Con el ducto de acero cerrado de 1,5 mm de pared, la guía no pide distancia.</p>' : ''}`;
      de('#rd-sepfig').innerHTML = hoja(D.dibujoSeparacion(datos));
    });
  },
  segmentos(caja) {
    caja.innerHTML = `<h3>¿Cuántos segmentos necesitas?</h3>${campo('rd-vel', 'Velocidad', selector('rd-vel', C.PROFIBUS_LARGOS.map((f) => [f.v, f.nombre]), '1500'))}
      <div class="g2"><label class="field"><span>Largo total del cable (m)</span>${entrada('rd-largo', '450')}</label><label class="field"><span>Equipos, con el maestro</span>${entrada('rd-eq', '18')}</label></div><div id="rd-seg" role="status"></div>`;
    const de = (id) => caja.querySelector(id);
    alCambiar(caja, () => {
      const r = C.segmentosProfibus({ v: de('#rd-vel').value, largo: num(de('#rd-largo')), equipos: num(de('#rd-eq')) });
      const plural = (k, uno, varios) => `${k} ${k === 1 ? uno : varios}`;
      de('#rd-seg').innerHTML = !r ? '<p>Escribe el largo y al menos 2 equipos.</p>' : `<div class="big">${plural(r.segmentos, 'segmento', 'segmentos')}</div>
        ${kv([['Largo máximo por segmento', `${C.miles(r.tramo)}\u00a0m`], ['Repetidores', String(r.repetidores)], ['Terminadores en ON', String(r.segmentos * 2)]])}
        <p>${!r.cabe ? '<b>No cabe en una sola red PROFIBUS.</b> El máximo es de 9 segmentos en línea y 126 direcciones. Baja la velocidad, usa fibra o divide la red.' : r.segmentos === 1 ? 'Cabe en un solo segmento, sin repetidores.' : `Lo decide ${r.manda === 'largo' ? 'el largo' : 'la cantidad de equipos'}. Cada segmento lleva terminador en sus dos puntas, y el repetidor ocupa un lugar en cada uno.`}</p>`;
    });
  },
  mensaje(caja) {
    caja.innerHTML = `<h3>Arma un mensaje Modbus</h3>${campo('rd-fn', 'Función', selector('rd-fn', C.FUNCIONES_MODBUS.filter((f) => f.fn <= 6).map((f) => [f.fn, `${String(f.fn).padStart(2, '0')} · ${f.nombre}`]), 3))}
      <div class="g2"><label class="field"><span>Unidad o esclavo</span>${entrada('rd-un', '1')}</label><label class="field"><span>Registro del manual</span>${entrada('rd-dir', '40108')}</label></div>
      ${campo('rd-num', 'Cómo numera el manual', selector('rd-num', [['prefijo', 'Con tabla: 40108 o 400108'], ['uno', 'Desde 1: 108'], ['cero', 'Desde 0: 107']], 'prefijo'))}
      <label class="field" id="rd-cv"><span></span>${entrada('rd-cant', '1')}</label>
      <div id="rd-tr" role="status"></div><div class="esq-fig" id="rd-trfig"></div><div id="rd-trdet"></div>`;
    const de = (id) => caja.querySelector(id); let antes = 3;
    alCambiar(caja, () => {
      const fn = Number(de('#rd-fn').value); const f = C.FUNCIONES_MODBUS.find((x) => x.fn === fn);
      // Al cambiar de función, el ejemplo pasa a la tabla que le corresponde
      if (fn !== antes) { const d = C.desplazamientoModbus(antes, num(de('#rd-dir')), de('#rd-num').value); if (d != null && de('#rd-num').value === 'prefijo') de('#rd-dir').value = String(f.base + d + 1); de('#rd-cant').value = '1'; antes = fn; }
      de('#rd-cv span').textContent = f.leer ? `Cuántos ${f.leer} leer` : fn === 5 ? 'Valor: 1 enciende, 0 apaga' : 'Valor que se escribe';
      const v = num(de('#rd-cant')); const dir = C.desplazamientoModbus(fn, num(de('#rd-dir')), de('#rd-num').value);
      const m = C.mensajeModbus({ fn, unidad: num(de('#rd-un')), dir: dir ?? -1, ...(f.leer ? { cantidad: v } : { valor: v }) });
      de('#rd-trfig').hidden = !!m.error; de('#rd-trdet').innerHTML = '';
      if (m.error) { de('#rd-tr').innerHTML = `<p class="warn">${esc(m.error)}</p>`; return; }
      de('#rd-tr').innerHTML = `<p>Por TCP: <code>${C.hex(C.bytesDe(m.tcp))}</code></p>${m.rtu ? `<p>Por RTU: <code>${C.hex(C.bytesDe(m.rtu))}</code></p>` : '<p class="note">Con esa unidad no hay mensaje RTU: por RS-485 las direcciones van de 1 a 247.</p>'}`;
      de('#rd-trfig').innerHTML = hoja(D.dibujoTramas(m));
      const filas = [...m.tcp, ...(m.rtu ? [m.rtu.at(-1)] : [])];
      de('#rd-trdet').innerHTML = `<details class="esq-det"><summary>Qué dice cada parte</summary><table class="grid rd-bytes"><tr><th>Parte</th><th>Bytes</th><th>Significa</th></tr>${filas.map(([k, b, q]) => `<tr><td>${esc(k)}</td><td>${C.hex(b)}</td><td>${esc(q)}</td></tr>`).join('')}</table><p class="note">La respuesta normal trae ${m.respuesta.tcp} bytes por TCP${m.respuesta.rtu ? ` y ${m.respuesta.rtu} por RTU` : ''}.</p></details>`;
    });
  },
  comparar(caja) {
    const todos = T.PROTOCOLOS.map((p) => [p.id, p.nombre]);
    caja.innerHTML = `<h3>¿Qué necesitas?</h3>${campo('rd-nec', 'Elige lo que quieres resolver', selector('rd-nec', T.NECESIDADES.map((x) => [x.id, x.txt]), 'medidores'))}<div id="rd-rec" role="status"></div>
      <h3 class="rd-h3">Compara dos</h3><div class="g2"><label class="field"><span>Primera</span>${selector('rd-a', todos, 'modbusrtu')}</label><label class="field"><span>Segunda</span>${selector('rd-b', todos, 'modbustcp')}</label></div><div id="rd-cmp"></div>`;
    const de = (id) => caja.querySelector(id); const enlaceA = (p) => `<a href="#/redes/${p.ficha}">${esc(p.nombre)}</a>`;
    de('#rd-nec').addEventListener('input', () => { const [a, b] = T.NECESIDADES.find((x) => x.id === de('#rd-nec').value).usa; de('#rd-a').value = a; if (b) de('#rd-b').value = b; });
    alCambiar(caja, () => {
      const nec = T.NECESIDADES.find((x) => x.id === de('#rd-nec').value);
      de('#rd-rec').innerHTML = `<p><b>${nec.usa.map((k) => enlaceA(T.protocoloPorId(k))).join(' o ')}.</b> ${esc(nec.por)}</p><p class="note">${etiqueta('cri')} es una guía para partir. El PLC y los equipos que ya tienes pueden decidir por ti.</p>`;
      const a = T.protocoloPorId(de('#rd-a').value); const b = T.protocoloPorId(de('#rd-b').value);
      de('#rd-cmp').innerHTML = `<table class="grid rd-cmp"><tr><th></th><th>${enlaceA(a)}</th><th>${enlaceA(b)}</th></tr>${T.CAMPOS.map(([k, t]) => `<tr${a[k] !== b[k] ? '' : ' class="rd-igual"'}><th>${t}</th><td>${esc(a[k])}</td><td>${esc(b[k])}</td></tr>`).join('')}</table>`;
    });
  },
  diagnostico(caja) {
    caja.innerHTML = `<h3>Busca la falla</h3>${campo('rd-red', 'Red', selector('rd-red', T.DIAGNOSTICO.map((d) => [d.id, d.nombre]), 'ethernet'))}${campo('rd-sin', 'Qué pasa', selector('rd-sin', T.SINTOMAS, 'nadie'))}<div id="rd-dg" role="status"></div>`;
    const de = (id) => caja.querySelector(id);
    alCambiar(caja, () => {
      const d = T.diagnosticoPorId(de('#rd-red').value);
      de('#rd-dg').innerHTML = `<h4>Revisa en este orden</h4><ol class="rd-pasos">${d[de('#rd-sin').value].map((p) => `<li>${esc(p)}</li>`).join('')}</ol><p><a class="linkbtn" href="#/redes/${d.ficha}">📡 Ficha: ${esc(R.redPorId(d.ficha).titulo)} ›</a></p>`;
    });
  },
};
