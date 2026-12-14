// Pantallas del cotizador por partidas: lista de partidas y calculadora de cada una.
import { PARTIDAS, calcularPartida } from './partidas.js';
import { pesos } from './cotizacion.js';
import { crearCotizacionCon } from './cotizaciones.js';
import { diagramaZanja } from './diagramas.js';

const TIPO = { zanja: 'Canalización subterránea', puntos: 'Instalación eléctrica nueva', circuito: 'Ampliación o modificación', tablero: 'Cambio o normalización de tablero', empalme: 'Empalme y medidor', tramites: 'Regularización y declaración TE1 (SEC)', ev: 'Cargador de vehículo eléctrico (RIC N°15)', fv: 'Sistema fotovoltaico (TE4)', spt: 'Puesta a tierra', motor: 'Motores y bombas', mantencion: 'Mantención preventiva', regularizar: 'Regularización y declaración TE1 (SEC)', generador: 'Generador de respaldo' };
export const KEY_PARTIDAS = 'ric-partidas-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const coma = (x) => String(x).replace('.', ',');
const miles = (n) => Math.round(Number(n) || 0).toLocaleString('es-CL');
const numCLP = (v) => { const s = String(v ?? '').replace(/[$\s.]/g, '').replace(',', '.'); if (s === '') return ''; const n = Number(s); return Number.isFinite(n) ? Math.round(n) : ''; };

let db = {};
const cargar = () => { db = leer(KEY_PARTIDAS); db.precios ??= {}; db.valores ??= {}; db.imprevistos ??= 10; db.sinMat ??= false; return db; };
const guardar = () => { try { localStorage.setItem(KEY_PARTIDAS, JSON.stringify(db)); } catch { /* sin espacio */ } };
const tarifas = () => leer('ric-cotiz-v1').tarifas || [];

export function rutaPartidas(app, sub, ctx) {
  cargar();
  const p = PARTIDAS.find((x) => x.id === sub);
  if (!p) return lista(app, ctx);
  return partida(app, p, ctx);
}

function lista(app, ctx) {
  ctx.setTitle('Cotizar por partidas');
  app.innerHTML = `<p class="intro">Elige el trabajo, ingresa unos pocos datos y obtén el precio por metro, por punto o por kWp, lo que exige el pliego con su referencia y la cotización lista para enviar en PDF.</p>
    <div class="tiles">${PARTIDAS.map((p) => `<a class="tile" href="#/partidas/${p.id}"><span class="ic">${p.icon}</span><b>${p.titulo}</b><small>${p.sub}</small></a>`).join('')}</div>
    <p class="disclaimer">Los precios son referencias aproximadas en pesos chilenos, sin IVA. Cámbialos en cada partida (💲 Mis precios) según tu zona y tus proveedores: quedan guardados para la próxima vez. La mano de obra usa también tus <a href="#/cotizaciones/tarifas">tarifas</a> cuando coinciden.</p>`;
}

function partida(app, p, ctx) {
  ctx.setTitle(p.titulo);
  const v = (db.valores[p.id] ??= {});
  let verPrecios = false;
  const host = document.createElement('div');
  app.replaceChildren(host);
  const val = (c) => (v[c.id] ?? c.def);
  const campo = (c) => {
    if (c.tipo === 'chk') return `<label class="chk"><input type="checkbox" data-f="${c.id}" ${val(c) ? 'checked' : ''}> ${c.label}</label>`;
    if (c.tipo === 'sel') return `<label class="field"><span>${c.label}</span><select data-f="${c.id}">${c.ops.map(([o, t]) => `<option value="${esc(o)}" ${String(val(c)) === String(o) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
    return `<label class="field"><span>${c.label}</span><input data-f="${c.id}" inputmode="decimal" value="${esc(val(c) === '' ? '' : coma(val(c)))}" ${c.ph ? `placeholder="${esc(c.ph)}"` : ''}></label>`;
  };
  const calcular = () => calcularPartida(p.id, v, { precios: db.precios, tarifas: tarifas(), sinMateriales: db.sinMat, imprevistos: db.imprevistos });

  const resultadoHTML = () => {
    const r = calcular();
    if (!r) return '<p class="placeholder">Completa los datos de arriba para ver el precio.</p>';
    const filas = (g) => r.items.filter((i) => g.includes(i.grupo)).map((i) => `<tr><td>${esc(i.desc)}</td><td class="n">${coma(i.cant)} ${esc(i.unidad)}</td><td class="n">${pesos(i.precio)}</td><td class="n">${pesos(i.cant * i.precio)}</td></tr>`).join('');
    return `<section class="result pt-res">
        <small>Total${db.sinMat ? ' (sin materiales)' : ''}, sin IVA</small>
        <div class="big">${pesos(r.total)}</div>
        ${r.cant !== 1 ? `<p class="pt-unit">${pesos(r.porUnidad)} por ${esc(r.unidad)} <small>(${coma(r.cant)} ${esc(r.unidad)} en total)</small></p>` : ''}
        <div class="cob-g"><div><small>Mano de obra</small><b>${pesos(r.mo)}</b></div><div><small>Materiales</small><b>${pesos(r.mat)}</b></div><div><small>Otros e imprevistos</small><b>${pesos(r.otros + r.imp)}</b></div></div>
        ${r.alertas.map((a) => `<p class="warn-s">⚠ ${esc(a)}</p>`).join('')}
      </section>
      <h3>Según el reglamento</h3>
      <section class="result pt-norma">${r.tecnico.map(([t, d, ref]) => `<div class="pt-n"><b>${esc(t)}</b><span>${esc(d)}</span>${ref ? `<small class="min">📘 ${esc(ref)}</small>` : ''}</div>`).join('')}</section>
      ${r.diagrama?.tipo === 'zanja' ? `<details class="dg-det"><summary>📐 Ver la zanja dibujada, el cruce con otros servicios y las cámaras</summary>${diagramaZanja(r.diagrama)}</details>` : ''}
      <h3>Detalle</h3>
      <div class="pt-tabla"><table class="grid"><tr><th>Ítem</th><th>Cant.</th><th>P. unit.</th><th>Total</th></tr>
        ${r.mo ? `<tr class="pt-g"><td colspan="4">Mano de obra</td></tr>${filas(['mo'])}` : ''}
        ${r.mat ? `<tr class="pt-g"><td colspan="4">Materiales</td></tr>${filas(['mat'])}` : ''}
        ${r.otros + r.imp ? `<tr class="pt-g"><td colspan="4">Otros</td></tr>${filas(['otros'])}` : ''}
      </table></div>
      <div class="actions"><button type="button" class="ghost" data-a="precios">💲 ${verPrecios ? 'Ocultar mis precios' : 'Mis precios para esta partida'}</button></div>
      ${verPrecios ? `<section class="result pt-precios"><p class="note">Cambia los valores a los que cobras tú. Se guardan y se usan en todas las partidas.</p>
        ${r.editables.map((e) => `<label class="pt-pr"><span>${esc(e.desc)} <small class="min">por ${esc(e.unidad)}${e.cambiado ? ` · referencia ${pesos(e.defecto)}` : ''}</small></span><input data-pr="${esc(e.clave)}" inputmode="numeric" value="${miles(e.precio)}"></label>`).join('')}
        <div class="actions"><button type="button" class="ghost" data-a="reset">↺ Volver a los precios de referencia</button></div></section>` : ''}
      <div class="actions sticky"><button type="button" data-a="cotizar">🧾 Crear cotización con esta partida</button></div>`;
  };
  const render = () => {
    host.innerHTML = `<form class="calc wiz" autocomplete="off" onsubmit="return false">
      <p class="note">${esc(p.sub)}</p>
      ${p.campos.map(campo).join('')}
      <h3>Cómo cobrar</h3>
      <label class="chk"><input type="checkbox" data-o="sinMat" ${db.sinMat ? 'checked' : ''}> El cliente compra los materiales (cobrar solo mano de obra)</label>
      <label class="field"><span>Imprevistos y utilidad (%)</span><input data-o="imprevistos" inputmode="decimal" value="${coma(db.imprevistos)}"></label>
    </form>
    <div id="ptres">${resultadoHTML()}</div>
    <p id="ptmsg" class="note"></p>
    <p class="disclaimer">Precios de referencia aproximados, sin IVA: ajústalos a tu zona. Las exigencias resumen los pliegos citados; revisa siempre el pliego vigente.</p>`;
  };
  const refrescar = () => { host.querySelector('#ptres').innerHTML = resultadoHTML(); };
  host.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.f && t.type !== 'checkbox' && t.tagName !== 'SELECT') { v[t.dataset.f] = t.value.trim().replace(',', '.'); guardar(); refrescar(); }
    if (t.dataset.o === 'imprevistos') { db.imprevistos = t.value.replace(',', '.'); guardar(); refrescar(); }
  });
  host.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.f && (t.type === 'checkbox' || t.tagName === 'SELECT')) { v[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.value; guardar(); refrescar(); }
    if (t.dataset.o === 'sinMat') { db.sinMat = t.checked; guardar(); refrescar(); }
    if (t.dataset.pr) { const x = numCLP(t.value); if (x === '') delete db.precios[t.dataset.pr]; else db.precios[t.dataset.pr] = x; guardar(); const y = window.scrollY; refrescar(); window.scrollTo(0, y); }
  });
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'precios') { verPrecios = !verPrecios; refrescar(); }
    if (b.dataset.a === 'reset') {
      const r = calcular(); for (const x of r?.editables || []) delete db.precios[x.clave];
      guardar(); refrescar();
    }
    if (b.dataset.a === 'cotizar') {
      const r = calcular(); if (!r) return;
      const items = r.items.map(({ grupo, desc, unidad, cant, precio }) => ({ grupo, desc, unidad, cant, precio }));
      const id = crearCotizacionCon({ tipoTrabajo: TIPO[p.id] || 'Otro', descripcion: `${p.titulo}. ${r.descripcion}`, items });
      location.hash = `#/cotizaciones/${id}`;
    }
  });
  render();
}
