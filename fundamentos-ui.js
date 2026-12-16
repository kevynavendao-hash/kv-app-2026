// Fichas y calculadoras de fundamentos de corriente continua y alterna. Mismo formato que CALCS y REFS.
import * as FU from './fundamentos.js';
import { circuitoSVG, ramaSVG } from './circuito-svg.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Ω con prefijo: 4.700 → 4,7 kΩ
const conPrefijo = (fmt, x, u = 'Ω') => {
  if (x == null || !Number.isFinite(x)) return '–';
  const a = Math.abs(x);
  if (a >= 1e6) return `${fmt(x / 1e6, 3)} M${u}`;
  if (a >= 1e3) return `${fmt(x / 1e3, 3)} k${u}`;
  if (a > 0 && a < 1e-3) return `${fmt(x * 1e6, 3)} µ${u}`;
  if (a > 0 && a < 1) return `${fmt(x * 1e3, 3)} m${u}`;
  return `${fmt(x, 3)} ${u}`;
};

function resistenciaSVG(colores, tol) {
  const c = (n) => FU.COLORES.find((x) => x[0] === n)?.[4] || 'transparent';
  const bandas = [...colores, ...(tol ? [tol] : [])];
  const xs = bandas.map((_, i) => (i === bandas.length - 1 && tol ? 150 : 62 + i * 18));
  return `<svg viewBox="0 0 220 60" class="resistor" role="img" aria-label="Resistencia con bandas ${esc(bandas.join(', '))}">
    <line x1="0" y1="30" x2="40" y2="30" stroke="#888" stroke-width="3"/><line x1="180" y1="30" x2="220" y2="30" stroke="#888" stroke-width="3"/>
    <rect x="40" y="12" width="140" height="36" rx="16" fill="#e8d3a8" stroke="#a88f5f"/>
    ${bandas.map((b, i) => `<rect x="${xs[i]}" y="12" width="10" height="36" fill="${c(b)}" stroke="rgba(0,0,0,.25)"/>`).join('')}</svg>`;
}

// Circuito de dos fuentes con una carga común (para la calculadora de Kirchhoff)
function dosFuentesSVG() {
  const fuente = (x, n) => `<line x1="${x}" y1="110" x2="${x}" y2="82"/><line x1="${x - 6}" y1="82" x2="${x + 6}" y2="82" stroke-width="3"/><line x1="${x - 12}" y1="74" x2="${x + 12}" y2="74"/><line x1="${x}" y1="74" x2="${x}" y2="20"/><text x="${x - 16}" y="80" text-anchor="end">V${n}</text><text x="${x + 14}" y="70">+</text>`;
  const res = (x1, y, n) => `<rect x="${x1}" y="${y - 7}" width="40" height="14" fill="var(--card)"/><text x="${x1 + 20}" y="${y - 12}" text-anchor="middle">R${n}</text>`;
  const flecha = (x, y, d, n) => `<polygon points="${x},${y} ${x - 7 * d},${y - 4} ${x - 7 * d},${y + 4}" fill="currentColor"/><text x="${x}" y="${y + 18}" text-anchor="middle">I${n}</text>`;
  return `<svg class="simb" viewBox="0 0 300 130" width="300" height="130" role="img" aria-label="Circuito de dos fuentes" fill="none" stroke="currentColor" stroke-width="1.6"><style>.simb text{fill:currentColor;stroke:none;font:600 11px system-ui,sans-serif}</style>
    ${fuente(30, 1)}${fuente(270, 2)}
    <line x1="30" y1="20" x2="270" y2="20"/>${res(60, 20, 1)}${res(200, 20, 2)}${flecha(120, 20, 1, 1)}${flecha(180, 20, -1, 2)}
    <line x1="150" y1="20" x2="150" y2="110"/><rect x="143" y="45" width="14" height="40" fill="var(--card)"/><text x="164" y="69">R3</text>
    <polygon points="150,100 146,93 154,93" fill="currentColor"/><text x="162" y="104">I3</text>
    <circle cx="150" cy="20" r="3" fill="currentColor"/><text x="150" y="12" text-anchor="middle">A</text>
    <line x1="30" y1="110" x2="270" y2="110"/><text x="150" y="126" text-anchor="middle">0 V</text></svg>`;
}

// Esquema del circuito RLC con los elementos que el usuario ingresó
function rlcEsquema(v) {
  const fmt = (x) => String(Math.round(x * 1000) / 1000).replace('.', ',');
  const el = [v.R > 0 && { t: 'R', n: '', etiqueta: `${fmt(v.R)} Ω` }, v.L > 0 && { t: 'L', n: '', etiqueta: `${fmt(v.L)} mH` }, v.C > 0 && { t: 'C', n: '', etiqueta: `${fmt(v.C)} µF` }].filter(Boolean);
  if (!el.length) return '';
  const arbol = el.length === 1 ? el[0] : { t: v.conexion === 'paralelo' ? 'P' : 'S', h: el };
  return circuitoSVG(arbol, v.V > 0 ? { tipo: 'ca', texto: `${fmt(v.V)} V` } : null);
}

// ---------- Circuito RLC mixto: armador con R, L y C juntos ----------
const UNIDAD_RLC = { R: 'Ω', L: 'mH', C: 'µF' };
const NOMBRE_RLC = { R: 'resistencia', L: 'bobina', C: 'condensador' };
function rlcMixto(v, fmt) {
  const f = v.f > 0 ? v.f : 50;
  const arbol = FU.leerRLC(v.expr);
  const tipo = ['R', 'L', 'C'].includes(this._tipo) ? this._tipo : 'R';
  const todas = arbol && !arbol.error ? (function hj(x) { return x.h ? x.h.flatMap(hj) : [x]; })(arbol) : [];
  const nombre = (id) => { const h = todas.find((x) => x.id === id); return h ? `${h.t}${h.n}` : ''; };
  const sel = todas.some((x) => x.id === Number(this._sel)) ? Number(this._sel) : 0;
  const mover = todas.some((x) => x.id === Number(this._mover)) && todas.length > 1 ? Number(this._mover) : 0;
  const dest = mover && todas.some((x) => x.id === Number(this._dest)) ? Number(this._dest) : 0;
  const valTxt = (x) => (x.t === 'R' ? conPrefijo(fmt, x.v) : `${fmt(x.v, 3)} ${UNIDAD_RLC[x.t]}`);
  const zTxt = (z) => (z ? `${fmt(z.re, 2)} ${z.im >= 0 ? '+' : '−'} j${fmt(Math.abs(z.im), 2)} Ω` : '∞ (abierto)');
  const zPolar = (z) => (z ? `${conPrefijo(fmt, z.mod)} ∠ ${fmt(z.ang, 1)}°` : '∞ (abierto)');
  let armador;
  if (mover) {
    const d = dest ? nombre(dest) : '';
    armador = `<div class="armador">
      <p class="note">Moviendo <b>${nombre(mover)}</b>. ${dest ? `Va junto a <b>${d}</b>. Elige cómo:` : 'Toca en el esquema el elemento junto al que lo quieres poner, o ponlo con todo el resto.'}</p>
      <div class="seg arm-bot"><button type="button" data-op="mover-serie">En serie con ${d || 'todo el resto'}</button><button type="button" data-op="mover-paralelo">En paralelo con ${d || 'todo el resto'}</button><button type="button" data-op="cancelar">Cancelar</button></div></div>`;
  } else {
    const s = sel ? nombre(sel) : '';
    const botones = !todas.length ? '<button type="button" data-op="serie">＋ Agregar</button>'
      : sel ? `<button type="button" data-op="serie">＋ En serie con ${s}</button><button type="button" data-op="paralelo">＋ En paralelo con ${s}</button><button type="button" data-op="cambiar">Cambiar ${s}</button>${todas.length > 1 ? `<button type="button" data-op="mover">Mover ${s}</button>` : ''}<button type="button" data-op="quitar">Quitar ${s}</button>`
        : '<button type="button" data-op="serie">＋ En serie con todo</button><button type="button" data-op="paralelo">＋ En paralelo con todo</button>';
    armador = `<div class="armador">
      <p class="note">${todas.length ? (sel ? `Seleccionado: <b>${s}</b>. Toca otro en el esquema para cambiar, o tócalo de nuevo para soltarlo.` : 'Toca un elemento del esquema para agregarle otro al lado, cambiarlo, moverlo de lugar o quitarlo.') : 'Elige el tipo, escribe el valor del primer elemento y toca Agregar.'}</p>
      <div class="seg">${['R', 'L', 'C'].map((k) => `<button type="button" data-tipo-el="${k}" class="${tipo === k ? 'on' : ''}">${k === 'R' ? 'Resistencia R' : k === 'L' ? 'Bobina L' : 'Condensador C'}</button>`).join('')}</div>
      <label class="lbl" for="arm-v">Valor de la ${NOMBRE_RLC[tipo] === 'condensador' ? 'capacidad' : NOMBRE_RLC[tipo] === 'bobina' ? 'inductancia' : 'resistencia'} (${UNIDAD_RLC[tipo]})</label><input id="arm-v" type="text" inputmode="decimal" placeholder="${tipo === 'R' ? 'Ej. 30 o 4,7k' : tipo === 'L' ? 'Ej. 127' : 'Ej. 40'}" value="${esc(this._val || '')}">
      <div class="seg arm-bot">${botones}${todas.length ? '<button type="button" data-op="nuevo">Empezar de cero</button>' : ''}</div></div>`;
  }
  if (arbol?.error) return `<p class="warn">${esc(arbol.error)}. Escribe cada elemento con su letra (R30, L127, C40), + para serie, // para paralelo y paréntesis.</p>${armador}`;
  if (!arbol) return armador;
  const marcar = (x) => (x.h ? { ...x, h: x.h.map(marcar) } : { ...x, etiqueta: valTxt(x), toque: true, sel: x.id === (mover || sel) || (dest && x.id === dest) });
  const esquema = circuitoSVG(marcar(arbol), v.V > 0 ? { tipo: 'ca', texto: `${fmt(v.V, 2)} V` } : null);
  const r = FU.resolverRLC(arbol, v.V, f);
  const pasos = FU.pasosRLC(arbol, f);
  const conexion = `Conexión: ${(function txt(x, raiz) { if (!x.h) return `${x.t}${x.n}`; const t = x.h.map((c) => txt(c, false)).join(x.t === 'S' ? ' + ' : ' ∥ '); return raiz ? t : `(${t})`; })(arbol, true)}<br><small>+ es serie y ∥ es paralelo · ZR = R · ZL = jXL = j2πfL · ZC = −jXC = −j / (2πfC)</small>`;
  if (r.corto) return `${esquema}${armador}<div class="big">Z = 0 Ω</div><p class="warn">A ${fmt(f, 2)} Hz el circuito queda en cortocircuito: hay una bobina y un condensador ideales en serie en resonancia (XL = XC) sin resistencia que limite la corriente. Agrega la resistencia de la bobina o cambia los valores.</p><p class="formula">${conexion}</p>`;
  const Z = r.Z;
  const tipoCarga = !Z ? 'abierto' : Math.abs(Z.ang) < 0.05 ? 'resistivo' : Z.ang > 0 ? 'inductivo' : 'capacitivo';
  const tot = `<table class="kv">
    <tr><td>Forma rectangular</td><td>${zTxt(Z)}</td></tr>
    ${Z ? `<tr><td>Factor de potencia cos φ</td><td>${fmt(Math.cos((Z.ang * Math.PI) / 180), 3)} (${tipoCarga})</td></tr>` : ''}
    ${r.ramas ? `<tr><td>Corriente de la red</td><td>${conPrefijo(fmt, r.I, 'A')}</td></tr><tr><td>P · Q · S</td><td>${fmt(r.P, 1)} W · ${fmt(r.Q, 1)} VAr · ${fmt(r.S, 1)} VA</td></tr>` : ''}</table>`;
  const tabla = r.ramas ? `<h4>Cada elemento</h4><table class="grid"><tr><th></th><th>Valor</th><th>Z</th><th>V</th><th>I</th><th>P o Q</th></tr>${r.ramas.map((x) => `<tr><td><b>${x.t}${x.n}</b></td><td>${valTxt(x)}</td><td>${conPrefijo(fmt, x.Z.mod)}</td><td>${fmt(x.V.mod, 2)} V</td><td>${conPrefijo(fmt, x.I.mod, 'A')} ∠ ${fmt(x.I.ang, 1)}°</td><td>${x.t === 'R' ? `${fmt(x.P, 1)} W` : `${fmt(x.Q, 1)} VAr`}</td></tr>`).join('')}</table>
    <p class="note">El ángulo de cada corriente se mide respecto a la tensión de la red (0°). Las tensiones y corrientes se suman como vectores (fasores), no como números: por eso en un paralelo la corriente de la red puede ser menor que la de una rama. Las Q de bobinas (+) y condensadores (−) se restan.</p>
    ${r.ramas.some((x) => x.t !== 'R' && x.V.mod > v.V * 1.001) ? '<p class="warn">Hay una bobina o un condensador con más tensión que la red (cerca de la resonancia serie pasa esto): elige condensadores con tensión nominal suficiente.</p>' : ''}`
    : '<p class="note">Escribe la tensión aplicada para ver la tensión, la corriente y la potencia de cada elemento.</p>';
  return `${esquema}${armador}
    <div class="big">Z = ${zPolar(Z)}</div>
    <p class="formula">${conexion}</p>
    ${tot}
    ${pasos.length > 1 ? `<h4>Paso a paso (a ${fmt(f, 2)} Hz)</h4><ol class="pasos">${pasos.map((p) => `<li>${p.partes.join(p.tipo === 'serie' ? ' + ' : ' ∥ ')} (${p.tipo}) → <b>${p.nombre} = ${zTxt(p.z)}</b>${p.z ? `<br><small>${zPolar(p.z)}</small>` : ''}</li>`).join('')}</ol>
      <p class="note">En serie se suman las impedancias (parte real con real, imaginaria con imaginaria). En paralelo se suman los inversos: 1 / Z = 1 / Z1 + 1 / Z2 + …</p>` : ''}
    ${tabla}
    ${!Z ? '<p class="warn">Impedancia infinita: la red no entrega corriente. Puede ser una bobina y un condensador ideales en paralelo en resonancia, sin resistencia.</p>' : ''}
    <p class="note">Se suponen elementos ideales: bobinas sin resistencia propia (agrégala como una R en serie) y sin acoplamiento magnético entre ellas.</p>`;
}

// ---------- Red armada por el usuario (Kirchhoff y Thévenin) ----------
const NODOS = ['A', 'B', 'C', 'D', 'E', 'F', 'tierra'];
const nodoNom = (n) => (n === 'tierra' ? '0 V' : n);
// El mismo circuito de dos fuentes, armado elemento por elemento
const RED_INICIAL = [
  { tipo: 'V', a: 'A', b: 'tierra', valor: 12 }, { tipo: 'R', a: 'A', b: 'B', valor: 2 },
  { tipo: 'R', a: 'B', b: 'tierra', valor: 8 }, { tipo: 'R', a: 'B', b: 'C', valor: 4 }, { tipo: 'V', a: 'C', b: 'tierra', valor: 6 },
];
const leerNuevo = (res) => ({ tipo: res.querySelector('[data-tipo-nuevo].on')?.dataset.tipoNuevo || 'R', a: res.querySelector('#red-a').value, b: res.querySelector('#red-b').value, valor: res.querySelector('#red-val').value });
function redArmada(v) {
  const fmt = (x, d = 3) => (Number.isFinite(x) ? x.toLocaleString('es-CL', { maximumFractionDigits: d }) : '–');
  const pre = (x, u) => conPrefijo(fmt, x, u);
  let red = []; try { red = JSON.parse(v.red || '[]'); } catch { red = []; }
  const nombres = {}; const cuenta = { R: 0, V: 0, I: 0 };
  red.forEach((e, i) => { nombres[i] = `${e.tipo}${++cuenta[e.tipo]}`; });
  const etiqueta = (e) => (e.tipo === 'R' ? pre(e.valor) : e.tipo === 'V' ? `${fmt(e.valor)} V` : `${fmt(e.valor)} A`);
  const nuevo = this._nuevo || { tipo: 'R', a: 'A', b: 'B', valor: '' };
  const opNodos = (sel) => NODOS.map((n) => `<option value="${n}"${n === sel ? ' selected' : ''}>${nodoNom(n)}</option>`).join('');
  const editor = `<div class="armador">
    <p class="note">Ponle nombre a cada punto de unión del circuito (A, B, C…) y usa 0 V para la referencia (tierra o negativo común). Después agrega cada elemento indicando entre qué nodos va.</p>
    <div class="seg">${[['R', 'Resistencia'], ['V', 'Fuente de tensión'], ['I', 'Fuente de corriente']].map(([k, t]) => `<button type="button" data-tipo-nuevo="${k}" class="${nuevo.tipo === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="red-fila"><label>${nuevo.tipo === 'V' ? 'Polo +' : nuevo.tipo === 'I' ? 'Hacia (flecha)' : 'Entre'}<select id="red-a">${opNodos(nuevo.a)}</select></label>
      <label>${nuevo.tipo === 'V' ? 'Polo −' : nuevo.tipo === 'I' ? 'Desde' : 'y'}<select id="red-b">${opNodos(nuevo.b)}</select></label>
      <label>${nuevo.tipo === 'R' ? 'Ω' : nuevo.tipo === 'V' ? 'Volt' : 'Ampere'}<input id="red-val" type="text" inputmode="decimal" placeholder="${nuevo.tipo === 'R' ? '4,7k' : '12'}" value="${esc(nuevo.valor || '')}"></label></div>
    <div class="seg arm-bot"><button type="button" id="red-agregar">＋ Agregar ${nuevo.tipo === 'R' ? 'resistencia' : 'fuente'}</button><button type="button" data-reiniciar="vaciar">Empezar de cero</button><button type="button" data-reiniciar="ejemplo">Circuito de ejemplo</button></div>
    <p class="warn-s" id="red-msg" aria-live="polite"></p></div>`;
  const lista = red.length ? `<div class="red-lista">${red.map((e, i) => `<div class="red-el">${ramaSVG({ tipo: e.tipo, a: e.a, b: e.b, nombre: nombres[i], etiqueta: etiqueta(e) })}<button type="button" class="chip" data-quitar="${i}" aria-label="Quitar ${nombres[i]}">✕</button></div>`).join('')}</div>` : '<p class="note">Todavía no hay elementos.</p>';
  const r = FU.resolverRed(red, { x: v.tx, y: v.ty });
  if (!r) return `${editor}${lista}`;
  if (r.error) return `${editor}${lista}<p class="warn">${esc(r.error)}</p>`;
  const nodosTabla = `<table class="grid"><tr><th>Nodo</th><th>Tensión respecto a 0 V</th></tr>${r.nodos.map((n) => `<tr><td><b>${n}</b></td><td>${fmt(r.V[n])} V</td></tr>`).join('')}</table>`;
  const ramas = `<table class="grid"><tr><th></th><th>Entre</th><th>Tensión</th><th>Corriente</th><th>Potencia</th></tr>${r.ramas.map((e, i) => `<tr><td><b>${nombres[i]}</b></td><td>${nodoNom(e.a)} → ${nodoNom(e.b)}</td><td>${fmt(e.Vab)} V</td><td>${pre(e.I, 'A')}</td><td>${e.tipo === 'R' ? `${pre(e.P, 'W')}` : e.P >= 0 ? `entrega ${pre(e.P, 'W')}` : `recibe ${pre(-e.P, 'W')}`}</td></tr>`).join('')}</table>
    <p class="note">En las resistencias, la corriente positiva va del primer nodo al segundo; si sale negativa, circula al revés. En las fuentes de tensión es la corriente que sale por el polo +: si es negativa, la fuente está recibiendo energía (por ejemplo, una batería cargándose).</p>`;
  const lck = `<p class="formula">${r.lck.map((x) => `Nodo ${x.nodo}: Σ I = ${fmt(Math.abs(x.suma) < 1e-9 ? 0 : x.suma, 6)} A`).join('<br>')}</p>`;
  const sumaP = r.ramas.reduce((s, e) => s + (e.tipo === 'R' ? -e.P : e.P), 0);
  const th = r.thev;
  const thev = th ? `<h4>Thévenin entre ${nodoNom(th.x)} y ${nodoNom(th.y)}</h4>
    <table class="kv"><tr><td>Vth (tensión entre esos nodos)</td><td>${fmt(th.Vth)} V</td></tr><tr><td>Rth (fuentes de tensión en corto y de corriente abiertas)</td><td>${Number.isFinite(th.Rth) ? pre(th.Rth) : 'Infinita: no hay camino entre esos nodos'}</td></tr>
    ${th.IN != null ? `<tr><td>Corriente de Norton IN = Vth / Rth</td><td>${pre(th.IN, 'A')}</td></tr><tr><td>Potencia máxima a una carga (con Rcarga = Rth)</td><td>${pre(th.Pmax, 'W')}</td></tr>` : ''}</table>
    <p class="note">Para el Thévenin de una carga, quita esa resistencia del circuito y elige sus dos nodos: Vth queda como la tensión en vacío. Si la dejas, el equivalente la incluye.</p>` : '<p class="note">Elige dos nodos distintos que estén en el circuito para ver su equivalente de Thévenin.</p>';
  return `${editor}${lista}
    <h4>Tensiones de los nodos</h4>${nodosTabla}
    <h4>Corriente y potencia de cada elemento</h4>${ramas}
    <h4>Comprobación de Kirchhoff</h4>
    <p>Ley de corrientes: en cada nodo, la suma de las corrientes que salen es cero.</p>${lck}
    <p>Balance de potencias: lo que entregan las fuentes es igual a lo que consumen las resistencias (diferencia ${fmt(Math.abs(sumaP) < 1e-9 ? 0 : sumaP, 6)} W).</p>
    ${thev}`;
}

const opColor = (filtro) => FU.COLORES.filter(filtro).map(([n]) => [n, n]);

export function calcsFundamentos({ fmt, ok }) {
  return [
    {
      id: 'serie-paralelo', grupo: 'teoria', icon: 'Ω', titulo: 'Serie y paralelo: R, C y L', sub: 'Arma circuitos mixtos y mira el esquema y el equivalente paso a paso',
      fields: [
        { id: 'elem', label: 'Elementos', type: 'seg', options: [['R', 'Resistencias'], ['C', 'Condensadores'], ['L', 'Bobinas']], def: 'R' },
        { id: 'modo', label: 'Conexión', type: 'seg', options: [['serie', 'Serie'], ['paralelo', 'Paralelo'], ['mixto', 'Mixto (armar)']], def: 'serie' },
        { id: 'R', label: 'Valores', type: 'text', placeholder: '100 220 4,7k', hint: 'En Ω, µF o mH según el elemento. Sepáralos con espacio o punto y coma. Acepta k y M: 4,7k = 4.700.', show: (v) => v.modo !== 'mixto' },
        { id: 'expr', label: 'Circuito', type: 'text', def: '100 + (220 // 330)', placeholder: '100 + (220 // 330)', hint: 'Ármalo con los botones bajo el esquema, o escríbelo: + es serie y // es paralelo. Los paréntesis agrupan: 100 + (220 // 330) es 100 en serie con el paralelo de 220 y 330.', show: (v) => v.modo === 'mixto' },
        { id: 'V', label: 'Tensión aplicada (V), opcional' },
      ],
      nota: 'Resistencias y bobinas: en serie se suman y en paralelo se suman sus inversos. Condensadores: al revés, en paralelo se suman y en serie se suman sus inversos. Un circuito mixto se reduce por partes, desde los grupos más internos.',
      ejemplo: { elem: 'R', R: '100 220 330', modo: 'serie', V: '12' }, ejemploTxt: 'Tres resistencias de 100, 220 y 330 Ω en serie a 12 V.',
      calc(v) {
        const T = ['R', 'C', 'L'].includes(v.elem) ? v.elem : 'R';
        const U = { R: 'Ω', C: 'µF', L: 'mH' }[T];
        const nombreEl = { R: 'resistencia', C: 'condensador', L: 'bobina' }[T];
        const val = (x) => (T === 'R' ? conPrefijo(fmt, x) : `${fmt(x, 3)} ${U}`);
        const mixto = v.modo === 'mixto';
        let arbol;
        if (mixto) {
          arbol = FU.leerMixto(v.expr);
          if (arbol?.error) return `<p class="warn">${esc(arbol.error)}. Usa números, + para serie, // para paralelo y paréntesis.</p>`;
        } else {
          const R = FU.leerLista(v.R).filter((x) => x > 0);
          if (R.length) arbol = R.length === 1 ? { t: 'R', v: R[0], n: 1 } : { t: v.modo === 'paralelo' ? 'P' : 'S', h: R.map((x, i) => ({ t: 'R', v: x, n: i + 1 })) };
        }
        const sel = Number(this._sel) || 0;
        const armador = mixto ? `<div class="armador">
          <p class="note">${arbol ? (sel ? `Seleccionado: <b>${T}${sel}</b>. Toca otro en el esquema para cambiar.` : `Toca un elemento del esquema para agregarle otro al lado, cambiarlo o quitarlo.`) : `Escribe el valor del primer elemento y toca Agregar.`}</p>
          <label class="lbl" for="arm-v">Valor (${U})</label><input id="arm-v" type="text" inputmode="decimal" placeholder="${T === 'R' ? 'Ej. 470 o 4,7k' : 'Ej. 10 o 4,7'}" value="${esc(this._val || '')}">
          <div class="seg arm-bot">${arbol ? (sel ? `<button type="button" data-op="serie">＋ En serie con ${T}${sel}</button><button type="button" data-op="paralelo">＋ En paralelo con ${T}${sel}</button><button type="button" data-op="cambiar">Cambiar ${T}${sel}</button><button type="button" data-op="quitar">Quitar ${T}${sel}</button>`
            : '<button type="button" data-op="serie">＋ En serie con todo</button><button type="button" data-op="paralelo">＋ En paralelo con todo</button>') : '<button type="button" data-op="serie">＋ Agregar</button>'}
          ${arbol ? '<button type="button" data-op="nuevo">Empezar de cero</button>' : ''}</div></div>` : '';
        if (!arbol) return mixto ? armador : null;
        const r = FU.resolverArbol(arbol, v.V, T);
        const marcar = (x) => (x.t === 'R' ? { ...x, t: T, etiqueta: val(x.v), toque: mixto, sel: mixto && x.n === sel } : { ...x, h: x.h.map(marcar) });
        const esquema = circuitoSVG(marcar(arbol), v.V > 0 ? { tipo: T === 'L' ? 'ca' : 'cc', texto: `${fmt(v.V, 2)} V` } : null);
        const pasos = FU.pasosReq(arbol, T);
        const sumaDirecta = (t) => (t === 'serie') !== (T === 'C');
        const formula = mixto ? `Conexión: ${FU.textoArbol(arbol, true, T)}<br><small>+ es serie y ∥ es paralelo</small>`
          : sumaDirecta(v.modo) ? `${T}eq = ${T}1 + ${T}2 + … + ${T}n` : `1 / ${T}eq = 1 / ${T}1 + 1 / ${T}2 + … + 1 / ${T}n`;
        let tabla = '<p class="note">Escribe la tensión aplicada para ver cómo se reparte en cada elemento.</p>';
        if (r.ramas) {
          const filas = r.ramas.map((x) => (T === 'C' ? `<tr><td><b>C${x.n}</b></td><td>${val(x.C)}</td><td>${fmt(x.V, 3)} V</td><td>${fmt(x.Q, 3)} µC</td><td>${fmt(x.E * 1000, 3)} mJ</td></tr>`
            : T === 'L' ? `<tr><td><b>L${x.n}</b></td><td>${val(x.L)}</td><td>${fmt(x.XL, 3)} Ω</td><td>${fmt(x.V, 3)} V</td><td>${conPrefijo(fmt, x.I, 'A')}</td></tr>`
              : `<tr><td><b>R${x.n}</b></td><td>${conPrefijo(fmt, x.R)}</td><td>${fmt(x.V, 3)} V</td><td>${conPrefijo(fmt, x.I, 'A')}</td><td>${conPrefijo(fmt, x.P, 'W')}</td></tr>`)).join('');
          const cab = T === 'C' ? '<th>C</th><th>V</th><th>Carga Q</th><th>Energía</th>' : T === 'L' ? '<th>L</th><th>XL</th><th>V</th><th>I</th>' : '<th>R</th><th>V</th><th>I</th><th>P</th>';
          const tot = T === 'C' ? `<tr><td>Carga total Q = Ceq · V</td><td>${fmt(r.Q, 3)} µC</td></tr><tr><td>Energía almacenada ½ · C · V²</td><td>${fmt(r.E * 1000, 3)} mJ</td></tr>`
            : T === 'L' ? `<tr><td>Reactancia total a 50 Hz</td><td>${fmt(r.XL, 3)} Ω</td></tr><tr><td>Corriente en alterna</td><td>${conPrefijo(fmt, r.I, 'A')}</td></tr>`
              : `<tr><td>Corriente total</td><td>${conPrefijo(fmt, r.I, 'A')}</td></tr><tr><td>Potencia total</td><td>${conPrefijo(fmt, r.P, 'W')}</td></tr>`;
          const nota = T === 'C' ? 'Los condensadores en serie tienen la misma carga, y el de menor capacidad se queda con la mayor tensión: revisa que ninguno pase su tensión nominal. Los que están en paralelo tienen la misma tensión.'
            : T === 'L' ? 'En alterna la tensión se reparte en proporción a la reactancia (XL = 2π · f · L, a 50 Hz). Se supone que las bobinas no se influyen entre sí (sin acoplamiento magnético) y que su resistencia es despreciable. En continua una bobina ideal es un cortocircuito.'
              : v.modo === 'serie' ? 'La suma de las tensiones de cada resistencia es igual a la tensión aplicada (ley de voltajes de Kirchhoff). La resistencia mayor se lleva la mayor tensión.'
                : v.modo === 'paralelo' ? 'La suma de las corrientes de cada rama es igual a la corriente total (ley de corrientes de Kirchhoff). La equivalente siempre es menor que la menor de las resistencias.'
                  : 'Las resistencias en serie llevan la misma corriente y las que están en paralelo tienen la misma tensión. La suma de las tensiones en cualquier camino de un borne al otro da la tensión aplicada.';
          tabla = `<table class="kv">${tot}</table><table class="grid"><tr><th></th>${cab}</tr>${filas}</table><p class="note">${nota}</p>`;
        }
        return `${esquema}${armador}
          <div class="big">${val(r.Req)}</div>
          <p class="formula">${formula}</p>
          ${pasos.length > 1 ? `<h4>Paso a paso</h4><ol class="pasos">${pasos.map((p) => `<li>${T === 'C' ? `${p.partes.map(([n]) => n).join(' y ')} en ${p.tipo}` : `${p.partes.map(([n]) => n).join(p.tipo === 'serie' ? ' + ' : ' ∥ ')} (${p.tipo})`} → <b>${p.nombre} = ${val(p.v)}</b>${!sumaDirecta(p.tipo) && p.partes.length === 2 ? `<br><small>Producto sobre suma: ${fmt(p.partes[0][1], 3)} · ${fmt(p.partes[1][1], 3)} / (${fmt(p.partes[0][1], 3)} + ${fmt(p.partes[1][1], 3)})</small>` : ''}</li>`).join('')}</ol>` : ''}
          ${tabla}
          ${T === 'R' ? '<p class="note">Comprueba que cada resistencia aguante su potencia: elige una de potencia nominal al menos el doble de la calculada.</p>' : ''}
          ${mixto ? `<p class="note">¿Quieres ver las corrientes de un circuito con varias fuentes? Usa <a href="#/kirchhoff">Kirchhoff y Thévenin</a>.</p>` : ''}`;
      },
      despues(res, raw, rerender) {
        const calc = this;
        res.querySelectorAll('.circuito [data-n]').forEach((el) => {
          el.addEventListener('click', () => { const n = Number(el.dataset.n); calc._sel = calc._sel === n ? 0 : n; calc._val = res.querySelector('#arm-v')?.value || ''; rerender(); });
        });
        res.querySelectorAll('.armador [data-op]').forEach((b) => {
          b.onclick = () => {
            const op = b.dataset.op; const txt = res.querySelector('#arm-v').value;
            if (op === 'nuevo') { raw.expr = ''; calc._sel = 0; raw._ej = false; rerender(); return; }
            const arbol = FU.leerMixto(raw.expr);
            const val = FU.leerValor(txt);
            if (op !== 'quitar' && !(val > 0)) { const i = res.querySelector('#arm-v'); i.focus(); i.placeholder = 'Primero escribe un valor'; return; }
            const r = FU.editarArbol(arbol && !arbol.error ? arbol : null, op, Number(calc._sel) || 0, val);
            if (!r) return;
            raw.expr = FU.arbolATexto(r.arbol); raw._ej = false;
            calc._sel = r.sel; calc._val = op === 'quitar' ? '' : txt;
            rerender();
          };
        });
      },
    },
    {
      id: 'codigo-colores', grupo: 'teoria', icon: '🌈', titulo: 'Código de colores de resistencias', sub: '4 y 5 bandas · IEC 60062',
      fields: [
        { id: 'modo', label: 'Quiero', type: 'seg', options: [['leer', 'Leer los colores'], ['buscar', 'Saber los colores de un valor']], def: 'leer' },
        { id: 'bandas', label: 'Bandas', type: 'seg', options: [['4', '4 bandas'], ['5', '5 bandas (precisión)']], def: '4' },
        { id: 'b1', label: '1.ª banda (cifra)', type: 'select', options: opColor((c) => c[1] != null && c[1] > 0), def: 'Amarillo', show: (v) => v.modo !== 'buscar' },
        { id: 'b2', label: '2.ª banda (cifra)', type: 'select', options: opColor((c) => c[1] != null), def: 'Violeta', show: (v) => v.modo !== 'buscar' },
        { id: 'b3', label: '3.ª banda (cifra)', type: 'select', options: opColor((c) => c[1] != null), def: 'Negro', show: (v) => v.modo !== 'buscar' && v.bandas === '5' },
        { id: 'mult', label: 'Multiplicador', type: 'select', options: FU.COLORES.filter((c) => c[2] <= 1e9).map(([n, , m]) => [n, `${n} · × ${fmt(m, 2)}`]), def: 'Rojo', show: (v) => v.modo !== 'buscar' },
        { id: 'tol', label: 'Tolerancia', type: 'select', options: FU.COLORES.filter((c) => c[3] != null).map(([n, , , t]) => [n, `${n} · ± ${fmt(t, 2)} %`]), def: 'Dorado', show: (v) => v.modo !== 'buscar' },
        { id: 'R', label: 'Valor (Ω)', type: 'text', placeholder: '4,7k', hint: 'Acepta k y M.', show: (v) => v.modo === 'buscar' },
      ],
      nota: 'La banda de tolerancia (dorada o plateada en las de carbón, café en las de precisión) va separada de las otras: empieza a leer por el otro extremo.',
      ejemplo: { modo: 'leer', bandas: '4', b1: 'Amarillo', b2: 'Violeta', mult: 'Rojo', tol: 'Dorado' }, ejemploTxt: 'Amarillo, violeta, rojo y dorado.',
      calc(v) {
        const n = Number(v.bandas) || 4;
        if (v.modo === 'buscar') {
          const R = FU.leerValor(v.R || '');
          const r = FU.valorAColor(R, n);
          if (!r) return R ? '<p class="warn">Ese valor no se puede marcar con colores.</p>' : null;
          const e12 = FU.comercial(R, FU.E12); const e24 = FU.comercial(R, FU.E24);
          return `<div class="big">${r.colores.join(' · ')}</div>${resistenciaSVG(r.colores, n === 5 ? 'Café' : 'Dorado')}
            <table class="kv"><tr><td>Valor marcado</td><td>${conPrefijo(fmt, r.R)}${r.exacto ? '' : ' (redondeado)'}</td></tr>
            <tr><td>Comercial más cercano E12 (± 10 %)</td><td>${conPrefijo(fmt, e12)}</td></tr><tr><td>Comercial más cercano E24 (± 5 %)</td><td>${conPrefijo(fmt, e24)}</td></tr></table>`;
        }
        const r = FU.colorAValor({ bandas: n, b1: v.b1, b2: v.b2, b3: v.b3, mult: v.mult, tol: v.tol });
        if (!r) return null;
        const cols = n === 5 ? [v.b1, v.b2, v.b3, v.mult] : [v.b1, v.b2, v.mult];
        return `<div class="big">${conPrefijo(fmt, r.R)}${r.tol != null ? ` ± ${fmt(r.tol, 2)} %` : ''}</div>${resistenciaSVG(cols, v.tol)}
          ${r.tol != null ? `<table class="kv"><tr><td>Rango aceptable</td><td>${conPrefijo(fmt, r.R * (1 - r.tol / 100))} a ${conPrefijo(fmt, r.R * (1 + r.tol / 100))}</td></tr></table>` : ''}
          <p class="note">Mídela con el multímetro fuera del circuito: conectada, las otras piezas en paralelo cambian la lectura.</p>`;
      },
    },
    {
      id: 'rlc', grupo: 'teoria', icon: '〰️', titulo: 'Impedancia y circuitos RLC', sub: 'XL, XC, Z, potencias y resonancia · arma circuitos RLC mixtos',
      fields: [
        { id: 'conexion', label: 'Conexión', type: 'seg', options: [['serie', 'Serie'], ['paralelo', 'Paralelo'], ['mixto', 'Mixto (armar)']], def: 'serie' },
        { id: 'R', label: 'Resistencia R (Ω)', show: (v) => v.conexion !== 'mixto' },
        { id: 'L', label: 'Inductancia L (mH)', show: (v) => v.conexion !== 'mixto' },
        { id: 'C', label: 'Capacidad C (µF)', show: (v) => v.conexion !== 'mixto' },
        { id: 'expr', label: 'Circuito', type: 'text', def: '(R30 + L127) // C40', placeholder: 'R30 + (L127 // C40)', hint: 'Ármalo con los botones bajo el esquema, o escríbelo: cada elemento con su letra (R en Ω, L en mH, C en µF), + es serie, // es paralelo y los paréntesis agrupan.', show: (v) => v.conexion === 'mixto' },
        { id: 'f', label: 'Frecuencia (Hz)', def: '50' },
        { id: 'V', label: 'Tensión aplicada (V rms), opcional', def: '220' },
      ],
      nota: 'Deja en blanco el elemento que no está. La reactancia de la bobina sube con la frecuencia y la del condensador baja. Con Mixto (armar) puedes combinar varias R, L y C en serie y en paralelo, y cambiar de lugar cada elemento.',
      ejemplo: { conexion: 'serie', R: '30', L: '127', C: '', f: '50', V: '220' }, ejemploTxt: 'Bobina de 127 mH con 30 Ω de resistencia (como un motor pequeño) a 220 V.',
      calc(v) {
        if (v.conexion === 'mixto') return rlcMixto.call(this, v, fmt);
        const r = FU.rlc({ R: v.R || 0, L: (v.L || 0) / 1000, C: (v.C || 0) / 1e6, f: v.f || 50, V: v.V, conexion: v.conexion });
        if (!r) return null;
        if (r.tipo === 'resonancia') {
          return `${rlcEsquema(v)}<div class="big">Z = ∞ (resonancia)</div>
            <table class="kv"><tr><td>XL = XC</td><td>${conPrefijo(fmt, r.XL)}</td></tr><tr><td>Frecuencia de resonancia f0</td><td>${fmt(r.f0, 2)} Hz</td></tr>
            ${r.IL != null ? `<tr><td>Corriente de la red</td><td>0 A</td></tr><tr><td>Corriente que circula entre L y C</td><td>${conPrefijo(fmt, r.IL, 'A')}</td></tr>` : ''}</table>
            <p class="note">Con L y C ideales en paralelo, a la frecuencia de resonancia la corriente de la bobina y la del condensador se anulan y la red no entrega corriente. En la práctica la resistencia de la bobina la limita: escríbela en R para ver el valor real.</p>`;
        }
        return `${rlcEsquema(v)}<div class="big">Z = ${conPrefijo(fmt, r.Z)} ∠ ${fmt(r.phi, 1)}°</div>
          <table class="kv">${r.XL ? `<tr><td>XL = 2πfL</td><td>${conPrefijo(fmt, r.XL)}</td></tr>` : ''}${r.XC ? `<tr><td>XC = 1 / (2πfC)</td><td>${conPrefijo(fmt, r.XC)}</td></tr>` : ''}
          <tr><td>Forma rectangular</td><td>${fmt(r.Zr, 3)} ${r.Zx >= 0 ? '+' : '−'} j${fmt(Math.abs(r.Zx), 3)} Ω</td></tr>
          <tr><td>Factor de potencia cos φ</td><td>${fmt(r.fp, 3)} (${r.tipo})</td></tr>
          ${r.I != null ? `<tr><td>Corriente</td><td>${conPrefijo(fmt, r.I, 'A')}</td></tr><tr><td>P · Q · S</td><td>${fmt(r.P, 1)} W · ${fmt(r.Q, 1)} VAr · ${fmt(r.S, 1)} VA</td></tr>` : ''}
          ${r.VR != null ? `<tr><td>Tensión en R · L · C</td><td>${fmt(r.VR, 1)} · ${fmt(r.VL, 1)} · ${fmt(r.VC, 1)} V</td></tr>` : ''}
          ${r.IR != null ? `<tr><td>Corriente en R · L · C</td><td>${fmt(r.IR, 3)} · ${fmt(r.IL, 3)} · ${fmt(r.IC, 3)} A</td></tr>` : ''}
          ${r.f0 ? `<tr><td>Frecuencia de resonancia f0 = 1 / (2π√LC)</td><td>${fmt(r.f0, 2)} Hz</td></tr>` : ''}</table>
          <p class="formula">${v.conexion === 'serie' ? 'Z = √(R² + (XL − XC)²)' : '1/Z = √((1/R)² + (1/XC − 1/XL)²)'}<br>φ = arctan(X / R) · cos φ = R / Z</p>
          ${r.VR != null && (r.VL > (v.V || 0) || r.VC > (v.V || 0)) ? '<p class="warn">En serie, cerca de la resonancia la tensión en la bobina o el condensador puede ser mayor que la de la red: elige condensadores con tensión suficiente.</p>' : ''}
          <p class="note">Ángulo positivo: la corriente se atrasa (carga inductiva, como motores y transformadores). Negativo: se adelanta (capacitiva). Para corregir el factor de potencia usa Corriente y potencia o Condensador para el motor.</p>`;
      },
      despues(res, raw, rerender) {
        if (raw.conexion !== 'mixto') return;
        const calc = this;
        const valor = () => res.querySelector('#arm-v')?.value || '';
        res.querySelectorAll('.circuito [data-n]').forEach((el) => {
          el.addEventListener('click', () => {
            const n = Number(el.dataset.n);
            if (calc._mover) calc._dest = calc._mover === n ? 0 : (calc._dest === n ? 0 : n);
            else {
              calc._sel = calc._sel === n ? 0 : n;
              // al elegir un elemento, el tipo y el valor quedan listos para cambiarlo
              const a = FU.leerRLC(raw.expr);
              const h = a && !a.error && calc._sel ? (function hj(x) { return x.h ? x.h.flatMap(hj) : [x]; })(a).find((x) => x.id === n) : null;
              if (h) { calc._tipo = h.t; calc._val = FU.valorTexto(h.v); rerender(); return; }
            }
            calc._val = valor(); rerender();
          });
        });
        res.querySelectorAll('.armador [data-tipo-el]').forEach((b) => { b.onclick = () => { calc._tipo = b.dataset.tipoEl; calc._val = valor(); rerender(); }; });
        res.querySelectorAll('.armador [data-op]').forEach((b) => {
          b.onclick = () => {
            const op = b.dataset.op; const txt = valor();
            const listo = (r) => { if (!r) return; raw.expr = FU.arbolATexto(r.arbol, false, true); raw._ej = false; calc._sel = r.sel; calc._mover = 0; calc._dest = 0; rerender(); };
            if (op === 'nuevo') { raw.expr = ''; calc._sel = 0; calc._mover = 0; calc._dest = 0; raw._ej = false; rerender(); return; }
            if (op === 'cancelar') { calc._mover = 0; calc._dest = 0; rerender(); return; }
            const arbol = FU.leerRLC(raw.expr);
            const a = arbol && !arbol.error ? arbol : null;
            if (op === 'mover') { calc._mover = Number(calc._sel) || 0; calc._dest = 0; calc._val = txt; rerender(); return; }
            if (op === 'mover-serie' || op === 'mover-paralelo') { listo(FU.moverArbol(a, calc._mover, op.slice(6), Number(calc._dest) || 0)); return; }
            const val = FU.leerValor(txt);
            if (op !== 'quitar' && !(val > 0)) { const i = res.querySelector('#arm-v'); i.focus(); i.placeholder = 'Primero escribe un valor'; return; }
            calc._val = op === 'quitar' ? '' : txt;
            listo(FU.editarArbol(a, op, Number(calc._sel) || 0, val, calc._tipo || 'R'));
          };
        });
      },
    },
    {
      id: 'estrella-triangulo', grupo: 'teoria', icon: '🔺', titulo: 'Estrella y triángulo', sub: 'Conversión Y ↔ Δ y cargas trifásicas',
      fields: [
        { id: 'modo', label: 'Calcular', type: 'seg', options: [['carga', 'Carga trifásica'], ['conv', 'Convertir Y ↔ Δ']], def: 'carga' },
        { id: 'conexion', label: 'Conexión de la carga', type: 'seg', options: [['estrella', 'Estrella (Y)'], ['triangulo', 'Triángulo (Δ)']], def: 'estrella', show: (v) => v.modo !== 'conv' },
        { id: 'VL', label: 'Tensión entre fases (V)', def: '380', show: (v) => v.modo !== 'conv' },
        { id: 'Z', label: 'Impedancia de cada fase (Ω)', show: (v) => v.modo !== 'conv' },
        { id: 'fp', label: 'Factor de potencia (cos φ)', def: '1', show: (v) => v.modo !== 'conv' },
        { id: 'desde', label: 'Tengo', type: 'seg', options: [['delta', 'Triángulo (Rab, Rbc, Rca)'], ['estrella', 'Estrella (Ra, Rb, Rc)']], def: 'delta', show: (v) => v.modo === 'conv' },
        { id: 'r1', label: 'Primera (Ω)', show: (v) => v.modo === 'conv' }, { id: 'r2', label: 'Segunda (Ω)', show: (v) => v.modo === 'conv' }, { id: 'r3', label: 'Tercera (Ω)', show: (v) => v.modo === 'conv' },
      ],
      ejemplo: { modo: 'carga', conexion: 'estrella', VL: '380', Z: '22', fp: '1' }, ejemploTxt: 'Calefactor trifásico de 22 Ω por fase en estrella a 380 V.',
      calc(v) {
        if (v.modo === 'conv') {
          const R = [v.r1, v.r2, v.r3];
          if (R.some((x) => !(x > 0))) return null;
          const r = v.desde === 'delta' ? FU.deltaAEstrella(R) : FU.estrellaADelta(R);
          const nombres = v.desde === 'delta' ? ['Ra', 'Rb', 'Rc'] : ['Rab', 'Rbc', 'Rca'];
          return `<div class="big">${r.map((x) => conPrefijo(fmt, x)).join(' · ')}</div>
            <table class="kv">${r.map((x, i) => `<tr><td>${nombres[i]}</td><td>${conPrefijo(fmt, x)}</td></tr>`).join('')}</table>
            <p class="formula">${v.desde === 'delta' ? 'Ra = Rab · Rca / (Rab + Rbc + Rca)' : 'Rab = (Ra·Rb + Rb·Rc + Rc·Ra) / Rc'}</p>
            <p class="note">Con las tres iguales: R estrella = R triángulo / 3. Sirve para simplificar redes de resistencias que no están ni en serie ni en paralelo (por ejemplo un puente).</p>`;
        }
        const r = FU.cargaTrifasica({ VL: v.VL, Z: v.Z, fp: v.fp ?? 1, conexion: v.conexion });
        if (!r) return null;
        const otra = FU.cargaTrifasica({ VL: v.VL, Z: v.Z, fp: v.fp ?? 1, conexion: v.conexion === 'estrella' ? 'triangulo' : 'estrella' });
        return `<div class="big">${fmt(r.IL, 2)} A de línea · ${fmt(r.P / 1000, 2)} kW</div>
          <table class="kv"><tr><td>Tensión en cada fase de la carga</td><td>${fmt(r.Vf, 1)} V</td></tr>
          <tr><td>Corriente de fase</td><td>${fmt(r.If, 2)} A</td></tr><tr><td>Corriente de línea</td><td>${fmt(r.IL, 2)} A</td></tr>
          <tr><td>P · Q · S</td><td>${fmt(r.P / 1000, 2)} kW · ${fmt(r.Q / 1000, 2)} kVAr · ${fmt(r.S / 1000, 2)} kVA</td></tr>
          <tr><td>La misma carga en ${v.conexion === 'estrella' ? 'triángulo' : 'estrella'}</td><td>${fmt(otra.IL, 2)} A · ${fmt(otra.P / 1000, 2)} kW</td></tr></table>
          <p class="formula">Estrella: VL = √3 · Vf · IL = If<br>Triángulo: VL = Vf · IL = √3 · If<br>P = √3 · VL · IL · cos φ</p>
          <p class="note">La misma carga conectada en triángulo consume 3 veces más que en estrella. Por eso la partida estrella-triángulo reduce la corriente de partida a un tercio, y por eso un motor 220/380 V en red de 380 V va en estrella (si se conecta en triángulo se quema).</p>`;
      },
    },
    {
      id: 'kirchhoff', grupo: 'teoria', icon: '🔀', titulo: 'Kirchhoff, superposición y Thévenin', sub: 'Arma tu circuito con fuentes y resistencias y resuélvelo',
      fields: [
        { id: 'modo', label: 'Circuito', type: 'seg', options: [['armar', 'Armar mi circuito'], ['dos', 'Dos fuentes y una carga']], def: 'armar' },
        { id: 'red', type: 'text', label: 'Red', def: JSON.stringify(RED_INICIAL), show: () => false },
        { id: 'tx', label: 'Thévenin entre el nodo', type: 'select', options: NODOS.map((n) => [n, n === 'tierra' ? '0 V (referencia)' : n]), def: 'B', show: (v) => v.modo !== 'dos' },
        { id: 'ty', label: 'y el nodo', type: 'select', options: NODOS.map((n) => [n, n === 'tierra' ? '0 V (referencia)' : n]), def: 'tierra', show: (v) => v.modo !== 'dos' },
        { id: 'V1', label: 'Fuente V1 (V)', show: (v) => v.modo === 'dos' }, { id: 'R1', label: 'R1 (Ω), en serie con V1', show: (v) => v.modo === 'dos' },
        { id: 'V2', label: 'Fuente V2 (V)', hint: 'Si la fuente está al revés, ponla negativa.', show: (v) => v.modo === 'dos' }, { id: 'R2', label: 'R2 (Ω), en serie con V2', show: (v) => v.modo === 'dos' },
        { id: 'R3', label: 'R3 (Ω), la carga entre el nodo A y 0 V', show: (v) => v.modo === 'dos' },
      ],
      nota: 'Arma cualquier circuito de resistencias y fuentes, aunque tenga varias mallas: la app plantea las ecuaciones de nodos (Kirchhoff) y las resuelve. El modo Dos fuentes y una carga resuelve el caso típico, por ejemplo un cargador y una batería alimentando el mismo consumo, o dos rectificadores en paralelo. Las corrientes positivas van en el sentido de las flechas del dibujo.',
      ejemplo: { modo: 'dos', V1: '12', R1: '2', V2: '6', R2: '4', R3: '8' }, ejemploTxt: 'V1 = 12 V con 2 Ω, V2 = 6 V con 4 Ω y una carga de 8 Ω.',
      calc(v) {
        if (v.modo !== 'dos') return redArmada.call(this, v);
        const r = FU.dosFuentes(v);
        if (!r) return null;
        const f = (x, u) => conPrefijo(fmt, x, u);
        const sentido = (i, n) => (i < 0 ? `<p class="note">I${n} salió negativa: en realidad circula al revés que la flecha${n === 2 ? ', o sea, la fuente V2 está recibiendo energía (se está cargando)' : ''}.</p>` : '');
        return `${dosFuentesSVG()}
          <table class="kv"><tr><td>Tensión del nodo A</td><td>${fmt(r.VA, 3)} V</td></tr>
          <tr><td>I1 (por R1)</td><td>${f(r.I1, 'A')}</td></tr><tr><td>I2 (por R2)</td><td>${f(r.I2, 'A')}</td></tr><tr><td>I3 (por la carga R3)</td><td>${f(r.I3, 'A')}</td></tr>
          <tr><td>Potencia en R1 · R2 · R3</td><td>${f(r.P.R1, 'W')} · ${f(r.P.R2, 'W')} · ${f(r.P.R3, 'W')}</td></tr>
          <tr><td>Potencia que entrega V1 · V2</td><td>${f(r.P.V1, 'W')} · ${f(r.P.V2, 'W')}</td></tr></table>
          ${sentido(r.I1, 1)}${sentido(r.I2, 2)}
          <h4>1. Kirchhoff</h4>
          <p class="formula">Nodo A (LCK): I1 + I2 = I3 → ${fmt(r.I1, 3)} + (${fmt(r.I2, 3)}) = ${fmt(r.I3, 3)} A<br>Malla de V1 (LVK): V1 = I1·R1 + I3·R3 → ${fmt(v.V1, 2)} = ${fmt(r.I1 * v.R1, 3)} + ${fmt(r.I3 * v.R3, 3)} V</p>
          <h4>2. Superposición</h4>
          <p>Se deja una fuente a la vez y la otra se reemplaza por un cable (cortocircuito). Las corrientes de cada caso se suman.</p>
          <table class="kv"><tr><td>I3 con solo V1</td><td>${f(r.sup.I3a, 'A')}</td></tr><tr><td>I3 con solo V2</td><td>${f(r.sup.I3b, 'A')}</td></tr><tr><td>Suma</td><td>${f(r.sup.I3a + r.sup.I3b, 'A')} ${ok(Math.abs(r.sup.I3a + r.sup.I3b - r.I3) < 1e-9, 'igual que por Kirchhoff')}</td></tr></table>
          <p class="note">Superposición sirve para corrientes y tensiones, no para potencias: la potencia depende del cuadrado de la corriente.</p>
          <h4>3. Thévenin visto desde la carga</h4>
          <table class="kv"><tr><td>Vth (tensión en A sin la carga)</td><td>${fmt(r.Vth, 3)} V</td></tr><tr><td>Rth (R1 ∥ R2, fuentes en cortocircuito)</td><td>${f(r.Rth)}</td></tr>
          <tr><td>I3 = Vth / (Rth + R3)</td><td>${f(r.IthR3, 'A')}</td></tr>
          <tr><td>Potencia máxima posible en la carga (R3 = Rth)</td><td>${f(r.Pmax, 'W')}</td></tr></table>
          <p class="note">Con Thévenin puedes probar distintas cargas sin volver a resolver todo el circuito: solo cambias R3 en la última fórmula.</p>`;
      },
      despues(res, raw, rerender) {
        const calc = this;
        const red = () => { try { return JSON.parse(raw.red || '[]'); } catch { return []; } };
        res.querySelectorAll('[data-quitar]').forEach((b) => { b.onclick = () => { const r = red(); r.splice(Number(b.dataset.quitar), 1); raw.red = JSON.stringify(r); raw._ej = false; rerender(); }; });
        res.querySelectorAll('[data-tipo-nuevo]').forEach((b) => { b.onclick = () => { calc._nuevo = { ...leerNuevo(res), tipo: b.dataset.tipoNuevo }; rerender(); }; });
        const ag = res.querySelector('#red-agregar');
        if (ag) ag.onclick = () => {
          const n = leerNuevo(res); const valor = FU.leerValor(String(n.valor).replace(/^-/, '')) * (String(n.valor).trim().startsWith('-') ? -1 : 1);
          if (n.a === n.b) { res.querySelector('#red-msg').textContent = 'Los dos extremos deben ser nodos distintos.'; return; }
          if (!Number.isFinite(valor) || (n.tipo === 'R' && !(valor > 0))) { res.querySelector('#red-msg').textContent = 'Escribe un valor válido.'; res.querySelector('#red-val').focus(); return; }
          const r = red(); r.push({ tipo: n.tipo, a: n.a, b: n.b, valor }); raw.red = JSON.stringify(r); raw._ej = false;
          calc._nuevo = { ...n, valor: '' }; rerender();
        };
        res.querySelectorAll('[data-reiniciar]').forEach((b) => { b.onclick = () => { raw.red = b.dataset.reiniciar === 'vaciar' ? '[]' : JSON.stringify(RED_INICIAL); raw._ej = false; rerender(); }; });
      },
    },
    {
      id: 'joule', grupo: 'teoria', icon: '🔥', titulo: 'Ley de Joule: calor en uniones y cables', sub: 'P = I² · R, energía perdida y costo',
      fields: [
        { id: 'modo', label: 'Calcular el calor en', type: 'seg', options: [['union', 'Una unión o contacto'], ['cable', 'Un cable']], def: 'union' },
        { id: 'I', label: 'Corriente (A)' },
        { id: 'Rm', label: 'Resistencia de la unión (mΩ)', hint: 'Una unión buena tiene menos de 1 mΩ. Una floja u oxidada, de 10 a varios cientos de mΩ. Se mide con micro-óhmetro, o se estima con la caída de tensión a través de ella: R = V / I.', show: (v) => v.modo !== 'cable' },
        { id: 'L', label: 'Largo del circuito (m)', hint: 'Distancia de ida: se consideran la fase y el neutro (o las 3 fases).', show: (v) => v.modo === 'cable' },
        { id: 'S', label: 'Sección (mm²)', show: (v) => v.modo === 'cable' },
        { id: 'fases', label: 'Sistema', type: 'seg', options: [['mono', 'Monofásico'], ['tri', 'Trifásico']], def: 'mono', show: (v) => v.modo === 'cable' },
        { id: 'horas', label: 'Horas de uso al día', def: '8' },
        { id: 'precio', label: 'Precio de la energía ($/kWh), opcional', def: '180' },
      ],
      nota: 'El calor que se genera en una resistencia crece con el cuadrado de la corriente: con el doble de corriente, cuatro veces más calor. Por eso una unión floja que no se nota con poca carga se quema cuando la carga sube.',
      ejemplo: { modo: 'union', I: '20', Rm: '50', horas: '8', precio: '180' }, ejemploTxt: 'Una unión floja de 50 mΩ en un circuito que lleva 20 A.',
      calc(v) {
        const r = FU.joule(v);
        if (!r) return null;
        const union = v.modo !== 'cable';
        return `<div class="big">${fmt(r.P, 1)} W</div>
          <p class="formula">P = ${r.n > 1 ? `${r.n} · ` : ''}I² · R = ${r.n > 1 ? `${r.n} · ` : ''}${fmt(v.I, 1)}² · ${fmt(r.R * 1000, 1)} mΩ</p>
          <table class="kv">${union ? '' : `<tr><td>Resistencia de cada conductor (a 70 °C)</td><td>${fmt(r.R * 1000, 1)} mΩ</td></tr>`}
          <tr><td>Calor en una hora</td><td>${fmt(r.Qhora / 1000, 1)} kJ</td></tr>
          <tr><td>Energía perdida</td><td>${fmt(r.kWhDia, 2)} kWh al día · ${fmt(r.kWhMes, 1)} kWh al mes</td></tr>
          ${r.costoMes != null ? `<tr><td>Costo al mes</td><td>$ ${fmt(r.costoMes, 0)}</td></tr>` : ''}</table>
          ${union ? (r.P > 5 ? `<p class="warn">${fmt(r.P, 1)} W concentrados en un borne o una unión es como tener un cautín encendido dentro de la caja: derrite la aislación y puede iniciar un incendio. Reapriétala con el torque del fabricante o rehazla.</p>` : r.P > 1 ? '<p class="warn-s">Se calienta más de lo normal. Revísala con termografía bajo carga.</p>' : `<p class="note">${ok(true, 'Calor bajo')} Una unión en buen estado disipa menos de 1 W.</p>`)
            : `<p class="note">Caída de tensión equivalente: ${fmt(r.P / v.I, 2)} V${v.fases === 'tri' ? ' (suma de las 3 fases; para la caída entre fases usa la calculadora Caída de tensión)' : ''}. Si la pérdida te parece alta, subir una sección la baja en la misma proporción en que baja la resistencia.</p>`}
          <p class="note">Calculadoras relacionadas: <a href="#/termografia">Termografía</a> (clasifica el calentamiento) y <a href="#/caida">Caída de tensión</a>.</p>`;
      },
    },
    {
      id: 'faraday', grupo: 'teoria', icon: '🧲', titulo: 'Ley de Faraday: espiras y transformador', sub: 'E = 4,44 · f · N · B · A y relación de vueltas',
      fields: [
        { id: 'modo', label: 'Calcular', type: 'seg', options: [['espiras', 'Espiras de una bobina'], ['relacion', 'Relación de un transformador']], def: 'espiras' },
        { id: 'V', label: 'Tensión de la bobina (V)', def: '220', show: (v) => v.modo !== 'relacion' },
        { id: 'f', label: 'Frecuencia (Hz)', def: '50', show: (v) => v.modo !== 'relacion' },
        { id: 'Acm2', label: 'Sección del núcleo (cm²)', hint: 'Ancho de la columna central por el espesor del paquete de chapas.', show: (v) => v.modo !== 'relacion' },
        { id: 'B', label: 'Inducción máxima B (T)', def: '1,2', hint: 'Chapa de silicio común: 1,0 a 1,3 T. Más alto satura el núcleo y la corriente en vacío se dispara.', show: (v) => v.modo !== 'relacion' },
        { id: 'V1', label: 'Tensión del primario (V)', def: '220', show: (v) => v.modo === 'relacion' },
        { id: 'N1', label: 'Espiras del primario', show: (v) => v.modo === 'relacion' },
        { id: 'N2', label: 'Espiras del secundario', show: (v) => v.modo === 'relacion' },
        { id: 'I2', label: 'Corriente del secundario (A), opcional', show: (v) => v.modo === 'relacion' },
      ],
      nota: 'Un flujo magnético que cambia induce tensión en cada espira que lo rodea (Faraday). La corriente que produce esa tensión se opone al cambio que la creó (Lenz). Así funcionan transformadores, motores y generadores.',
      ejemplo: { modo: 'espiras', V: '220', f: '50', Acm2: '10', B: '1,2' }, ejemploTxt: 'Bobina de 220 V en un núcleo de 10 cm² (por ejemplo, 2,5 × 4 cm).',
      calc(v) {
        const r = FU.faraday(v);
        if (!r) return null;
        if (v.modo === 'relacion') {
          return `<div class="big">${fmt(r.V2, 2)} V</div>
            <p class="formula">V1 / V2 = N1 / N2 = I2 / I1 = a = ${fmt(r.a, 3)}</p>
            ${r.I1 != null ? `<table class="kv"><tr><td>Corriente del primario</td><td>${fmt(r.I1, 3)} A</td></tr></table>` : ''}
            <p class="note">Relación ideal, sin pérdidas. En un transformador real la tensión del secundario baja un poco con carga (regulación). Para ensayos de vacío, cortocircuito y rendimiento usa <a href="#/transformador">Transformador</a>.</p>`;
        }
        return `<div class="big">${r.N} espiras</div>
          <p class="formula">N = V / (4,44 · f · B · A) = ${fmt(v.V, 0)} / (4,44 · ${fmt(v.f, 0)} · ${fmt(v.B, 2)} · ${fmt(v.Acm2 / 1e4, 5)} m²)</p>
          <table class="kv"><tr><td>Tensión por espira</td><td>${fmt(r.vPorEspira, 3)} V</td></tr><tr><td>Espiras por volt</td><td>${fmt(r.espirasPorVolt, 2)}</td></tr>
          <tr><td>Flujo máximo Φ = B · A</td><td>${fmt(r.flujo * 1000, 3)} mWb</td></tr></table>
          <p class="note">Si la misma bobina se conecta a 60 Hz, el flujo baja; si se conecta a una tensión mayor o a menor frecuencia, el núcleo se satura y la bobina se calienta. Por eso un motor o transformador de 60 Hz trabaja más caliente en la red chilena de 50 Hz con la misma tensión.</p>`;
      },
    },
  ];
}

export function refsFundamentos({ ref }) {
  return [
    {
      id: 'ficha-cc', grupo: 'teoria', icon: '📖', titulo: 'Ficha: corriente continua', sub: 'Magnitudes, Ohm, Kirchhoff, Thevenin y medición',
      html: () => `<section class="result">
        <h4>Magnitudes eléctricas</h4>
        <table class="grid"><tr><th>Magnitud</th><th>Símbolo</th><th>Unidad</th><th>Qué es</th></tr>
        <tr><td>Tensión</td><td>V, U</td><td>volt (V)</td><td>Diferencia de potencial: lo que empuja a los electrones</td></tr>
        <tr><td>Corriente</td><td>I</td><td>ampere (A)</td><td>Cantidad de carga que pasa por segundo</td></tr>
        <tr><td>Resistencia</td><td>R</td><td>ohm (Ω)</td><td>Oposición al paso de la corriente</td></tr>
        <tr><td>Potencia</td><td>P</td><td>watt (W)</td><td>Energía por segundo: P = V · I</td></tr>
        <tr><td>Energía</td><td>E</td><td>joule (J), kWh</td><td>Potencia por tiempo: 1 kWh = 1.000 W durante 1 hora</td></tr>
        <tr><td>Carga</td><td>Q</td><td>coulomb (C), Ah</td><td>Capacidad de una batería: 1 Ah = 3.600 C</td></tr></table>
        <h4>Prefijos</h4>
        <table class="grid"><tr><th>Prefijo</th><th>Símbolo</th><th>Factor</th><th>Ejemplo</th></tr>
        <tr><td>mega</td><td>M</td><td>10⁶ = 1.000.000</td><td>Aislación de 500 MΩ</td></tr><tr><td>kilo</td><td>k</td><td>10³ = 1.000</td><td>4,7 kΩ = 4.700 Ω</td></tr>
        <tr><td>mili</td><td>m</td><td>10⁻³ = 0,001</td><td>30 mA = 0,03 A</td></tr><tr><td>micro</td><td>µ</td><td>10⁻⁶</td><td>Condensador de 25 µF</td></tr>
        <tr><td>nano</td><td>n</td><td>10⁻⁹</td><td>100 nF = 0,1 µF</td></tr></table>
        <h4>Leyes fundamentales</h4>
        <ul><li><b>Ley de Ohm:</b> V = I · R. Con dos datos se obtiene el tercero.</li>
          <li><b>Potencia:</b> P = V · I = I² · R = V² / R. Las pérdidas en un cable crecen con el cuadrado de la corriente.</li>
          <li><b>Resistencia de un conductor:</b> R = ρ · L / S. Cobre ρ ≈ 0,0172 Ω·mm²/m a 20 °C; sube cerca de 0,4 % por cada °C.</li>
          <li><b>Ley de voltajes de Kirchhoff (LVK):</b> en un camino cerrado (malla), la suma de las subidas de tensión es igual a la suma de las caídas.</li>
          <li><b>Ley de corrientes de Kirchhoff (LCK):</b> en un nodo, lo que entra es igual a lo que sale.</li></ul>
        <h4>Métodos de análisis</h4>
        <ul><li><b>Circuitos mixtos:</b> se reducen por bloques: primero los grupos en serie o en paralelo más internos, hasta llegar a una sola resistencia; luego se vuelve atrás repartiendo tensiones y corrientes.</li>
          <li><b>Mallas:</b> se asigna una corriente a cada malla y se escribe la LVK en cada una. Queda un sistema de ecuaciones con tantas incógnitas como mallas.</li>
          <li><b>Nodos:</b> se elige un nodo de referencia (0 V) y se escribe la LCK en cada uno de los demás, con sus tensiones como incógnitas.</li>
          <li><b>Thevenin:</b> cualquier red vista desde dos bornes se reemplaza por una fuente Vth en serie con Rth. Vth es la tensión en vacío entre los bornes; Rth es la resistencia entre ellos con las fuentes de tensión en cortocircuito y las de corriente abiertas.</li>
          <li><b>Norton:</b> lo mismo con una fuente de corriente IN = Vth / Rth en paralelo con Rth.</li>
          <li><b>Máxima transferencia de potencia:</b> la carga recibe la mayor potencia cuando su resistencia es igual a Rth.</li></ul>
        <h4>Medir con el multímetro</h4>
        <table class="grid"><tr><th>Medir</th><th>Cómo se conecta</th><th>Cuidado</th></tr>
        <tr><td>Tensión</td><td>En paralelo con el elemento</td><td>Elige V⎓ o V~ según corresponda</td></tr>
        <tr><td>Corriente</td><td>En serie (abriendo el circuito), o con pinza amperimétrica sin abrir</td><td>Nunca en paralelo con la fuente: es un cortocircuito y quema el fusible del instrumento</td></tr>
        <tr><td>Resistencia y continuidad</td><td>Con el circuito sin tensión y la pieza aislada</td><td>Descarga los condensadores antes</td></tr></table>
        <p class="note">Usa un instrumento de la categoría adecuada al punto donde mides: CAT III en tableros e instalación fija, CAT IV en el empalme y el medidor. Antes de confiar en que no hay tensión, prueba el instrumento en una fuente conocida.</p>
        ${ref('Las mediciones de verificación de la instalación están en el RIC N°19 (ver Informes de verificación).')}</section>`,
    },
    {
      id: 'ficha-ca', grupo: 'teoria', icon: '📖', titulo: 'Ficha: corriente alterna', sub: 'Senoidal, fasores, potencias y trifásico',
      html: () => {
        const o = FU.onda({ Vrms: 220, f: 50 });
        return `<section class="result">
        <h4>La onda senoidal</h4>
        <ul><li>v(t) = Vp · sen(ω · t + φ), con ω = 2π · f. En Chile f = 50 Hz, así que un ciclo dura 20 ms y ω ≈ 314 rad/s.</li>
          <li><b>Valor eficaz (rms):</b> el que produce el mismo calor que una corriente continua del mismo valor. Es el que miden los multímetros y el que se usa en los cálculos: 220 V es eficaz.</li>
          <li><b>Valor peak:</b> Vp = √2 · Vrms. Para 220 V: ${Math.round(o.Vp)} V peak y ${Math.round(o.Vpp)} V peak a peak. La aislación de los equipos debe soportar el peak.</li>
          <li><b>Valor medio</b> de un semiciclo: 0,637 · Vp (${Math.round(o.Vmed)} V). El de un ciclo completo es cero.</li>
          <li><b>Desfase:</b> ángulo entre la tensión y la corriente. En una resistencia están en fase; en una bobina la corriente se atrasa 90°; en un condensador se adelanta 90°.</li></ul>
        <h4>Elementos en alterna</h4>
        <table class="grid"><tr><th>Elemento</th><th>Oposición</th><th>Fórmula</th><th>Con la frecuencia</th></tr>
        <tr><td>Resistencia</td><td>R</td><td>—</td><td>No cambia</td></tr>
        <tr><td>Bobina</td><td>Reactancia inductiva XL</td><td>XL = 2π · f · L</td><td>Aumenta</td></tr>
        <tr><td>Condensador</td><td>Reactancia capacitiva XC</td><td>XC = 1 / (2π · f · C)</td><td>Disminuye</td></tr></table>
        <ul><li><b>Impedancia</b> Z = R + jX, módulo √(R² + X²). La ley de Ohm sigue valiendo: V = I · Z.</li>
          <li><b>Admitancia</b> Y = 1 / Z = G + jB (conductancia y susceptancia), cómoda para circuitos en paralelo.</li>
          <li><b>Resonancia:</b> cuando XL = XC, a f0 = 1 / (2π√LC). En serie la impedancia es mínima (solo R) y la corriente máxima; en paralelo la impedancia es máxima.</li></ul>
        <h4>Fasores</h4>
        <p>Una magnitud senoidal se representa como un vector con su valor eficaz y su ángulo: 220 ∠ 0° V. Para sumar se usa la forma rectangular (a + jb); para multiplicar y dividir, la polar (módulo ∠ ángulo).</p>
        <h4>Triángulo de potencias</h4>
        <ul><li><b>Activa P</b> (W): la que se transforma en trabajo o calor. P = V · I · cos φ.</li>
          <li><b>Reactiva Q</b> (VAr): la que va y vuelve para formar campos magnéticos o eléctricos. Q = V · I · sen φ.</li>
          <li><b>Aparente S</b> (VA): la que deben soportar cables y transformadores. S = V · I = √(P² + Q²).</li>
          <li><b>Factor de potencia</b> cos φ = P / S. Con un cos φ bajo circula más corriente para la misma potencia útil; se corrige con condensadores.</li></ul>
        <h4>Sistemas trifásicos</h4>
        <ul><li>Tres tensiones iguales desfasadas 120°. En Chile: 380 V entre fases y 220 V entre fase y neutro (380 / √3).</li>
          <li><b>Secuencia de fases</b> (L1-L2-L3): define el sentido de giro de los motores. Se comprueba con un secuencímetro.</li>
          <li><b>Estrella (Y):</b> cada carga entre fase y neutro. VL = √3 · Vf, IL = If. Si la carga está equilibrada, por el neutro no circula corriente.</li>
          <li><b>Triángulo (Δ):</b> cada carga entre dos fases. VL = Vf, IL = √3 · If. No usa neutro.</li>
          <li><b>Potencia:</b> P = √3 · VL · IL · cos φ, en estrella y en triángulo.</li>
          <li><b>Carga desequilibrada en estrella:</b> el neutro lleva la diferencia. Si el neutro se corta, las tensiones de fase se desbalancean y pueden quemar equipos de 220 V. Por eso el neutro se corta junto con las fases y nunca por separado.</li></ul>
        <p class="note">Calculadoras relacionadas: Impedancia y circuitos RLC, Estrella y triángulo, y Corriente y potencia.</p>
        ${ref('Tensiones nominales de la red de distribución en el RIC N°01 (empalmes). Colores de las fases en el RIC N°04, 5.32.')}</section>`;
      },
    },
    {
      id: 'leyes', grupo: 'teoria', icon: '⚖️', titulo: 'Leyes de la electricidad en terreno', sub: 'Ohm, Kirchhoff, Joule, Thévenin, Faraday y potencia',
      html: () => {
        const ley = (t, formula, idea, ejemplo, enlaces = '') => `<h4>${t}</h4><p class="formula">${formula}</p><p>${idea}</p><p class="note"><b>En terreno:</b> ${ejemplo}</p>${enlaces ? `<p class="note">Calcúlalo en ${enlaces}.</p>` : ''}`;
        const a = (id, t) => `<a href="#/${id}">${t}</a>`;
        return `<section class="result">
        <p>Cada ley en pocas líneas, con un caso real donde la vas a usar. Las fichas de corriente continua y alterna tienen la teoría más completa.</p>
        ${ley('Ley de Ohm', 'V = I · R', 'La corriente que pasa por un elemento es proporcional a la tensión aplicada e inversa a su resistencia. En alterna se usa la impedancia: V = I · Z.',
          'una ducha de 5.500 W a 220 V tiene una resistencia de 220² / 5.500 ≈ 8,8 Ω. Si mides 8,8 Ω con el tester entre sus bornes (desconectada), la resistencia está sana; si mides infinito, está cortada.',
          `${a('ohm', 'Ley de Ohm')} y ${a('serie-paralelo', 'Resistencias en serie y paralelo')}`)}
        ${ley('Primera ley de Kirchhoff (corrientes)', 'Σ I que entran = Σ I que salen', 'En un nodo la corriente no se acumula ni se pierde: todo lo que llega, sale.',
          'en un circuito monofásico sano la corriente de la fase es igual a la del neutro. Si con la pinza abrazas fase y neutro juntos y no marca cero, hay una fuga a tierra: esa diferencia es la que detecta el diferencial (30 mA).',
          a('kirchhoff', 'Kirchhoff, superposición y Thévenin'))}
        ${ley('Segunda ley de Kirchhoff (tensiones)', 'En una malla: Σ subidas = Σ caídas', 'Si recorres un camino cerrado, lo que suben las fuentes es lo que bajan las cargas y los cables.',
          'si en un enchufe con carga mides 207 V y en el tablero 220 V, los 13 V que faltan se los reparten la fase y el neutro del cable (caída de tensión). Si la caída es mucho mayor de lo esperado, busca una unión floja en el camino.',
          a('caida', 'Caída de tensión'))}
        ${ley('Ley de Joule', 'P = I² · R<br>Q = I² · R · t (calor en joules)', 'Toda corriente que pasa por una resistencia la calienta. El calor crece con el cuadrado de la corriente.',
          'un borne flojo de 50 mΩ con 20 A disipa 20 W, como un cautín encendido dentro de la caja. Así parten muchos incendios en enchufes y automáticos. Se detecta con termografía bajo carga y se corrige reapretando con torque.',
          `${a('joule', 'Ley de Joule')} y ${a('termografia', 'Termografía')}`)}
        ${ley('Superposición', 'Respuesta total = suma de la respuesta de cada fuente sola', 'En un circuito lineal con varias fuentes, se analiza una fuente a la vez (las demás de tensión en cortocircuito, las de corriente abiertas) y se suman los resultados. Vale para tensiones y corrientes, no para potencias.',
          'un sistema fotovoltaico con baterías: el consumo recibe corriente del regulador y de la batería al mismo tiempo; con superposición ves cuánto aporta cada una.',
          a('kirchhoff', 'Kirchhoff, superposición y Thévenin'))}
        ${ley('Thévenin y máxima transferencia de potencia', 'Vth en serie con Rth<br>I = Vth / (Rth + Rcarga)', 'Cualquier red vista desde dos bornes se comporta como una fuente con una resistencia interna. La carga recibe la máxima potencia cuando su resistencia es igual a Rth.',
          'la red que alimenta un tablero es un Thévenin: Vth es la tensión en vacío y Rth la impedancia de la red y el cable. Con eso se calcula la corriente de cortocircuito (Vth / Rth) que deben cortar las protecciones.',
          `${a('kirchhoff', 'Kirchhoff, superposición y Thévenin')} y ${a('cortocircuito', 'Cortocircuito')}`)}
        ${ley('Ley de Faraday', 'e = − N · ΔΦ / Δt<br>En senoidal: E = 4,44 · f · N · Φmáx', 'Un flujo magnético que varía induce tensión en cada espira que lo rodea. Más espiras, más flujo o más frecuencia dan más tensión.',
          'en un transformador la tensión se reparte según las espiras: V1 / V2 = N1 / N2. Por la misma ley, un transformador de 60 Hz usado a 50 Hz con la misma tensión trabaja con más flujo y se calienta más.',
          `${a('faraday', 'Ley de Faraday')} y ${a('transformador', 'Transformador')}`)}
        ${ley('Ley de Lenz', 'El signo − de Faraday', 'La corriente inducida se opone al cambio que la produce.',
          'al abrir el circuito de una bobina (contactor, solenoide, freno) la corriente intenta seguir y aparece un pico de tensión que quema contactos y salidas de PLC. Por eso se ponen diodos en CC y supresores RC o varistores en CA. En un motor, Lenz explica la fuerza contraelectromotriz: con el rotor detenido no hay oposición y la corriente de partida es 6 a 8 veces la nominal.',
          `${a('motor-partida', 'Tipo de partida')}`)}
        ${ley('Potencia en alterna y factor de potencia', 'P = V · I · cos φ<br>Q = V · I · sen φ<br>S = V · I = √(P² + Q²)', 'La potencia activa (kW) hace el trabajo; la reactiva (kVAr) magnetiza motores y transformadores; la aparente (kVA) es la que cargan cables y transformadores. cos φ = P / S.',
          'un motor que consume 7,5 kW de la red con cos φ 0,8 en 380 V toma unos 14 A; si se compensa a 0,95, la corriente baja a unos 12 A para el mismo trabajo y el cable y el transformador quedan más holgados.',
          `${a('basicos', 'Corriente y potencia')} y ${a('motor-fp', 'Condensador para el motor')}`)}
        ${ref('Caída de tensión máxima: RIC N°03. Partidas de motores y compensación de reactivos: RIC N°07.')}</section>`;
      },
    },
  ];
}
