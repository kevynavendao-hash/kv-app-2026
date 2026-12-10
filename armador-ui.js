// Pantalla del armador del tablero (armador.js): la usan el Proyecto paso a paso (paso 6), la Memoria de cálculo y
// el Árbol de tableros. Los ajustes a mano se guardan junto al proyecto: store[idTablero] = ajustes, store._tab
// (tablero a la vista) y store._sel (bloque elegido).
import * as A from './armador.js';
import { htmlVerificacion } from './ric02.js';
import { exportarSvgPng } from './exportar-svg.js';
import { proyecto } from './puente-proyecto.js';
import { proteccionesTableros } from './pasos.js';
import { calcularArbol } from './tableros.js';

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

// Ítems de la cotización para uno o varios tableros armados
export function itemsCotizacion(as) {
  const items = [];
  for (const a of as) {
    for (const m of A.materiales(a)) items.push({ grupo: 'mat', desc: as.length > 1 ? `${m.desc} · ${a.nombre}` : m.desc, unidad: m.unidad, cant: m.cant, precio: '', origen: 'tablero' });
    items.push({ grupo: 'mo', desc: `Armado, conexionado y rotulado del ${a.nombre} (${a.circuitos.length} circuitos, RIC N°02)`, unidad: 'un', cant: 1, precio: '', tarifa: 'tablero_armado', origen: 'tablero' });
  }
  return items;
}

export function htmlArmador(tableros, store = {}, { cotizar = true } = {}) {
  if (!tableros.length) return '';
  const tab = tableros.find((t) => t.id === store._tab) || tableros[0];
  const aj = store[tab.id] || {};
  const a = A.armar(tab, aj);
  const sel = a.bloques.find((b) => b.id === store._sel) || null;
  const opc = (k, lista, v) => `<select data-arm-aj="${k}">${lista.map(([val, t]) => `<option value="${val}"${String(v ?? '') === String(val) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const i = sel ? a.bloques.indexOf(sel) : -1;
  const editor = sel ? `<div class="arm-ed"><b>${esc(sel.nombre)}</b> <small>(${fmt(sel.mod)} módulos, riel ${sel.fila + 1})</small>
      ${sel.id === 'gen' ? '<p class="note">La protección general va siempre primero, donde llega el alimentador.</p>' : `<div class="seg">
        <button type="button" data-arm-mover="-1"${i <= 1 ? ' disabled' : ''}>◀ Antes</button>
        <button type="button" data-arm-mover="1"${i >= a.bloques.length - 1 ? ' disabled' : ''}>Después ▶</button>
        <button type="button" data-arm-nueva class="${aj.nueva?.[sel.id] ? 'on' : ''}">⤵ Empieza riel nuevo</button></div>`}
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
      <label class="lbl">Automáticos monofásicos${opc('polosMono', [['1', '1 polo'], ['2', '2 polos (fase y neutro)']], aj.polosMono || 1)}</label>
      ${a.tri ? '' : `<label class="lbl">Color de la fase${opc('faseMono', [['L1', 'Azul'], ['L2', 'Negro'], ['L3', 'Rojo']], a.faseMono)}</label>`}
    </div>
    <div class="armado-wrap">${A.svgArmado(a, { sel: sel?.id })}</div>
    ${editor}
    <table class="kv"><tr><td>Gabinete</td><td>${a.filas} riel${a.filas > 1 ? 'es' : ''} de ${a.porFila} módulos (${a.capacidad}): ${fmt(a.usado)} ocupados, ${fmt(a.libre)} libres · aprox. ${a.dims.ancho} × ${a.dims.alto} mm, referencial: elige el modelo comercial igual o mayor</td></tr></table>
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
    const ids = a.bloques.map((x) => x.id);
    const i = ids.indexOf(st._sel); const j = i + Number(b.dataset.armMover);
    if (i > 0 && j > 0 && j < ids.length) { [ids[i], ids[j]] = [ids[j], ids[i]]; aj.orden = ids.slice(1); ctx.guardar(); }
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
  if (k === 'faseMono') aj.faseMono = v;
  else if (v === '' || (k === 'polosMono' && v === '1')) delete aj[k];
  else aj[k] = Number(v);
  ctx.guardar();
  return true;
}
