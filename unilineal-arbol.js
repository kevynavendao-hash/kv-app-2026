// Diagrama unilineal generado desde el Árbol de tableros: empalme, tablero general, subtableros y circuitos, con
// los datos que ya calcula tableros.js (sección, largo, caída, cortocircuito en barra) y la protección y el
// diferencial que se indiquen en cada tramo. Simbología del anexo 18.3 del RIC N°18 (los mismos símbolos de
// unilineal.js). Se redibuja solo cada vez que se edita el árbol.
import { esc, n1, mm, automatico, diferencial, medidor, tierraP, tierraS, marcas, punto, txt } from './unilineal.js';
import { hijos } from './tableros.js';

const COL = 78; // ancho de cada circuito
const PAD = 18; // margen interior del tablero
const H_TAB = 150; // alto del recuadro del tablero
const H_BAJADA = 84; // del borde inferior del tablero al subtablero de abajo
const H_ROT = 54; // rótulos bajo los circuitos

// «curva C» en automáticos modulares; en caja moldeada va el tipo o el modelo, sin «curva»
const curvaTxt = (c) => (!c || /^[BCDKZ]$/.test(c) ? `curva ${c || 'C'}` : c);
const fasesTxt = (n) => (n.fases === 'tri' ? 3 : 1);
const nCond = (n) => (n.fases === 'tri' ? 5 : 3); // fases + N + T

// Ancho que ocupa un tablero con todo lo que cuelga de él
function ancho(nodos, n) {
  const hs = hijos(nodos, n.id);
  if (n.tipo === 'circuito') return COL;
  const w = hs.reduce((a, h) => a + (h.tipo === 'tablero' ? ancho(nodos, h) + 12 : COL), 0);
  return Math.max(170, w + 2 * PAD);
}

function nombreTablero(n, prof) {
  if (prof === 0) return 'T.G.';
  const nom = String(n.nombre || '');
  // «T.D.A.1» o «T.D.F.» completos; si no, la sigla corta («TDA 2» → «TDA»)
  const m = nom.match(/\bT(?:\.[A-Z0-9]{1,3})+\.?/) || nom.match(/\b(T\.?[A-Z]{1,3}\.?\d*)/);
  return m ? m[0] : `S.T.${prof}`;
}

export function unilinealArbol(d, r, opciones = {}) {
  const tinta = opciones.tinta || 'currentColor';
  const fondo = opciones.fondo || null;
  const nodos = d.nodos || [];
  const raices = hijos(nodos, null);
  const M = 14;
  const yDist = 24; const yLim = 44; const yEmp = 60; const yNodo = 200; const yTab0 = 260;
  const L = [];
  let W = M;
  let H = 0;
  const xs = [];
  const f = d.fuente || {};
  const tri = f.tri !== false;

  // Dibuja un tablero con su caja, protección general, barra y salidas. x: borde izquierdo, y: borde superior.
  function tablero(n, x, y, prof) {
    const w = ancho(nodos, n);
    const xr = x + w;
    const res = r.res[n.id] || {};
    const xIn = x + PAD + 28; // entrada del alimentador
    L.push(`<rect x="${x}" y="${y}" width="${w}" height="${H_TAB}" fill="none" stroke-dasharray="12 3 2 3"/>`);
    L.push(txt(x + 5, y + 11, nombreTablero(n, prof), 'font-size="8.5" font-weight="700"'));
    L.push(txt(x + 5, y + 21, String(n.nombre || '').slice(0, 30), 'font-size="7"'));
    if (res.Ik != null) L.push(txt(xr - 5, y + 11, `Icc barra ${n1(res.Ik, 2)} kA · ip ${n1(res.ip, 2)} kA`, 'font-size="7" text-anchor="end"'));
    L.push(txt(xr - 5, y + 21, `${n1(res.P ?? 0, 2)} kW · ${n1(res.I ?? 0, 1)} A · ΔV ${n1(res.total ?? 0, 2)} %`, 'font-size="7" text-anchor="end"'));
    // Protección general del tablero (la de su alimentador, si se indicó, o una genérica)
    const yG = y + 30;
    L.push(`<line x1="${xIn}" y1="${y}" x2="${xIn}" y2="${yG}"/>`);
    L.push(automatico(xIn, yG));
    const polos = n.fases === 'tri' ? 4 : 2;
    L.push(txt(xIn + 14, yG + 10, n.In ? `${polos}×${n.In} A ${curvaTxt(n.curva)}` : `${polos}×… A general`, 'font-size="8" font-weight="700"'));
    L.push(txt(xIn + 14, yG + 20, n.icu ? `${n1(n.icu, 1)} kA` : 'Icu … kA', 'font-size="7"'));
    const yB = y + 74;
    L.push(`<line x1="${xIn}" y1="${yG + 26}" x2="${xIn}" y2="${yB}"/>`);
    // Barras: T.P. a la izquierda y N a la derecha
    L.push(`<line x1="${x + 6}" y1="${yB - 14}" x2="${x + 20}" y2="${yB - 14}" stroke-width="3"/>`);
    L.push(txt(x + 13, yB - 18, 'T.P.', 'font-size="6.5" text-anchor="middle"'));
    const hs = hijos(nodos, n.id);
    let cx = x + PAD;
    const salidas = hs.map((h) => {
      const wH = h.tipo === 'tablero' ? ancho(nodos, h) : COL;
      const xc = h.tipo === 'tablero' ? cx + 28 + PAD : cx + COL / 2;
      const s = { h, x0: cx, xc, w: wH };
      cx += wH + (h.tipo === 'tablero' ? 12 : 0);
      return s;
    });
    const xb1 = Math.min(xIn, ...salidas.map((s) => s.xc)) - 6;
    const xb2 = Math.max(xIn, ...salidas.map((s) => s.xc)) + 6;
    L.push(`<line x1="${xb1}" y1="${yB}" x2="${xb2}" y2="${yB}" stroke-width="3.5"/>`);
    L.push(punto(xIn, yB));
    const yFin = y + H_TAB;
    for (const s of salidas) {
      const h = s.h; const rh = r.res[h.id] || {};
      L.push(punto(s.xc, yB));
      let yy = yB + 8;
      L.push(`<line x1="${s.xc}" y1="${yB}" x2="${s.xc}" y2="${yy}"/>`);
      if (h.dif) {
        L.push(diferencial(s.xc, yy));
        L.push(txt(s.xc - 10, yy + 9, `${h.dif} mA`, 'font-size="6.5" text-anchor="end"'));
        yy += 22;
        L.push(`<line x1="${s.xc}" y1="${yy}" x2="${s.xc}" y2="${yy + 4}"/>`);
        yy += 4;
      }
      if (h.tipo === 'circuito') {
        L.push(automatico(s.xc, yy));
        L.push(txt(s.xc + 13, yy + 10, `${fasesTxt(h)}×${h.In ?? '…'} A`, 'font-size="7.5" font-weight="700"'));
        L.push(txt(s.xc + 13, yy + 19, curvaTxt(h.curva), 'font-size="7"'));
        if (h.banco) {
          // Banco de condensadores (RIC N°07, cap. 6): condensador en vez del número de circuito
          const b = h.banco; const yc = yFin + 24;
          L.push(`<line x1="${s.xc}" y1="${yy + 26}" x2="${s.xc}" y2="${yc}"/>`);
          L.push(marcas(s.xc, yFin + 4, 3));
          L.push(`<line x1="${s.xc - 11}" y1="${yc}" x2="${s.xc + 11}" y2="${yc}" stroke-width="2.2"/>`);
          L.push(`<line x1="${s.xc - 11}" y1="${yc + 7}" x2="${s.xc + 11}" y2="${yc + 7}" stroke-width="2.2"/>`);
          L.push(`<line x1="${s.xc}" y1="${yc + 7}" x2="${s.xc}" y2="${yc + 14}"/>`);
          if (b.pasos) L.push(txt(s.xc + 14, yc + 6, `${b.pasos.length} esc.`, 'font-size="6.5"'));
          L.push(txt(s.xc, yFin + 52, 'Banco condensad.', 'font-size="7.5" font-weight="700" text-anchor="middle"'));
          L.push(txt(s.xc, yFin + 62, `${n1(b.kvar, 1)} kvar${b.pasos ? ' automático' : ' fijo'}`, 'font-size="7" text-anchor="middle"'));
          L.push(txt(s.xc, yFin + 71, h.S > 0 ? `3×${mm(h.S)} + T` : 'sección por definir', 'font-size="7" text-anchor="middle"'));
          H = Math.max(H, yFin + H_ROT + 26);
          continue;
        }
        L.push(`<line x1="${s.xc}" y1="${yy + 26}" x2="${s.xc}" y2="${yFin + 18}"/>`);
        L.push(marcas(s.xc, yFin + 4, nCond(h)));
        L.push(`<circle cx="${s.xc}" cy="${yFin + 29}" r="11" fill="none"/>`);
        L.push(txt(s.xc, yFin + 33, String(hs.filter((z) => z.tipo === 'circuito' && !z.banco).indexOf(h) + 1), 'font-size="9.5" font-weight="700" text-anchor="middle"'));
        L.push(txt(s.xc, yFin + 52, String(h.nombre || 'Circuito').slice(0, 14), 'font-size="7.5" font-weight="700" text-anchor="middle"'));
        L.push(txt(s.xc, yFin + 62, h.S > 0 ? `${nCond(h)}×${mm(h.S)}${h.L > 0 ? ` · ${n1(h.L, 0)} m` : ''}` : 'sección por definir', 'font-size="7" text-anchor="middle"'));
        L.push(txt(s.xc, yFin + 71, `${n1(h.kW ?? 0, 2)} kW${rh.total != null ? ` · ΔV ${n1(rh.total, 2)} %` : ''}`, 'font-size="7" text-anchor="middle"'));
        H = Math.max(H, yFin + H_ROT + 26);
      } else {
        // Salida a subtablero: protección del alimentador y bajada al tablero de abajo
        L.push(automatico(s.xc, yy));
        L.push(txt(s.xc + 13, yy + 10, `${h.fases === 'tri' ? 4 : 2}×${h.In ?? '…'} A`, 'font-size="7.5" font-weight="700"'));
        const ySub = yFin + H_BAJADA;
        L.push(`<line x1="${s.xc}" y1="${yy + 26}" x2="${s.xc}" y2="${ySub}"/>`);
        L.push(marcas(s.xc, yFin + 12, nCond(h)));
        L.push(txt(s.xc + 10, yFin + 18, `Alimentador ${nCond(h) - 1}×${mm(h.S)} + T`, 'font-size="7.5" font-weight="700"'));
        L.push(txt(s.xc + 10, yFin + 28, `${h.material === 'al' ? 'Al' : 'Cu'} · ${n1(h.L, 0)} m · ΔV tramo ${n1(rh.caida ?? 0, 2)} %`, 'font-size="7"'));
        tablero(h, s.x0, ySub, prof + 1);
      }
    }
    xs.push(xr);
    H = Math.max(H, yFin + 20);
  }

  // Distribuidora, empalme y puesta a tierra
  let x = M;
  const x0Main = M + PAD + 28;
  L.push(txt(M, yDist - 6, 'EMPRESA DISTRIBUIDORA', 'font-size="9" font-weight="700"'));
  L.push(txt(M, yLim + 11, 'CLIENTE', 'font-size="7.5"'));
  L.push(`<line x1="${x0Main}" y1="${yDist}" x2="${x0Main}" y2="${yEmp}"/>`);
  L.push(`<rect x="${x0Main - 30}" y="${yEmp}" width="60" height="122" fill="none"/>`);
  L.push(txt(x0Main, yEmp + 12, 'EMPALME', 'font-size="8.5" font-weight="700" text-anchor="middle"'));
  L.push(`<line x1="${x0Main - 30}" y1="${yEmp + 17}" x2="${x0Main + 30}" y2="${yEmp + 17}"/>`);
  L.push(medidor(x0Main, yEmp + 24));
  L.push(`<line x1="${x0Main}" y1="${yEmp + 54}" x2="${x0Main}" y2="${yEmp + 76}"/>`);
  L.push(automatico(x0Main, yEmp + 76));
  L.push(`<line x1="${x0Main}" y1="${yEmp + 102}" x2="${x0Main}" y2="${yTab0}"/>`);
  const ax = x0Main + 40;
  L.push(txt(ax, yEmp + 30, `Empalme ${tri ? `trifásico ${f.U || 380} V` : `monofásico ${f.U || 220} V`}`, 'font-size="8.5" font-weight="700"'));
  L.push(txt(ax, yEmp + 43, f.modo === 'trafo' ? `Transformador ${f.S} kVA · Ucc ${f.ucc} %` : `Icc del empalme ${n1(f.Ik ?? 0, 1)} kA`, 'font-size="8"'));
  const demTot = raices.reduce((a, n) => a + (r.res[n.id]?.P ?? 0), 0);
  L.push(txt(ax, yEmp + 56, `Demanda ${n1(demTot, 2)} kW`, 'font-size="8"'));
  L.push(punto(x0Main, yNodo));
  const xg2 = x0Main - 30; const xg1 = x0Main - 52;
  if (xg1 > 4) {
    L.push(`<polyline points="${x0Main},${yNodo} ${xg2},${yNodo} ${xg2},${yNodo + 14}" fill="none"/>`);
    L.push(`<polyline points="${xg2},${yNodo + 7} ${xg1},${yNodo + 7} ${xg1},${yNodo + 14}" fill="none"/>`);
    L.push(tierraP(xg1, yNodo + 14)); L.push(tierraS(xg2, yNodo + 14));
  }
  if (raices[0]) {
    const g = raices[0]; const rg = r.res[g.id] || {};
    L.push(marcas(x0Main, yNodo + 26, nCond(g)));
    L.push(txt(x0Main + 12, yNodo + 26, `Alimentador ${nCond(g) - 1}×${mm(g.S)} + T ${g.material === 'al' ? 'Al' : 'Cu'}`, 'font-size="8" font-weight="700"'));
    L.push(txt(x0Main + 12, yNodo + 37, `${n1(g.L, 0)} m · ΔV ${n1(rg.caida ?? 0, 2)} %`, 'font-size="7.5"'));
  }
  for (const raiz of raices) { tablero(raiz, x, yTab0, 0); x += ancho(nodos, raiz) + 20; }
  W = Math.max(600, ...xs.map((v) => v + M));
  L.push(`<line x1="${M}" y1="${yDist}" x2="${W - M}" y2="${yDist}" stroke-width="3.5"/>`);
  L.push(`<line x1="${M}" y1="${yLim}" x2="${W - M}" y2="${yLim}" stroke-dasharray="14 7"/>`);
  L.push(txt(W - M, yLim - 4, 'LÍMITE PROPIEDAD', 'font-size="7.5" text-anchor="end"'));
  H += 34;
  L.push(txt(M, H - 19, `DIAGRAMA REFERENCIAL generado por Calculadoras RIC desde ${opciones.origen || 'el Árbol de tableros'}: el instalador debe comprobarlo.`, 'font-size="7.5" font-weight="700"'));
  L.push(txt(M, H - 8, 'Completar marcas, tipo de diferencial, poder de corte y valores medidos (RIC N°18, 6.3.15).', 'font-size="7" opacity=".75"'));
  W = Math.ceil(W); H = Math.ceil(H);
  const k = opciones.escala ?? 1.25;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="unifilar" viewBox="0 0 ${W} ${H}" width="${Math.round(W * k)}" height="${Math.round(H * k)}" role="img" aria-label="Diagrama unilineal del árbol de tableros"
    font-family="Arial, Helvetica, sans-serif" style="color:${tinta}">
    ${fondo ? `<rect width="${W}" height="${H}" fill="${fondo}"/>` : ''}
    <g stroke="currentColor" stroke-width="1.2" fill="currentColor" stroke-linecap="round">${L.join('\n')}</g></svg>`;
}

export { esc };
