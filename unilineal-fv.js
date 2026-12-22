// Diagrama unilineal de referencia (SVG) para "Nueva instalación fotovoltaica".
// On-grid: sigue los diagramas tipo de la RGR N°02/2024 (anexos 1 y 2) y de la RGR N°01/2024 (anexo 2.1):
//   empalme con medidor bidireccional, T.D.A. con general, neutralización TN-S (RIC N°05 6.4.3), interruptor de
//   desconexión con la red y diferencial del circuito FV, tablero FV si el inversor está a más de 30 m, inversor,
//   caja de conexión CC (seccionador, DPS tipo 2 y fusibles gPV) y strings.
// Off-grid: sigue el anexo 7 (ejemplificación A, arquitectura T2I) de la ITG RIC N°9.1/2021: strings, caja CC,
//   controlador de carga, barra CC con banco de baterías y su protección, inversor aislado y tablero CA con
//   general y diferencial a no más de 2 m del inversor (puntos 14.10 a 14.16), sin empalme.
// Usa la simbología del anexo 18.3 del RIC N°18 (la de unilineal.js) más los símbolos FV de los anexos de la RGR.
import { esc, n1, mm, automatico, diferencial, medidor, tierraP, tierraS, marcas, punto, txt } from './unilineal.js';

// ---------- Símbolos fotovoltaicos ----------
// Inversor: cuadro con diagonal, "~" (CA) y "=" (CC) en esquinas opuestas, como en la RGR. On-grid: la CA queda
// arriba (hacia la red); off-grid (ccArriba): la CC arriba (baterías) y la CA abajo (consumos).
export const inversor = (x, y, s = 44, ccArriba = false) => {
  const onda = (ox, oy) => `<path d="M${ox} ${oy} q4 -6 8 0 t8 0" fill="none"/>`;
  const igual = (ox, oy) => `<line x1="${ox}" y1="${oy}" x2="${ox + 14}" y2="${oy}"/><line x1="${ox}" y1="${oy + 5}" x2="${ox + 14}" y2="${oy + 5}"/>`;
  return `<g><rect x="${x - s / 2}" y="${y}" width="${s}" height="${s}" fill="none"/>
  <line x1="${x - s / 2}" y1="${y + s}" x2="${x + s / 2}" y2="${y}"/>
  ${ccArriba ? `${igual(x - s / 2 + 4, y + 8)}${onda(x + 2, y + s - 9)}` : `${onda(x - s / 2 + 5, y + 12)}${igual(x + 3, y + s - 14)}`}</g>`;
};
// Controlador de carga (CC/CC): cuadro con diagonal y "=" en ambos lados
export const controlador = (x, y, s = 40) => `<g><rect x="${x - s / 2}" y="${y}" width="${s}" height="${s}" fill="none"/>
  <line x1="${x - s / 2}" y1="${y + s}" x2="${x + s / 2}" y2="${y}"/>
  <line x1="${x - s / 2 + 4}" y1="${y + 8}" x2="${x - 2}" y2="${y + 8}"/><line x1="${x - s / 2 + 4}" y1="${y + 13}" x2="${x - 2}" y2="${y + 13}"/>
  <line x1="${x + 3}" y1="${y + s - 13}" x2="${x + s / 2 - 4}" y2="${y + s - 13}"/><line x1="${x + 3}" y1="${y + s - 8}" x2="${x + s / 2 - 4}" y2="${y + s - 8}"/></g>`;
// Módulo fotovoltaico: rectángulo con el triángulo de la RGR
export const modulo = (x, y, w = 30, h = 18) => `<g><rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" fill="none"/>
  <polyline points="${x + w / 2 - 3},${y + 3} ${x + w / 2 - 11},${y + h / 2} ${x + w / 2 - 3},${y + h - 3}" fill="none"/></g>`;
// Batería: placas larga y corta alternadas
export const bateria = (x, y) => `<g><line x1="${x - 12}" y1="${y}" x2="${x + 12}" y2="${y}"/><line x1="${x - 6}" y1="${y + 5}" x2="${x + 6}" y2="${y + 5}" stroke-width="2.4"/>
  <line x1="${x - 12}" y1="${y + 10}" x2="${x + 12}" y2="${y + 10}"/><line x1="${x - 6}" y1="${y + 15}" x2="${x + 6}" y2="${y + 15}" stroke-width="2.4"/>
  <text x="${x + 15}" y="${y + 5}" font-size="7" stroke="none">+</text><text x="${x + 15}" y="${y + 17}" font-size="8" stroke="none">−</text></g>`;
// Fusible: rectángulo atravesado por la línea (ocupa 20 de alto)
export const fusible = (x, y) => `<g><line x1="${x}" y1="${y}" x2="${x}" y2="${y + 20}"/><rect x="${x - 4}" y="${y + 3}" width="8" height="14" fill="none"/></g>`;
// Seccionador bajo carga (interruptor-seccionador): cuchilla abierta con la marca del seccionador (ocupa 26 de alto)
export const seccionador = (x, y) => `<g><line x1="${x}" y1="${y}" x2="${x}" y2="${y + 6}"/><line x1="${x - 4}" y1="${y + 6}" x2="${x + 4}" y2="${y + 6}"/>
  <line x1="${x}" y1="${y + 20}" x2="${x - 9}" y2="${y + 7}"/><circle cx="${x}" cy="${y + 20}" r="1.8" fill="none"/><line x1="${x}" y1="${y + 22}" x2="${x}" y2="${y + 26}"/></g>`;
// Descargador de sobretensión (DPS): rectángulo con flecha hacia tierra
export const dps = (x, y) => `<g><rect x="${x - 6}" y="${y}" width="12" height="18" fill="none"/>
  <polyline points="${x - 2},${y + 4} ${x + 2},${y + 9} ${x - 2},${y + 9} ${x + 2},${y + 14}" fill="none"/>
  <line x1="${x}" y1="${y + 18}" x2="${x}" y2="${y + 26}"/></g>`;
// Flechas de medidor bidireccional (consumo e inyección)
const flechas = (x, y) => `<g><line x1="${x}" y1="${y}" x2="${x}" y2="${y + 20}"/><polyline points="${x - 3},${y + 16} ${x},${y + 20} ${x + 3},${y + 16}" fill="none"/>
  <line x1="${x + 6}" y1="${y}" x2="${x + 6}" y2="${y + 20}"/><polyline points="${x + 3},${y + 4} ${x + 6},${y} ${x + 9},${y + 4}" fill="none"/></g>`;
const caja = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke-dasharray="12 3 2 3"/>`;
const T = (x, y, s, size = 8, extra = '') => txt(x, y, s, `font-size="${size}"${extra ? ` ${extra}` : ''}`);
const B = (x, y, s, size = 8.5) => T(x, y, s, size, 'font-weight="700"');

const MAX_STRINGS = 8;

// Posición de las columnas de strings, centradas en la línea principal
const xsStrings = (cfg, xBus, xMin) => {
  const n = Math.min(cfg.strings, MAX_STRINGS); const COL = 58;
  const x0 = Math.max(xMin, xBus - ((n - 1) * COL) / 2);
  return Array.from({ length: n }, (_, i) => x0 + i * COL);
};

// Strings: columnas de módulos que cuelgan de la barra que los junta, en yColl (con arriba, quedan sobre ella). Con
// fusibles, el de cada string va entre la barra y sus módulos, dentro de la caja CC.
function dibujarStrings(L, { xs, yColl, cfg, panel, xBus, arriba = false, fusibles = false }) {
  const n = xs.length;
  const xa = Math.min(xs[0], xBus); const xb = Math.max(xs[n - 1], xBus);
  L.push(`<line x1="${xa}" y1="${yColl}" x2="${xb}" y2="${yColl}" stroke-width="2"/>`);
  const sep = fusibles ? 52 : 14;
  const yM = arriba ? yColl - sep - 64 : yColl + sep;
  const yTxt = arriba ? yM - 18 : yM + 76;
  const borde = arriba ? yM + 64 : yM; // donde la línea llega a los módulos
  xs.forEach((x, i) => {
    L.push(punto(x, yColl));
    if (fusibles) {
      const yF = arriba ? yColl - 26 : yColl + 6;
      L.push(fusible(x, yF));
      L.push(`<line x1="${x}" y1="${yColl}" x2="${x}" y2="${arriba ? yF + 20 : yF}"/><line x1="${x}" y1="${arriba ? yF : yF + 20}" x2="${x}" y2="${borde}"/>`);
    } else L.push(`<line x1="${x}" y1="${yColl}" x2="${x}" y2="${borde}"/>`);
    L.push(modulo(x, yM)); L.push(modulo(x, yM + 22));
    L.push(`<line x1="${x}" y1="${yM + 18}" x2="${x}" y2="${yM + 22}"/><line x1="${x}" y1="${yM + 40}" x2="${x}" y2="${yM + 46}" stroke-dasharray="2 2"/>`);
    L.push(modulo(x, yM + 46));
    L.push(T(x, yTxt, `String N°${i + 1}`, 7.5, 'text-anchor="middle" font-weight="700"'));
    L.push(T(x, yTxt + 10, `${cfg.Ns} × ${n1(panel.Wp, 0)} Wp`, 7, 'text-anchor="middle"'));
  });
  if (cfg.strings > n) L.push(T(xs[n - 1] + 34, yM + 30, `+${cfg.strings - n}`, 9, 'font-weight="700"'));
  return { yFin: arriba ? yColl : yM + 86, yM, xMax: xs[n - 1] };
}

// Caja de conexión CC: seccionador bajo carga, DPS tipo 2 y, si los lleva, la barra que junta los strings con el fusible
// de cada uno (los dibuja dibujarStrings en xs). El DPS y los fusibles quedan del lado de los strings, que en la red están
// abajo y en el aislado arriba. y: borde de arriba de la caja o, con arriba, la barra de los strings. Devuelve la y de la
// barra y la de salida de la caja.
// integrado: sin caja, el seccionador y el DPS vienen en el inversor.
function dibujarCajaCC(L, { x, y, prot, cfg, xTxt, titulo, ref, xs, arriba = false, integrado = false }) {
  const fus = prot.requiereFusibles;
  const linea = (a, b) => L.push(`<line x1="${x}" y1="${y + a}" x2="${x}" y2="${y + b}"/>`);
  const ramaDps = (d) => {
    L.push(punto(x, y + d));
    L.push(`<polyline points="${x},${y + d} ${x - 26},${y + d} ${x - 26},${y + d + 4}" fill="none"/>`);
    L.push(dps(x - 26, y + d + 4));
    L.push(tierraP(x - 26, y + d + 30));
  };
  const xi = x - 44; const xd = x + 44;
  const xl = Math.min(xi, xs[0] - 16); const xr = Math.max(xd, xs[xs.length - 1] + 16);
  let borde; let yTxt; let yColl; let ySal;
  if (arriba) {
    linea(0, 40); ramaDps(28); L.push(seccionador(x, y + 40)); linea(66, 80);
    borde = [[xl, -36], [xr, -36], [xr, 10], [xd, 10], [xd, 80], [xi, 80], [xi, 10], [xl, 10]];
    yTxt = y + 20; yColl = y; ySal = y + 80;
  } else {
    linea(-2, 16); L.push(seccionador(x, y + 16)); linea(42, fus ? 94 : 88); ramaDps(48);
    borde = fus ? [[xi, 0], [xd, 0], [xd, 84], [xr, 84], [xr, 130], [xl, 130], [xl, 84], [xi, 84]] : [[xi, 0], [xd, 0], [xd, 88], [xi, 88]];
    yTxt = y + 12; ySal = y + (fus ? 130 : 88); yColl = fus ? y + 94 : ySal + 22;
    if (!fus) linea(88, 110);
  }
  L.push(`<polygon points="${borde.map(([a, b]) => `${a},${y + b}`).join(' ')}" fill="none" stroke-dasharray="12 3 2 3"/>`);
  L.push(T(x - 40, arriba ? y + 21 : y + 10, integrado ? 'Inversor' : 'Caja CC', 7.5, 'font-weight="700"'));
  // Textos a la derecha
  const t = [];
  t.push([titulo, true]);
  t.push([`Seccionador bajo carga ${prot.seccionador ?? '…'} A, ≥ ${n1(prot.VocMax, 0)} V CC`]);
  t.push([`DPS tipo 2 CC, Ucpv ≥ ${n1(prot.VocMax, 0)} V (IEC 61643-11)`]);
  if (fus) t.push([`Fusibles gPV ${prot.fusible ?? '…'} A, ${prot.tensionFusible ?? '…'} V CC en + y − de cada string`]);
  else t.push([cfg.Np > 1 ? 'Sin fusibles: 2 strings directo al inversor y su suma ≤ Irev (pto. 9.8)' : 'Sin fusibles: un string por entrada']);
  if (!integrado) t.push(['IP65 (IP54 bajo techo), UV, clase II, mando exterior o contratapa']);
  t.push([ref]);
  t.forEach(([s, b], i) => L.push(b ? B(xTxt, yTxt + i * 12, s, 8) : T(xTxt, yTxt + i * 12, s, 7.5)));
  return { yColl, ySal };
}

function svgFinal(L, W, H, opciones, aria) {
  const tinta = opciones.tinta || 'currentColor';
  const fondo = opciones.fondo || null;
  W = Math.ceil(W); H = Math.ceil(H);
  const k = opciones.escala ?? 1.25;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="unifilar" viewBox="0 0 ${W} ${H}" width="${Math.round(W * k)}" height="${Math.round(H * k)}" role="img" aria-label="${esc(aria)}"
    font-family="Arial, Helvetica, sans-serif" style="color:${tinta}">
    ${fondo ? `<rect width="${W}" height="${H}" fill="${fondo}"/>` : ''}
    <g stroke="currentColor" stroke-width="1.2" fill="currentColor" stroke-linecap="round">${L.join('\n')}</g></svg>`;
}

/**
 * Unilineal de un sistema fotovoltaico conectado a la red, a partir de FV.fvInstalacion(p).
 * p: los mismos parámetros (Iempalme, sistema). opciones: tinta, fondo, escala (como diagramaUnilineal).
 */
export function unilinealFVRed(r, p = {}, opciones = {}) {
  const { ac, cfg, panel, prot } = r;
  const tri = ac.tri;
  const nf = tri ? 4 : 2; // conductores activos de CA (fases y neutro)
  const M = 14;
  const xMain = 120; const xCons = 70; const xPV = 200; const xTxt = xPV + 52;
  const tfv = !!ac.tableroFV;
  const L = [];

  // Distribuidora y límite de propiedad
  const yDist = 24; const yLim = 44; const yEmp = 60; const yNodo = 200;
  let W = 560;
  L.push(B(M, yDist - 6, 'RED DE DISTRIBUCIÓN', 9));
  L.push(`<line x1="${M}" y1="${yDist}" x2="${W - M}" y2="${yDist}" stroke-width="3.5"/>`);
  L.push(`<line x1="${M}" y1="${yLim}" x2="${W - M}" y2="${yLim}" stroke-dasharray="14 7"/>`);
  L.push(T(W - M, yLim - 4, 'LÍMITE PROPIEDAD', 7.5, 'text-anchor="end"'));
  L.push(T(M, yLim + 11, 'CLIENTE', 7.5));

  // Empalme con medidor bidireccional e interruptor
  L.push(`<line x1="${xMain}" y1="${yDist}" x2="${xMain}" y2="${yEmp + 24}"/>`);
  L.push(`<rect x="${xMain - 30}" y="${yEmp}" width="60" height="122" fill="none"/>`);
  L.push(B(xMain, yEmp + 12, 'EMPALME', 8.5).replace('<text ', '<text text-anchor="middle" '));
  L.push(`<line x1="${xMain - 30}" y1="${yEmp + 17}" x2="${xMain + 30}" y2="${yEmp + 17}"/>`);
  L.push(medidor(xMain, yEmp + 24));
  L.push(flechas(xMain + 12, yEmp + 28));
  L.push(`<line x1="${xMain}" y1="${yEmp + 54}" x2="${xMain}" y2="${yEmp + 76}"/>`);
  L.push(automatico(xMain, yEmp + 76));
  L.push(`<line x1="${xMain}" y1="${yEmp + 102}" x2="${xMain}" y2="${yNodo}"/>`);
  const ax = xMain + 42;
  L.push(B(ax, yEmp + 26, `Empalme ${tri ? 'trifásico 380 V' : 'monofásico 220 V'}${p.Iempalme ? `, ${n1(p.Iempalme)} A` : ''}`));
  L.push(T(ax, yEmp + 39, 'Medidor bidireccional (net billing, DS 57/2019):'));
  L.push(T(ax, yEmp + 51, 'indicar "proyectado" si se cambia (RGR N°01, 7.3.2.1 f1)'));
  L.push(T(ax, yEmp + 63, 'Interruptor del empalme: protección para la'));
  L.push(T(ax, yEmp + 75, 'desconexión de la red (RGR N°02, anexo 1)'));
  L.push(T(ax, yEmp + 89, 'Placa "PRECAUCIÓN: ESTA PROPIEDAD CUENTA CON', 7));
  L.push(T(ax, yEmp + 98, 'UN SISTEMA DE GENERACIÓN FOTOVOLTAICA" (pto. 18)', 7));
  if (r.empalmeExcedido) L.push(B(ax, yEmp + 112, `⚠ El inversor (${n1(ac.I, 1)} A) supera el empalme`, 8));

  // Puesta a tierra T.P. y T.S. en el punto de unión
  L.push(punto(xMain, yNodo));
  const xg1 = xMain - 52; const xg2 = xMain - 30;
  L.push(`<polyline points="${xMain},${yNodo} ${xg2},${yNodo} ${xg2},${yNodo + 16}" fill="none"/>`);
  L.push(`<polyline points="${xg2},${yNodo + 8} ${xg1},${yNodo + 8} ${xg1},${yNodo + 16}" fill="none"/>`);
  L.push(tierraP(xg1, yNodo + 16)); L.push(tierraS(xg2, yNodo + 16));
  L.push(T(xg1, yNodo + 33, 'T.P.', 7, 'text-anchor="middle"'));
  L.push(T(xg2, yNodo + 33, 'T.S.', 7, 'text-anchor="middle"'));
  L.push(B(ax, yNodo - 2, 'Puesta a tierra T.P. y T.S. (RIC N°06): valor', 8));
  L.push(T(ax, yNodo + 10, 'medido (Ω), método e instrumento. Esquema TN-S', 7.5));
  L.push(T(ax, yNodo + 21, 'con bajadas T.P. y T.S. separadas', 7.5));
  L.push(T(ax, yNodo + 46, 'Alimentador existente: tipo, sección, largo y ΔV', 8));
  L.push(marcas(xMain, yNodo + 46, nf + 1));

  // T.D.A.
  const yTab = 280; const yGen = 302; const yBarra = 372; const yNeu = yBarra - 22;
  const yAut = 390; const yDif = 432; const yTabFin = tfv ? 428 : 466;
  const tabL = M; const tabR = W - M;
  L.push(`<line x1="${xMain}" y1="${yNodo}" x2="${xMain}" y2="${yGen + 0.4}"/>`);
  L.push(`<rect x="${tabL}" y="${yTab}" width="${tabR - tabL}" height="${yTabFin - yTab}" fill="none" stroke-dasharray="12 3 2 3"/>`);
  L.push(B(tabL + 5, yTab + 11, 'T.D.A.'));
  L.push(T(tabL + 5, yTab + 21, 'Tablero existente o nuevo', 7));
  L.push(T(tabR - 5, yTab + 11, 'Conexión a través de barras (pto. 14)', 7, 'text-anchor="end"'));
  L.push(automatico(xMain, yGen));
  L.push(`<line x1="${xMain}" y1="${yGen + 26}" x2="${xMain}" y2="${yBarra}"/>`);
  L.push(B(xMain + 16, yGen + 10, `General ${nf}×… A`, 8));
  L.push(T(xMain + 16, yGen + 21, '… kA · curva … (existente)', 7.5));
  // Barras T.P. y N con la neutralización TN-S (RIC N°05, 6.4.3)
  const xTP = tabL + 20; const xN = tabR - 22;
  L.push(`<line x1="${xTP - 10}" y1="${yNeu}" x2="${xTP + 10}" y2="${yNeu}" stroke-width="3.5"/>`);
  L.push(T(xTP, yNeu - 6, 'T.P.', 7, 'text-anchor="middle"'));
  L.push(`<line x1="${xN - 10}" y1="${yNeu}" x2="${xN + 10}" y2="${yNeu}" stroke-width="3.5"/>`);
  L.push(T(xN, yNeu - 6, 'N', 7, 'text-anchor="middle"'));
  L.push(`<line x1="${xTP + 10}" y1="${yNeu}" x2="${xMain}" y2="${yNeu}" stroke-width="1.6"/>`);
  L.push(`<line x1="${xMain}" y1="${yNeu}" x2="${xN - 10}" y2="${yNeu}"/>`);
  L.push(punto(xMain, yNeu)); L.push(punto(xTP + 10, yNeu));
  L.push(T(xMain + 16, yNeu - 4, 'Neutralización TN-S: puente N–T.P. (RIC N°05, 6.4.3)', 7, 'font-weight="700"'));
  // Barra de distribución
  L.push(`<line x1="${xCons - 8}" y1="${yBarra}" x2="${xPV + 8}" y2="${yBarra}" stroke-width="3.5"/>`);
  L.push(punto(xMain, yBarra));
  // Circuitos de consumo (referencia)
  L.push(`<g opacity=".6" stroke-dasharray="3 2"><line x1="${xCons}" y1="${yBarra}" x2="${xCons}" y2="${yAut}"/>${automatico(xCons, yAut)}<line x1="${xCons}" y1="${yAut + 26}" x2="${xCons}" y2="${yTabFin + 18}"/></g>`);
  L.push(punto(xCons, yBarra));
  L.push(T(xCons - 4, yTabFin + 30, 'Circuitos de', 7, 'text-anchor="middle" opacity=".75"'));
  L.push(T(xCons - 4, yTabFin + 39, 'consumo', 7, 'text-anchor="middle" opacity=".75"'));

  // Circuito FV en el T.D.A.
  L.push(punto(xPV, yBarra));
  L.push(`<line x1="${xPV}" y1="${yBarra}" x2="${xPV}" y2="${yAut}"/>`);
  L.push(automatico(xPV, yAut));
  L.push(B(xPV + 16, yAut + 10, `${ac.polos}×${ac.In ?? '…'} A · … kA · curva …`, 8));
  L.push(T(xPV + 16, yAut + 21, tfv ? 'Protección del alimentador del T.F.V.' : 'Interruptor de desconexión con la red (pto. 14.12):', 7.5));
  if (!tfv) L.push(T(xPV + 16, yAut + 31, 'manual, indicador On-Off visible', 7.5));
  let y = yAut + 26;
  const difFV = (yd) => {
    L.push(`<line x1="${xPV}" y1="${y}" x2="${xPV}" y2="${yd}"/>`);
    L.push(diferencial(xPV, yd));
    L.push(B(xPV + 16, yd + 10, `${ac.polos}×${ac.InDif ?? '…'} A · ${ac.IDn ?? '…'} mA · tipo ${ac.tipoDif}`, 8));
    L.push(T(xPV + 16, yd + 21, `Diferencial FV (pto. 14.16: ≤ ${ac.IDn} mA para ${r.P <= 5 ? '≤ 5' : r.P <= 10 ? '≤ 10' : '≤ 300'} kW)`, 7.5));
    y = yd + 22;
  };
  if (!tfv) difFV(yDif);
  // Conductor de CA
  const etiquetaAC = (yy, corto = false) => {
    L.push(marcas(xPV, yy, nf + 1));
    if (corto) { L.push(T(xPV + 12, yy + 6, 'Tramo corto al inversor, misma sección', 7.5)); return; }
    L.push(B(xPV + 12, yy + 4, `CA: ${nf} × ${ac.S ? mm(ac.S) : '…'} + T ${mm(ac.Spe)}`, 8));
    L.push(T(xPV + 12, yy + 15, `${ac.L ? `${n1(ac.L)} m · ΔV ${ac.caida ? n1(ac.caida.pct, 2) : '…'} % (< 3 %) · ` : ''}método ${ac.metodo} · soporta ${ac.Iz ? n1(ac.Iz, 0) : '…'} A`, 7.5));
  };
  if (tfv) {
    // Tablero de distribución fotovoltaica cerca del inversor (RGR N°02, punto 14.21 y anexo 2)
    L.push(`<line x1="${xPV}" y1="${y}" x2="${xPV}" y2="${yTabFin + 70}"/>`);
    etiquetaAC(yTabFin + 22);
    const yT = yTabFin + 70;
    L.push(caja(tabL + 70, yT, tabR - tabL - 70, 112));
    L.push(B(tabL + 75, yT + 11, 'T.F.V.'));
    L.push(T(tabL + 75, yT + 21, 'Tablero FV', 7));
    L.push(T(tabL + 75, yT + 30, '(inversor > 30 m,', 7));
    L.push(T(tabL + 75, yT + 39, 'pto. 14.21)', 7));
    L.push(`<line x1="${xPV}" y1="${yT}" x2="${xPV}" y2="${yT + 10}"/>`);
    L.push(automatico(xPV, yT + 10));
    L.push(B(xPV + 16, yT + 20, `${ac.polos}×${ac.In ?? '…'} A · … kA · curva …`, 8));
    L.push(T(xPV + 16, yT + 31, 'Interruptor de desconexión con la red (pto. 14.12)', 7.5));
    y = yT + 36;
    difFV(yT + 56);
    L.push(`<line x1="${xPV}" y1="${y}" x2="${xPV}" y2="${yT + 112}"/>`);
    y = yT + 112;
    L.push(`<line x1="${xPV}" y1="${y}" x2="${xPV}" y2="${y + 44}"/>`);
    etiquetaAC(y + 14, true);
    y += 44;
  } else {
    L.push(`<line x1="${xPV}" y1="${y}" x2="${xPV}" y2="${yTabFin + 74}"/>`);
    etiquetaAC(yTabFin + 24);
    y = yTabFin + 74;
  }
  // Conductor de protección desde la barra T.P.: carcasa del inversor
  const yTPline = yTabFin - 8;
  L.push(`<polyline points="${xTP},${yNeu} ${xTP},${yTPline} ${xPV - 30},${yTPline}" fill="none" stroke-dasharray="10 3 2 3"/>`);

  // Inversor
  const yInv = y;
  L.push(inversor(xPV, yInv));
  L.push(B(xTxt - 22 + 22, yInv + 10, `Inversor ${n1(r.Pac)} kW ${tri ? 'trifásico' : 'monofásico'} · Marca … Modelo …`, 8.5));
  L.push(T(xTxt, yInv + 22, `${cfg.m} MPPT · AFCI integrado (IEC 63027) · autorizado SEC`, 7.5));
  L.push(T(xTxt, yInv + 33, r.P > 100 ? 'Sobre 100 kW: protección RI centralizada (anexo 3)' : 'Protección RI y anti-isla integradas (IEC 62116)', 7.5));
  L.push(T(xTxt, yInv + 44, `Potencia CA ${n1(r.Pac)} kW · ${n1(ac.I, 1)} A${r.exig?.modbus ? ' · Modbus' : ''}`, 7.5));
  // Tierra de la carcasa
  L.push(`<polyline points="${xPV - 22},${yInv + 22} ${xPV - 30},${yInv + 22} ${xPV - 30},${yTPline}" fill="none" stroke-dasharray="10 3 2 3"/>`);
  y = yInv + 44;

  // Conductor de CC hasta la caja
  const yCaja = y + 72;
  L.push(`<line x1="${xPV}" y1="${y}" x2="${xPV}" y2="${yCaja}"/>`);
  L.push(marcas(xPV, y + 22, 2));
  L.push(B(xPV + 12, y + 24, `CC: 2 × ${mm(r.Ssalida ?? r.Sdc)} H1Z2Z2-K (+ rojo, − negro) + T 4 mm² por ${r.Ssalida ? `entrada (strings ${mm(r.Sdc)})` : 'string'}`, 8));
  L.push(T(xPV + 12, y + 35, `${r.Ldc ? `${n1(r.Ldc)} m · ΔV ${r.dc ? n1(r.dc.pct, 2) : '…'} % (< 1,5 %) · ` : ''}${cfg.strings} string${cfg.strings > 1 ? 's' : ''} en ${cfg.m} MPPT${cfg.m > 1 ? ', cada entrada por separado' : ''}`, 7.5));
  L.push(T(xPV + 12, y + 46, 'Canalizado (RIC N°04), sin pasar por tableros de CA', 7.5));
  const xs = xsStrings(cfg, xPV, M + 26);
  const { yColl } = dibujarCajaCC(L, { x: xPV, y: yCaja, prot, cfg, xTxt, xs, integrado: !r.cajaCC, ...(r.cajaCC
    ? { titulo: 'Caja de conexión CC (pto. 9.9 y 14)', ref: 'Lo más cerca posible de los paneles (pto. 9.11)' }
    : { titulo: 'Seccionador y DPS integrados en el inversor (pto. 6.3 y 12.10)', ref: 'Sin caja CC: los strings llegan directo al inversor (pto. 9.5.1). Confirmar en su ficha' }) });

  // Strings
  const st = dibujarStrings(L, { xs, yColl, cfg, panel, xBus: xPV, fusibles: prot.requiereFusibles });
  W = Math.max(W, st.xMax + 60);
  // Tierra de estructuras y marcos
  const xGe = st.xMax + 50;
  const yGe = st.yM + 26;
  L.push(`<polyline points="${st.xMax + 15},${yGe} ${xGe},${yGe} ${xGe},${yGe + 30}" fill="none" stroke-dasharray="10 3 2 3"/>`);
  L.push(tierraP(xGe, yGe + 30));
  L.push(T(xGe, yGe + 44, 'T.P. 4 mm²', 7, 'text-anchor="middle"'));
  let yN = st.yFin + 18;
  L.push(B(M, yN, `Generador FV: ${cfg.m} MPPT × ${cfg.Np} string${cfg.Np > 1 ? 's' : ''} × ${cfg.Ns} módulos = ${cfg.total} paneles · ${n1(r.kWp, 2)} kWp`, 8.5));
  L.push(T(M, yN + 12, `Panel ${n1(panel.Wp, 0)} Wp · Marca … Modelo … · Voc ${n1(panel.Voc, 2)} V · Isc ${n1(panel.Isc, 2)} A · estructuras y marcos a T.P.`, 7.5));
  yN += 32;
  L.push(B(M, yN, 'DIAGRAMA REFERENCIAL generado por Calculadoras RIC: puede tener errores, el instalador debe comprobarlo siempre.', 7.5));
  L.push(T(M, yN + 11, 'Completar kA, curvas, marcas y modelos y valores medidos. RGR N°01/2024 (7.3.2.1 f) y RGR N°02/2024 V11 (anexos 1 y 2).', 7, 'opacity=".75"'));
  return svgFinal(L, W, yN + 22, opciones, 'Diagrama unilineal fotovoltaico on-grid de referencia');
}

/**
 * Unilineal de un sistema fotovoltaico aislado de la red (off-grid), a partir de FV.fvAislada(p).
 * Arquitectura T2I de la ITG RIC N°9.1/2021 (anexo 7, ejemplificación A).
 */
export function unilinealFVAislada(r, p = {}, opciones = {}) {
  const { cfg, panel, prot, ac } = r;
  const M = 14; const xPV = 200; const xTxt = xPV + 52;
  let W = 560;
  const L = [];
  L.push(B(M, 18, 'SISTEMA FOTOVOLTAICO AISLADO DE LA RED (OFF-GRID)', 9.5));
  L.push(T(M, 30, 'Sin empalme ni medidor: no se conecta a la red de distribución. ITG RIC N°9.1/2021, arquitectura T2I (anexo 7).', 7.5));

  // Strings arriba
  const xs = xsStrings(cfg, xPV, M + 26);
  const yColl = 190;
  const st = dibujarStrings(L, { xs, yColl, cfg, panel, xBus: xPV, arriba: true, fusibles: prot.requiereFusibles });
  W = Math.max(W, st.xMax + 60);
  const xGe = st.xMax + 50;
  L.push(`<polyline points="${st.xMax + 15},${st.yM + 30} ${xGe},${st.yM + 30} ${xGe},${st.yM + 50}" fill="none" stroke-dasharray="10 3 2 3"/>`);
  L.push(tierraP(xGe, st.yM + 50));
  L.push(T(xGe, st.yM + 64, 'T.P. 4 mm²', 7, 'text-anchor="middle"'));
  L.push(B(xGe + 40, st.yM + 8, `${cfg.Np} string${cfg.Np > 1 ? 's' : ''} × ${cfg.Ns} módulos`, 8));
  L.push(T(xGe + 40, st.yM + 20, `${cfg.total} paneles · ${n1(r.kWp, 2)} kWp`, 7.5));
  L.push(T(xGe + 40, st.yM + 32, `Panel ${n1(panel.Wp, 0)} Wp · Marca … Modelo …`, 7.5));
  W = Math.max(W, xGe + 200);

  // Caja CC, desde la barra que junta los strings
  let y = dibujarCajaCC(L, { x: xPV, y: yColl, prot, cfg, xTxt, xs, titulo: 'Caja de conexión CC (ITG 9.1, pto. 9.6 y 14)', ref: 'Seccionamiento de todas las fuentes (pto. 6.3)', arriba: true }).ySal;

  // Cable FV → controlador
  const yCtrl = y + 66;
  L.push(`<line x1="${xPV}" y1="${y}" x2="${xPV}" y2="${yCtrl}"/>`);
  L.push(marcas(xPV, y + 20, 2));
  L.push(B(xPV + 12, y + 22, `CC FV: 2 × ${mm(r.Ssalida ?? r.Sdc)} H1Z2Z2-K (+ rojo, − negro) + T 4 mm²${r.Ssalida ? ` (strings ${mm(r.Sdc)})` : ''}`, 8));
  L.push(T(xPV + 12, y + 33, `${r.Ldc ? `${n1(r.Ldc)} m · ΔV ${r.dc ? n1(r.dc.pct, 2) : '…'} % · ` : ''}Voc en frío ${n1(r.VocFrio, 0)} V · Isc ${n1(cfg.Np * panel.Isc, 1)} A`, 7.5));

  // Controlador de carga
  L.push(controlador(xPV, yCtrl));
  L.push(B(xTxt, yCtrl + 10, `Controlador de carga MPPT ${r.controladorA ?? '…'} A · ${r.Vbanco} V`, 8.5));
  L.push(T(xTxt, yCtrl + 22, `Entrada FV ≥ ${n1(Math.ceil(r.VocFrio), 0)} V (13.12) · Marca … Modelo …`, 7.5));
  L.push(T(xTxt, yCtrl + 33, r.quimica === 'litio' ? 'Compatible con el BMS de las baterías (13.13)' : 'Ajustado a la química de la batería (13.4 y 13.9)', 7.5));
  y = yCtrl + 40;

  // Protección del controlador y barra CC
  L.push(`<line x1="${xPV}" y1="${y}" x2="${xPV}" y2="${y + 12}"/>`);
  L.push(fusible(xPV, y + 12));
  L.push(T(xPV + 12, y + 26, `Protección CC ${r.protCtrl ?? '…'} A (fusible o automático CC, 14.3) · ${r.Sctrl ? mm(r.Sctrl) : '…'}`, 7.5));
  const yBus = y + 50;
  L.push(`<line x1="${xPV}" y1="${y + 32}" x2="${xPV}" y2="${yBus}"/>`);
  const xBat = 80;
  L.push(`<line x1="${xBat - 8}" y1="${yBus}" x2="${xPV + 8}" y2="${yBus}" stroke-width="3.5"/>`);
  L.push(punto(xPV, yBus));
  L.push(T(xPV + 12, yBus + 4, `Barra CC + y − (${r.Vbanco} V), rotulada CC (16.12)`, 7.5, 'font-weight="700"'));
  // Banco de baterías
  L.push(punto(xBat, yBus));
  L.push(`<line x1="${xBat}" y1="${yBus}" x2="${xBat}" y2="${yBus + 10}"/>`);
  L.push(fusible(xBat, yBus + 10));
  L.push(`<line x1="${xBat}" y1="${yBus + 30}" x2="${xBat}" y2="${yBus + 36}"/>`);
  L.push(seccionador(xBat, yBus + 36));
  L.push(`<line x1="${xBat}" y1="${yBus + 62}" x2="${xBat}" y2="${yBus + 74}"/>`);
  L.push(bateria(xBat, yBus + 74));
  const yBt = yBus + 106;
  L.push(B(M, yBt, `Banco ${r.quimica === 'litio' ? 'litio (LFP) con BMS' : 'plomo ácido VRLA'} ${r.Vbanco} V`, 8));
  L.push(T(M, yBt + 11, `${n1(Math.ceil(r.Ah), 0)} Ah · ${n1(r.kWhBanco, 1)} kWh · ${n1(r.autonomia)} día${r.autonomia === 1 ? '' : 's'} de autonomía`, 7.5));
  L.push(T(M, yBt + 22, `Protección ${r.protBat ?? '…'} A CC y seccionador junto al banco`, 7.5));
  L.push(T(M, yBt + 33, `Cable ${r.Sbat ? mm(r.Sbat) : '…'} · RGR N°06/2024 (BESS)`, 7.5));

  // Protección del inversor e inversor aislado
  y = yBus;
  L.push(`<line x1="${xPV}" y1="${y}" x2="${xPV}" y2="${y + 22}"/>`);
  L.push(fusible(xPV, y + 22));
  L.push(T(xPV + 12, y + 36, `Protección CC inversor ${r.protInv ?? '…'} A · cable ${r.Sinv ? mm(r.Sinv) : '…'}`, 7.5));
  const yInv = y + 64;
  L.push(`<line x1="${xPV}" y1="${y + 42}" x2="${xPV}" y2="${yInv}"/>`);
  L.push(inversor(xPV, yInv, 44, true));
  L.push(B(xTxt, yInv + 10, `Inversor aislado ${r.Pinv ? n1(r.Pinv) : '…'} kW · ${r.Vbanco} V CC / 220 V 50 Hz`, 8.5));
  L.push(T(xTxt, yInv + 22, 'Grid forming, protección de descarga profunda (12.11)', 7.5));
  L.push(T(xTxt, yInv + 33, 'IEC 62109-1 o IEC 62477-1, autorizado SEC · Marca … Modelo …', 7.5));
  L.push(T(xTxt, yInv + 44, 'Sin conexión a la red; si tiene entrada CA de respaldo, no inyecta (12.11.6)', 7.5));
  y = yInv + 44;

  // Conductor CA al tablero (≤ 2 m)
  const yTab = y + 58;
  L.push(`<line x1="${xPV}" y1="${y}" x2="${xPV}" y2="${yTab + 22}"/>`);
  L.push(marcas(xPV, y + 18, 3));
  L.push(B(xPV + 12, y + 20, `CA: 2 × ${ac?.S ? mm(ac.S) : '…'} + T ${mm(ac?.Spe ?? 4)} · tablero a ≤ 2 m del inversor (14.16)`, 8));
  L.push(T(xPV + 12, y + 31, `${ac ? `${n1(ac.I, 1)} A del inversor · soporta ${ac.Iz ? n1(ac.Iz, 0) : '…'} A` : ''}`, 7.5));

  // Tablero CA
  const tabL = M; const tabR = W - M;
  const yGen = yTab + 22; const yNeu = yGen + 44; const yBarra = yNeu + 22; const yDif = yBarra + 18; const yAut = yDif + 36; const yFin = yAut + 40;
  L.push(`<rect x="${tabL}" y="${yTab}" width="${tabR - tabL}" height="${yFin - yTab}" fill="none" stroke-dasharray="12 3 2 3"/>`);
  L.push(B(tabL + 5, yTab + 11, 'T.D.A.'));
  L.push(T(tabL + 5, yTab + 21, 'Tablero CA del sistema aislado', 7));
  L.push(T(tabR - 5, yTab + 11, 'Puerta, cubre equipos y placa (14.11, RIC N°02)', 7, 'text-anchor="end"'));
  L.push(automatico(xPV, yGen));
  L.push(B(xPV + 16, yGen + 10, `General 2×${ac?.In ?? '…'} A · … kA · curva …`, 8));
  L.push(T(xPV + 16, yGen + 21, 'Manual, indicador On-Off, corta generación y cargas (14.19)', 7.5));
  L.push(`<line x1="${xPV}" y1="${yGen + 26}" x2="${xPV}" y2="${yBarra}"/>`);
  // Neutralización TN-S: el neutro de salida del inversor se une a la T.P. solo aquí (ITG 15.5, RIC N°05 6.4.3)
  const xTP = tabL + 20; const xN = tabR - 22;
  L.push(`<line x1="${xTP - 10}" y1="${yNeu}" x2="${xTP + 10}" y2="${yNeu}" stroke-width="3.5"/>`);
  L.push(T(xTP, yNeu - 6, 'T.P.', 7, 'text-anchor="middle"'));
  L.push(`<line x1="${xN - 10}" y1="${yNeu}" x2="${xN + 10}" y2="${yNeu}" stroke-width="3.5"/>`);
  L.push(T(xN, yNeu - 6, 'N', 7, 'text-anchor="middle"'));
  L.push(`<line x1="${xTP + 10}" y1="${yNeu}" x2="${xPV}" y2="${yNeu}" stroke-width="1.6"/>`);
  L.push(`<line x1="${xPV}" y1="${yNeu}" x2="${xN - 10}" y2="${yNeu}"/>`);
  L.push(punto(xPV, yNeu)); L.push(punto(xTP + 10, yNeu));
  L.push(T(xPV + 16, yNeu - 4, 'Neutralización TN-S: neutro del inversor a T.P. (ITG 15.5, RIC N°05 6.4.3)', 7, 'font-weight="700"'));
  // Barra, diferencial y circuitos
  const xc = [xPV - 50, xPV + 50];
  L.push(`<line x1="${xPV - 8}" y1="${yBarra}" x2="${xPV + 8}" y2="${yBarra}" stroke-width="3.5"/>`);
  L.push(punto(xPV, yBarra));
  L.push(`<line x1="${xPV}" y1="${yBarra}" x2="${xPV}" y2="${yDif}"/>`);
  L.push(diferencial(xPV, yDif));
  L.push(B(xPV + 16, yDif + 10, `2×${ac?.InDif ?? '…'} A · … mA (≤ 300 mA) · tipo ${r.tipoDif}`, 8));
  L.push(T(xPV + 16, yDif + 21, 'ITG 14.14 y 14.15; en vivienda, circuitos con 30 mA (RIC N°10)', 7.5));
  const ySub = yDif + 30;
  L.push(`<line x1="${xPV}" y1="${yDif + 22}" x2="${xPV}" y2="${ySub}"/>`);
  L.push(`<line x1="${xc[0]}" y1="${ySub}" x2="${xc[1]}" y2="${ySub}" stroke-width="2"/>`);
  xc.forEach((x) => {
    L.push(punto(x, ySub));
    L.push(`<g opacity=".6" stroke-dasharray="3 2"><line x1="${x}" y1="${ySub}" x2="${x}" y2="${yAut}"/>${automatico(x, yAut)}<line x1="${x}" y1="${yAut + 26}" x2="${x}" y2="${yFin + 18}"/></g>`);
  });
  L.push(T(xPV, yFin + 30, 'Circuitos de consumo (RIC N°10): automático, sección y ducto de cada uno', 7.5, 'text-anchor="middle" opacity=".8"'));
  // Puesta a tierra T.P. y T.S.
  const yG = yNeu + 14;
  L.push(`<polyline points="${xTP},${yNeu} ${xTP},${yFin + 24}" fill="none" stroke-dasharray="10 3 2 3"/>`);
  L.push(`<polyline points="${xTP},${yFin + 8} ${xTP + 22},${yFin + 8} ${xTP + 22},${yFin + 24}" fill="none"/>`);
  L.push(tierraP(xTP, yFin + 24)); L.push(tierraS(xTP + 22, yFin + 24));
  L.push(T(xTP, yFin + 41, 'T.P.', 7, 'text-anchor="middle"')); L.push(T(xTP + 22, yFin + 41, 'T.S.', 7, 'text-anchor="middle"'));
  L.push(T(tabL + 5, yG + 26, 'Estructura, controlador,', 7));
  L.push(T(tabL + 5, yG + 35, 'inversor y tableros a T.P.', 7));
  let yN = yFin + 60;
  L.push(B(M, yN, 'Puesta a tierra (RIC N°06, ITG 15): anotar valor medido T.P. y T.S. (Ω), método e instrumento.', 8));
  L.push(T(M, yN + 11, `Protecciones CC según la RGR N°06 (BESS). Placas del inversor (16.6) y del controlador (16.7). Energía de diseño: ${n1(r.Edia, 1)} kWh/día, ${n1(r.hsp, 2)} HSP en junio.`, 7));
  yN += 30;
  L.push(B(M, yN, 'DIAGRAMA REFERENCIAL generado por Calculadoras RIC: puede tener errores, el instalador debe comprobarlo siempre.', 7.5));
  L.push(T(M, yN + 11, 'Completar kA, curvas, marcas y modelos y valores medidos. ITG RIC N°9.1/2021 (puntos 12 a 16) y RIC N°18 (anexo 18.3).', 7, 'opacity=".75"'));
  return svgFinal(L, W, yN + 22, opciones, 'Diagrama unilineal fotovoltaico off-grid de referencia');
}
