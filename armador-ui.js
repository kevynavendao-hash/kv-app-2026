// Pantalla del armador del tablero (armador.js): la usan el Proyecto paso a paso (paso 6), la Memoria de cálculo y
// el Árbol de tableros. Los ajustes a mano se guardan junto al proyecto: store[idTablero] = ajustes, store._tab
// (tablero a la vista) y store._sel (bloque elegido).
import * as A from './armador.js';
import { htmlVerificacion } from './ric02.js';
import { exportarSvgPng } from './exportar-svg.js';
import { proyecto } from './puente-proyecto.js';
import { proteccionesTableros, unilinealDesdeMemoria } from './pasos.js';
import { calcularArbol } from './tableros.js';
import { unilinealArbol } from './unilineal-arbol.js';
import { diagramaUnilineal } from './unilineal.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (x, d = 1) => (Number.isFinite(x) ? Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }) : '–');

// Armados de todos los tableros con sus ajustes
export function armados(tableros, store = {}) { return tableros.map((t) => A.armar(t, store[t.id] || {})); }

// Los tableros del proyecto (memoria) o, si no hay proyecto, los del árbol de tableros
export function armadosDelProyecto(state) {
  const pr = proyecto(state);
  if (pr) return armados(A.tablerosDesdeMemoria(pr.m, pr.r, proteccionesTableros(pr.m, pr.r)), pr.m.armador || {});
  const d = state?.['arbol-tableros'];
  if (d?.nodos?.length) return armados(A.tablerosDesdeArbol(d, calcularArbol(d)), d.armador || {});
  return [];
}

// Diagrama unilineal para el PDF de la cotización: { titulo, svg } con tinta oscura sobre fondo blanco.
// El SVG se guarda en la cotización tal como estaba al cotizar.
const OPC_PDF = { tinta: '#14202b', fondo: '#ffffff', escala: 1 };
export function unilinealMemoria(m, r) {
  try { const u = unilinealDesdeMemoria(m, r, proteccionesTableros(m, r)); return { titulo: 'Diagrama unilineal', svg: unilinealArbol(u.d, u.r, { ...OPC_PDF, origen: 'la memoria de cálculo' }) }; } catch (err) { console.error(err); return null; }
}
export function unilinealDelArbol(d) {
  try { return { titulo: 'Diagrama unilineal', svg: unilinealArbol(d, calcularArbol(d), OPC_PDF) }; } catch (err) { console.error(err); return null; }
}
export function unilinealInstalacion(r, p) {
  try { return { titulo: 'Diagrama unilineal', svg: diagramaUnilineal(r, p, OPC_PDF) }; } catch (err) { console.error(err); return null; }
}

// Tableros armados y unilineal del proyecto para cotizar: del Proyecto paso a paso (memoria) o, si no hay, del árbol
// de tableros. null si no hay ninguno.
export function proyectoParaCotizar(state) {
  const pr = proyecto(state);
  if (pr) {
    const tableros = armados(A.tablerosDesdeMemoria(pr.m, pr.r, proteccionesTableros(pr.m, pr.r)), pr.m.armador || {});
    if (tableros.length) return { tableros, unilineal: unilinealMemoria(pr.m, pr.r) };
  }
  const d = state?.['arbol-tableros'];
  if (d?.nodos?.length) {
    const tableros = armados(A.tablerosDesdeArbol(d, calcularArbol(d)), d.armador || {});
    if (tableros.length) return { tableros, unilineal: unilinealDelArbol(d) };
  }
  return null;
}

// Ítems de la cotización para uno o varios tableros armados
export function itemsCotizacion(as) {
  const items = [];
  for (const a of as) {
    for (const m of A.materiales(a)) items.push({ grupo: 'mat', desc: as.length > 1 ? `${m.desc} · ${a.nombre}` : m.desc, unidad: m.unidad, cant: m.cant, precio: '', origen: 'tablero' });
    items.push({ grupo: 'mo', desc: `Armado, conexionado y rotulado del ${a.nombre} (${(() => { const nc = a.circuitos.length; const ns = (a.bloques || []).filter((b) => b.tipo === 'sub').length; const pc = `${nc} circuito${nc === 1 ? '' : 's'}`; const ps = `${ns} salida${ns === 1 ? '' : 's'} a tablero${ns === 1 ? '' : 's'}`; return ns && nc ? `${pc} y ${ps}` : ns ? ps : pc; })()}, RIC N°02)`, unidad: 'un', cant: 1, precio: '', tarifa: 'tablero_armado', origen: 'tablero' });
  }
  return items;
}

// Bloques que se pueden mover: dentro de su grupo (todo el tablero o su sección del 6.6.3), sin la general,
// las luces piloto ni la general de cada sección, que van siempre primero
const movibles = (a, sel) => a.bloques.filter((b) => b.grupo === sel.grupo && !['gen', 'senal', 'sec'].includes(b.tipo));
const FIJO_TXT = {
  gen: 'La protección general va siempre primero, donde llega el alimentador (6.3.2).',
  senal: 'Las luces piloto e instrumentos van junto a la general: se conectan a la entrada del alimentador con su protección de 10 A (6.2.14 y 6.2.15).',
  sec: 'La general de la sección va primero en su riel y alimenta su peine o repartidor (6.6.3).',
};

export function htmlArmador(tableros, store = {}, { cotizar = true } = {}) {
  if (!tableros.length) return '';
  const tab = tableros.find((t) => t.id === store._tab) || tableros[0];
  const aj = store[tab.id] || {};
  const a = A.armar(tab, aj);
  const sel = a.bloques.find((b) => b.id === store._sel) || null;
  const opc = (k, lista, v) => `<select data-arm-aj="${k}">${lista.map(([val, t]) => `<option value="${val}"${String(v ?? '') === String(val) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const mv = sel ? movibles(a, sel) : [];
  const i = sel ? mv.indexOf(sel) : -1;
  // La general de una sección: no mayor que la del tablero ni menor que lo que alimenta
  const minSec = sel?.tipo === 'sec' ? Math.max(0, ...a.rieles.flat().filter((d) => d.fuente === sel.id && d.In > 0).map((d) => d.In)) : 0;
  const inSec = sel?.tipo === 'sec' ? opc(`inSeccion:${sel.servicio}`, [['', `La de la general (${tab.In ?? '–'} A)`], ...A.IN_SECCION.filter((x) => x >= minSec && (!tab.In || x <= tab.In)).map((x) => [x, `${x} A`])], aj.inSeccion?.[sel.servicio]) : '';
  const editor = sel ? `<div class="arm-ed"><b>${esc(sel.nombre)}</b> <small>(${fmt(sel.mod)} módulos, riel ${sel.fila + 1})</small>
      ${FIJO_TXT[sel.tipo] ? `<p class="note">${FIJO_TXT[sel.tipo]}</p>` : `<div class="seg">
        <button type="button" data-arm-mover="-1"${i <= 0 ? ' disabled' : ''}>◀ Antes</button>
        <button type="button" data-arm-mover="1"${i < 0 || i >= mv.length - 1 ? ' disabled' : ''}>Después ▶</button>
        <button type="button" data-arm-nueva class="${sel.nueva ? 'on' : ''}">⤵ Empieza riel nuevo</button></div>`}
      ${inSec ? `<label class="lbl">Corriente de la general de ${esc(sel.servicio)}${inSec}</label>` : ''}
      ${a.tri && sel.fase ? `<p class="lbl-t">Fase de este grupo</p><div class="seg">${['L1', 'L2', 'L3'].map((f) => `<button type="button" data-arm-fase="${f}" class="${sel.fase === f ? 'on' : ''}"><span class="arm-dot" style="background:${A.COLORES[f]}"></span>${A.FASE_TXT[f]}</button>`).join('')}</div>` : ''}
      <div class="actions"><button type="button" class="ghost" data-arm-sel="">Listo</button></div></div>` : '<p class="note">Toca un equipo del dibujo para moverlo, pasarlo a otro riel o cambiarle la fase.</p>';
  const fases = a.fasesKW ? `<table class="kv"><tr><td>Carga por fase</td><td>${['L1', 'L2', 'L3'].map((f) => `<span class="arm-dot" style="background:${A.COLORES[f]}"></span>${fmt(a.fasesKW[f], 2)} kW`).join(' · ')}${a.deseq > 0.5 ? ` · diferencia ${fmt(a.deseq, 0)} %` : ''}</td></tr></table>` : '';
  return `<section class="armador-tab">
    <h4>Armado del tablero</h4>
    <p class="note">Se arma solo con los circuitos y protecciones del proyecto: equipos en riel DIN, peines y cables con los colores del RIC N°04 (fase 1 azul, fase 2 negro, fase 3 rojo, neutro blanco, tierra verde/amarillo). Revisa el espacio en riel con el RIC N°02. Va en el PDF de la memoria y en la cotización.</p>
    ${tableros.length > 1 ? `<div class="seg arm-tabs">${tableros.map((t) => `<button type="button" data-arm-tab="${esc(t.id)}" class="${t.id === tab.id ? 'on' : ''}">${esc(t.nombre)}</button>`).join('')}</div>` : ''}
    <div class="g3 arm-aj">
      <label class="lbl">Módulos por riel${opc('porFila', [['', `Automático (${a.porFila})`], ...A.ANCHOS.map((w) => [w, `${w}`])], aj.porFila)}</label>
      <label class="lbl">Rieles${opc('filas', [['', `Automático (${a.filas})`], ...Array.from({ length: A.FILAS_MAX }, (_, k) => [k + 1, `${k + 1}`])], aj.filas)}</label>
      ${tab.cortaNeutro ? '<p class="lbl">Automáticos de 2 polos (fase y neutro), o de 4 en trifásico: en ferias, eventos y carros de comida todas las termomagnéticas cortan los polos activos y el neutro (RIC N°11, 17.4.2.4).</p>' : `<label class="lbl">Automáticos monofásicos${opc('polosMono', [['1', '1 polo'], ['2', '2 polos (fase y neutro)']], aj.polosMono || 1)}</label>`}
      ${a.tri ? '' : `<label class="lbl">Color de la fase${opc('faseMono', [['L1', 'Azul'], ['L2', 'Negro'], ['L3', 'Rojo']], a.faseMono)}</label>`}
      <label class="lbl">Diferenciales${opc('disposicion', [['', `Automático (${a.disposicion === 'peine' ? 'juntos en un peine' : 'cada uno con sus automáticos'})`], ['grupos', 'Cada uno con sus automáticos'], ['peine', 'Juntos en un peine']], aj.disposicion)}</label>
      <label class="lbl">Repartidor ${a.tri ? 'tetrapolar' : 'bipolar'}${opc('repartidor', [['', `Automático${aj.repartidor ? '' : a.repartidores ? ' (lo lleva: no alcanza un peine)' : ' (no hace falta)'}`], ['si', 'Sí, ponerlo']], aj.repartidor)}</label>
      ${a.seccionesAplica || aj.secciones ? `<label class="lbl">Secciones por servicio (6.6.3)${opc('secciones', [['', `Automático (${a.secciones ? 'sí' : 'no'})`], ['si', 'Sí'], ['no', 'No']], aj.secciones)}</label>` : ''}
    </div>
    <div class="armado-wrap">${A.svgArmado(a, { sel: sel?.id })}</div>
    ${editor}
    <table class="kv"><tr><td>Gabinete</td><td>${a.filas} riel${a.filas > 1 ? 'es' : ''} de ${a.porFila} módulos (${a.capacidad}): ${fmt(a.usado)} ocupados, ${fmt(a.libre)} libres · aprox. ${a.dims.ancho} × ${a.dims.alto} mm, referencial: elige el modelo comercial igual o mayor</td></tr>
      <tr><td>Conexiones</td><td>${[a.repartidores ? `${a.repartidores} repartidor${a.repartidores > 1 ? 'es' : ''}` : '', a.peinesDif + a.peinesFuente ? `${a.peinesDif + a.peinesFuente} peine${a.peinesDif + a.peinesFuente > 1 ? 's' : ''}` : '', a.repCable ? 'un cable del repartidor a cada equipo; fuera de eso, cable solo entre termomagnética y diferencial' : 'cable solo entre termomagnética y diferencial'].filter(Boolean).join(' · ')}</td></tr>
      ${a.cables.length ? `<tr><td>Cableado interno (6.2.2)</td><td>${a.cables.map((c) => `${esc(c.tramo)}: <b>${esc(c.txt)}</b> (${c.In} A)`).join('<br>')}</td></tr>` : ''}</table>
    ${fases}
    ${htmlVerificacion(a.avisos, esc, { titulo: 'Espacio y conexiones (RIC N°02)' })}
    <details class="arm-cuadro"><summary>Cuadro de circuitos (${a.circuitos.length})</summary><div class="tabla-scroll"><table class="grid memo-t"><tr><th>N°</th><th>Circuito</th><th>Protección</th><th>Diferencial</th><th>Fase</th></tr>
      ${a.circuitos.map((c) => `<tr><td>C${c.n}</td><td>${esc(c.nombre)}</td><td>${c.polos}P ${c.In ?? '–'} A ${esc(c.curva || '')}</td><td>${c.dif ? `${esc(c.dif.nombre)}: ${c.dif.In ?? '–'} A ${c.dif.sens} mA` : '–'}</td><td>${c.fases.map((f) => `<span class="arm-dot" style="background:${A.COLORES[f === 'L' ? a.faseMono : f]}"></span>`).join('')}</td></tr>`).join('')}</table></div></details>
    <div class="actions">${a.auto ? '' : '<button type="button" class="ghost" data-arm-reset>↺ Volver a lo automático</button>'}<button type="button" class="ghost" data-arm-png>🖼️ Guardar como imagen</button>${cotizar ? `<button type="button" class="ghost" data-arm-cotizar="1">🧾 Cotizar este tablero</button>${tableros.length > 1 ? `<button type="button" class="ghost" data-arm-cotizar="todos">🧾 Cotizar los ${tableros.length} tableros</button>` : ''}` : ''}</div>
    <p class="note arm-msg"></p></section>`;
}

// Clics y cambios del armador. ctx: { store() (objeto de ajustes, se crea si falta), tableros(), guardar(), cotizar(as) }
// Devuelve true si el evento era del armador.
export function clickArmador(e, ctx) {
  const root = e.target.closest('.armador-tab'); if (!root) return false;
  const st = ctx.store();
  const tableros = ctx.tableros();
  const tab = tableros.find((t) => t.id === st._tab) || tableros[0]; if (!tab) return true;
  const aj = (st[tab.id] ??= {});
  const g = e.target.closest('[data-arm-bloque]');
  if (g) { st._sel = st._sel === g.dataset.armBloque ? null : g.dataset.armBloque; ctx.guardar(); return true; }
  const b = e.target.closest('button'); if (!b) return true;
  const a = A.armar(tab, aj);
  if (b.dataset.armTab != null) { st._tab = b.dataset.armTab; st._sel = null; ctx.guardar(); return true; }
  if (b.dataset.armSel != null) { st._sel = null; ctx.guardar(); return true; }
  if (b.dataset.armMover) {
    const sel = a.bloques.find((x) => x.id === st._sel); if (!sel) return true;
    const mv = movibles(a, sel);
    const i = mv.indexOf(sel); const j = i + Number(b.dataset.armMover);
    if (i >= 0 && j >= 0 && j < mv.length) {
      const ids = a.bloques.map((x) => x.id);
      const p = ids.indexOf(mv[i].id); const q = ids.indexOf(mv[j].id);
      [ids[p], ids[q]] = [ids[q], ids[p]];
      aj.orden = ids.filter((id) => id !== 'gen'); ctx.guardar();
    }
    return true;
  }
  if ('armNueva' in b.dataset && st._sel) { aj.nueva ??= {}; if (aj.nueva[st._sel]) delete aj.nueva[st._sel]; else aj.nueva[st._sel] = true; ctx.guardar(); return true; }
  if (b.dataset.armFase && st._sel) { (aj.fase ??= {})[st._sel] = b.dataset.armFase; ctx.guardar(); return true; }
  if ('armReset' in b.dataset) { st[tab.id] = {}; st._sel = null; ctx.guardar(); return true; }
  if ('armPng' in b.dataset) {
    exportarSvgPng(A.svgArmado(a, { fondo: '#ffffff' }), `tablero-${String(tab.nombre).normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'armado'}.png`, `Armado de ${tab.nombre}`, root.querySelector('.arm-msg'));
    return true;
  }
  if (b.dataset.armCotizar) {
    const as = b.dataset.armCotizar === 'todos' ? armados(tableros, st) : [a];
    ctx.cotizar?.(as);
    return true;
  }
  return true;
}

export function cambioArmador(e, ctx) {
  const k = e.target.dataset?.armAj; if (!k) return false;
  const st = ctx.store();
  const tableros = ctx.tableros();
  const tab = tableros.find((t) => t.id === st._tab) || tableros[0]; if (!tab) return true;
  const aj = (st[tab.id] ??= {});
  const v = e.target.value;
  if (k.startsWith('inSeccion:')) {
    const s = k.slice(10); aj.inSeccion ??= {};
    if (v === '') delete aj.inSeccion[s]; else aj.inSeccion[s] = Number(v);
    if (!Object.keys(aj.inSeccion).length) delete aj.inSeccion;
  } else if (['disposicion', 'secciones', 'repartidor'].includes(k)) { if (v === '') delete aj[k]; else aj[k] = v; }
  else if (k === 'faseMono') aj.faseMono = v;
  else if (v === '' || (k === 'polosMono' && v === '1')) delete aj[k];
  else aj[k] = Number(v);
  ctx.guardar();
  return true;
}
