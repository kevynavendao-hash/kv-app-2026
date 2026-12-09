// Pantalla "Sondeo eléctrico vertical (SEV)": mediciones Schlumberger o Wenner, gráfico bilogarítmico,
// ajuste por mínimos cuadrados, curvas patrón tipo Orellana-Mooney superpuestas, resistividad
// equivalente para la malla (Burgsdorf-Yakobs) y nota de interpretación hidrogeológica.
import * as S from './sev.js';
import { botonEjemplo } from './ejemplos-ui.js';
import { memoriaVacia, schwarz, largoMalla } from './memoria.js';
import * as MC from './malla-comun.js';
import { esNativo, guardarArchivo, compartirArchivo } from './nativo.js';
import { generarPDFSEV, nombreArchivoSEV } from './pdf-sev.js';
import { montarGuardarFicha } from './ficha-ui.js';

const fmt = (x, d = 2) => (x == null || Number.isNaN(x) ? '–' : x === Infinity ? '∞' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
// Cifras significativas para resistividades y espesores que van de 0,1 a 10.000
const sig = (x, n = 3) => (x == null || !Number.isFinite(x) ? (x === Infinity ? '∞' : '–') : fmt(Number(x.toPrecision(n)), 4));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const num = (x) => { if (x == null || x === '') return null; const t = String(x).trim().replace(/\s/g, ''); if (t === '∞' || /^inf/i.test(t)) return Infinity; const v = parseFloat(t.replace(',', '.')); return Number.isFinite(v) ? v : null; };
const ref = (t) => `<p class="ref">📘 ${t}</p>`;
const razonTxt = (k) => (k === Infinity ? '∞' : fmt(k, 3));

const nuevo = () => ({ arreglo: 'schl', entrada: 'R', filas: [{ L: '', l: '', v: '' }], n: 3, hidro: false, manual: null,
  patron: { ver: true, tipo: '3', k2: '', k3: '', rho1: '', E1: '' }, malla: { A: '', B: '', he: '0.6' },
  info: { proyecto: '', lugar: '', coordenadas: '', fecha: '', operador: '', instrumento: '', obs: '' } });

// Ejemplos: sondeo sintético de 3 capas (con 3 % de ruido) y las mediciones del ejemplo de la memoria (n, a, R)
function ejemploSintetico() {
  let semilla = 11; const rnd = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647 - 0.5; };
  const filas = S.EJEMPLO_SEV.L.map((L) => {
    const l = L <= 5 ? 0.25 : L <= 25 ? 1 : 5;
    const rho = S.rhoaArreglo({ L, l }, S.EJEMPLO_SEV.capas) * (1 + 0.03 * rnd());
    return { L: String(L), l: String(l), v: String(Number((rho / S.factorK({ L, l })).toPrecision(3))) };
  });
  return { ...nuevo(), filas, n: 3, hidro: true, malla: { A: '20', B: '20', he: '0.6' } };
}
function ejemploMemoria() {
  const med = [[0.5, 51.6], [1, 25.8], [1.5, 15.11], [2, 10.01], [3, 5.16], [5, 3.41], [7, 2.02], [10, 1.08], [15, 0.55], [20, 0.35], [25, 0.26], [30, 0.21], [40, 0.16], [50, 0.13]];
  return { ...nuevo(), filas: med.map(([n, R]) => ({ L: String(n + 0.5), l: '0.5', v: String(R) })), n: 3, malla: { A: '10', B: '10', he: '1' } };
}

// Convierte las filas escritas en datos { L, l, rho, R }
export const leerFilas = (st) => S.leerFilasSEV(st);

// Pega datos desde una planilla: una lectura por línea, columnas separadas por espacio, tabulación o punto y coma
export function pegarDatos(txt, arreglo) {
  return String(txt || '').split(/\r?\n/).map((ln) => ln.trim().split(/[\s;]+/).filter(Boolean).map((x) => x.replace(',', '.')))
    .filter((c) => c.length >= 2 && c.every((x) => /^-?[\d.]+(e-?\d+)?$/i.test(x)))
    .map((c) => (arreglo === 'wenner' || c.length === 2 ? { L: c[0], l: '', v: c[c.length - 1] } : { L: c[0], l: c[1], v: c[2] }));
}

// ---------- Gráfico bilogarítmico ----------
function grafico({ datos, curvas = [], escalon, cruz, xlab }) {
  const W = 640; const H = 430; const m = { l: 54, r: 14, t: 14, b: 42 };
  const xs = datos.map((d) => d.x);
  const ys = [...datos.map((d) => d.y), ...curvas.filter((c) => c.ajuste).flatMap((c) => c.puntos.map((p) => p[1]))];
  if (!xs.length || !ys.length) return '';
  let x0 = Math.floor(Math.log10(Math.min(...xs) / 1.3)); let x1 = Math.ceil(Math.log10(Math.max(...xs) * 1.3));
  let y0 = Math.floor(Math.log10(Math.min(...ys) / 1.3)); let y1 = Math.ceil(Math.log10(Math.max(...ys) * 1.3));
  if (x1 - x0 < 2) x1 = x0 + 2;
  if (y1 - y0 < 2) { y0 -= 1; y1 = Math.max(y1, y0 + 2); }
  const X = (v) => m.l + ((Math.log10(v) - x0) / (x1 - x0)) * (W - m.l - m.r);
  const Y = (v) => H - m.b - ((Math.log10(v) - y0) / (y1 - y0)) * (H - m.t - m.b);
  const dentro = (p) => p[0] > 0 && p[1] > 0 && Number.isFinite(p[1]) && Math.log10(p[1]) >= y0 - 0.02 && Math.log10(p[1]) <= y1 + 0.02 && Math.log10(p[0]) >= x0 && Math.log10(p[0]) <= x1;
  const linea = (pts) => {
    let d = ''; let pen = false;
    for (const p of pts) { if (dentro(p)) { d += `${pen ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`; pen = true; } else pen = false; }
    return d;
  };
  const et = (e) => (e >= 0 ? (10 ** e).toLocaleString('es-CL') : (10 ** e).toFixed(-e).replace('.', ','));
  let grid = '';
  for (let e = x0; e <= x1; e++) {
    grid += `<line x1="${X(10 ** e)}" y1="${m.t}" x2="${X(10 ** e)}" y2="${H - m.b}" class="sev-g1"/><text x="${X(10 ** e)}" y="${H - m.b + 16}" text-anchor="middle">${et(e)}</text>`;
    if (e < x1) for (let k = 2; k < 10; k++) grid += `<line x1="${X(k * 10 ** e)}" y1="${m.t}" x2="${X(k * 10 ** e)}" y2="${H - m.b}" class="sev-g2"/>`;
  }
  for (let e = y0; e <= y1; e++) {
    grid += `<line x1="${m.l}" y1="${Y(10 ** e)}" x2="${W - m.r}" y2="${Y(10 ** e)}" class="sev-g1"/><text x="${m.l - 6}" y="${Y(10 ** e) + 4}" text-anchor="end">${et(e)}</text>`;
    if (e < y1) for (let k = 2; k < 10; k++) grid += `<line x1="${m.l}" y1="${Y(k * 10 ** e)}" x2="${W - m.r}" y2="${Y(k * 10 ** e)}" class="sev-g2"/>`;
  }
  const fam = curvas.filter((c) => !c.ajuste).map((c) => `<path d="${linea(c.puntos)}" class="${c.mejor ? 'sev-mejor' : 'sev-fam'}"/>`).join('');
  const aj = curvas.filter((c) => c.ajuste).map((c) => `<path d="${linea(c.puntos)}" class="sev-aj"/>`).join('');
  const esc2 = escalon ? `<path d="${linea(escalon)}" class="sev-esc"/>` : '';
  const pts = datos.map((d) => (dentro([d.x, d.y]) ? `<circle cx="${X(d.x).toFixed(1)}" cy="${Y(d.y).toFixed(1)}" r="4.5" class="sev-pt"/>` : '')).join('');
  const cz = cruz && dentro([cruz.x, cruz.y]) ? `<g class="sev-cruz"><line x1="${X(cruz.x)}" y1="${m.t}" x2="${X(cruz.x)}" y2="${H - m.b}"/><line x1="${m.l}" y1="${Y(cruz.y)}" x2="${W - m.r}" y2="${Y(cruz.y)}"/><circle cx="${X(cruz.x)}" cy="${Y(cruz.y)}" r="6"/></g>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" class="diag sev-svg" role="img" aria-label="Curva de resistividad aparente en bilogarítmico">
    <g class="sev-ejes">${grid}</g>${fam}${esc2}${aj}${cz}${pts}
    <rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}" fill="none" class="sev-marco"/>
    <text x="${(W + m.l) / 2}" y="${H - 6}" text-anchor="middle" class="sev-lab">${xlab}</text>
    <text x="14" y="${(H - m.b) / 2}" text-anchor="middle" transform="rotate(-90 14 ${(H - m.b) / 2})" class="sev-lab">ρa (Ω·m)</text></svg>`;
}

// Escalón del modelo: resistividad de cada capa contra profundidad, en los mismos ejes
function escalonModelo(capas, xIni, xFin) {
  const pts = []; let z = 0;
  capas.forEach((c, i) => {
    const techo = Math.max(z, xIni); const piso = i < capas.length - 1 ? Math.max(z + c.h, xIni) : xFin;
    pts.push([techo, c.rho], [piso, c.rho]);
    z += c.h || 0;
  });
  return pts;
}

let cache = { clave: '', cmp: null };
function comparar(datos) {
  const clave = JSON.stringify(datos.map((d) => [d.L, d.l, d.rho]));
  if (cache.clave !== clave) cache = { clave, cmp: datos.length >= 4 ? S.compararCapas(datos, 5) : [] };
  return cache.cmp;
}

export function vistaSEV(host, state, save, setTitle) {
  setTitle('Sondeo eléctrico vertical (SEV)');
  const app = document.createElement('div');
  host.replaceChildren(app);
  state.sev ??= nuevo();
  const st = () => state.sev;
  let afinado = null; // resultado de afinar desde las curvas patrón
  let ultimo = null; // datos del último cálculo, para el PDF
  st().info ??= nuevo().info;
  // La malla es una sola por proyecto: la misma de Tensiones de paso y contacto y de la memoria
  MC.traerComun(state, 'sev', st().malla);
  let msgMemo = '';

  const inp = (label, p, val, opts = {}) => `<label><span>${label}</span><input data-p="${p}" ${opts.txt ? '' : 'inputmode="decimal"'} value="${esc(val)}" autocomplete="off"${opts.ph ? ` placeholder="${esc(opts.ph)}"` : ''}></label>`;
  const seg = (p, val, ops) => `<div class="seg">${ops.map(([k, t]) => `<button type="button" data-seg="${p}" data-v="${k}" class="${String(val) === String(k) ? 'on' : ''}">${t}</button>`).join('')}</div>`;

  function render() {
    const s = st();
    const datos = leerFilas(s);
    const wen = s.arreglo === 'wenner';
    const xlab = wen ? 'Separación a (m)' : 'AB/2 (m)';
    const cmp = comparar(datos);
    const auto = cmp.find((r) => r.n === Number(s.n)) || null;
    const capas = s.manual?.length ? s.manual : auto?.capas || null;
    const rms = capas && datos.length ? S.errorRMS(datos, capas) : null;
    const Lmax = datos.length ? datos[datos.length - 1].L : 0;
    const xMin = datos.length ? (wen ? datos[0].L / 1.5 : datos[0].L) : 1;
    const xMax = datos.length ? (wen ? Lmax / 1.5 : Lmax) : 100;
    const ss = Array.from({ length: 70 }, (_, i) => xMin / 1.5 * ((xMax * 1.5) / (xMin / 1.5)) ** (i / 69));
    const curvaDe = (cp) => ss.map((x) => [x, Math.max(1e-6, wen ? S.rhoaArreglo(S.geometriaWenner(x), cp) : S.rhoaSchlumberger(x, cp))]);

    // Curvas patrón trasladadas a la cruz
    const p = s.patron;
    let fam = []; let mejor = null; let cruz = null;
    const tres = capas && capas.length >= 3 ? capas : auto && auto.capas.length >= 3 ? auto.capas : cmp[2]?.capas;
    const k2 = num(p.k2) ?? (tres ? S.razonCercana(tres[1].rho / tres[0].rho) : 0.2);
    const k3 = num(p.k3) ?? (tres ? S.razonCercana(tres[2].rho / tres[0].rho) : 5);
    const base = capas || cmp[1]?.capas;
    const rho1 = num(p.rho1) ?? base?.[0]?.rho ?? null;
    const E1 = num(p.E1) ?? base?.[0]?.h ?? null;
    if (p.ver && datos.length && rho1 > 0 && E1 > 0) {
      fam = S.familiaPatron({ tipo: p.tipo, k2, k3, rho1, E1, sMin: xMin / 1.5, sMax: xMax * 1.5, nPuntos: 50, arreglo: s.arreglo });
      fam.forEach((c) => { c.rms = S.errorRMS(datos, c.capas); });
      mejor = fam.filter((c) => Number.isFinite(c.rms)).reduce((a, c) => (!a || c.rms < a.rms ? c : a), null);
      if (mejor) mejor.mejor = true;
      cruz = { x: E1, y: rho1 };
    }
    const curvas = [...fam.map((c) => ({ puntos: c.puntos, mejor: c.mejor })), ...(capas ? [{ ajuste: true, puntos: curvaDe(capas) }] : [])];
    const graf = datos.length ? grafico({ datos: datos.map((d) => ({ x: wen ? d.a : d.L, y: d.rho })), curvas, escalon: capas ? escalonModelo(capas, xMin / 1.5, xMax * 1.5) : null, cruz, xlab }) : '';

    const filasHTML = s.filas.map((f, j) => `<div class="memo-fila">${wen
      ? `${inp(j ? '' : 'a (m)', `filas.${j}.L`, f.L)}${inp(j ? '' : s.entrada === 'R' ? 'R (Ω)' : 'ρa (Ω·m)', `filas.${j}.v`, f.v)}`
      : `${inp(j ? '' : 'AB/2 (m)', `filas.${j}.L`, f.L)}${inp(j ? '' : `MN/2 (m)${s.entrada === 'R' ? '' : ', opc.'}`, `filas.${j}.l`, f.l)}${inp(j ? '' : s.entrada === 'R' ? 'R (Ω)' : 'ρa (Ω·m)', `filas.${j}.v`, f.v)}`}
      <button type="button" class="del" data-del="${j}" aria-label="Quitar">✕</button></div>`).join('');

    const tablaDatos = datos.length ? `<details><summary>Resistividad aparente calculada (${datos.length} lecturas)</summary><table class="grid memo-t"><tr><th>${wen ? 'a' : 'AB/2'} m</th>${wen ? '' : '<th>MN/2 m</th>'}${s.entrada === 'R' ? '<th>K m</th><th>R Ω</th>' : ''}<th>ρa Ω·m</th>${capas ? '<th>Modelo</th>' : ''}</tr>
      ${datos.map((d) => { const mod = capas ? S.rhoaArreglo(d, capas) : null; return `<tr><td>${fmt(wen ? d.a : d.L)}</td>${wen ? '' : `<td>${d.l ? fmt(d.l) : '–'}</td>`}${s.entrada === 'R' ? `<td>${sig(S.factorK(d), 4)}</td><td>${fmt(d.R, 3)}</td>` : ''}<td>${sig(d.rho)}</td>${capas ? `<td>${sig(mod)} <small>${fmt(((d.rho / mod) - 1) * 100, 1)} %</small></td>` : ''}</tr>`; }).join('')}</table>
      <p class="formula">${wen ? 'ρa = 2 · π · a · R' : 'ρa = π · (AB/2² − MN/2²) / MN · R'}</p></details>` : '';

    // Resultado del ajuste
    let res = '';
    if (datos.length < 4) res = '<p class="placeholder">Ingresa al menos 4 lecturas (lo normal son 15 a 25, con AB/2 creciendo en escala logarítmica).</p>';
    else if (capas) {
      const dz = S.darZarrouk(capas);
      const tipo = S.tipoCurva(capas);
      const desv = s.manual ? null : auto?.desv;
      let z = 0;
      const pat = S.curvaPatronDe(capas);
      res = `<div class="big">${capas.length} capa${capas.length > 1 ? 's' : ''}${tipo ? ` · ${capas.length >= 3 ? `tipo ${tipo}` : tipo}` : ''}</div>
        ${pat ? `<p class="note"><b>Curva patrón Orellana-Mooney que corresponde:</b> ${pat.texto}.${pat.descripcion ? ` Tipo ${pat.tipo}: ${pat.descripcion.join('; ')}.` : ''} En el libro busca la lámina con esas razones (o la más cercana) y compárala con el gráfico de arriba.</p>` : ''}
        <table class="grid memo-t"><tr><th>Capa</th><th>ρ Ω·m</th><th>Espesor m</th><th>Techo m</th>${s.hidro ? '<th>Posible material</th>' : ''}</tr>
        ${capas.map((c, i) => { const techo = z; z += c.h || 0; const dr = desv?.[i]; const dh = desv?.[capas.length + i];
          return `<tr><td>${i + 1}</td><td>${sig(c.rho)}${dr != null && Number.isFinite(dr) ? ` <small>±${dr > 2 ? '>200' : fmt(dr * 100, 0)} %</small>` : ''}</td><td>${i < capas.length - 1 ? `${sig(c.h)}${dh != null && Number.isFinite(dh) ? ` <small>±${dh > 2 ? '>200' : fmt(dh * 100, 0)} %</small>` : ''}` : '∞'}</td><td>${sig(techo)}</td>${s.hidro ? `<td><small>${S.rangoHidro(c.rho).txt}</small></td>` : ''}</tr>`; }).join('')}</table>
        <table class="kv"><tr><td>Error RMS del ajuste</td><td>${fmt(rms, 1)} %</td></tr>
        <tr><td>Profundidad de las interfaces</td><td>${capas.slice(0, -1).map((_, i) => sig(capas.slice(0, i + 1).reduce((a, c) => a + c.h, 0))).join(' · ')} m</td></tr>
        <tr><td>Alcance aproximado (AB/2 máx / 3)</td><td>${sig(Lmax / 3)} m</td></tr></table>
        ${s.manual ? '<p class="note">Modelo elegido a mano o desde las curvas patrón. <button type="button" class="ghost" data-act="auto">Volver al ajuste automático</button></p>' : ''}
        ${desv && desv.some((x) => x > 0.5) ? '<p class="note warn-s">Algún parámetro tiene una incertidumbre grande: los datos no lo definen bien (equivalencia o capa muy delgada). Prueba con una capa menos o mide más espaciados en ese tramo.</p>' : ''}
        <details><summary>Parámetros de Dar Zarrouk</summary><table class="grid memo-t"><tr><th>Capa</th><th>S = h/ρ (S)</th><th>T = h·ρ (Ω·m²)</th></tr>
          ${dz.filas.map((f, i) => `<tr><td>${i + 1}</td><td>${sig(f.S)}</td><td>${sig(f.T)}</td></tr>`).join('')}
          <tr class="tot"><td>Total (${sig(dz.H)} m)</td><td>${sig(dz.S)}</td><td>${sig(dz.T)}</td></tr></table>
          <p class="note">Principio de equivalencia: una capa conductora delgada entre dos resistivas (tipo H) solo queda definida por S; una resistiva entre dos conductoras (tipo K), por T. Por eso varios modelos dan la misma curva. ρ longitudinal ${sig(dz.rhoL)} Ω·m, ρ transversal ${sig(dz.rhoT)} Ω·m.</p></details>`;
    } else res = '<p class="placeholder">Con estos datos no se pudo ajustar ese número de capas. Prueba con menos capas.</p>';

    const segCapas = cmp.length ? `<div class="seg">${cmp.map((r) => `<button type="button" data-seg="n" data-v="${r.n}" class="${Number(s.n) === r.n && !s.manual ? 'on' : ''}">${r.n} capa${r.n > 1 ? 's' : ''}<br><small>${fmt(r.rms, 1)} %</small></button>`).join('')}</div>
      <p class="tref">Bajo cada botón está el error del mejor ajuste. Elige el menor número de capas que deje el error en el nivel del ruido de la medición (2 a 5 %): más capas casi siempre ajustan mejor sin ser más reales.</p>` : '';

    // Edición manual del modelo
    const man = s.manual || capas || [];
    const editor = capas ? `<details${s.manual ? ' open' : ''}><summary>Probar mi propio modelo</summary>
      <p class="tref">Cambia resistividades y espesores (la última capa es el semiespacio, sin espesor) y mira cómo se mueve la curva. Escribe ∞ para una capa aislante.</p>
      ${man.map((c, j) => `<div class="memo-fila">${inp(j ? '' : 'ρ (Ω·m)', `man.${j}.rho`, c.rho === Infinity ? '∞' : sig(c.rho).replace(/\./g, ''), { txt: true })}${j < man.length - 1 ? inp(j ? '' : 'Espesor (m)', `man.${j}.h`, sig(c.h).replace(/\./g, '')) : '<label><span></span><input disabled value="∞"></label>'}<button type="button" class="del" data-delcapa="${j}" aria-label="Quitar capa"${man.length <= 1 ? ' disabled' : ''}>✕</button></div>`).join('')}
      <div class="actions"><button type="button" class="ghost" data-act="capa+">+ Capa</button><button type="button" data-act="afinar-man">Afinar este modelo (mínimos cuadrados)</button></div></details>` : '';

    // Curvas patrón
    const opsK = (lista) => lista.map((k) => [String(k), razonTxt(k)]);
    const patron = datos.length ? `<h4>Curvas patrón (Orellana-Mooney)</h4>
      <label class="chk"><input type="checkbox" data-chk="patron.ver" ${p.ver ? 'checked' : ''}> Superponer una familia de curvas patrón</label>
      ${p.ver ? `${seg('patron.tipo', p.tipo, [['2', 'Dos capas (lámina 1)'], ['3', 'Tres capas (H, K, A, Q)']])}
        ${p.tipo === '3' ? `<div class="g2">
          <label><span>ρ2 / ρ1</span><select data-p="patron.k2">${opsK(S.RAZONES_3.filter((k) => k > 0 && Number.isFinite(k))).map(([k, t]) => `<option value="${k}"${Number(k) === k2 ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
          <label><span>ρ3 / ρ1</span><select data-p="patron.k3">${opsK(S.RAZONES_3).map(([k, t]) => `<option value="${k}"${Number(k) === k3 ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
          <p class="tref">Familia 1 : ${razonTxt(k2)} : ${razonTxt(k3)} (tipo ${S.tipoCurva([{ rho: 1 }, { rho: k2 }, { rho: k3 }])}), una curva por cada E2/E1 = ${S.ESPESORES_E2.map((x) => fmt(x)).join(', ')}. Es la misma familia de la lámina del libro con esas razones.</p>` : '<p class="tref">Una curva por cada ρ2/ρ1 de la lámina 1: de 0 a ∞.</p>'}
        <p class="tref">La cruz (círculo rojo) es el origen de la lámina: ρa = ρ1 y ${wen ? 'a' : 'AB/2'} = E1. Muévela como si deslizaras el papel transparente hasta que una curva siga los puntos.</p>
        <div class="sev-mover"><button type="button" data-mover="x-">◀</button><button type="button" data-mover="y+">▲</button><button type="button" data-mover="y-">▼</button><button type="button" data-mover="x+">▶</button><button type="button" class="ghost" data-act="cruz-aj">Ubicar en el ajuste</button></div>
        <div class="g2">${inp('ρ1 de la cruz (Ω·m)', 'patron.rho1', p.rho1 !== '' ? p.rho1 : rho1 ? sig(rho1).replace(/\./g, '') : '')}${inp('E1 de la cruz (m)', 'patron.E1', p.E1 !== '' ? p.E1 : E1 ? sig(E1).replace(/\./g, '') : '')}</div>
        ${mejor ? `<p class="note">La curva que mejor sigue los puntos (en verde) es <b>${mejor.etiqueta}</b>, con error ${fmt(mejor.rms, 1)} %. Lectura: ${mejor.capas.map((c, i) => `ρ${i + 1} = ${sig(c.rho)}${i < mejor.capas.length - 1 ? `, E${i + 1} = ${sig(c.h)} m` : ''}`).join('; ')}.</p>
          <div class="actions"><button type="button" data-act="afinar-patron">Afinar esta lectura (mínimos cuadrados)</button></div>` : ''}
        ${afinado ? `<p class="note">Afinado: ${afinado.capas.map((c, i) => `ρ${i + 1} = ${sig(c.rho)}${i < afinado.capas.length - 1 ? `, E${i + 1} = ${sig(c.h)} m` : ''}`).join('; ')} · error ${fmt(afinado.rms, 1)} %. Quedó como modelo elegido.</p>` : ''}` : ''}` : '';

    // Malla (la del proyecto: se comparte con paso y contacto y la memoria)
    const mm = s.malla;
    const resumenMalla = (rho) => {
      const mc = state.malla || {};
      const A = num(mm.A); const B = num(mm.B); const he = num(mm.he); const ret = num(mc.ret); const Sc = num(mc.Sc);
      const nB = Math.round(num(mc.nB) || 0); const Lr = nB > 0 ? (num(mc.Lr) || 3) : 0;
      const L = largoMalla({ A, B, s: ret });
      const sw = ret > 0 && Sc > 0 && L > 0 ? schwarz({ rho, A, B, he, Sc, L, nB, Lr }) : null;
      return `<p class="note">📐 Calculada con la malla del proyecto: <b>${MC.textoMalla({ ...mc, A: mm.A, B: mm.B, he: mm.he })}</b>. Es la misma de <a href="#/paso-contacto">Tensiones de paso y contacto</a> y de la <a href="#/memoria">memoria de cálculo</a>: si cambias una medida aquí, cambia allá.</p>
        ${sw ? `<table class="kv"><tr><td>Resistencia de la malla (Schwarz)</td><td>${fmt(sw.R, 2)} Ω</td></tr>
          <tr><td>Tierra de servicio ≤ 20 Ω (RIC N°06, 6.1)</td><td>${sw.R <= 20 ? '✅ Cumple' : '❌ No cumple'}</td></tr>
          <tr><td>Con transformador propio ≤ 5 Ω (RIC N°06, 6.7.3)</td><td>${sw.R <= 5 ? '✅ Cumple' : '❌ No cumple'}</td></tr></table>
          <p class="tref">Con transformador propio revisa también las tensiones de paso y contacto en <a href="#/paso-contacto">Tensiones de paso y contacto</a>.</p>`
          : '<p class="tref">Escribe la retícula y el conductor en <a href="#/paso-contacto">Tensiones de paso y contacto</a> o en la memoria para ver aquí la resistencia de la malla.</p>'}`;
    };
    const eq = capas ? S.rhoEquivalente({ A: num(mm.A), B: num(mm.B), he: num(mm.he), capas }) : null;
    const malla = capas ? `<div class="actions"><button type="button" class="ghost" data-act="electrodos">Usar estas capas en Electrodos de tierra (barras, L, cruz, anillo)</button></div>
      <h4>Resistividad equivalente para la malla (Burgsdorf-Yakobs)</h4>
      <div class="g2">${inp('Largo A (m)', 'malla.A', mm.A)}${inp('Ancho B (m)', 'malla.B', mm.B)}${inp('Profundidad he (m)', 'malla.he', mm.he)}</div>
      ${eq ? `<table class="kv"><tr><td>Superficie S = A · B</td><td>${fmt(eq.S, 1)} m²</td></tr><tr><td>r = √(S / π)</td><td>${fmt(eq.r, 3)} m</td></tr><tr><td>r0 = √(r² − he²)</td><td>${fmt(eq.r0, 3)} m</td></tr><tr><td>q = √(2 · r · (r + he))</td><td>${fmt(eq.q, 3)} m</td></tr></table>
        <table class="grid memo-t"><tr><th>Capa</th><th>h m</th><th>V</th><th>F</th><th>ρ Ω·m</th></tr>${eq.filas.map((f, i) => `<tr><td>${i + 1}</td><td>${Number.isFinite(f.h) ? fmt(f.h, 3) : '∞'}</td><td>${fmt(f.V, 4)}</td><td>${fmt(f.F, 4)}</td><td>${sig(f.rho)}</td></tr>`).join('')}</table>
        <p class="formula">ρeq = Fn / Σ ((Fi − Fi−1) / ρi)</p>
        ${eq.valido ? `<div class="big">ρeq = ${sig(eq.rhoEq)} Ω·m</div>${resumenMalla(eq.rhoEq)}` : `<p class="warn">La malla es muy chica para esa profundidad: su radio equivalente r = ${fmt(eq.r, 2)} m tiene que ser mayor que he = ${fmt(num(mm.he), 2)} m. Agranda la malla o entiérrala menos.</p>`}
        <div class="actions"><button type="button" data-act="memoria">Llevar capas y malla a la memoria de cálculo</button></div>${msgMemo ? `<p class="note">${msgMemo}</p>` : ''}
        <p class="note">En la memoria se calcula la resistencia de la malla (Schwarz), la sección del conductor (Onderdonk) y se compara con el valor exigido. El RIC N°06 no fija el método de la resistividad equivalente: Burgsdorf-Yakobs es el de uso habitual en Chile.</p>`
      : '<p class="placeholder">Ingresa las medidas de la malla.</p>'}` : '';

    ultimo = capas && datos.length >= 4 ? { info: s.info, arreglo: s.arreglo, entrada: s.entrada, datos, capas, rms, desv: s.manual ? null : auto?.desv,
      patron: S.curvaPatronDe(capas), curva: curvaDe(capas), escalon: escalonModelo(capas, xMin / 1.5, xMax * 1.5), mejor: p.ver && mejor ? { puntos: mejor.puntos, etiqueta: mejor.etiqueta } : null,
      eq: eq && eq.rhoEq ? eq : null, malla: { A: num(mm.A), B: num(mm.B), he: num(mm.he) }, hidro: s.hidro } : null;
    const i = s.info;
    const informe = ultimo ? `<h4>Informe del sondeo (PDF)</h4>
      <p class="tref">Incluye el tipo de curva y la curva patrón que corresponde, el gráfico bilogarítmico con las mediciones, la curva ajustada${p.ver && mejor ? ' y la curva patrón' : ''}, las capas, la resistividad equivalente y la tabla de mediciones.</p>
      <details><summary>Datos del informe (opcional)</summary><div class="g2">${inp('Proyecto', 'info.proyecto', i.proyecto, { txt: true })}${inp('Lugar', 'info.lugar', i.lugar, { txt: true })}${inp('Coordenadas', 'info.coordenadas', i.coordenadas, { txt: true })}<label><span>Fecha de la medición</span><input type="date" data-p="info.fecha" value="${esc(i.fecha)}"></label>${inp('Medido por', 'info.operador', i.operador, { txt: true })}${inp('Instrumento', 'info.instrumento', i.instrumento, { txt: true, ph: 'Marca, modelo y calibración' })}</div>
        <label><span>Observaciones</span><textarea data-p="info.obs" rows="3" style="width:100%">${esc(i.obs)}</textarea></label></details>
      <div class="actions"><button type="button" data-act="pdf">Guardar PDF</button><button type="button" class="ghost" data-act="pdf-share">Compartir</button></div><p class="note" id="sev-msg"></p><div id="sev-ficha"></div>` : '';
    const hidro = capas ? `<h4>Uso académico e hidrogeológico</h4>
      <label class="chk"><input type="checkbox" data-chk="hidro" ${s.hidro ? 'checked' : ''}> Mostrar el posible material de cada capa</label>
      <details><summary>Cómo interpretar un SEV para buscar agua</summary><ul>
        <li>Un acuífero en grava o arena con agua dulce suele aparecer como una capa de 60 a 300 Ω·m bajo un suelo seco más resistivo; las arcillas saturadas bajan a 5–20 Ω·m y el agua salobre a menos de 5 Ω·m.</li>
        <li>La resistividad no distingue sola una arcilla de una arena con agua algo salina: se necesita un pozo o sondaje cercano para calibrar.</li>
        <li>Profundidad: con AB/2 máximo L se investiga aproximadamente hasta L/3 a L/4. Para ver un acuífero a 40 m, abre las alas al menos a 120–160 m.</li>
        <li>Equivalencia y supresión: una capa delgada puede no verse o confundirse con otra. Por eso la tabla muestra la incertidumbre (±) y los parámetros de Dar Zarrouk.</li>
        <li>La conductancia S y la resistencia transversal T se usan para estimar la transmisividad del acuífero con correlaciones de pozos de la zona (Niwas y Singhal, 1981).</li>
        <li>Los valores son orientativos (Orellana, Prospección geoeléctrica en corriente continua, 1982; Custodio y Llamas, Hidrología subterránea, 1983).</li></ul>
        <table class="grid memo-t"><tr><th>ρ Ω·m</th><th>Material habitual</th></tr>${S.RANGOS_HIDRO.map((r) => `<tr><td>${r.max === Infinity ? `> ${fmt(r.min)}` : `${fmt(r.min)} – ${fmt(r.max)}`}</td><td>${r.txt}</td></tr>`).join('')}</table></details>` : '';

    app.innerHTML = `<form class="calc memo" autocomplete="off" onsubmit="return false">
      <p class="note">Ingresa las lecturas del sondeo. La app dibuja la curva en bilogarítmico, la ajusta a un modelo de capas por mínimos cuadrados, te deja superponer las curvas patrón de Orellana-Mooney (calculadas, no copiadas del libro) y entrega la resistividad equivalente para diseñar la malla.</p>
      <div class="actions">${[['ej1', 'Ejemplo: terreno de 3 capas'], ['ej2', 'Ejemplo: mediciones de la memoria']].map(([k, t]) => botonEjemplo(k, t, s._ej === k, `data-act="${k}"`)).join('')}<button type="button" class="ghost" data-act="limpiar">Limpiar</button></div>
      <label class="field"><span>Arreglo</span></label>${seg('arreglo', s.arreglo, [['schl', 'Schlumberger'], ['wenner', 'Wenner']])}
      <label class="field"><span>Dato de cada lectura</span></label>${seg('entrada', s.entrada, [['R', 'Lectura R del telurómetro'], ['rho', 'ρa ya calculada']])}
      <h4>Lecturas</h4>
      ${wen ? '' : '<p class="tref">AB/2: distancia del centro a cada electrodo de corriente. MN/2: del centro a cada electrodo de potencial. Si usas n y a del RIC: AB/2 = (n + ½) · a y MN/2 = a / 2.</p>'}
      ${filasHTML}
      <button type="button" class="add" data-act="fila+">+ Lectura</button>
      <details><summary>Pegar desde una planilla</summary><p class="tref">Una lectura por línea: ${wen ? '«a R»' : '«AB/2 MN/2 R» o «AB/2 ρa»'}, separados por espacio, tabulación o punto y coma.</p>
        <textarea id="sev-pegar" rows="5" style="width:100%"></textarea><button type="button" data-act="pegar">Cargar estas lecturas</button></details>
      ${tablaDatos}
    </form>
    ${datos.length ? `<section class="result">${graf}
      <p class="min"><span class="sev-k sev-k-pt"></span> medido · <span class="sev-k sev-k-aj"></span> modelo · <span class="sev-k sev-k-esc"></span> capas (ρ contra profundidad)${fam.length ? ' · <span class="sev-k sev-k-fam"></span> curvas patrón · <span class="sev-k sev-k-mejor"></span> la que mejor sigue' : ''}</p>
      ${Lmax < 30 ? '<p class="note warn-s">El RIC N°06 (anexo 6.6) pide alas de hasta 100 m; 50 m es aceptable y 30 m solo en casos extremos.</p>' : ''}
      <h4>Ajuste por mínimos cuadrados</h4>${segCapas}${res}${editor}${patron}${malla}${hidro}${informe}
      ${ref('RIC N°06, 8.12 y anexo 6.6 (Schlumberger o Wenner, alas de hasta 100 m). Curvas patrón: Orellana y Mooney, 1966. Modelo directo por filtro lineal (Ghosh, 1971).')}
      <p class="aviso-ref">⚠️ Resultado referencial: la interpretación de un SEV no es única. Compruébala con otro sondeo o con un sondaje.</p></section>` : ''}`;
    montarGuardarFicha(app.querySelector('#sev-ficha'), {
      state, save, tipo: 'sev', datos: () => st(),
      titulo: () => { const i = st().info || {}; return `SEV${i.proyecto ? `: ${i.proyecto}` : ''}${i.lugar ? ` · ${i.lugar}` : ''}`; },
      resumen: () => (ultimo?.eq?.rhoEq ? `ρeq ${sig(ultimo.eq.rhoEq)} Ω·m · ${datos.length} lecturas` : `${datos.length} lecturas`),
    });
  }

  const guardar = () => save();
  const set = (p, v) => {
    const ks = p.split('.'); const k = ks.pop();
    const o = ks.reduce((a, x) => a[x], st());
    o[k] = v;
  };
  const rr = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };

  app.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.chk) { set(t.dataset.chk, t.checked); guardar(); rr(); return; }
    const p = t.dataset.p; if (!p) return;
    if (p.startsWith('man.')) {
      const [, j, campo] = p.split('.');
      const s = st();
      if (!s.manual) s.manual = (comparar(leerFilas(s)).find((r) => r.n === Number(s.n))?.capas || []).map((c) => ({ ...c }));
      const v = num(t.value);
      if (v != null && v >= 0) s.manual[Number(j)][campo] = v;
      afinado = null; guardar(); rr(); return;
    }
    set(p, t.value);
    if (p.startsWith('malla.')) MC.guardarComun(state, 'sev', st().malla);
    if (p.startsWith('filas.')) st()._ej = null;
    if (p.startsWith('patron.k')) afinado = null;
    guardar(); rr();
  });
  app.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const s = st();
    if (b.dataset.seg) {
      set(b.dataset.seg, b.dataset.v);
      if (b.dataset.seg === 'n') { s.n = Number(b.dataset.v); s.manual = null; }
      if (b.dataset.seg === 'arreglo') s.filas.forEach((f) => { f.l = ''; });
      if (b.dataset.seg === 'arreglo' || b.dataset.seg === 'entrada') s._ej = null;
      afinado = null; guardar(); rr(); return;
    }
    if (b.dataset.del != null) { s._ej = null; s.filas.splice(Number(b.dataset.del), 1); if (!s.filas.length) s.filas.push({ L: '', l: '', v: '' }); guardar(); rr(); return; }
    if (b.dataset.delcapa != null) {
      const datos = leerFilas(s);
      s.manual ??= (comparar(datos).find((r) => r.n === Number(s.n))?.capas || []).map((c) => ({ ...c }));
      if (s.manual.length > 1) { s.manual.splice(Number(b.dataset.delcapa), 1); delete s.manual[s.manual.length - 1].h; }
      guardar(); rr(); return;
    }
    if (b.dataset.mover) {
      const datos = leerFilas(s); const cmp = comparar(datos);
      const base = (s.manual?.length ? s.manual : cmp.find((r) => r.n === Number(s.n))?.capas) || cmp[1]?.capas;
      const r1 = num(s.patron.rho1) ?? base?.[0]?.rho; const e1 = num(s.patron.E1) ?? base?.[0]?.h;
      if (!(r1 > 0 && e1 > 0)) return;
      const f = 1.12;
      const nv = { 'x-': [r1, e1 / f], 'x+': [r1, e1 * f], 'y+': [r1 * f, e1], 'y-': [r1 / f, e1] }[b.dataset.mover];
      s.patron.rho1 = String(Number(nv[0].toPrecision(3))); s.patron.E1 = String(Number(nv[1].toPrecision(3)));
      afinado = null; guardar(); rr(); return;
    }
    const act = b.dataset.act;
    if (!act) return;
    if (act === 'ej1' || act === 'ej2') { state.sev = act === 'ej1' ? ejemploSintetico() : ejemploMemoria(); state.sev._ej = act; MC.traerComun(state, 'sev', state.sev.malla); afinado = null; msgMemo = ''; guardar(); render(); return; }
    if (act === 'limpiar') { state.sev = nuevo(); MC.traerComun(state, 'sev', state.sev.malla); afinado = null; msgMemo = ''; guardar(); render(); return; }
    if (act === 'fila+') { s._ej = null; s.filas.push({ L: '', l: s.filas[s.filas.length - 1]?.l || '', v: '' }); guardar(); rr(); return; }
    if (act === 'pegar') {
      const filas = pegarDatos(app.querySelector('#sev-pegar')?.value, s.arreglo);
      if (filas.length) { s._ej = null; s.filas = filas; s.manual = null; afinado = null; guardar(); rr(); }
      return;
    }
    if (act === 'auto') { s.manual = null; afinado = null; guardar(); rr(); return; }
    if (act === 'cruz-aj') { s.patron.rho1 = ''; s.patron.E1 = ''; guardar(); rr(); return; }
    if (act === 'capa+') {
      const datos = leerFilas(s);
      s.manual ??= (comparar(datos).find((r) => r.n === Number(s.n))?.capas || []).map((c) => ({ ...c }));
      const ult = s.manual[s.manual.length - 1];
      const prof = s.manual.slice(0, -1).reduce((a, c) => a + c.h, 0) || 1;
      ult.h = prof; s.manual.push({ rho: ult.rho });
      guardar(); rr(); return;
    }
    if (act === 'afinar-man' || act === 'afinar-patron') {
      const datos = leerFilas(s); const cmp = comparar(datos);
      let ini = null;
      if (act === 'afinar-man') ini = (s.manual?.length ? s.manual : cmp.find((r) => r.n === Number(s.n))?.capas);
      else {
        const p = s.patron; const base = (s.manual?.length ? s.manual : cmp.find((r) => r.n === Number(s.n))?.capas) || cmp[1]?.capas;
        const rho1 = num(p.rho1) ?? base?.[0]?.rho; const E1 = num(p.E1) ?? base?.[0]?.h;
        const tres = cmp[2]?.capas;
        const k2 = num(p.k2) ?? (tres ? S.razonCercana(tres[1].rho / tres[0].rho) : 0.2);
        const k3 = num(p.k3) ?? (tres ? S.razonCercana(tres[2].rho / tres[0].rho) : 5);
        const fam = S.familiaPatron({ tipo: p.tipo, k2, k3, rho1, E1, nPuntos: 2, arreglo: s.arreglo });
        ini = fam.map((c) => ({ c, e: S.errorRMS(datos, c.capas) })).filter((x) => Number.isFinite(x.e)).sort((a, b2) => a.e - b2.e)[0]?.c.capas;
      }
      if (!ini?.length) return;
      // Los extremos 0 e ∞ de las láminas no se pueden ajustar: se acotan
      ini = ini.map((c) => ({ ...c, rho: Math.min(1e5, Math.max(0.05, c.rho)) }));
      const r = ini.length > 1 ? S.invertir(datos, ini.length, { inicial: ini }) : null;
      if (r) { afinado = r; s.manual = r.capas.map((c) => ({ ...c })); }
      guardar(); rr(); return;
    }
    if (act === 'pdf' || act === 'pdf-share') { accionPDF(act === 'pdf-share' ? 'compartir' : 'guardar'); return; }
    if (act === 'electrodos') {
      const cmp = comparar(leerFilas(s));
      const capas = s.manual?.length ? s.manual : cmp.find((r) => r.n === Number(s.n))?.capas;
      if (!capas) return;
      const txt = capas.map((c, i) => `${Number.isFinite(c.rho) ? Number(c.rho.toPrecision(4)) : '∞'}${i < capas.length - 1 ? ` ${Number(c.h.toPrecision(3))}` : ''}`).join('; ');
      state.electrodos = { ...(state.electrodos || {}), suelo: 'capas', capas: txt };
      delete state.electrodos._ej;
      guardar();
      location.hash = '#/electrodos';
      return;
    }
    if (act === 'memoria') {
      if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = 'Toca otra vez: reemplaza las capas, mediciones y medidas de la malla de la memoria'; return; }
      const datos = leerFilas(s); const cmp = comparar(datos);
      const capas = s.manual?.length ? s.manual : cmp.find((r) => r.n === Number(s.n))?.capas;
      if (!capas) return;
      state.memoria ??= memoriaVacia();
      const t = state.memoria.tierra;
      const id = () => `sev${Math.random().toString(36).slice(2, 8)}`;
      t.electrodo = 'malla';
      t.capas = capas.map((c, i) => ({ id: id(), E: i < capas.length - 1 ? String(Number(c.h.toPrecision(4))) : '', rho: Number.isFinite(c.rho) ? String(Number(c.rho.toPrecision(4))) : '∞' }));
      // Las mediciones pasan como n y a (Schlumberger del RIC): a = MN, n = (AB/2 − MN/2) / MN
      if (s.arreglo === 'schl' && s.entrada === 'R' && datos.every((d) => d.l > 0)) {
        t.med = datos.map((d) => ({ id: id(), n: String(Number(((d.L - d.l) / (2 * d.l)).toPrecision(4))), a: String(Number((2 * d.l).toPrecision(4))), R: String(d.R) }));
      }
      const mm = s.malla;
      if (num(mm.A) > 0) t.A = String(num(mm.A));
      if (num(mm.B) > 0) t.B = String(num(mm.B));
      if (num(mm.he) > 0) t.he = String(num(mm.he));
      MC.guardarComun(state, 'sev', mm);
      guardar();
      location.hash = '#/memoria';
    }
  });
  async function accionPDF(modo) {
    const msg = (x) => { const el = app.querySelector('#sev-msg'); if (el) el.textContent = x; };
    if (!ultimo) return;
    msg('Generando PDF…');
    let blob;
    try { blob = (await generarPDFSEV(ultimo)).output('blob'); } catch (err) { console.error(err); msg('No se pudo generar el PDF. Abre la app con internet una vez para descargar el generador.'); return; }
    const nombre = nombreArchivoSEV(ultimo.info); const titulo = 'Informe SEV';
    if (esNativo()) {
      try {
        if (modo === 'compartir') { await compartirArchivo(blob, nombre, titulo); msg('Listo.'); return; }
        await guardarArchivo(blob, nombre); msg(`PDF guardado en Mis archivos › Documentos › Calculadoras RIC (${nombre}).`);
      } catch (err) { console.error(err); try { await compartirArchivo(blob, nombre, titulo); msg('Elige dónde guardar o enviar el PDF.'); } catch { msg('No se pudo guardar el PDF.'); } }
      return;
    }
    const file = new File([blob], nombre, { type: 'application/pdf' });
    if (modo === 'compartir' && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: titulo }); msg('Listo.'); return; } catch (err) { if (err.name === 'AbortError') { msg(''); return; } }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    msg(`PDF descargado: ${nombre}`);
  }

  render();
}
