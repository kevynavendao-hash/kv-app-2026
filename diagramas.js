// Diagramas representativos en SVG para las calculadoras y guías: zanja de canalización subterránea,
// corte del ducto con sus conductores, esquemas TN-S y TT con el camino de la falla, corte del
// electrodo de tierra, ubicación de cajas de empalme y distancias de aproximación (NFPA 70E).
// Funciones puras: reciben datos y devuelven HTML (SVG + notas), sin tocar el DOM. Mismo estilo que
// los esquemas de Zonas de seguridad (fondo de papel blanco, también en el tema noche).
// Regla del proyecto: cada medida dibujada lleva su pliego y punto; lo que no es texto literal va
// marcado como «Analogía» o «Criterio».

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (x, d = 2) => (x == null || !Number.isFinite(Number(x)) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }));
const ETQ = { ana: 'Analogía', cri: 'Criterio', app: 'En la app' };
export const etiqueta = (k) => `<span class="zs-tag ${k}">${ETQ[k]}</span>`;
// «Criterio: …» se muestra con su etiqueta de color, también dentro de una nota
const CLASE = Object.fromEntries(Object.entries(ETQ).map(([k, t]) => [t, k]));
export const marcar = (t) => esc(t).replace(/(^|\. )(Analogía|Criterio|En la app): /g, (_, antes, k) => `${antes}${etiqueta(CLASE[k])} `);
const marco = (w, h, cuerpo, alt, extra = '') => `<div class="zs-svg dg${extra ? ` ${extra}` : ''}"><svg viewBox="0 0 ${Math.round(w)} ${Math.round(h)}" role="img" aria-label="${esc(alt)}" xmlns="http://www.w3.org/2000/svg">${cuerpo}</svg></div>`;
const t = (x, y, txt, o = '') => `<text x="${r1(x)}" y="${r1(y)}" ${o}>${esc(txt)}</text>`;
const r1 = (x) => Math.round(x * 10) / 10;
const ln = (x1, y1, x2, y2, o = '') => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" ${o}/>`;
const rect = (x, y, w, h, o = '') => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(Math.max(0, w))}" height="${r1(Math.max(0, h))}" ${o}/>`;
// Cotas con remates
const cotaV = (x, y1, y2, txt, lado = 'der') => `${ln(x, y1, x, y2, 'class="zs-cota"')}${ln(x - 5, y1, x + 5, y1, 'class="zs-cota"')}${ln(x - 5, y2, x + 5, y2, 'class="zs-cota"')}${t(lado === 'der' ? x + 7 : x - 7, (y1 + y2) / 2 + 4, txt, `class="zs-c dg-b" text-anchor="${lado === 'der' ? 'start' : 'end'}"`)}`;
const cotaH = (x1, x2, y, txt, arriba = true) => `${ln(x1, y, x2, y, 'class="zs-cota"')}${ln(x1, y - 5, x1, y + 5, 'class="zs-cota"')}${ln(x2, y - 5, x2, y + 5, 'class="zs-cota"')}${t((x1 + x2) / 2, arriba ? y - 6 : y + 15, txt, 'class="zs-c dg-b" text-anchor="middle"')}`;
const nota = (items) => `<ul class="note dg-notas">${items.filter(Boolean).map((x) => `<li>${x}</li>`).join('')}</ul>`;

// ---------- 1. Zanja de canalización subterránea (RIC N°04, 7.9) ----------
// transito: 'peatonal' | 'vehicular'. dMm: diámetro nominal del ducto. directo: cable enterrado sin ducto (7.9.3.1).
export const PROF_ZANJA = { peatonal: 0.45, vehicular: 0.8, directo: 1.0 };

export function svgZanja({ transito = 'peatonal', dMm = 32 } = {}) {
  const directo = transito === 'directo';
  const cub = PROF_ZANJA[transito] ?? 0.45;
  const d = Math.min(Math.max(Number(dMm) || 32, 25), 250) / 1000;
  const S = 300; // px por metro
  const X0 = 40; const Y0 = 46; // superficie
  const ancho = directo ? 0.6 : d + 0.6;
  const W = 1.2;
  const cx = X0 + (W / 2) * S;
  const X = (m) => cx + m * S; const Y = (m) => Y0 + m * S;
  const fondo = cub + d + 0.08;
  let c = '';
  // terreno natural y zanja rellena
  c += rect(X0, Y0, W * S, (fondo + 0.12) * S, 'fill="#c9a77c"');
  c += rect(X(-ancho / 2), Y0, ancho * S, fondo * S, 'fill="#dcc29b" stroke="#8a6a43" stroke-dasharray="4 3"');
  // superficie
  if (transito === 'vehicular') c += rect(X0, Y0 - 12, W * S, 12, 'fill="#555"') + t(X0 + 6, Y0 - 16, 'Calzada: tránsito vehicular o pesado', 'class="zs-c"');
  else c += rect(X0, Y0 - 6, W * S, 6, 'fill="#6a994e"') + t(X0 + 6, Y0 - 12, directo ? 'Terreno de la industria' : 'Vereda, jardín o tránsito liviano', 'class="zs-c"');
  // arena al fondo
  c += rect(X(-ancho / 2), Y(cub + d), ancho * S, 0.08 * S, 'fill="#f3dc8b"');
  if (directo) {
    // cable directamente enterrado, ladrillos o placa, cinta 20 a 30 cm sobre el cable
    const rc = Math.max(6, 0.02 * S);
    c += `<circle cx="${r1(cx)}" cy="${r1(Y(cub) + rc)}" r="${r1(rc)}" fill="#222"/>`;
    c += rect(X(-0.12), Y(cub - 0.07), 0.24 * S, 0.06 * S, 'fill="#b5523b" stroke="#7a2e1f"');
    c += ln(X(-0.25), Y(cub - 0.25), X(0.25), Y(cub - 0.25), 'stroke="#d62828" stroke-width="4" stroke-dasharray="10 5"');
    c += cotaV(X(-0.42), Y(cub - 0.3), Y(cub - 0.2), '20 a 30 cm', 'izq');
    c += t(X(0.28), Y(cub - 0.25) + 4, 'cinta de señalización', 'class="zs-c"') + t(X(0.15), Y(cub - 0.04) + 4, 'ladrillos o placa', 'class="zs-c"') + t(X(0.08), Y(cub) + rc + 5, 'cable', 'class="zs-c"');
    c += cotaV(X(0.62), Y(0), Y(cub), '1 m mín.');
  } else {
    const rd = Math.max(6, (d / 2) * S);
    const cy = Y(cub) + rd;
    // mortero coloreado sobre el ducto: 0,10 m de espesor y 0,30 m a cada lado
    c += rect(X(-ancho / 2), Y(cub - 0.1), ancho * S, 0.1 * S, 'fill="#d98b6a" stroke="#8c3b1f"');
    c += t(cx, Y(cub - 0.05) + 4, 'mortero coloreado 0,10 m', 'class="zs-c dg-b" text-anchor="middle"');
    c += ln(X(-ancho / 2 + 0.04), Y(cub - 0.13), X(ancho / 2 - 0.04), Y(cub - 0.13), 'stroke="#d62828" stroke-width="4" stroke-dasharray="10 5"');
    c += t(X(ancho / 2) + 6, Y(cub - 0.13) + 4, 'cinta de peligro eléctrico', 'class="zs-c"');
    c += `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(rd)}" fill="#e9eef3" stroke="#1d4ed8" stroke-width="3"/>`;
    c += t(X(ancho / 2) + 6, cy + 4, `ducto Ø ${fmt(d * 1000, 0)} mm (mín. 25 mm)`, 'class="zs-c"');
    c += t(X(ancho / 2) + 6, Y(cub + d + 0.04) + 8, 'cama de arena', 'class="zs-c"');
    c += cotaV(X(-ancho / 2) - 18, Y(0), Y(cub), `${fmt(cub)} m mín.`, 'izq');
    c += cotaH(X(-ancho / 2), X(-d / 2), Y(cub - 0.1) - 30, '0,30 m') + cotaH(X(d / 2), X(ancho / 2), Y(cub - 0.1) - 30, '0,30 m');
  }
  const alto = Y(fondo + 0.12) + 4;
  const alt = directo ? 'Corte de una zanja con cable directamente enterrado' : `Corte de la zanja con el ducto a ${fmt(cub)} m`;
  return marco(540, alto, c, alt);
}

export function svgCruce(dMm = 32) {
  // Corte transversal del ducto eléctrico en el punto del cruce: la otra tubería pasa por debajo
  const d = Math.min(Math.max(Number(dMm) || 32, 25), 250) / 1000;
  const S = 220; const X0 = 30; const Y0 = 40; const W = 2.1;
  const cx = X0 + (W / 2) * S;
  const X = (m) => cx + m * S; const Y = (m) => Y0 + m * S;
  const rd = Math.max(6, (d / 2) * S);
  const yd = 0.45; // ducto a la profundidad mínima peatonal
  let c = rect(X0, Y0, W * S, 1.35 * S, 'fill="#c9a77c"') + rect(X0, Y0 - 6, W * S, 6, 'fill="#6a994e"');
  c += rect(X(-0.5 - d / 2), Y(yd - 0.1), (1 + d) * S, 0.1 * S, 'fill="#d98b6a" stroke="#8c3b1f"');
  c += t(cx, Y(yd - 0.05) + 4, 'mortero coloreado 0,10 m', 'class="zs-c dg-b" text-anchor="middle"');
  c += cotaH(X(-0.5 - d / 2), X(-d / 2), Y(yd - 0.1) - 10, '0,50 m') + cotaH(X(d / 2), X(0.5 + d / 2), Y(yd - 0.1) - 10, '0,50 m');
  c += `<circle cx="${r1(cx)}" cy="${r1(Y(yd) + rd)}" r="${r1(rd)}" fill="#e9eef3" stroke="#1d4ed8" stroke-width="3"/>`;
  c += t(X(0.5 + d / 2) + 8, Y(yd) + rd + 4, 'ducto eléctrico', 'class="zs-c dg-b"');
  const yo = yd + d + 0.5; // tubería del otro servicio, que corre a lo largo del corte
  c += rect(X0, Y(yo), W * S, 0.12 * S, 'fill="#9cc3e6" stroke="#245" stroke-width="2"');
  c += t(X0 + 8, Y(yo + 0.06) + 4, 'tubería de agua potable, gas o alcantarillado', 'class="zs-c dg-b"');
  c += cotaV(cx, Y(yd) + 2 * rd, Y(yo), '0,50 m mín.') + t(cx + 7, (Y(yd) + 2 * rd + Y(yo)) / 2 + 20, 'o 0,20 m con 0,20 m de hormigón H15', 'class="zs-c"');
  return marco(X0 + W * S + 20, Y(1.35) + 10, c, 'Corte de un ducto eléctrico en el cruce con otra tubería');
}

export function svgCamaras() {
  // Planta: distancias entre cámaras (7.9.7.8 a 7.9.7.10)
  const W = 540; let c = '';
  const cam = (x, y, txt) => rect(x - 12, y - 12, 24, 24, 'fill="#888" stroke="#333" stroke-width="2"') + t(x, y + 30, txt, 'class="zs-c" text-anchor="middle"');
  const y1 = 40; const y2 = 195; const y3 = 290;
  // recto
  c += ln(40, y1, 500, y1, 'stroke="#1d4ed8" stroke-width="4"') + cam(40, y1, 'cámara') + cam(500, y1, 'cámara');
  c += t(270, y1 - 10, 'Tramo recto: hasta 120 m, ducto de 50 mm o más', 'class="zs-c dg-b" text-anchor="middle"');
  // con curvas
  c += `<path d="M40 ${y2} H160 Q200 ${y2} 225 ${y2 - 30} L270 ${y2 - 60} Q290 ${y2 - 75} 330 ${y2 - 75} H500" fill="none" stroke="#1d4ed8" stroke-width="4"/>` + cam(40, y2, 'cámara') + cam(500, y2 - 75, 'cámara');
  c += t(250, y2 + 6, 'Con curvas: hasta 90 m, máximo 2 curvas', 'class="zs-c dg-b"') + t(250, y2 + 22, 'de 60° o menos, radio ≥ 10 × Ø del ducto', 'class="zs-c"');
  // U corta
  c += `<path d="M60 ${y3 - 20} V${y3 + 20} H180 V${y3 - 20}" fill="none" stroke="#1d4ed8" stroke-width="4"/>`;
  c += t(60, y3 - 26, 'caja', 'class="zs-c" text-anchor="middle"') + t(180, y3 - 26, 'caja', 'class="zs-c" text-anchor="middle"');
  c += t(200, y3 + 4, 'Hasta 20 m: ducto en U, sin cámaras', 'class="zs-c dg-b"');
  return marco(W, y3 + 40, c, 'Planta de distancias entre cámaras');
}

export function diagramaZanja({ transito = 'peatonal', dMm = 32, cruce = true, camaras = true } = {}) {
  const directo = transito === 'directo';
  const items = directo ? [
    'Cable directamente enterrado solo en instalaciones industriales con personal calificado permanente (RIC N°04, 7.9.3). Fondo firme y liso, cable a 1 m mínimo de la superficie, más en cruces y paralelismos (7.9.3.1 a y b).',
    'Protección mecánica con ladrillos o cubiertas, y cinta de señalización entre 20 y 30 cm sobre el cable; se acepta una placa que cumpla las dos funciones (7.9.3.1 c).',
    'Uniones y derivaciones en cámaras, con mufas o cajas aprobadas (7.9.3.1 e).',
  ] : [
    `Profundidad mínima medida desde el nivel de piso hasta la parte superior del ducto más superficial: 0,45 m en veredas, jardines y tránsito peatonal o liviano; 0,80 m con tránsito vehicular o pesado, con las protecciones mecánicas necesarias (RIC N°04, 7.9.7.2).`,
    'Capa de mortero de cemento afinado y coloreado de 0,10 m de espesor que se extiende 0,30 m hacia ambos lados, y sobre el mortero una cinta que identifique el peligro eléctrico (7.9.7.12).',
    'Fondo de la excavación emparejado con una capa de arena y pendiente mínima de 0,25% hacia las cámaras (7.9.7.3). Ducto de 25 mm como mínimo (7.9.7.1), resistente a 750 N (tabla 4.28).',
    `${etiqueta('cri')} El RIC fija el espesor y el ancho del mortero, pero no su altura ni el espesor de la arena: el dibujo pone el mortero sobre el ducto y la zanja del ancho del mortero.`,
  ];
  if (cruce && !directo) items.push(`Cruce con agua potable, gas o alcantarillado: 0,50 m de separación mínima en cualquier sentido, o 0,20 m si el cruce se protege con 0,20 m de hormigón H15 o superior; mortero coloreado de 0,10 m como mínimo que se extiende 0,50 m hacia ambos lados (7.9.9.1 y 7.9.9.2). ${etiqueta('cri')} «Hacia ambos lados» se dibuja a cada lado del ducto, igual que en 7.9.7.12. En paralelismos, hormigón H15 o superior de 0,10 m, del ancho de los ductos más 0,20 m a cada lado, y ninguna tubería de otro servicio encima ni debajo (7.9.9.4).`);
  if (camaras && !directo) items.push('Cámaras: hasta 90 m entre ellas con máximo dos curvas de 60° o menos y radio de 10 veces el diámetro del ducto (7.9.7.8); hasta 120 m en tramo recto con ducto de 50 mm o más (7.9.7.9); en tramos de 20 m o menos el ducto puede formar una U sin cámaras (7.9.7.10).');
  return `<h4>📐 Corte de la zanja</h4>${svgZanja({ transito, dMm })}
    ${!directo && cruce ? `<h4>📐 Cruce con otros servicios</h4>${svgCruce(dMm)}` : ''}
    ${!directo && camaras ? `<h4>📐 Distancias entre cámaras (planta)</h4>${svgCamaras()}` : ''}
    ${nota(items)}`;
}

// ---------- 2. Corte del ducto con sus conductores (RIC N°04, 7.16.1.14 y tabla 4.21) ----------
// Acomoda los círculos por «gravedad»: cada conductor cae a la posición libre más baja dentro del ducto.
export function acomodarConductores(Dint, diametros) {
  const R = Dint / 2;
  const lista = diametros.map((d, i) => ({ i, r: d / 2 })).sort((a, b) => b.r - a.r);
  const paso = Math.max(0.25, Dint / 160);
  const puestos = [];
  let fuera = 0;
  for (const c of lista) {
    let mejor = null;
    const lim = R - c.r;
    if (lim < 0) { fuera++; continue; }
    for (let y = lim; y >= -lim; y -= paso) {
      const xm = Math.sqrt(Math.max(0, lim * lim - y * y));
      for (let x = -xm; x <= xm + 1e-9; x += paso) {
        if (puestos.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < (p.r + c.r - 1e-6) ** 2)) continue;
        if (!mejor || y > mejor.y + 1e-9 || (Math.abs(y - mejor.y) < 1e-9 && Math.abs(x) < Math.abs(mejor.x))) mejor = { x, y };
      }
      if (mejor && mejor.y - y > c.r * 2) break; // ya no habrá nada más bajo
    }
    if (mejor) puestos.push({ ...mejor, r: c.r, i: c.i }); else fuera++;
  }
  return { puestos, fuera };
}

const COLORES_COND = ['#1f4e9e', '#222', '#d62828', '#2e9d3a', '#f5f5f5', '#8a5a2b'];
export function svgCorteDucto({ Dint, conductores, pct, limite }) {
  const diam = conductores.flatMap((k, j) => Array.from({ length: Math.min(80, Math.round(k.cantidad) || 0) }, () => ({ d: Number(k.diametro), j })));
  if (!(Dint > 0) || !diam.length) return '';
  const { puestos, fuera } = acomodarConductores(Dint, diam.map((x) => x.d));
  const Wpx = 220; const k = (Wpx - 20) / Dint; const C = Wpx / 2;
  let c = `<circle cx="${C}" cy="${C}" r="${r1((Dint / 2) * k + 5)}" fill="#cfd6dd" stroke="#555" stroke-width="2"/><circle cx="${C}" cy="${C}" r="${r1((Dint / 2) * k)}" fill="#fff" stroke="#888"/>`;
  for (const p of puestos) {
    const j = diam[p.i].j;
    c += `<circle cx="${r1(C + p.x * k)}" cy="${r1(C + p.y * k)}" r="${r1(p.r * k - 0.6)}" fill="${COLORES_COND[j % COLORES_COND.length]}" fill-opacity=".85" stroke="#333" stroke-width="1"/>`;
  }
  const ok = pct == null || limite == null || pct <= limite;
  const lado = `${t(Wpx + 14, 40, `Ø interior ${fmt(Dint, 1)} mm`, 'class="zs-c dg-b"')}${t(Wpx + 14, 62, `${puestos.length} conductores dibujados`, 'class="zs-c"')}${pct != null ? t(Wpx + 14, 88, `Ocupación ${fmt(pct, 1)} %${limite != null ? ` (límite ${limite} %)` : ''}`, `class="zs-l" fill="${ok ? '#2e7d32' : '#c62828'}" style="fill:${ok ? '#2e7d32' : '#c62828'}"`) : ''}${fuera ? t(Wpx + 14, 112, `${fuera} no caben físicamente`, 'class="zs-p"') : ''}`;
  return marco(Wpx + 240, Wpx, c + lado, 'Corte del ducto con sus conductores', 'dg-ducto');
}

// ---------- 3. Esquemas TN-S y TT con el camino de la corriente de falla (RIC N°05, 6.4 y 6.5) ----------
export function svgEsquemaTierra({ esquema = 'tns' } = {}) {
  const tt = esquema === 'tt';
  const yL = 60; const yN = 100; const yPE = 140; const yT = 250; // fase, neutro, protección y tierra
  const W = 570;
  let c = '';
  // fuente (transformador de la distribuidora)
  c += `<circle cx="60" cy="${(yL + yN) / 2}" r="26" fill="#fff" stroke="#333" stroke-width="2"/><circle cx="60" cy="${(yL + yN) / 2 + 6}" r="26" fill="none" stroke="#333" stroke-width="2"/>`;
  c += t(60, 28, 'Transformador', 'class="zs-c dg-b" text-anchor="middle"') + t(60, 42, 'de la distribuidora', 'class="zs-c" text-anchor="middle"');
  // electrodo de la alimentación
  const pica = (x, y, txt, txt2, lado = false) => `${ln(x, y, x, y + 26, 'stroke="#2e7d32" stroke-width="3"')}${ln(x - 14, y + 26, x + 14, y + 26, 'stroke="#2e7d32" stroke-width="3"')}${ln(x - 9, y + 32, x + 9, y + 32, 'stroke="#2e7d32" stroke-width="3"')}${ln(x - 4, y + 38, x + 4, y + 38, 'stroke="#2e7d32" stroke-width="3"')}${lado
    ? `${t(x + 20, y + 30, txt, 'class="zs-c dg-b"')}${txt2 ? t(x + 20, y + 44, txt2, 'class="zs-c"') : ''}`
    : `${t(x, y + 56, txt, 'class="zs-c dg-b" text-anchor="middle"')}${txt2 ? t(x, y + 70, txt2, 'class="zs-c" text-anchor="middle"') : ''}`}`;
  // conductores
  const xTab = 250; const xDif = 350; const xCarga = 505;
  c += ln(86, yL, xCarga - 40, yL, 'stroke="#8a5a2b" stroke-width="3"') + t(100, yL - 6, 'L (fase)', 'class="zs-c"');
  c += ln(86, yN, xCarga - 40, yN, 'stroke="#1f4e9e" stroke-width="3"') + t(100, yN - 6, 'N (neutro)', 'class="zs-c"');
  if (tt) {
    c += ln(60, yN + 26, 60, yT - 40, 'stroke="#2e7d32" stroke-width="3"') + pica(60, yT - 40, 'Tierra de la', 'alimentación', true);
  } else {
    // tierra de servicio en la red (puesta a tierra del neutro de la distribuidora)
    c += ln(60, yN + 26, 60, yT - 40, 'stroke="#2e7d32" stroke-width="3"') + pica(60, yT - 40, 'Tierra del neutro', 'de la red');
  }
  // tablero principal
  c += rect(xTab - 60, 36, 120, yPE - 10, 'fill="none" stroke="#555" stroke-width="2" stroke-dasharray="6 4"');
  c += t(xTab, 30, 'Tablero principal', 'class="zs-c dg-b" text-anchor="middle"');
  c += ln(xTab + 30, yPE, xCarga, yPE, 'stroke="#2e7d32" stroke-width="3"') + t(xTab + 64, yPE + 16, 'PE (protección)', 'class="zs-c"');
  if (!tt) {
    // unión N–PE en el tablero principal y bajadas independientes al electrodo
    c += ln(xTab - 30, yN, xTab - 30, yPE, 'stroke="#555" stroke-width="3"') + ln(xTab - 30, yPE, xTab + 30, yPE, 'stroke="#2e7d32" stroke-width="3"');
    c += `<circle cx="${xTab - 30}" cy="${yN}" r="5" fill="#555"/><circle cx="${xTab - 30}" cy="${yPE}" r="5" fill="#555"/>`;
    c += t(xTab - 24, (yN + yPE) / 2 + 4, 'unión N–PE', 'class="zs-c dg-b"');
    c += `<path d="M${xTab - 42} ${yN} V${yT - 40}" stroke="#1f4e9e" stroke-width="3" fill="none"/><path d="M${xTab + 10} ${yPE} V${yT - 40}" stroke="#2e7d32" stroke-width="3" fill="none"/>`;
    c += ln(xTab - 42, yT - 40, xTab + 10, yT - 40, 'stroke="#2e7d32" stroke-width="3"') + pica(xTab - 16, yT - 40, 'Electrodo de la instalación', 'bajadas independientes');
  } else {
    // masas a su propio electrodo RA, separado del de la alimentación
    c += ln(xTab + 10, yPE, xTab + 30, yPE, 'stroke="#2e7d32" stroke-width="3"') + ln(xTab + 10, yPE, xTab + 10, yT - 40, 'stroke="#2e7d32" stroke-width="3"') + pica(xTab + 10, yT - 40, 'Electrodo de las masas (RA)', 'separado del de la alimentación', true);
  }
  // diferencial aguas abajo de la unión
  c += rect(xDif - 22, yL - 14, 44, yN - yL + 28, 'fill="#fff" stroke="#333" stroke-width="2"') + t(xDif, yL - 34, 'Diferencial', 'class="zs-c dg-b" text-anchor="middle"') + t(xDif, yL - 20, '30 mA máx.', 'class="zs-c" text-anchor="middle"');
  c += `<ellipse cx="${xDif}" cy="${(yL + yN) / 2}" rx="12" ry="${(yN - yL) / 2 + 8}" fill="none" stroke="#333"/>`;
  // carga con su masa
  c += rect(xCarga - 40, yL - 16, 80, yPE - yL + 32, 'fill="#eef2f6" stroke="#333" stroke-width="2" rx="6"') + t(xCarga, yL - 22, 'Equipo (masa)', 'class="zs-c dg-b" text-anchor="middle"');
  let falla;
  if (tt) {
    falla = `M${xCarga - 30} ${yL + 4} L${xCarga - 30} ${yPE - 8} L${xTab + 18} ${yPE - 8} L${xTab + 18} ${yT - 4} Q${(xTab + 70) / 2} ${yT + 80} 70 ${yT - 4} L70 ${yN + 30} L80 ${yL + 6}`;
  } else {
    falla = `M${xCarga - 30} ${yL + 4} L${xCarga - 30} ${yPE - 8} L${xTab - 22} ${yPE - 8} L${xTab - 22} ${yN + 8} L90 ${yN + 8} L80 ${yL + 6}`;
  }
  c += `<path d="${falla}" fill="none" stroke="#d62828" stroke-width="2.5" stroke-dasharray="7 5"/>`;
  c += `<path d="M${xCarga - 36} ${yL + 18} l12 6 -6 4 12 6" fill="none" stroke="#d62828" stroke-width="3"/>` + t(xCarga, yPE + 34, 'falla a masa', 'class="zs-p" text-anchor="middle"');
  const rojo = 'class="zs-c dg-b" text-anchor="middle" style="fill:#c62828"';
  c += tt ? t(W / 2, yT + 62, 'Falla: fase → masa → PE → RA → terreno →', rojo) + t(W / 2, yT + 78, 'tierra de la alimentación → neutro (pasa por el terreno)', rojo)
    : t(W / 2, yT + 62, 'Falla: fase → masa → PE → unión N–PE →', rojo) + t(W / 2, yT + 78, 'neutro → transformador (es un cortocircuito)', rojo);
  return marco(W, yT + 90, c, tt ? 'Esquema TT con el camino de la corriente de falla' : 'Esquema TN-S con el camino de la corriente de falla');
}

export function diagramaEsquemaTierra({ esquema = 'tns' } = {}) {
  const tt = esquema === 'tt';
  const items = tt ? [
    'TT: el neutro de la alimentación va a tierra y las masas de la instalación van a una puesta a tierra separada (RIC N°05, 6.5.1). La falla pasa por el terreno, por eso la corriente puede ser menor que un cortocircuito pero suficiente para tensiones peligrosas (6.5.2).',
    'Se cumple RA × Ia ≤ UL, y se protege con diferenciales de 30 mA o menos; los automáticos solo sirven si RA es muy baja (8.7.7.3 y 8.7.7.4).',
    'Todas las masas protegidas por un mismo dispositivo se unen a una misma toma de tierra (8.7.7.1).',
  ] : [
    'TN-S (neutralización): neutro y protección son conductores distintos en todo el esquema. Se unen solo en el electrodo y en el tablero principal, con bajadas independientes de tierra de servicio y de protección; el diferencial siempre va aguas abajo de esa unión (RIC N°05, 6.4.3 y 8.7.6.6).',
    'Una falla franca fase-masa es un cortocircuito: el bucle es solo de conductores metálicos (6.4.2). Se protege con automáticos o fusibles y con diferenciales de 30 mA o menos (8.7.6.3).',
    'Las viviendas usan TN-S (RIC N°10, 5.2 f).',
    `${etiqueta('cri')} El dibujo es unifilar y simplificado: muestra una fase, el empalme y el medidor no se dibujan, y la tierra del neutro de la red es la de la distribuidora.`,
  ];
  return `<h4>📐 ${tt ? 'Esquema TT' : 'Esquema TN-S'} y camino de la falla</h4>${svgEsquemaTierra({ esquema })}${nota(items)}`;
}

// ---------- 4. Corte del electrodo de tierra (RIC N°06, 5.15, 8.3.2 y 8.11) ----------
export function svgCorteElectrodo({ forma = 'barra', n = 1, L = 1.5, s, h = 0.6 } = {}) {
  const barras = forma === 'barra' || forma === 'linea' || forma === 'circulo' || forma === 'rectangulo';
  const nb = barras ? Math.min(Math.max(Math.round(Number(n) || 1), 1), 50) : 0;
  const Lb = Math.min(Math.max(Number(L) || 1.5, 0.5), 12);
  const hh = Math.min(Math.max(Number(h) || 0.6, 0), 2);
  const sep = nb > 1 ? Math.max(Number(s) || 2 * Lb, 0.3) : 0;
  const prof = Math.max(hh + (barras ? Lb : 0.2), 0.5);
  const Wc = 540; const Y0 = 50;
  const S = Math.min(300 / (prof + 0.4), 160); // escala vertical
  const Y = (m) => Y0 + m * S;
  const xc = 150; // camarilla y primera barra
  let c = rect(20, Y0, Wc - 40, (prof + 0.35) * S, 'fill="#c9a77c"') + rect(20, Y0 - 6, Wc - 40, 6, 'fill="#6a994e"');
  const hc = 0.4; // camarilla de la figura del anexo 6.2
  const wc = Math.max(0.16 * S, 16);
  c += rect(xc - wc / 2 - 3, Y0 - 4, wc + 6, hc * S + 4, 'fill="#ddd" stroke="#555" stroke-width="2"');
  c += t(xc, Y0 - 16, 'camarilla de registro', 'class="zs-c dg-b" text-anchor="middle"');
  c += t(xc - wc / 2 - 8, Y0 + hc * S - 2, '0,40 m mín.', 'class="zs-c" text-anchor="end"');
  if (hh > hc) c += ln(xc, Y(hc), xc, Y(hh), 'stroke="#b5651d" stroke-width="3"');
  let escala = true;
  if (barras) {
    // horizontal a la misma escala si cabe; si no, se acorta y se avisa
    const dx = nb > 1 ? Math.min(sep * S, 290) : 0;
    escala = nb < 2 || sep * S <= 290;
    const xs = nb > 1 ? [xc, xc + dx] : [xc];
    if (nb > 1) c += ln(xs[0], Y(hh), xs[1] + (nb > 2 ? 40 : 0), Y(hh), 'stroke="#b5651d" stroke-width="4"');
    for (const x of xs) c += rect(x - 4, Y(hh), 8, Lb * S, 'fill="#b5651d" stroke="#6b3a10"');
    if (nb > 2) c += t(xs[1] - 8, Y(hh) - 8, `hasta ${nb} barras …`, 'class="zs-c dg-b" text-anchor="end"');
    c += cotaV(xs.at(-1) + 30, Y(hh) + 8, Y(hh + Lb), `L = ${fmt(Lb)} m`);
    if (nb > 1) {
      const okSep = sep >= 2 * Lb - 1e-9;
      c += cotaH(xs[0], xs[1], Y(hh + Lb) + 18, `s = ${fmt(sep)} m (mín. 2 × L = ${fmt(2 * Lb)} m)${escala ? '' : ' · sin escala'}`, false);
      if (!okSep) c += t((xs[0] + xs[1]) / 2, Y(hh + Lb) + 54, 'Muy juntas: el RIC pide al menos el doble del largo', 'class="zs-p" text-anchor="middle"');
      c += t((xs[0] + xs[1]) / 2 + 30, Y(hh) + 18, 'unión de 16 mm² o más', 'class="zs-c" text-anchor="middle"');
    }
  } else {
    c += rect(xc, Y(hh) - 3, 340, 6, 'fill="#b5651d"');
    c += t(xc + 170, Y(hh) + 20, 'conductor de cobre desnudo enterrado', 'class="zs-c" text-anchor="middle"');
    const okH = hh >= 0.5 - 1e-9 && hh <= 1.0 + 1e-9;
    c += t(xc + 170, Y(hh) + 38, okH ? 'entre 0,5 y 1,0 m: cumple' : 'fuera de 0,5 a 1,0 m (anexo 6.2)', `class="${okH ? 'zs-c dg-b' : 'zs-p'}" text-anchor="middle"`);
  }
  c += cotaV(xc + wc / 2 + 22, Y(0), Y(hh), `${fmt(hh)} m`);
  return marco(Wc, Y(prof + 0.35) + (nb > 1 ? 40 : 8), c, barras ? 'Corte lateral de las barras de tierra' : 'Corte lateral del conductor enterrado');
}

export function diagramaElectrodo(d) {
  const barras = ['barra', 'linea', 'circulo', 'rectangulo'].includes(d.forma);
  const items = [
    'Todo sistema de puesta a tierra tiene un punto accesible de medición: camarilla de 160 mm de diámetro como mínimo, o caja o cámara de 30 × 30 cm como mínimo (RIC N°06, 5.15). La figura del anexo 6.2 dibuja la camarilla de 0,40 m de alto como mínimo (y Ø 100 mm, pero manda el texto del 5.15: 160 mm).',
    barras ? 'Si se necesita más de una barra, la distancia entre ellas es como mínimo el doble del largo de cada una, y el conductor de unión entre barras es de 16 mm² o más (8.3.2).' : null,
    barras ? `${etiqueta('cri')} El RIC no fija la profundidad de la cabeza de la barra: se dibuja la que escribiste.` : 'Conductor desnudo en línea, radial, en malla o en anillo enterrado entre 0,5 y 1,0 m (medida de la figura del anexo 6.2, al que remite el 8.3.1; el texto no la escribe). Las mallas nunca a menos de 0,5 m (8.11).',
    'Electrodos y conductores desnudos de cobre nuevo; prohibido aluminio, fierro o acero sin protección en contacto con el suelo (8.9).',
    d.forma === 'circulo' || d.forma === 'rectangulo' ? `${etiqueta('app')} El corte muestra solo las barras vecinas; la planta de arriba muestra todas.` : null,
  ];
  return `<h4>📐 Corte lateral</h4>${svgCorteElectrodo(d)}${nota(items)}`;
}

// ---------- 5. Cajas de empalme (RIC N°01, 7.8.4, 7.9.1 y anexos 1.1 y 1.2) ----------
export function svgEmpalmeElevacion() {
  const S = 130; const X0 = 40; const Y0 = 20 + 2.5 * S; // piso
  const X = (m) => X0 + m * S; const Y = (m) => Y0 - m * S;
  const anchoMuro = 2.3;
  let c = rect(X0, Y(2.5), anchoMuro * S, 2.5 * S, 'fill="#f1ece4"');
  c += ln(X0, Y0, X(anchoMuro), Y0, 'class="zs-piso"') + ln(X0, Y(2.5), X0, Y0, 'class="zs-muro"') + ln(X(anchoMuro), Y(2.5), X(anchoMuro), Y0, 'class="zs-muro"');
  // franja permitida
  c += rect(X(0.2), Y(2.1), (anchoMuro - 0.4) * S, 1.3 * S, 'fill="#f6c445" fill-opacity=".35" stroke="#b8860b" stroke-dasharray="6 4"');
  // cajas
  const cajas = [[0.3, 1.55], [0.9, 1.55], [1.5, 1.55], [0.3, 0.85], [0.9, 0.85], [1.5, 0.85]];
  for (const [x, y] of cajas) c += rect(X(x), Y(y + 0.5), 0.42 * S, 0.5 * S, 'fill="#fff" stroke="#333" stroke-width="2" rx="3"') + `<circle cx="${r1(X(x + 0.21))}" cy="${r1(Y(y + 0.28))}" r="9" fill="none" stroke="#555"/>`;
  c += cotaV(X(anchoMuro) + 16, Y(0.8), Y0, '0,80 m mín.');
  c += cotaV(X(anchoMuro) + 110, Y(2.1), Y0, '2,10 m máx.');
  c += cotaH(X0, X(0.2), Y(2.25), '') + cotaH(X(anchoMuro - 0.2), X(anchoMuro), Y(2.25), '') + t(X(anchoMuro / 2), Y(2.25) + 4, '↔ 20 cm mín. a cada pared ↔', 'class="zs-c dg-b" text-anchor="middle"');
  c += t(X(anchoMuro / 2), Y0 + 18, 'piso terminado', 'class="zs-c" text-anchor="middle"');
  return marco(X(anchoMuro) + 200, Y0 + 26, c, 'Elevación de las cajas de empalme en un recinto o armario');
}

export function svgEmpalmePlanta() {
  // Recinto de empalmes concentrados: 1,10 m libres frente a las cajas, muro de 1,50 m mín., puerta hacia afuera
  const S = 110; const X0 = 40; const Y0 = 50;
  const X = (m) => X0 + m * S; const Y = (m) => Y0 + m * S;
  const A = 2.2; const B = 1.65;
  let c = rect(X0, Y0, A * S, B * S, 'fill="#f1ece4" stroke="#333" stroke-width="5"');
  c += rect(X(0.2), Y0 + 3, (A - 0.4) * S, 0.25 * S, 'fill="#fff" stroke="#333" stroke-width="2"') + t(X(A / 2), Y(0.17), 'cajas de empalme', 'class="zs-c dg-b" text-anchor="middle"');
  c += rect(X(0.2), Y(0.28), (A - 0.4) * S, 1.1 * S, 'fill="#f6c445" fill-opacity=".45"');
  c += cotaV(X(A) + 18, Y(0.28), Y(1.38), '1,10 m libres hasta');
  c += t(X(A) + 25, Y(0.83) + 18, 'la pared opuesta', 'class="zs-c dg-b"');
  c += cotaH(X(0.2), X(A - 0.2), Y0 - 16, 'muro con medidores: 1,50 m mín.');
  // puerta abriendo hacia afuera
  c += rect(X(0.6), Y(B) - 3, 0.8 * S, 6, 'fill="#f1ece4"') + ln(X(0.6), Y(B), X(0.6), Y(B) + 0.8 * S, 'stroke="#333" stroke-width="3"') + `<path d="M${X(1.4)} ${Y(B)} A${0.8 * S} ${0.8 * S} 0 0 1 ${X(0.6)} ${Y(B) + 0.8 * S}" fill="none" stroke="#333" stroke-dasharray="5 4"/>`;
  c += t(X(1.5), Y(B) + 30, 'puerta hacia afuera,', 'class="zs-c"') + t(X(1.5), Y(B) + 45, 'con cerradura', 'class="zs-c"');
  c += t(X(0.25), Y(B - 0.12), '💡 emergencia 5 lux, 2 h', 'class="zs-c"');
  return marco(X(A) + 190, Y(B) + 0.8 * S + 14, c, 'Planta del recinto de empalmes concentrados');
}

export function svgEmpalmeUbicacion() {
  const S = 9; const cx = 300; const y0 = 60; // línea de cierre
  let c = rect(20, 10, 560, y0 - 10, 'fill="#ddd"') + t(300, 34, 'calle', 'class="zs-c" text-anchor="middle"');
  c += ln(20, y0, 580, y0, 'stroke="#555" stroke-width="3" stroke-dasharray="8 4"') + t(26, y0 + 14, 'cierre de la propiedad', 'class="zs-c"');
  c += `<path d="M${cx - 15 * S} ${y0} A${15 * S} ${15 * S} 0 0 0 ${cx + 15 * S} ${y0} Z" fill="#7fb8ee" fill-opacity=".35" stroke="#1d4ed8" stroke-dasharray="6 4"/>`;
  c += rect(cx - 6, y0 - 4, 12, 8, 'fill="#333"') + t(cx, y0 - 8, 'puerta de acceso desde la vía pública', 'class="zs-c dg-b" text-anchor="middle"');
  c += ln(cx, y0, cx + 15 * S * Math.cos(Math.PI / 5), y0 + 15 * S * Math.sin(Math.PI / 5), 'class="zs-cota"') + t(cx + 60, y0 + 60, '15 m', 'class="zs-c dg-b"');
  // casa dentro y casa fuera
  c += rect(cx - 70, y0 + 80, 100, 50, 'fill="#fff" stroke="#333" stroke-width="2"') + rect(cx - 20, y0 + 76, 14, 8, 'fill="#d62828"') + t(cx - 20, y0 + 146, 'fachada dentro: medidor en la fachada principal', 'class="zs-c" text-anchor="middle"');
  c += rect(cx + 120, y0 + 150, 90, 45, 'fill="#fff" stroke="#333" stroke-width="2"') + t(cx + 165, y0 + 210, 'fachada fuera del semicírculo:', 'class="zs-c" text-anchor="middle"') + t(cx + 165, y0 + 224, 'junto al cierre (poste o nicho)', 'class="zs-c" text-anchor="middle"');
  c += ln(cx + 190, y0, cx + 190, y0 + 22, 'stroke="#555" stroke-width="5"') + rect(cx + 183, y0 + 6, 14, 8, 'fill="#d62828"');
  return marco(600, y0 + 236, c, 'Ubicación de la caja de empalme respecto de la puerta de acceso');
}

export function diagramaEmpalme() {
  return `<h4>📐 Dónde va la caja de empalme</h4>${svgEmpalmeUbicacion()}
    ${nota([
    'Casa u otro recinto con empalme único: la unidad de medida va en la fachada principal, con vista frontal desde la vía pública, fácil de leer desde fuera de la propiedad y sin que terceros puedan manipularla, dentro de un semicírculo de radio no superior a 15 m con centro en la puerta de acceso desde la vía pública (RIC N°01, 7.2 y anexo 1.1).',
    'Si la fachada queda fuera de esa zona, se ubica en un punto próximo a la línea de cierre, en una estructura construida o instalada solo para eso (7.3); el anexo 1.1 nombra un poste cerca del cierre o un nicho.',
    'En zonas rurales donde no se puede cumplir, y con telemedida, la ubicación se acuerda con la distribuidora (7.4 y 7.5). Las acometidas no pueden atravesar propiedades vecinas salvo servidumbre de paso (7.1).',
    'El ducto del alimentador entre el medidor y el primer tablero debe permitir aumentar un 100% la sección instalada, y nunca bajo 32 mm (7.15). No se deriva desde ese alimentador (7.19).',
    `${etiqueta('cri')} El RIC no fija la altura de la caja de un empalme individual: la da el estándar constructivo de tu distribuidora (5.1), que está en la lista de abajo. Las alturas de la figura siguiente son para cajas en recintos y armarios de empalmes.`,
  ])}
    <h4>📐 Cajas en recintos o armarios de empalmes</h4>${svgEmpalmeElevacion()}
    ${svgEmpalmePlanta()}
    ${nota([
    'Ninguna caja con su borde inferior bajo 0,80 m ni su borde superior sobre 2,10 m, medidos desde el piso terminado, y a 20 cm como mínimo de las paredes colindantes. Vale para recintos de empalmes concentrados y para armarios de empalmes distribuidos o mixtos (RIC N°01, 7.8.4, 7.9.1 y anexo 1.2).',
    'En el recinto de concentración: muro ocupado por medidores de 1,50 m de ancho como mínimo, 1,10 m libres desde la parte más saliente de las cajas hasta la pared opuesta, y puerta que abre hacia afuera con cerradura (7.8.4). Junto a la entrada, equipo autónomo de alumbrado de emergencia de 2 h y 5 lux como mínimo (7.8.8).',
    'Se deja además un 15% de superficie disponible para empalmes futuros (7.8.5 y 7.9.2). Unidades de medida de alumbrado público o de carga de vehículos eléctricos en bienes de uso público: 2,5 m de altura mínima (7.23).',
    `${etiqueta('cri')} Las cajas, el ancho del recinto y la puerta están dibujados a modo de ejemplo; las cotas son las del RIC.`,
  ])}`;
}

// ---------- 6. Distancias de aproximación por choque eléctrico (NFPA 70E 2021, 130.4) ----------
export function svgDistancias({ fijo, restringido, evitarContacto = false } = {}) {
  if (fijo == null) return '';
  const maxD = Math.max(fijo, 0.3) * 1.1;
  const S = Math.min(150 / maxD, 200);
  const X0 = 60; const Yc = 30 + maxD * S; // parte energizada en el frente del tablero
  let c = rect(X0 - 30, 20, 30, 2 * maxD * S + 20, 'fill="#888" stroke="#333"') + t(X0 - 15, 14, 'tablero', 'class="zs-c dg-b" text-anchor="middle"');
  const arco = (r, fill, stroke) => `<path d="M${X0} ${r1(Yc - r * S)} A${r1(r * S)} ${r1(r * S)} 0 0 1 ${X0} ${r1(Yc + r * S)} Z" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
  c += arco(fijo, '#f6c445', '#b8860b');
  if (restringido > 0) c += arco(restringido, '#e07a5f', '#b23a1f');
  c += `<circle cx="${X0}" cy="${Yc}" r="7" fill="#d62828" stroke="#fff" stroke-width="2"/>`;
  c += cotaH(X0, X0 + fijo * S, Yc - fijo * S * 0.6, `limitado ${fmt(fijo, 1)} m`);
  if (restringido > 0) c += ln(X0, Yc, X0 + restringido * S, Yc, 'class="zs-cota"') + t(X0 + restringido * S + 6, Yc + 4, `restringido ${fmt(restringido, 1)} m`, 'class="zs-c dg-b"');
  else if (evitarContacto) c += t(X0 + 12, Yc + 4, 'restringido: evitar contacto', 'class="zs-c dg-b"');
  c += t(X0 + 6, Yc + fijo * S + 18, 'parte energizada expuesta (punto rojo)', 'class="zs-c"');
  return marco(X0 + maxD * S + 150, Yc + maxD * S + 30, c, 'Planta de los límites de aproximación alrededor de una parte energizada', 'dg-chico');
}

export function diagramaDistancias(l) {
  if (!l || l.noEspecificado || l.fijo == null) return '';
  const sw = (col) => `<span class="zs-sw" style="background:${col}"></span>`;
  return `<h4>📐 Límites alrededor de la parte energizada (planta)</h4>${svgDistancias(l)}
    <ul class="note dg-notas"><li>${etiqueta('cri')} Fuera del límite limitado no hay restricción por choque eléctrico: las de 130.4(F) y 130.4(G) rigen desde ese límite hacia adentro.</li>
    <li>${sw('#f6c445')} Entre el límite limitado y el restringido: una persona no calificada solo entra avisada y acompañada por una persona calificada (130.4(F)).</li>
    <li>${sw('#e07a5f')} Dentro del límite restringido: solo personas calificadas, con aislación y permiso de trabajo energizado (130.4(G)).</li>
    ${l.movil != null ? `<li>Si el conductor expuesto es móvil (línea aérea), el límite limitado sube a ${fmt(l.movil, 1)} m (tabla 130.4(E), columna 2).</li>` : ''}
    <li>${etiqueta('cri')} El dibujo es una planta frente al tablero; los límites son esferas alrededor de la parte energizada, también hacia arriba y hacia abajo. El límite de arco (130.5(E)) es aparte: calcúlalo en Energía de arco y respeta el mayor.</li></ul>`;
}
