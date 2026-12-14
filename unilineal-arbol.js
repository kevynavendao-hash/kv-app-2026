// Diagrama unilineal generado desde el Árbol de tableros: empalme, tablero general, subtableros y circuitos, con
// los datos que ya calcula tableros.js (sección, largo, caída, cortocircuito en barra) y la protección y el
// diferencial que se indiquen en cada tramo. Simbología del anexo 18.3 del RIC N°18 (los mismos símbolos de
// unilineal.js). Se redibuja solo cada vez que se edita el árbol.
import { esc, n1, mm, automatico, diferencial, medidor, tierraP, tierraS, marcas, punto, txt } from './unilineal.js';
import { hijos } from './tableros.js';
import { PROTECCIONES } from './data.js';

const COL = 78; // ancho de cada circuito
const PAD = 18; // margen interior del tablero
const H_TAB = 172; // alto del recuadro del tablero (luces piloto arriba, diferencial general opcional)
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
  // Lo que calculó el árbol o la memoria para el dibujo (diferenciales agrupados, luces piloto, instrumentos)
  const nodos = (d.nodos || []).map((n) => (r.res?.[n.id]?.uni ? { ...n, ...r.res[n.id].uni } : n));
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
  // Protección sin corriente escrita: la que corresponde a la corriente del tramo, marcada como sugerida
  const sug = (id) => { const I = r.res[id]?.I; return I > 0 ? PROTECCIONES.find((x) => x >= Math.max(10, I) - 1e-9) ?? null : null; };
  const InTxt = (h) => (Number(h.In) > 0 ? `${h.In}` : sug(h.id) ? `${sug(h.id)}` : '…');
  const sugTxt = (h) => (Number(h.In) > 0 || !sug(h.id) ? '' : ' (sug.)');
  function tablero(n, x, y, prof) {
    const w = ancho(nodos, n);
    const xr = x + w;
    const res = r.res[n.id] || {};
    const xIn = x + PAD + 28; // entrada del alimentador
    // Termomagnética propia antes de algún diferencial (RIC N°02, 6.2.6): el tablero se alarga para dibujarla
    const ext = hijos(nodos, n.id).some((h) => h.tipo === 'circuito' && h.dif && Number(h.difTM) > 0) ? 32 : 0;
    const hTab = H_TAB + ext;
    L.push(`<rect x="${x}" y="${y}" width="${w}" height="${hTab}" fill="none" stroke-dasharray="12 3 2 3"/>`);
    L.push(txt(x + 5, y + 11, nombreTablero(n, prof), 'font-size="8.5" font-weight="700"'));
    L.push(txt(x + 5, y + 21, String(n.nombre || '').slice(0, 30), 'font-size="7"'));
    if (res.Ik != null) L.push(txt(xr - 5, y + 11, `Icc barra ${n1(res.Ik, 2)} kA · ip ${n1(res.ip, 2)} kA`, 'font-size="7" text-anchor="end"'));
    L.push(txt(xr - 5, y + 21, `${n1(res.P ?? 0, 2)} kW · ${n1(res.I ?? 0, 1)} A · ΔV ${n1(res.total ?? 0, 2)} %`, 'font-size="7" text-anchor="end"'));
    // Luces piloto en cada fase desde la entrada del alimentador, con su protección de 10 A como máximo
    // (RIC N°02, 6.2.14 y 6.2.15); con 100 A o más, instrumentos de tensión y corriente por fase (6.2.13).
    const hsAll = hijos(nodos, n.id);
    const nCircT = hsAll.filter((z) => z.tipo === 'circuito' && !z.banco).reduce((a, z) => a + (Number(z.cant) > 1 ? Number(z.cant) : 1), 0);
    const pilotos = n.pilotos ?? (nCircT > 3 || hsAll.some((z) => z.tipo === 'tablero'));
    const yP = y + 32;
    if (pilotos) {
      L.push(punto(xIn, yP));
      L.push(`<line x1="${xIn}" y1="${yP}" x2="${xIn + 22}" y2="${yP}"/>`);
      L.push(`<rect x="${xIn + 22}" y="${yP - 3}" width="11" height="6" fill="none"/><line x1="${xIn + 22}" y1="${yP}" x2="${xIn + 33}" y2="${yP}"/>`);
      L.push(`<line x1="${xIn + 33}" y1="${yP}" x2="${xIn + 41}" y2="${yP}"/>`);
      L.push(`<circle cx="${xIn + 46}" cy="${yP}" r="5" fill="none"/><line x1="${xIn + 42.5}" y1="${yP - 3.5}" x2="${xIn + 49.5}" y2="${yP + 3.5}"/><line x1="${xIn + 42.5}" y1="${yP + 3.5}" x2="${xIn + 49.5}" y2="${yP - 3.5}"/>`);
      L.push(txt(xIn + 54, yP + 2.5, `${n.fases === 'tri' ? '3 pilotos' : 'Piloto'} ≤10 A${n.instrumentos || (Number(n.In) >= 100) ? ' · V y A' : ''}`, 'font-size="6.5"'));
    }
    // Protección general del tablero (la de su alimentador, si se indicó, o una genérica), de corte omnipolar
    const yG = y + 46;
    L.push(`<line x1="${xIn}" y1="${y}" x2="${xIn}" y2="${yG}"/>`);
    L.push(automatico(xIn, yG));
    const polos = n.fases === 'tri' ? 4 : 2;
    L.push(txt(xIn + 14, yG + 10, n.In ? `${polos}×${n.In} A ${curvaTxt(n.curva)}` : `${polos}×${InTxt(n)} A general${sugTxt(n)}`, 'font-size="8" font-weight="700"'));
    L.push(txt(xIn + 14, yG + 20, n.icu ? `${n1(n.icu, 1)} kA · omnipolar` : res.icu ? `Icu ≥ ${n1(res.icu, 1)} kA · omnipolar` : 'Icu … kA · omnipolar', 'font-size="7"'));
    const yB = y + 96;
    // Diferencial general de 300 mA en tableros de distribución de los edificios del 6.6.4
    if (n.difGeneral) {
      L.push(`<line x1="${xIn}" y1="${yG + 26}" x2="${xIn}" y2="${yG + 27}"/>`);
      L.push(diferencial(xIn, yG + 27));
      L.push(txt(xIn + 12, yG + 41, `${n.difGeneral} mA general (6.6.4)`, 'font-size="6.5"'));
      L.push(`<line x1="${xIn}" y1="${yG + 49}" x2="${xIn}" y2="${yB}"/>`);
    } else L.push(`<line x1="${xIn}" y1="${yG + 26}" x2="${xIn}" y2="${yB}"/>`);
    // Barras: T.P. a la izquierda y N a la derecha
    L.push(`<line x1="${x + 6}" y1="${yB - 14}" x2="${x + 20}" y2="${yB - 14}" stroke-width="3"/>`);
    L.push(txt(x + 13, yB - 18, 'T.P.', 'font-size="6.5" text-anchor="middle"'));
    const hs = hsAll;
    let cx = x + PAD;
    const salidas = hs.map((h) => {
      const wH = h.tipo === 'tablero' ? ancho(nodos, h) : COL;
      const xc = h.tipo === 'tablero' ? cx + 28 + PAD : cx + COL / 2;
      const s = { h, x0: cx, xc, w: wH };
      cx += wH + (h.tipo === 'tablero' ? 12 : 0);
      return s;
    });
    // Diferenciales compartidos: circuitos seguidos con el mismo grupo (difG) cuelgan de un solo diferencial
    // por una barra o peine (RIC N°02, 6.2.4.2)
    const grupos = [];
    for (const s of salidas) {
      const h = s.h;
      if (h.tipo !== 'circuito' || !h.dif) continue;
      const ult = grupos[grupos.length - 1];
      if (ult && h.difG && ult.key === h.difG && ult.fin === salidas.indexOf(s) - 1) { ult.ss.push(s); ult.fin += 1; continue; }
      grupos.push({ key: h.difG || null, ss: [s], fin: salidas.indexOf(s) });
    }
    const grupoDe = new Map(grupos.flatMap((g) => g.ss.map((s) => [s, g])));
    const xb1 = Math.min(xIn, ...salidas.map((s) => s.xc)) - 6;
    const xb2 = Math.max(xIn, ...salidas.map((s) => s.xc)) + 6;
    L.push(`<line x1="${xb1}" y1="${yB}" x2="${xb2}" y2="${yB}" stroke-width="3.5"/>`);
    L.push(punto(xIn, yB));
    const yFin = y + hTab;
    const ySubB = yB + 34 + ext; // barra o peine bajo un diferencial
    const yAut = yB + 38 + ext; // automáticos de los circuitos
    for (const g of grupos) {
      const h0 = g.ss[0].h;
      const xd = (g.ss[0].xc + g.ss[g.ss.length - 1].xc) / 2;
      g.xd = xd;
      L.push(punto(xd, yB));
      const pDif = h0.difPolos || (g.ss.some((s) => s.h.fases === 'tri') ? 4 : 2);
      if (Number(h0.difTM) > 0) {
        // Termomagnética propia antes del diferencial (6.2.6)
        L.push(`<line x1="${xd}" y1="${yB}" x2="${xd}" y2="${yB + 4}"/>`);
        L.push(automatico(xd, yB + 4));
        L.push(txt(xd - 10, yB + 15, `${pDif}×${h0.difTM} A`, 'font-size="6.5" font-weight="700" text-anchor="end"'));
        L.push(`<line x1="${xd}" y1="${yB + 30}" x2="${xd}" y2="${yB + 8 + ext}"/>`);
      } else L.push(`<line x1="${xd}" y1="${yB}" x2="${xd}" y2="${yB + 8 + ext}"/>`);
      const yD = yB + ext;
      L.push(diferencial(xd, yD + 8));
      const mal = h0.difOk === false;
      const col = mal ? ' fill="#c62828"' : '';
      L.push(txt(xd - 10, yD + 15, `${pDif}×${h0.difIn ?? '…'} A`, `font-size="6.5" font-weight="700" text-anchor="end"${col}`));
      L.push(txt(xd - 10, yD + 23, `${h0.dif} mA${h0.difTipo ? ` tipo ${h0.difTipo}` : ''}${mal ? ' ✗6.2.6' : ''}`, `font-size="6.5" text-anchor="end"${col}`));
      L.push(`<line x1="${xd}" y1="${yD + 30}" x2="${xd}" y2="${ySubB}"/>`);
      if (g.ss.length > 1) {
        L.push(`<line x1="${g.ss[0].xc}" y1="${ySubB}" x2="${g.ss[g.ss.length - 1].xc}" y2="${ySubB}" stroke-width="2"/>`);
        L.push(txt(g.ss[g.ss.length - 1].xc + 4, ySubB - 2, 'peine', 'font-size="6" opacity=".8"'));
      }
    }
    for (const s of salidas) {
      const h = s.h; const rh = r.res[h.id] || {};
      const g = grupoDe.get(s);
      let yy;
      if (g) {
        L.push(punto(s.xc, ySubB));
        L.push(`<line x1="${s.xc}" y1="${ySubB}" x2="${s.xc}" y2="${yAut}"/>`);
        yy = yAut;
      } else if (h.tipo === 'circuito') {
        L.push(punto(s.xc, yB));
        L.push(`<line x1="${s.xc}" y1="${yB}" x2="${s.xc}" y2="${yAut}"/>`);
        yy = yAut;
      } else {
        L.push(punto(s.xc, yB));
        yy = yB + 8;
        L.push(`<line x1="${s.xc}" y1="${yB}" x2="${s.xc}" y2="${yy}"/>`);
        if (h.dif) {
          L.push(diferencial(s.xc, yy));
          L.push(txt(s.xc - 10, yy + 9, `${h.difIn ? `${h.difIn} A · ` : ''}${h.dif} mA${h.difTipo ? ` ${h.difTipo}` : ''}`, 'font-size="6.5" text-anchor="end"'));
          yy += 22;
          L.push(`<line x1="${s.xc}" y1="${yy}" x2="${s.xc}" y2="${yy + 4}"/>`);
          yy += 4;
        }
      }
      if (h.tipo === 'circuito') {
        L.push(automatico(s.xc, yy));
        L.push(txt(s.xc + 13, yy + 10, `${fasesTxt(h)}×${InTxt(h)} A${sugTxt(h)}`, 'font-size="7.5" font-weight="700"'));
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
        L.push(txt(s.xc + 13, yy + 10, `${h.fases === 'tri' ? 4 : 2}×${InTxt(h)} A${sugTxt(h)}`, 'font-size="7.5" font-weight="700"'));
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
