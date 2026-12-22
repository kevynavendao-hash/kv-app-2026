// Diagrama unilineal de referencia (SVG) para "Nueva instalación".
// Sigue el ejemplo del anexo 18.5 y la simbología del anexo 18.3 del RIC N°18: empalme con medidor e interruptor,
// puesta a tierra (T.P. y T.S.), alimentador, tablero con protección general, diferenciales, automáticos y circuitos.

export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const n1 = (x, d = 1) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: d });
export const mm = (s) => `${n1(s)} mm²`;

const CORTOS = { 'Iluminación': 'Ilum.', 'Enchufes': 'Ench.', 'Enchufes cocina y lavadero (exclusivo)': 'Ench. cocina', 'Iluminación y enchufes': 'Ilum. y ench.', 'Iluminación y equipos': 'Ilum. y eq.', 'Equipos': 'Equipos' };
export function nombreCorto(c) {
  if (!c.nombre && CORTOS[c.tipo]) return CORTOS[c.tipo];
  const n = c.nombre || c.partes?.[0]?.nombre || c.tipo || 'Circuito';
  return n.length > 13 ? `${n.slice(0, 12)}.` : n;
}

// ---------- Símbolos ----------
// Interruptor automático (termomagnético): dos contactos y el arco con la marca de disparo
export const automatico = (x, y, extra = '') => `<g ${extra}>
  <circle cx="${x}" cy="${y + 3}" r="2.6" fill="none"/><circle cx="${x}" cy="${y + 23}" r="2.6" fill="none"/>
  <path d="M${x + 2} ${y + 5} Q${x + 12} ${y + 13} ${x + 2} ${y + 21}" fill="none"/>
  <line x1="${x + 4}" y1="${y + 13}" x2="${x + 12}" y2="${y + 13}"/></g>`;
// Protector diferencial: rectángulo con diagonal, P y D
export const diferencial = (x, y) => `<g><rect x="${x - 8}" y="${y}" width="16" height="22" fill="none"/>
  <line x1="${x - 8}" y1="${y + 22}" x2="${x + 8}" y2="${y}"/>
  <text x="${x - 6.5}" y="${y + 7}" font-size="6" stroke="none">P</text><text x="${x + 2.5}" y="${y + 20}" font-size="6" stroke="none">D</text></g>`;
// Medidor
export const medidor = (x, y) => `<g><rect x="${x - 8}" y="${y}" width="16" height="30" fill="none"/>
  <rect x="${x - 6}" y="${y + 3}" width="12" height="9" fill="none"/><text x="${x}" y="${y + 10.5}" font-size="7" text-anchor="middle" stroke="none">M</text></g>`;
// Tierra de protección (masa, rayada) y tierra de servicio (tres líneas)
export const tierraP = (x, y) => `<g><line x1="${x - 8}" y1="${y}" x2="${x + 8}" y2="${y}"/>
  ${[-8, -4, 0, 4].map((d) => `<line x1="${x + d + 4}" y1="${y}" x2="${x + d}" y2="${y + 5}"/>`).join('')}</g>`;
export const tierraS = (x, y) => `<g><line x1="${x - 8}" y1="${y}" x2="${x + 8}" y2="${y}"/><line x1="${x - 5}" y1="${y + 3}" x2="${x + 5}" y2="${y + 3}"/><line x1="${x - 2}" y1="${y + 6}" x2="${x + 2}" y2="${y + 6}"/></g>`;
// Marcas de cantidad de conductores sobre una línea
export const marcas = (x, y, n) => Array.from({ length: n }, (_, i) => `<line x1="${x - 4}" y1="${y + i * 4 + 3}" x2="${x + 4}" y2="${y + i * 4 - 1}"/>`).join('');
export const punto = (x, y) => `<circle cx="${x}" cy="${y}" r="2.4" fill="currentColor" stroke="none"/>`;
export const txt = (x, y, s, o = '') => `<text x="${x}" y="${y}" stroke="none" ${o}>${esc(s)}</text>`;

/**
 * Devuelve el SVG del diagrama unilineal de una instalación calculada con calcularInstalacion().
 * opciones.tinta: color de las líneas (currentColor para seguir el tema; #000 para exportar).
 */
export function diagramaUnilineal(r, p = {}, opciones = {}) {
  const tinta = opciones.tinta || 'currentColor';
  const fondo = opciones.fondo || null;
  const tri = p.sistema === 'tri';
  const COL = 86; const GAP = 16; const M = 14;
  const grupos = r.diferenciales?.length ? r.diferenciales : [{ In: null, polos: tri ? 4 : 2, circuitos: r.circuitos }];

  // Posiciones horizontales de los circuitos, agrupados por diferencial
  const tabL = M; const x0 = tabL + 52;
  let x = x0;
  const pos = new Map();
  const gx = grupos.map((g) => {
    const xs = g.circuitos.map((c) => { pos.set(c, x); x += COL; return pos.get(c); });
    x += GAP;
    return { g, xs, xc: (xs[0] + xs[xs.length - 1]) / 2 };
  });
  const xRes = x - GAP + COL * 0.6; // posición de reserva
  const xBan = r.banco ? xRes + COL : null; // banco de condensadores, a la derecha de la reserva
  const xMain = Math.max(x0 + 30, Math.min(gx[0]?.xc ?? x0, x0 + 60));
  let W = Math.max((xBan ?? xRes) + 70, xMain + 260);
  const tabR = W - M;

  // Alturas
  const yDist = 24; const yLim = 44; const yEmp = 60; const yNodo = 200; const yTab = 288;
  const yGen = 330; const yBarra = 386; const yDif = 404; const ySub = 446; const yAut = 460; const yTP = 512; const yTabFin = 526;
  const yCirc = 560; const H = 652;

  const al = r.alimentador;
  const nf = tri ? 4 : 2;
  const L = [];
  // Distribuidora y límite de propiedad
  L.push(txt(M, yDist - 6, 'EMPRESA DISTRIBUIDORA', 'font-size="9" font-weight="700"'));
  L.push(`<line x1="${M}" y1="${yDist}" x2="${W - M}" y2="${yDist}" stroke-width="3.5"/>`);
  L.push(`<line x1="${M}" y1="${yLim}" x2="${W - M}" y2="${yLim}" stroke-dasharray="14 7"/>`);
  L.push(txt(W - M, yLim - 4, 'LÍMITE PROPIEDAD', 'font-size="7.5" text-anchor="end"'));
  L.push(txt(M, yLim + 11, 'CLIENTE', 'font-size="7.5"'));

  // Empalme con medidor e interruptor
  L.push(`<line x1="${xMain}" y1="${yDist}" x2="${xMain}" y2="${yEmp + 24}"/>`);
  L.push(`<rect x="${xMain - 30}" y="${yEmp}" width="60" height="122" fill="none"/>`);
  L.push(txt(xMain, yEmp + 12, 'EMPALME', 'font-size="8.5" font-weight="700" text-anchor="middle"'));
  L.push(`<line x1="${xMain - 30}" y1="${yEmp + 17}" x2="${xMain + 30}" y2="${yEmp + 17}"/>`);
  L.push(medidor(xMain, yEmp + 24));
  L.push(`<line x1="${xMain}" y1="${yEmp + 54}" x2="${xMain}" y2="${yEmp + 76}"/>`);
  L.push(automatico(xMain, yEmp + 76));
  L.push(`<line x1="${xMain}" y1="${yEmp + 102}" x2="${xMain}" y2="${yNodo}"/>`);
  const ax = xMain + 40;
  L.push(txt(ax, yEmp + 30, `Empalme ${tri ? 'trifásico 380 V' : 'monofásico 220 V'}`, 'font-size="8.5" font-weight="700"'));
  L.push(txt(ax, yEmp + 43, `Demanda: ${n1(r.kWdem, 2)} kW (RIC N°03)`, 'font-size="8"'));
  L.push(txt(ax, yEmp + 56, 'Medidor e interruptor del empalme', 'font-size="8"'));
  L.push(txt(ax, yEmp + 69, `según la distribuidora (≥ ${r.InGeneral ?? '…'} A, RIC N°01)`, 'font-size="8"'));

  // Puesta a tierra en el punto de unión
  L.push(punto(xMain, yNodo));
  const xg1 = xMain - 52; const xg2 = xMain - 30;
  L.push(`<polyline points="${xMain},${yNodo} ${xg2},${yNodo} ${xg2},${yNodo + 16}" fill="none"/>`);
  L.push(`<polyline points="${xg2},${yNodo + 8} ${xg1},${yNodo + 8} ${xg1},${yNodo + 16}" fill="none"/>`);
  L.push(tierraP(xg1, yNodo + 16)); L.push(tierraS(xg2, yNodo + 16));
  L.push(txt(xg1, yNodo + 33, 'T.P.', 'font-size="7" text-anchor="middle"'));
  L.push(txt(xg2, yNodo + 33, 'T.S.', 'font-size="7" text-anchor="middle"'));
  L.push(txt(ax, yNodo - 4, 'Puesta a tierra T.P. y T.S. (RIC N°06):', 'font-size="8" font-weight="700"'));
  L.push(txt(ax, yNodo + 8, 'anotar valor medido (Ω), método e instrumento', 'font-size="8"'));
  L.push(txt(ax, yNodo + 20, 'Esquema TN-S: bajadas T.P. y T.S. separadas,', 'font-size="7.5"'));
  L.push(txt(ax, yNodo + 30, 'unión N–T.P. en el tablero, antes de los diferenciales', 'font-size="7.5"'));

  // Alimentador
  L.push(`<line x1="${xMain}" y1="${yNodo}" x2="${xMain}" y2="${yGen + 0.4}"/>`);
  L.push(marcas(xMain, yNodo + 46, nf + 1));
  const alx = xMain + 12;
  if (al?.Smm) {
    L.push(txt(alx, yNodo + 46, `Alimentador: ${al.SnMm && al.SnMm !== al.Smm ? `${nf - 1} × ${mm(al.Smm)} + N ${mm(al.SnMm)}` : `${nf} × ${mm(al.Smm)}`} + T ${mm(al.SpeMm)}`, 'font-size="8.5" font-weight="700"'));
    L.push(txt(alx, yNodo + 59, `${String(al.conductor).split(' (')[0]} · ${n1(p.largoAlimentador)} m · ΔV ${n1(al.caidaMm, 2)} %`, 'font-size="8"'));
    L.push(txt(alx, yNodo + 72, `${al.ducto?.d ? `Ducto Ø ${al.ducto.d} mm · ` : ''}capacidad ${n1(al.cap?.Ic ?? 0, 0)} A`, 'font-size="8"'));
  } else {
    L.push(txt(alx, yNodo + 46, 'Alimentador: indica el largo para dimensionarlo', 'font-size="8.5" font-weight="700"'));
  }

  // Tablero
  L.push(`<rect x="${tabL}" y="${yTab}" width="${tabR - tabL}" height="${yTabFin - yTab}" fill="none" stroke-dasharray="12 3 2 3"/>`);
  L.push(txt(tabL + 5, yTab + 11, 'T.D.A.', 'font-size="8.5" font-weight="700"'));
  L.push(txt(tabL + 5, yTab + 21, 'Tablero de distribución', 'font-size="7"'));
  L.push(txt(tabR - 5, yTab + 11, `Gabinete ${r.tablero?.gabinete ?? '…'} módulos`, 'font-size="7.5" text-anchor="end"'));
  L.push(txt(tabR - 5, yTab + 21, `(${r.tablero?.modulos ?? '…'} usados + 25 % reserva)`, 'font-size="7" text-anchor="end"'));
  // Luces piloto en cada fase desde la entrada del alimentador, con protección de 10 A como máximo
  // (RIC N°02, 6.2.14 y 6.2.15; no las necesita un tablero domiciliario de hasta 3 circuitos)
  if (!(p.tipo === 'vivienda' && r.circuitos.length <= 3)) {
    const yP = yTab + 27; const xp = xMain;
    L.push(punto(xp, yP));
    L.push(`<line x1="${xp}" y1="${yP}" x2="${xp + 24}" y2="${yP}"/>`);
    L.push(`<rect x="${xp + 24}" y="${yP - 3}" width="12" height="6" fill="none"/><line x1="${xp + 24}" y1="${yP}" x2="${xp + 36}" y2="${yP}"/>`);
    L.push(`<line x1="${xp + 36}" y1="${yP}" x2="${xp + 44}" y2="${yP}"/>`);
    L.push(`<circle cx="${xp + 50}" cy="${yP}" r="6" fill="none"/><line x1="${xp + 45.8}" y1="${yP - 4.2}" x2="${xp + 54.2}" y2="${yP + 4.2}"/><line x1="${xp + 45.8}" y1="${yP + 4.2}" x2="${xp + 54.2}" y2="${yP - 4.2}"/>`);
    L.push(txt(xp + 60, yP + 3, `${tri ? '3 luces piloto' : 'Luz piloto'} ≤10 A${(r.InGeneral ?? 0) >= 100 ? ' · V y A' : ''}`, 'font-size="7"'));
  }
  // Protección general
  L.push(automatico(xMain, yGen));
  L.push(`<line x1="${xMain}" y1="${yGen + 26}" x2="${xMain}" y2="${yBarra}"/>`);
  L.push(txt(xMain + 16, yGen + 10, `${nf}×${r.InGeneral ?? '…'} A curva C`, 'font-size="8.5" font-weight="700"'));
  L.push(txt(xMain + 16, yGen + 21, 'Icc … kA · general omnipolar', 'font-size="7.5"'));
  // Barras de tierra de protección y neutro
  const xTP = tabL + 20;
  L.push(`<line x1="${xTP - 10}" y1="${yBarra - 22}" x2="${xTP + 10}" y2="${yBarra - 22}" stroke-width="3.5"/>`);
  L.push(txt(xTP, yBarra - 28, 'T.P.', 'font-size="7" text-anchor="middle"'));
  const xN = tabR - 22;
  L.push(`<line x1="${xN - 10}" y1="${yBarra - 22}" x2="${xN + 10}" y2="${yBarra - 22}" stroke-width="3.5"/>`);
  L.push(txt(xN, yBarra - 28, 'N', 'font-size="7" text-anchor="middle"'));
  // Neutralización (TN-S, RIC N°05 6.4.3): el neutro que llega después de la general se une a la barra T.P.
  // solo aquí, aguas arriba de los diferenciales. A la derecha, el mismo neutro va a la barra N.
  const yNeu = yBarra - 22;
  L.push(`<line x1="${xTP + 10}" y1="${yNeu}" x2="${xMain}" y2="${yNeu}" stroke-width="1.6"/>`);
  L.push(`<line x1="${xMain}" y1="${yNeu}" x2="${xN - 10}" y2="${yNeu}"/>`);
  L.push(punto(xMain, yNeu)); L.push(punto(xTP + 10, yNeu));
  L.push(txt(xMain + 16, yNeu + 11, 'Neutralización TN-S: puente N–T.P. (RIC N°05, 6.4.3)', 'font-size="7" font-weight="700"'));
  // Barra de distribución
  const xb1 = Math.min(xMain, gx[0]?.xc ?? xMain) - 6; const xb2 = Math.max(xMain, gx[gx.length - 1]?.xc ?? xMain, xBan ?? xRes) + 6;
  L.push(`<line x1="${xb1}" y1="${yBarra}" x2="${xb2}" y2="${yBarra}" stroke-width="3.5"/>`);
  L.push(punto(xMain, yBarra));

  // Diferenciales y circuitos
  gx.forEach(({ g, xs, xc }) => {
    L.push(punto(xc, yBarra));
    L.push(`<line x1="${xc}" y1="${yBarra}" x2="${xc}" y2="${yDif}"/>`);
    if (g.circuitos?.length && (g.In || g.ok === false)) {
      // RIC N°02, 6.2.6: si no cumple, el diferencial queda marcado en rojo
      const col = g.ok === false ? ' fill="#c62828"' : '';
      L.push(diferencial(xc, yDif));
      L.push(txt(xc + 12, yDif + 8, `${g.polos}×${g.In ?? '…'} A${g.ok === false ? ' ✗ 6.2.6' : ''}`, `font-size="8" font-weight="700"${col}`));
      L.push(txt(xc + 12, yDif + 18, `${g.sens ?? 30} mA · tipo ${g.tipoDif || '…'}${g.fase ? ` · ${g.fase}` : ''}`, 'font-size="7.5"'));
    }
    L.push(`<line x1="${xc}" y1="${yDif + 22}" x2="${xc}" y2="${ySub}"/>`);
    if (xs.length > 1) {
      L.push(`<line x1="${xs[0]}" y1="${ySub}" x2="${xs[xs.length - 1]}" y2="${ySub}" stroke-width="2"/>`);
      L.push(txt(xs[xs.length - 1] + 4, ySub - 3, 'peine', 'font-size="6.5" opacity=".8"'));
    }
    g.circuitos.forEach((c) => {
      const cx = pos.get(c);
      L.push(punto(cx, ySub));
      L.push(`<line x1="${cx}" y1="${ySub}" x2="${cx}" y2="${yAut}"/>`);
      L.push(automatico(cx, yAut));
      const polos = c.polos || (c.trifasico ? 3 : 1);
      L.push(txt(cx + 14, yAut + 10, `${polos}×${c.In} A`, 'font-size="8" font-weight="700"'));
      L.push(txt(cx + 14, yAut + 20, `curva ${c.curva}`, 'font-size="7.5"'));
      if (c.fase) L.push(txt(cx - 5, yAut - 3, c.fase, 'font-size="7" text-anchor="end"'));
      L.push(`<line x1="${cx}" y1="${yAut + 26}" x2="${cx}" y2="${yCirc - 11}"/>`);
      L.push(punto(cx, yTP));
      L.push(marcas(cx, yTabFin + 8, c.trifasico ? 5 : 3));
      L.push(`<circle cx="${cx}" cy="${yCirc}" r="11" fill="none"/>`);
      L.push(txt(cx, yCirc + 4, c.id?.replace('C', '') ?? '', 'font-size="10" font-weight="700" text-anchor="middle"'));
      L.push(txt(cx, yCirc + 24, nombreCorto(c), 'font-size="8.5" font-weight="700" text-anchor="middle"'));
      L.push(txt(cx, yCirc + 36, `${c.trifasico ? 5 : 3}×${c.S ? mm(c.S) : '…'}`, 'font-size="8" text-anchor="middle"'));
      L.push(txt(cx, yCirc + 47, `${String(c.conductor || '').split(' ')[0]}${c.ducto?.d ? ` Ø${c.ducto.d}` : ''}`, 'font-size="7.5" text-anchor="middle"'));
      L.push(txt(cx, yCirc + 58, `${n1(c.W, 0)} W`, 'font-size="7.5" text-anchor="middle"'));
    });
  });
  // Conductor de protección desde la barra T.P. a cada circuito
  const xUlt = xBan ?? (pos.size ? Math.max(...pos.values()) : xTP);
  L.push(`<polyline points="${xTP},${yBarra - 22} ${xTP},${yTP} ${xUlt},${yTP}" fill="none" stroke-dasharray="10 3 2 3"/>`);
  // Reserva
  L.push(`<g opacity=".55" stroke-dasharray="3 2"><line x1="${xRes}" y1="${yBarra}" x2="${xRes}" y2="${yAut}"/>${automatico(xRes, yAut)}</g>`);
  L.push(txt(xRes, yAut + 38, 'Reserva', 'font-size="7.5" text-anchor="middle" opacity=".7"'));
  // Banco de condensadores: automático tripolar propio (sin diferencial), cable al 135 % y condensador (RIC N°07, 6.2)
  if (xBan) {
    const b = r.banco;
    L.push(punto(xBan, yBarra));
    L.push(`<line x1="${xBan}" y1="${yBarra}" x2="${xBan}" y2="${yAut}"/>`);
    L.push(automatico(xBan, yAut));
    L.push(txt(xBan + 14, yAut + 10, `3×${b.prot ?? '…'} A`, 'font-size="8" font-weight="700"'));
    L.push(txt(xBan + 14, yAut + 20, `curva ${b.curva}`, 'font-size="7.5"'));
    const yc = yCirc - 8;
    L.push(`<line x1="${xBan}" y1="${yAut + 26}" x2="${xBan}" y2="${yc}"/>`);
    L.push(punto(xBan, yTP));
    L.push(marcas(xBan, yTabFin + 8, 3));
    L.push(`<line x1="${xBan - 12}" y1="${yc}" x2="${xBan + 12}" y2="${yc}" stroke-width="2.4"/>`);
    L.push(`<line x1="${xBan - 12}" y1="${yc + 7}" x2="${xBan + 12}" y2="${yc + 7}" stroke-width="2.4"/>`);
    L.push(`<line x1="${xBan}" y1="${yc + 7}" x2="${xBan}" y2="${yc + 13}"/>`);
    L.push(txt(xBan, yCirc + 24, 'Banco condensad.', 'font-size="8.5" font-weight="700" text-anchor="middle"'));
    L.push(txt(xBan, yCirc + 36, `${n1(b.kvar, 1)} kvar · ${n1(b.In, 1)} A`, 'font-size="8" text-anchor="middle"'));
    L.push(txt(xBan, yCirc + 47, b.S ? `3×${mm(b.S)} + T (≥ 135 %)` : 'sección …', 'font-size="7.5" text-anchor="middle"'));
  }

  L.push(txt(M, H - 19, 'DIAGRAMA REFERENCIAL generado por Calculadoras RIC: puede tener errores, el instalador debe comprobarlo siempre.', 'font-size="7.5" font-weight="700"'));
  L.push(txt(M, H - 8, 'Completar kA, marcas, tipo de diferencial y valores medidos (RIC N°18, 6.3.15).', 'font-size="7" opacity=".75"'));

  W = Math.ceil(W);
  const k = opciones.escala ?? 1.25; // un poco más grande en pantalla para leer bien en el teléfono
  return `<svg xmlns="http://www.w3.org/2000/svg" class="unifilar" viewBox="0 0 ${W} ${H}" width="${Math.round(W * k)}" height="${Math.round(H * k)}" role="img" aria-label="Diagrama unilineal de referencia"
    font-family="Arial, Helvetica, sans-serif" style="color:${tinta}">
    ${fondo ? `<rect width="${W}" height="${H}" fill="${fondo}"/>` : ''}
    <g stroke="currentColor" stroke-width="1.2" fill="currentColor" stroke-linecap="round">${L.join('\n')}</g></svg>`;
}
