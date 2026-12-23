// Pantalla "Esquemas de conexión": índice con buscador y una ficha por esquema, con su dibujo, los pasos, la prueba y lo
// que pide el RIC. Los datos están en esquemas.js y los dibujos en esquemas-dibujos.js. Las calculadoras, las guías de
// medición y la página de PLC muestran los mismos dibujos.
import * as E from './esquemas.js';
import { hoja } from './esquemas-svg.js';
import { etiqueta } from './diagramas.js';
import { GUIAS_MEDICION } from './guias-medicion.js';
import { exportarSvgPng } from './exportar-svg.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// «Criterio: …» se muestra con su etiqueta de color, también dentro de una nota
const CLASE = { Analogía: 'ana', Criterio: 'cri', 'En la app': 'app' };
const marcar = (t) => esc(t).replace(/(^|\. )(Analogía|Criterio|En la app): /g, (_, antes, k) => `${antes}${etiqueta(CLASE[k])} `);
const lista = (ts) => `<ul>${ts.map((t) => `<li>${marcar(t)}</li>`).join('')}</ul>`;
// Las notas del pliego empiezan con su tema («Uniones: …»): va en negrita
const listaNorma = (ts) => lista(ts).replace(/<li>([^:.(<]{2,46}): /g, '<li><b>$1:</b> ');
const tema = (t) => { const s = t.split(':')[0]; return s[0].toLowerCase() + s.slice(1); };
function normaHTML(ts) {
  const generales = ts.filter((t) => E.GENERALES.has(t));
  if (generales.length < 3) return listaNorma(ts);
  const temas = generales.map(tema);
  return `${listaNorma(ts.filter((t) => !E.GENERALES.has(t)))}
      <details class="esq-det"><summary>Reglas generales: ${esc(`${temas.slice(0, -1).join(', ')} y ${temas.at(-1)}`)}</summary>${listaNorma(generales)}</details>`;
}
const conEtiqueta = (t) => /^(Analogía|Criterio|En la app):/.test(t);

const ICONO = [['esquemas/', '🔌'], ['zonas/', '🦺'], ['verificacion', '📋'], ['fallas-casa', '🩺'], ['comandos', '🎛️'], ['transmisor-temp', '🔌']];
const enlace = ([ruta, txt]) => `<a class="linkbtn" href="#/${ruta}">${ICONO.find(([p]) => ruta.startsWith(p))?.[1] || '🧮'} ${esc(txt)} ›</a>`;

const CORTE = 'corta la energía, bloquea y pon tarjeta, comprueba que no hay tensión, pon a tierra y delimita la zona (RIC N°17, 6.3.1 y 6.3.2)';
const AVISOS = {
  corte: `Antes de tocar los conductores, ${CORTE}.`,
  fuentes: `Aquí hay dos fuentes, la red y el grupo. Si el grupo tiene partida automática, déjalo antes apagado y bloqueado, porque parte solo cuando cortas la red. Después, en las dos fuentes, ${CORTE}.`,
  tension: `Criterio: esta medición se hace con tensión. Conecta el instrumento por el enchufe, sin abrir cajas, y usa uno con la categoría de medición del lugar. Si tienes que tocar un conductor, ${CORTE}.`,
};

const RECOMENDADO = `<p class="note">${etiqueta('cri')} Los pasos y las pruebas sin punto citado son la forma recomendada de hacerlo. Lo que exige el RIC está más abajo, con su punto.</p>`;

// Los dibujos de una ficha, uno bajo el otro. botones: agrega el de guardar o compartir como imagen
const dibujosHTML = (e, { botones = false } = {}) => e.dibujos.map(([pie, dibujo], i) => `${pie ? `<h4>${esc(pie)}</h4>` : ''}
    <div class="esq-fig">${hoja(dibujo())}</div>${botones ? `
    <div class="actions"><button type="button" class="ghost" data-esq-img="${i}">🖼 Guardar o compartir imagen</button></div>` : ''}`).join('');

// Para otras pantallas: el dibujo con el enlace a su ficha, a la vista (guías de medición) o plegado (calculadoras y PLC)
export const esquemaDeGuia = (id) => `${dibujosHTML(E.esquemaPorId(id))}<p>${enlace([`esquemas/${id}`, 'Esquema para compartir y puntos del RIC'])}</p>`;
export const esquemaPlegado = (id) => `<details class="esq-det"><summary>🔌 Esquema: ${esc(E.esquemaPorId(id).titulo)}</summary>
    ${dibujosHTML(E.esquemaPorId(id))}
    <p>${enlace([`esquemas/${id}`, 'Pasos, pruebas y puntos del RIC'])}</p></details>`;

export function rutaEsquemas(app, sub, { setTitle }) {
  const e = E.esquemaPorId(sub);
  if (e) return ficha(app, e, setTitle);
  return indice(app, setTitle);
}

function indice(app, setTitle) {
  setTitle('Esquemas de conexión');
  const tarjeta = (e) => `<a class="tile esq-tile" href="#/esquemas/${e.id}" data-id="${e.id}"><span class="ic">${e.icon}</span><b>${esc(e.titulo)}</b><small>${esc(e.sub)}</small></a>`;
  app.innerHTML = `<p class="intro">Elige un esquema y verás qué va en cada borne, los pasos, cómo probarlo y lo que pide el RIC con su punto. El dibujo se puede guardar o compartir como imagen.</p>
    <input id="esq-q" placeholder="Buscar, por ejemplo: 9/24, fotocelda, generador, 4-20, cámara" aria-label="Buscar esquema de conexión">
    <div id="esq-lista">${E.GRUPOS_ESQUEMAS.map((g) => `<section data-g="${g.id}"><h3 class="grupo">${esc(g.titulo)}</h3><div class="tiles">${E.ESQUEMAS.filter((e) => e.grupo === g.id).map(tarjeta).join('')}</div></section>`).join('')}</div>
    <p class="note" id="esq-nada" hidden>No hay esquemas con esas palabras. Prueba con otra, o mira los otros dibujos de la app aquí abajo.</p>
    <h3 class="grupo">Otros dibujos de la app</h3>
    <p>${[['comandos', 'Motores: 15 circuitos de fuerza y mando'], ['transmisor-temp', 'Transmisores de temperatura: bornes por marca']].map(enlace).join('<br>')}<br>
      <a class="linkbtn" href="#/motor-conexiones">⚙️ Bornes del motor: estrella, triángulo y Dahlander ›</a><br>
      <a class="linkbtn" href="#/plc">🖲️ Sensores PNP y NPN al PLC ›</a></p>
    <p class="disclaimer">Esquemas de apoyo. El manual del equipo y el texto vigente del RIC mandan sobre el dibujo.</p>`;
  app.querySelector('#esq-q').addEventListener('input', (ev) => {
    const ids = new Set(E.buscarEsquemas(ev.target.value).map((e) => e.id));
    app.querySelectorAll('.esq-tile').forEach((a) => { a.hidden = !ids.has(a.dataset.id); });
    app.querySelectorAll('#esq-lista section').forEach((s) => { s.hidden = !s.querySelector('.esq-tile:not([hidden])'); });
    app.querySelector('#esq-nada').hidden = ids.size > 0;
  });
}

function ficha(app, e, setTitle) {
  setTitle(e.barra || e.titulo);
  const G = GUIAS_MEDICION[e.guia];
  const norma = e.notas.filter((t) => !conEtiqueta(t)); const otras = e.notas.filter(conEtiqueta);
  const pasos = G
    ? `<h4>Cómo se mide</h4><p><b>Instrumento:</b> ${G.equipo}</p><ol>${G.pasos.map((p) => `<li>${p}</li>`).join('')}</ol><p class="note"><b>Resultado:</b> ${G.criterio}</p>${RECOMENDADO}`
    : `<h4>Paso a paso</h4><ol>${e.pasos.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
      <h4>Prueba antes de entregar</h4>${lista(e.prueba)}${RECOMENDADO}`;
  app.innerHTML = `<p class="intro">${esc(e.resumen)}</p>
    <p class="note esq-aviso">⚠️ ${marcar(AVISOS[e.aviso || 'corte'])} <a href="#/trabajo-seguro">Checklist de trabajo seguro</a></p>
    <section class="result">${dibujosHTML(e, { botones: true })}<p class="note" id="esq-msg" role="status"></p></section>
    <section class="result esq-pasos">${pasos}</section>
    <section class="result"><h4>Lo que pide el RIC</h4>${e.alcance ? `<p class="note">${marcar(e.alcance)}</p>` : ''}${normaHTML(norma)}
      ${otras.length ? `<h4>Criterios y ayudas</h4>${lista(otras)}` : ''}</section>
    <p>${e.calcs.map(enlace).join('<br>')}</p>
    <p class="note">Sin etiqueta: resumen del texto del RIC con su punto. ${etiqueta('ana')} regla de otra sección aplicada por similitud. ${etiqueta('cri')} interpretación o práctica recomendada. Ante la duda manda el texto vigente del RIC y el manual del equipo.</p>
    <p class="ref">📘 ${G ? `${G.ref}. ` : ''}Pliegos citados: ${E.pliegosDe(e).join(', ')}.</p>
    <p class="note">Otros esquemas: ${E.ESQUEMAS.filter((o) => o.id !== e.id && o.grupo === e.grupo).map((o) => `<a href="#/esquemas/${o.id}">${esc(o.titulo)}</a>`).concat('<a href="#/esquemas">ver todos</a>').join(' · ')}</p>`;
  app.querySelectorAll('[data-esq-img]').forEach((b) => b.addEventListener('click', () => {
    const i = Number(b.dataset.esqImg); const [, dibujo, corto] = e.dibujos[i];
    const titulo = corto ? `${e.titulo}: ${corto}` : e.titulo;
    exportarSvgPng(hoja(dibujo(), { titulo }), `esquema-${e.id}${corto ? `-${corto.toLowerCase()}` : ''}.png`, titulo, app.querySelector('#esq-msg'));
  }));
}
