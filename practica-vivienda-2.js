// Modo práctica, ruta Vivienda, niveles 6 a 10: enchufes, baño, cocina, patio y pruebas de entrega. Siguen a los de
// practica-vivienda-1.js. Las citas del RIC se contrastaron con el texto de los pliegos.
import { punto, redes, corrientes, malColor, revisaOrden, ordenMal, num, enLista, elegida } from './practica-motor.js';
import * as D from './practica-dibujos.js';
import { caidaTension, centrosMaximos, RHO_CAIDA_CU, X_CAIDA } from './calc.js';
import { caidaAlim } from './practica-vivienda-1.js';

const { texto, rect, circ, linea, trazo, corre, HILOS, TINTA, GRIS } = D;

// ============================== 6. Enchufes ==============================
// Piezas del plano, en metros. cubre: metros de muro que atiende cada enchufe (la cocina va por cantidad)
export const PIEZAS6 = [
  { id: 'liv', n: 'Living', a: 5, b: 4, x: 16, y: 22, max: 8, tx: 92, ty: 62 },
  { id: 'dor', n: 'Dormitorio', a: 3.2, b: 3, x: 248, y: 22, max: 6, tx: 315, ty: 46 },
  { id: 'coc', n: 'Cocina', a: 3.2, b: 2.4, x: 248, y: 172, max: 6, tx: 315, ty: 232 },
];
export const perimetro = (p) => 2 * (p.a + p.b);
export const enchufesMin = (p) => (p.id === 'coc' ? 3 : Math.ceil(perimetro(p) / 8 - 1e-9));
const CENTROS16 = centrosMaximos({ In: 16, V: 220, Pcentro: 250 }).n;
function dibPlanta(r, { viva = false, hecho = false } = {}) {
  const E = 42; const INI = 0.7; let s = D.fondoPared(288, { tono: '#f4efe6' }); const alfombra = rect(146, 66, 48, 48, { f: '#ead9bd', b: '#b89b6c', r: 24 });
  for (const p of PIEZAS6) {
    const w = p.a * E; const h = p.b * E; const { x, y } = p; const largo = 2 * (w + h); const k = r[p.id]; const P = perimetro(p);
    s += rect(x, y, w, h, { f: '#fff', b: '#94a3b8', g: 6, r: 2 });
    // Muebles, para ubicarse
    if (p.id === 'liv') s += rect(x + 14, y + h - 46, 92, 30, { f: '#cfdcea', b: '#7f97b0', r: 6 }) + alfombra;
    if (p.id === 'dor') s += rect(x + 34, y + 54, 66, 60, { f: '#d9e6d5', b: '#86a37c', r: 6 }) + rect(x + 40, y + 60, 54, 15, { f: '#fff', b: '#86a37c', r: 5 });
    if (p.id === 'coc') s += rect(x + 5, y + 5, w - 10, 22, { f: '#e2e8f0', b: '#94a3b8', r: 2 });
    // Muro cubierto por los enchufes: 8 m por cada uno
    const vuelta = `H${x + w} V${y + h} H${x} V${y}`; const cubre = Math.min(1, (k * 8) / P);
    if (p.id !== 'coc') s += `<path d="M${x} ${y} ${vuelta}" fill="none" stroke="#e0584f" stroke-width="4" stroke-dasharray="4 5"/><path d="M${x} ${y} ${vuelta} ${vuelta}" fill="none" stroke="#2f9e5b" stroke-width="5" stroke-dasharray="${(largo * cubre).toFixed(1)} ${3 * largo}" stroke-dashoffset="${-INI * E}"/>`;
    const en = (t) => { let d = ((t + INI / P) % 1) * largo; if (d < w) return [x + d, y]; d -= w; if (d < h) return [x + w, y + d]; d -= h; if (d < w) return [x + w - d, y + h]; d -= w; return [x, y + h - d]; };
    const falta = viva && k < enchufesMin(p); const cordon = (d) => trazo(d, { c: '#7a2e06', g: 5 }) + trazo(d, { c: '#ff9f1c', g: 3 }) + corre(d, '#fff', 1.6);
    if (falta && p.id === 'liv') s += cordon('M213 22 C214 58 204 74 170 90 S70 116 26 106') + `<g opacity="0.7">${alfombra}</g>` + D.late(D.resplandor(170, 90, 22, { c: '#ff5a36', o: 0.9 })) + rect(20, 86, 8, 40, { f: '#1f2933', b: '#0b1520', g: 1.4, r: 2 });
    if (falta && p.id === 'dor') s += cordon('M382 85 C364 88 374 142 340 142 S262 148 265 98') + circ(265, 92, 7, { f: D.LUZ, b: '#8a6500', g: 1.6 });
    // Con enchufes de sobra, cada aparato queda al lado del suyo
    if (hecho && p.id === 'liv') s += rect(20, 86, 8, 40, { f: '#1f2933', b: '#0b1520', g: 1.4, r: 2 }) + D.late(`<path d="M30 90 L64 78 V134 L30 122 Z" fill="${D.LUZ}" opacity="0.45"/>`);
    if (hecho && p.id === 'dor') s += D.resplandor(265, 92, 20) + circ(265, 92, 7, { f: D.LUZ, b: '#8a6500', g: 1.6 });
    for (let i = 0; i < k; i++) {
      const [ex, ey] = p.id === 'coc' ? [x + (w * (i + 0.5)) / k, y + 16] : en(k * 8 <= P ? ((i + 0.5) * 8) / P : (i + 0.5) / k);
      s += rect(ex - 9, ey - 9, 18, 18, { f: '#fff', b: '#12324f', g: 2, r: 4 }) + [-4, 0, 4].map((q) => circ(ex + q, ey, 1.4, { f: TINTA, g: 0.4 })).join('');
    }
    if (falta) s += (p.id === 'coc' ? D.chispa(x + w / (2 * k), y + 14, 0.9) : '') + D.etiqueta(...{ liv: [x + 105, y + 112, 'Alargador bajo la alfombra'], dor: [x + w / 2, y + 99, 'Alargador'], coc: [x + w / 2, y + 41, 'Enchufe recargado'] }[p.id], { f: D.MAL });
    s += texto(p.tx, p.ty, p.n, { a: 'middle', b: true }) + texto(p.tx, p.ty + 15, p.id === 'coc' ? `${num(p.a)} × ${num(p.b)} m` : `perímetro ${num(P)} m`, { s: 11.5, a: 'middle', c: GRIS });
  }
  const n = r.liv + r.dor; const ok = n <= CENTROS16;
  s += texto(14, 230, 'Circuito de living y dormitorio', { s: 12, b: true }) + rect(14, 238, 190, 16, { f: '#e2e8f0', b: '#94a3b8', g: 1.2, r: 8 }) + `<rect x="14" y="238" width="${Math.min(190, (190 * n) / 14)}" height="16" rx="8" fill="${ok ? '#2f9e5b' : '#c62828'}"/>` + linea(14 + (190 * CENTROS16) / 14, 233, 14 + (190 * CENTROS16) / 14, 259, { g: 2 });
  s += texto(14, 274, `${n} centros. En 16 A caben ${CENTROS16}`, { s: 12, c: ok ? TINTA : D.MAL, b: !ok }) + (viva && !ok ? D.late(texto(109, 250, 'El automático corta', { s: 12, a: 'middle', b: true, c: '#fff' })) : '');
  return { h: 288, cuerpo: s, alt: `Plano de la casa. Enchufes en el living: ${r.liv}. En el dormitorio: ${r.dor}. En la cocina: ${r.coc}.` };
}
const B6 = {
  F: { x: 156, y: 62, n: 'F', d: 'abajo', de: 'Fase que llega a la caja' }, N: { x: 200, y: 62, n: 'N', d: 'abajo', de: 'Neutro que llega a la caja' }, PE: { x: 244, y: 62, n: 'PE', d: 'abajo', de: 'Protección que llega a la caja' },
  aL: { x: 48, y: 206, n: 'L', l: 'abajo', d: 'arriba', de: 'Borne L del enchufe 1' }, aT: { x: 96, y: 206, n: '⏚', l: 'abajo', d: 'arriba', de: 'Borne central, de tierra, del enchufe 1' }, aN: { x: 144, y: 206, n: 'N', l: 'abajo', d: 'arriba', de: 'Borne N del enchufe 1' },
  bL: { x: 256, y: 206, n: 'L', l: 'abajo', d: 'arriba', de: 'Borne L del enchufe 2' }, bT: { x: 304, y: 206, n: '⏚', l: 'abajo', d: 'arriba', de: 'Borne central, de tierra, del enchufe 2' }, bN: { x: 352, y: 206, n: 'N', l: 'abajo', d: 'arriba', de: 'Borne N del enchufe 2' },
};
// Lo que muestra un probador de enchufes: a qué quedó unido cada alvéolo
export function estadoToma(red, t) {
  const de = (b) => (red.juntos(b, 'F') ? 'F' : red.juntos(b, 'N') ? 'N' : red.juntos(b, 'PE') ? 'PE' : ''); const [L, T, N] = [de(`${t}L`), de(`${t}T`), de(`${t}N`)];
  const par = L + N;
  return { L, T, N, energia: ['FN', 'NF'].includes(par), invertido: par === 'NF', porTierra: ['FPE', 'PEF'].includes(par), carcasa: T };
}
function dibTomas(r, { viva = false } = {}) {
  const red = redes(r); const corto = viva && (red.juntos('F', 'N') || red.juntos('F', 'PE'));
  let s = D.fondoPared(300) + D.cuerpo(126, 22, 148, 64, { f: '#f1f5f9', b: '#94a3b8', r: 10 }) + texto(284, 50, 'Caja: viene', { s: 12, b: true }) + texto(284, 65, 'del tablero', { s: 12, b: true });
  [['a', 14, 'Enchufe 1'], ['b', 222, 'Enchufe 2']].forEach(([t, x, nombre]) => {
    const e = estadoToma(red, t);
    s += D.cuerpo(x, 176, 164, 112, { f: '#eef2f6', r: 12 }) + texto(x + 82, 252, `${nombre}, por atrás`, { s: 12, a: 'middle', b: true });
    const [txt, f] = !viva || corto ? ['Sin energía', '#64748b'] : e.carcasa === 'F' ? ['Tierra con 220 V', D.MAL] : e.porTierra ? ['Vuelve por la tierra', D.MAL] : !e.energia ? ['Sin energía', D.MAL] : !e.carcasa ? ['Falta la tierra', D.MAL] : e.carcasa === 'N' ? ['Tierra al neutro', D.MAL] : e.invertido ? ['Fase y neutro cambiados', '#b45309'] : ['Correcto', D.BIEN];
    s += D.etiqueta(x + 82, 274, txt, { f });
  });
  if (corto) s += D.chispa(200, 128, 1.8);
  return { h: 300, cuerpo: s, alt: `Una caja y dos enchufes vistos por atrás, con ${r.length} cables.` };
}
const V6 = {
  id: 'v6', titulo: 'Dónde enchufar', sub: 'Cantidad y conexión de los enchufes', pieza: 'Los enchufes',
  orden: 'La dueña trabaja en la casa y no quiere alargadores. Decide cuántos enchufes van en cada pieza y después conéctalos.',
  datos: [['Living', '5 × 4 m, perímetro 18 m'], ['Dormitorio', '3,2 × 3 m, perímetro 12,4 m'], ['Living y dormitorio', 'Un circuito de 16 A'], ['Cocina', 'Su propio circuito']],
  etapas: [
    {
      tipo: 'ajustar', titulo: 'Decide cuántos van', pide: 'Cambia la cantidad de enchufes dobles por pieza. En verde, el muro que ya tiene un enchufe cerca.', boton: 'Revisar la cantidad', logro: 'Se acabaron los alargadores.',
      controles: PIEZAS6.map((p) => ({ id: p.id, n: p.n, t: 'rango', min: 1, max: p.max, paso: 1, u: 'enchufes', u1: 'enchufe' })), inicial: { liv: 1, dor: 1, coc: 1 }, dibujo: dibPlanta, solucion: { liv: 3, dor: 2, coc: 3 },
      pistas: ['En living y dormitorio la cantidad depende del perímetro: uno por cada 8 m, y la fracción que sobra también cuenta.', 'En la cocina la cantidad mínima es fija.'],
      revisar(r) {
        const [liv, dor, coc] = PIEZAS6; const n = r.liv + r.dor;
        return [
          punto(r.liv >= enchufesMin(liv), 'El living tiene los enchufes que necesita', `El muro mide 18 m y pusiste ${r.liv}. La tele termina con un alargador debajo de la alfombra.`, 'Va un enchufe doble o triple por cada 8 m de perímetro o fracción (RIC N°10, 5.2.2 b). En 18 m hay dos tramos de 8 m y una fracción: son 3.'),
          punto(r.dor >= enchufesMin(dor), 'El dormitorio tiene los enchufes que necesita', `El muro mide 12,4 m y pusiste ${r.dor}.`, 'Un tramo de 8 m y una fracción de 4,4 m: son 2 enchufes dobles o triples (RIC N°10, 5.2.2 b).'),
          punto(r.coc >= enchufesMin(coc), 'La cocina tiene los enchufes que necesita', `Con ${r.coc} no alcanza para el refrigerador, el hervidor y el microondas.`, 'En la cocina van a lo menos tres enchufes dobles o triples del tipo 10/16 A (RIC N°10, 5.2.2 c).'),
          punto(n <= CENTROS16, 'El circuito de 16 A trabaja dentro de su capacidad', `Sumaste ${n} enchufes en un circuito donde caben ${CENTROS16}.`, 'Cada enchufe cuenta como 250 W (RIC N°10, 5.1.4.6) y la suma llega hasta el 90 % de la capacidad del circuito (RIC N°10, 5.1.4.4).'),
        ];
      },
    },
    {
      tipo: 'cablear', titulo: 'Conecta dos enchufes', pide: 'Lleva fase, neutro y protección a los dos enchufes. Puedes pasar de uno a otro.', boton: 'Energizar y probar', logro: 'Los dos enchufes tienen fase, neutro y tierra.',
      bornes: B6, hilos: ['F', 'N', 'PE'], dibujo: dibTomas,
      // Con un aparato prendido en cada enchufe
      vivos: (r) => { const red = redes(r); return red.juntos('F', 'N') || red.juntos('F', 'PE') ? [] : corrientes(r, { F: 220, N: 0, PE: 0 }, [['aL', 'aN', 100], ['bL', 'bN', 100]]); },
      solucion: [{ a: 'F', b: 'aL', k: 'F' }, { a: 'PE', b: 'aT', k: 'PE' }, { a: 'N', b: 'aN', k: 'N' }, { a: 'aL', b: 'bL', k: 'F' }, { a: 'aT', b: 'bT', k: 'PE' }, { a: 'aN', b: 'bN', k: 'N' }],
      pistas: ['El alvéolo del centro es la tierra de protección.', 'Son tres conductores por enchufe. Cuenta los cables antes de energizar.'],
      revisar(r) {
        const red = redes(r); const corto = red.juntos('F', 'N') || red.juntos('F', 'PE'); const [a, b] = ['a', 'b'].map((t) => estadoToma(red, t)); const los = [a, b];
        const conT = los.every((e) => e.carcasa === 'PE'); const viva = los.some((e) => e.carcasa === 'F'); const alNeutro = red.juntos('N', 'PE') || los.some((e) => e.carcasa === 'N');
        const mal = [...malColor(r, red, 'F', ['F']), ...malColor(r, red, 'N', ['N']), ...malColor(r, red, 'PE', ['PE'])];
        return [
          punto(!corto, 'El circuito está libre de cortos', '¡Chispazo! La fase quedó unida con el neutro o con la tierra y el automático corta apenas lo subes.', 'La aislación se mide entre fase, neutro y protección (RIC N°19, 7.3.1), antes de la puesta en servicio (RIC N°19, sección 8). Este corto ya se nota con un probador de continuidad.'),
          punto(corto ? null : los.every((e) => e.energia), 'Los dos enchufes tienen energía', los.some((e) => e.porTierra) ? 'Usaste la tierra como neutro. Funciona un segundo: apenas conectas algo, la corriente vuelve por la tierra y el diferencial corta.' : 'Enchufas el cargador y no pasa nada: a uno de los enchufes le falta la fase o el neutro.', 'Criterio: cada enchufe necesita fase, neutro y protección, aunque pases de uno a otro. Las uniones pueden ir en la caja del enchufe si tiene 3 entradas o menos y queda espacio (RIC N°10, 5.1.2.3).'),
          punto(corto || (!conT && !viva && alNeutro) ? null : conT, 'Los dos enchufes tienen tierra', viva ? 'Conectaste la fase al borne de tierra. La carcasa del refrigerador queda con 220 V apenas lo enchufan.' : 'El refrigerador tiene una falla y su carcasa queda con 220 V. Sin tierra nada corta hasta que alguien lo toca.', 'Las partes metálicas de los equipos se conectan a la tierra de protección (RIC N°06, 7.2).'),
          punto(corto ? null : !alNeutro, 'La tierra y el neutro van separados', 'La carcasa quedó unida al neutro. Si el neutro se corta aguas arriba, la carcasa queda con 220 V. Y el diferencial corta sin motivo aparente.', 'Neutro y protección se unen solo antes del diferencial (RIC N°05, 6.4.3).'),
          punto(!mal.length, 'Cada conductor lleva su color', 'El próximo que abra la caja va a creer que un cable con tensión es neutro o tierra.', 'Fase 1 azul, neutro blanco y protección verde o verde con amarillo (RIC N°04, 5.32). El verde es solo para protección (RIC N°04, 5.33).'),
          punto(!los.some((e) => e.invertido), 'Fase y neutro quedan al mismo lado en los dos', 'Funciona igual, pero el probador avisa que están cambiados.', 'Criterio: el RIC no fija a qué lado va la fase en el enchufe. Mantén el mismo lado en toda la casa, para que medir sea simple.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['Un enchufe doble o triple por cada 8 m de perímetro o fracción (RIC N°10, 5.2.2 b), y tres en la cocina (RIC N°10, 5.2.2 c).', 'En 16 A caben 12 enchufes de 250 W (RIC N°10, 5.1.4.4 y 5.1.4.6).', 'Todos los enchufes son de alvéolos protegidos (RIC N°10, 5.1.2.8) y en su circuito el conductor es de 2,5 mm² o más (RIC N°04, 5.4).', 'El módulo aguanta al menos la corriente de su protección (RIC N°10, 5.1.2.9).'],
  enlaces: [['esquemas/enchufes', 'Esquema de los enchufes'], ['instalacion', 'Enchufes y luces de una casa completa']],
};

// ============================== 7. Baño ==============================
// Vista de frente del muro. Escala 92 px por metro, piso en y = 237 y cielo a 2,40 m
const YB = (m) => 237 - m * 92;
export const LUGARES7 = [
  { id: 'A', n: 'A. Muro sobre la tina, a 1,80 m', x: 92, y: YB(1.8), vol: 1 },
  { id: 'B', n: 'B. Cielo sobre la tina, a 2,40 m', x: 92, y: 25, vol: 2 },
  { id: 'C', n: 'C. Muro junto a la tina, a 1,10 m', x: 171, y: YB(1.1), vol: 2 },
  { id: 'D', n: 'D. Muro pegado al lavamanos, a 0,90 m', x: 284, y: YB(0.9), vol: 2 },
  { id: 'E', n: 'E. Muro al lado del espejo, a 1,35 m', x: 294, y: YB(1.35), vol: 3 },
  { id: 'F', n: 'F. Muro junto a la puerta, a 1,10 m', x: 336, y: YB(1.1), vol: 3 },
  { id: 'G', n: 'G. Cielo al centro del baño', x: 246, y: 25, vol: 3 },
];
const extractor = (x, y, on) => `${on ? D.resplandor(x, y, 34, { o: 0.4 }) : ''}${circ(x, y, 15, { f: '#fff', g: 2 })}${D.gira(x, y, on ? 1.1 : 0, [0, 120, 240].map((a) => `<ellipse cx="0" cy="-6" rx="3.6" ry="6.4" fill="#7fa9c9" transform="rotate(${a})"/>`).join(''))}${circ(x, y, 2.6, { f: TINTA })}`;
const ducha = () => [35, 41, 47, 53].map((x) => corre(`M${x} 58 L${Math.round(x + (x - 44) * 1.1)} 190`, D.AGUA, 2, '5 11')).join('');
const miniToma = (x, y) => rect(x - 13, y - 13, 26, 26, { f: '#fff', g: 2, r: 5 }) + [-6, 0, 6].map((d) => circ(x + d, y, 2.2, { f: TINTA, g: 0.4 })).join('');
const miniTecla = (x, y) => rect(x - 12, y - 15, 24, 30, { f: '#fff', g: 2, r: 5 }) + rect(x - 6, y - 9, 12, 9, { f: '#cbd5e1', b: '#94a3b8', g: 1, r: 2 });
function bano({ volumenes = false, letras = [], h = 262 } = {}) {
  let s = `<rect width="400" height="${h}" fill="#eaf3f7"/>`;
  for (let x = 0; x < 400; x += 25) s += linea(x, 14, x, 237, { c: '#dbe8ee', g: 1 });
  for (let y = 37; y < 237; y += 25) s += linea(0, y, 400, y, { c: '#dbe8ee', g: 1 });
  s += `<rect width="400" height="14" fill="#cbb994"/><rect y="237" width="400" height="${h - 237}" fill="#cfd8de"/>`;
  if (volumenes) {
    const z = (x, y, w, a, c) => `<rect x="${x}" y="${y}" width="${w}" height="${a}" fill="${c}" opacity="0.38"/>`;
    s += z(8, 30, 138, 207, '#e0584f') + z(8, 14, 138, 16, '#f2a33a') + z(146, 30, 55, 207, '#f2a33a') + z(201, 14, 199, 223, '#8cc7a1') + z(146, 14, 55, 16, '#8cc7a1') + z(201, YB(1.15), 96, 237 - YB(1.15), '#f2a33a');
    s += D.etiqueta(92, 150, 'Vol. 1', { f: '#a12a22' }) + D.etiqueta(172, 170, 'Vol. 2', { f: '#8f5600' }) + D.etiqueta(276, 214, 'Vol. 2', { f: '#8f5600' }) + D.etiqueta(334, 60, 'Vol. 3', { f: '#1d6b3b' });
  }
  // Ducha, tina, lavamanos, espejo y puerta
  s += trazo('M22 186 V46 H44', { c: '#8a97a5', g: 4 }) + trazo('M36 46 H54 L58 56 H32 Z', { f: '#cbd5e1', c: '#64748b' });
  s += rect(8, 186, 138, 51, { f: '#fff', b: '#64748b', g: 2.4, r: 10 }) + `<rect x="14" y="192" width="126" height="9" rx="4" fill="${D.AGUA}" opacity="0.7"/>`;
  s += rect(226, 60, 40, 64, { f: '#d6e9f3', b: '#64748b', g: 2, r: 4 }) + trazo('M223 159 H269 L262 180 H230 Z', { f: '#fff', c: '#64748b', g: 2.2 }) + rect(241, 180, 10, 57, { f: '#fff', b: '#64748b' }) + trazo('M246 158 V148 H254', { c: '#8a97a5', g: 3.4 });
  s += rect(358, YB(2), 38, 184, { f: '#b98a57', b: '#7a5732', g: 2, r: 2 }) + circ(364, 150, 3, { f: '#f2d38b' });
  for (const l of letras) s += D.marca(l.x, l.y, l.id);
  return s;
}
function dibBano(r, { pistas = 0, viva = false, hecho = false } = {}) {
  const usados = new Set(Object.values(r)); let s = bano({ volumenes: pistas > 0 || hecho, letras: hecho ? [] : LUGARES7.filter((l) => !usados.has(l.id)) });
  const en = (id) => LUGARES7.find((l) => l.id === r[id]); if (viva) s += ducha();
  if (en('enc')) s += miniToma(en('enc').x, en('enc').y); if (en('int')) s += miniTecla(en('int').x, en('int').y); if (en('ext')) s += extractor(en('ext').x, en('ext').y, hecho);
  // Lo que quedó al alcance del agua
  if (viva) for (const id of ['enc', 'int', 'ext']) if (en(id) && en(id).vol < (id === 'ext' ? 2 : 3)) s += D.chispa(en(id).x + 12, en(id).y + 10, 0.9);
  return { h: 262, cuerpo: s, alt: `Baño visto de frente: tina con ducha a la izquierda, lavamanos con espejo al centro y puerta a la derecha. ${['enc', 'int', 'ext'].map((p) => `${{ enc: 'Enchufe', int: 'Interruptor', ext: 'Extractor' }[p]}: ${en(p)?.n || 'sin ubicar'}`).join('. ')}.` };
}
const H7 = [
  { id: 'ext', n: 'Extractor con luz, sobre la tina', caja: [58, 6, 68, 44], ops: [{ id: '20', n: 'IP20', d: 'El mismo del living', x: 0 }, { id: '21', n: 'IP21', d: 'Aguanta gotas que caen derecho', x: 1 }, { id: '44', n: 'IP44', d: 'Aguanta salpicaduras de todos lados', x: 4 }] },
  { id: 'tin', n: 'Tina de acero', caja: [8, 182, 142, 58], ops: [{ id: 'no', n: 'Sin conectar', d: 'No es un artefacto eléctrico', une: false }, { id: 'si', n: 'Unida al conductor de protección', d: 'Conexión equipotencial suplementaria', une: true }] },
  { id: 'aut', n: 'Automático del circuito', caja: [158, 254, 66, 76], ops: [{ id: '1', n: '16 A, 1 polo', d: 'Corta solo la fase', polos: 1 }, { id: '2', n: '16 A, 2 polos', d: 'Corta fase y neutro', polos: 2 }] },
  { id: 'dif', n: 'Diferencial del circuito', caja: [236, 254, 72, 76], ops: [{ id: '0', n: 'Sin diferencial', d: 'El automático ya protege', mA: 0 }, { id: '300', n: '300 mA', d: 'El mismo del general', mA: 300 }, { id: '30', n: '30 mA', d: 'Protege a las personas', mA: 30 }] },
];
function dibBano2(r, { viva = false, hecho = false } = {}) {
  const [ext, tin, aut, dif] = H7.map((h) => elegida(h, r)); let s = bano({ volumenes: true, h: 336 });
  if (viva) s += ducha() + (!tin || tin.une ? '' : D.late(rect(8, 186, 138, 51, { f: '#ff4d2e55', b: D.MAL, g: 4, r: 10 }))); // la tina suelta queda con la tensión que traiga la cañería
  if (ext) s += extractor(92, 25, hecho) + D.etiqueta(140, 29, ext.n) + (viva && ext.x < 4 ? D.chispa(104, 34, 0.9) : '');
  s += miniToma(294, YB(1.35)) + miniTecla(336, YB(1.1));
  if (tin?.une) s += trazo('M104 222 C128 232 134 250 134 262 V292', { c: '#2e7d32', g: 5 }) + trazo('M104 222 C128 232 134 250 134 262 V292', { c: '#ffd23f', g: 1.8, dash: '6 7' }) + circ(104, 222, 5, { f: '#fff', g: 2 }) + texto(120, 308, 'PE', { a: 'middle', b: true });
  if (tin && !tin.une) s += D.etiqueta(78, 218, 'Suelta', { f: '#64748b' });
  s += rect(150, 246, 240, 88, { f: '#fdfefe', b: '#475569', g: 2, r: 8 }) + texto(382, 276, ['Tablero,', 'en el', 'pasillo'], { s: 11.5, a: 'end', c: GRIS });
  if (aut) s += D.din(aut.polos === 1 ? 174 : 162, 256, { polos: aut.polos, w: aut.polos === 1 ? 34 : 58, h: 70, txt: [aut.polos === 1 ? '16 A' : '16 A 2P'] });
  if (dif) s += dif.mA ? D.din(242, 256, { polos: 2, w: 60, h: 70, txt: [`${dif.mA} mA`], dif: true }) : texto(272, 296, 'No hay', { s: 12, a: 'middle', b: true, c: D.MAL });
  return { h: 336, cuerpo: s, alt: `Baño con los volúmenes 1, 2 y 3 marcados. Extractor: ${ext ? ext.n : 'sin elegir'}. Tina: ${tin ? tin.n.toLowerCase() : 'sin elegir'}. Automático: ${aut ? aut.n : 'sin elegir'}. Diferencial: ${dif ? dif.n : 'sin elegir'}.` };
}
const V7 = {
  id: 'v7', titulo: 'Agua y electricidad', sub: 'Baño y sus volúmenes', pieza: 'El baño',
  orden: 'El baño tiene tina con ducha y lavamanos. Falta decidir dónde van el enchufe del secador, el interruptor y el extractor con luz.',
  datos: [['Tina', '1,50 m, de acero, con ducha teléfono'], ['Cielo', 'A 2,40 m del piso'], ['Casa', '70 m²']],
  etapas: [
    {
      tipo: 'ubicar', titulo: 'Ubica los aparatos', pide: 'Toca un aparato y después la letra donde va.', boton: 'Revisar las distancias', logro: 'El enchufe y el interruptor quedaron fuera de los volúmenes 1 y 2.',
      piezas: [{ id: 'enc', n: 'Enchufe' }, { id: 'int', n: 'Interruptor' }, { id: 'ext', n: 'Extractor con luz' }], lugares: LUGARES7, cabe: 1, dibujo: dibBano, solucion: { enc: 'E', int: 'F', ext: 'B' },
      pistas: ['Los colores muestran los volúmenes. En rojo y naranja no van enchufes ni interruptores de 220 V.', 'El lavamanos también tiene su zona: 0,30 m hacia los lados y 0,30 m hacia arriba.', 'Sobre la tina, el volumen 1 termina a 2,25 m del piso.'],
      revisar(r) {
        const de = (p) => LUGARES7.find((l) => l.id === r[p]); const [enc, int, ext] = ['enc', 'int', 'ext'].map(de);
        const VOL = 'En el volumen 1 no van enchufes ni interruptores de 220 V. En el 2 tampoco, salvo los de tensión extra baja y las unidades para afeitadora (RIC N°11, 6.4.3).';
        const LAV = ' El lavamanos cuenta como volumen 2 hasta 0,30 m a los lados y 0,30 m hacia arriba (RIC N°11, 6.4.1.3 c).';
        const pasa = (l, que) => ({ A: `${que} queda dentro de la ducha, al alcance de una persona mojada y descalza.`, B: `${que} queda en el cielo, justo sobre la tina.`, C: `Desde la tina se alcanza ${que === 'El enchufe' ? 'el secador enchufado' : 'el interruptor'} con la mano mojada.`, D: `${que} queda pegado al lavamanos: el agua le salta encima cada vez que alguien se lava la cara.`, G: `${que} queda en el cielo, donde nadie lo alcanza.` }[l.id] || '');
        return [
          punto(['E', 'F'].includes(enc.id), 'El enchufe está lejos del agua', pasa(enc, 'El enchufe'), enc.id === 'G' ? 'Los enchufes van en puntos fácilmente accesibles (RIC N°10, 5.1.2.7).' : VOL + (enc.id === 'D' ? LAV : '')),
          punto(['E', 'F'].includes(int.id), 'El interruptor está lejos del agua', pasa(int, 'El interruptor'), int.id === 'G' ? 'El interruptor va entre 0,80 m y 1,40 m del piso (RIC N°10, 5.1.2.4).' : VOL + (int.id === 'D' ? LAV : '')),
          punto(ext.vol !== 1, 'El extractor queda fuera del volumen 1', 'El extractor queda a la altura del chorro de la ducha, a 220 V.', 'El volumen 1 llega hasta 2,25 m del piso (RIC N°11, 6.4.1.2). Ahí solo van aparatos de hasta 12 V de alterna o 30 V de continua, y calentadores de agua, bombas de ducha y equipos de hidromasaje con diferencial de 10 mA o menos (RIC N°11, 6.4.3).'),
          punto(ext.vol === 1 || ['B', 'G'].includes(ext.id), 'El extractor saca el vapor', 'A esa altura el espejo igual se empaña: el vapor se junta arriba.', 'Criterio: el vapor sube, así que el extractor trabaja mejor en el cielo. El RIC lo permite en el volumen 2 con IPX4 y diferencial de 30 mA o menos (RIC N°11, 6.4.3).', { aviso: true }),
        ];
      },
    },
    {
      tipo: 'montar', titulo: 'Elige los materiales', pide: 'Toca cada recuadro y elige. El extractor quedó en el cielo, sobre la tina, en volumen 2.', boton: 'Energizar el baño', logro: 'El extractor saca el vapor y una fuga se corta a tiempo.',
      huecos: H7, dibujo: dibBano2, solucion: { ext: '44', tin: 'si', aut: '2', dif: '30' },
      pistas: ['La segunda cifra del IP es la del agua.', 'El neutro también es un conductor activo.', 'La tina es metálica y está unida a la cañería: puede traer una tensión desde otro lado.'],
      revisar(r) {
        const [ext, tin, aut, dif] = H7.map((h) => elegida(h, r));
        return [
          punto(ext.x >= 4, 'El extractor aguanta las salpicaduras', `Con ${ext.n} el agua de la ducha entra al motor y la carcasa queda con tensión sobre la tina.`, 'En el volumen 2 el mínimo es IPX4. Baja a IPX2 solo sobre el nivel más alto de un difusor fijo (RIC N°11, 6.4.3), y esta ducha es de teléfono.'),
          punto(dif.mA > 0 && dif.mA <= 30, 'Una fuga se corta antes de hacer daño', dif.mA ? 'Con la piel mojada el cuerpo conduce mucho más. Pasan 80 mA por la persona y el diferencial de 300 mA no corta.' : 'El automático corta sobrecargas y cortocircuitos. Una fuga de 80 mA por el cuerpo de una persona no la ve.', 'Los extractores y luces del volumen 2, y los enchufes e interruptores del volumen 3, llevan diferencial de 30 mA o menos, salvo que usen transformador de aislación o tensión extra baja donde la tabla lo permite (RIC N°11, 6.4.3).'),
          punto(aut.polos === 2, 'El automático corta fase y neutro', 'Bajas el automático para cambiar el interruptor y el neutro sigue conectado. Con la red cruzada en la calle, ese neutro tiene tensión.', 'Los interruptores del volumen 3 van con automático bipolar y diferencial de 30 mA o menos, salvo que usen transformador de aislación o tensión extra baja (RIC N°11, 6.4.3).'),
          punto(tin.une, 'La tina está al mismo potencial que la tierra', 'Una falla en el calefón pone tensión en la cañería. Quien está en la tina y toca la llave queda entre dos potenciales distintos.', 'Una conexión equipotencial suplementaria une el conductor de protección con las partes metálicas que pueden traer tensión (RIC N°11, 6.4.2.2). Las tinas metálicas cuentan como tales, a menos que estén aisladas de la estructura con 100 kΩ o más (RIC N°11, 6.4.2.4).'),
        ];
      },
    },
  ],
  aprendiste: ['Volumen 1: sobre la tina hasta 2,25 m. Volumen 2: los 0,60 m siguientes, y sobre el volumen 1 hasta el cielo o 3 m (RIC N°11, 6.4.1.2 y 6.4.1.3).', 'Enchufes e interruptores desde el volumen 3, con diferencial de 30 mA o menos, y automático bipolar en los interruptores (RIC N°11, 6.4.3).', 'Las mamparas y los cielos falsos no separan volúmenes (RIC N°11, 6.4.1).', 'El enchufe con interruptor en un solo aparato se permite en baños de viviendas de menos de 30 m² (RIC N°10, 5.1.2.10).'],
  enlaces: [['zonas/bano', 'Zonas del baño'], ['ip', 'Grado IP']],
};

// ============================== 8. Cocina ==============================
// kW de cada aparato, según su placa
export const APARATOS8 = [
  { id: 'tv', n: 'Televisor y computador', kW: 0.3 }, { id: 'ref', n: 'Refrigerador', kW: 0.2, coc: true }, { id: 'mic', n: 'Microondas', kW: 1, coc: true },
  { id: 'her', n: 'Hervidor', kW: 1.8, coc: true }, { id: 'lav', n: 'Lavadora', kW: 2, coc: true }, { id: 'hor', n: 'Horno', kW: 3, coc: true },
];
export const CIRC8 = [{ id: 'c2', n: 'Enchufes', x: 10, y: 10 }, { id: 'c3', n: 'Cocina', x: 204, y: 10 }, { id: 'c4', n: 'Horno', x: 10, y: 136 }, { id: 'c5', n: 'Lavadero', x: 204, y: 136 }];
// Corriente que pide un circuito con el 10 % adicional
export const amperes8 = (r, c) => (APARATOS8.filter((a) => r[a.id] === c).reduce((t, a) => t + a.kW, 0) * 1.1 * 1000) / 220;
const APARATO = {
  tv: rect(2, 5, 28, 18, { f: '#263445', r: 3 }) + rect(5, 8, 22, 12, { f: '#8ecae6', b: 'none', g: 0, r: 1 }) + linea(10, 27, 22, 27, { g: 3 }),
  ref: rect(7, 1, 18, 29, { f: '#fff', r: 3 }) + linea(7, 12, 25, 12, { g: 1.4 }) + linea(11, 5, 11, 9, { g: 2 }) + linea(11, 15, 11, 22, { g: 2 }),
  mic: rect(1, 7, 30, 18, { f: '#fff', r: 3 }) + rect(4, 10, 17, 12, { f: '#263445', b: 'none', g: 0, r: 2 }) + circ(26, 13, 1.8, { f: TINTA }) + circ(26, 19, 1.8, { f: TINTA }),
  her: trazo('M9 9 H22 L25 27 H6 Z', { f: '#e2e8f0', c: '#475569' }) + trazo('M23 11 C31 12 31 22 24 23', { c: '#475569', g: 2.4 }) + trazo('M9 11 L4 9', { c: '#475569', g: 2.4 }) + linea(12, 6, 19, 6, { g: 2.6 }),
  lav: rect(4, 2, 24, 28, { f: '#fff', r: 3 }) + circ(16, 18, 8, { f: '#8ecae6', g: 2 }) + circ(9, 6, 1.6, { f: TINTA }) + linea(15, 6, 24, 6, { g: 2 }),
  hor: rect(3, 3, 26, 26, { f: '#475569', r: 3 }) + rect(7, 12, 18, 12, { f: '#ffb057', b: '#1f2933', g: 1.2, r: 2 }) + circ(10, 7.5, 1.6, { f: '#fff', g: 0.6 }) + circ(16, 7.5, 1.6, { f: '#fff', g: 0.6 }) + circ(22, 7.5, 1.6, { f: '#fff', g: 0.6 }),
};
const aparato = (id, x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${APARATO[id]}</g>`;
function dibCocina(r, { viva = false } = {}) {
  let s = D.fondoPared(262);
  for (const c of CIRC8) {
    const A = amperes8(r, c.id); const mal = A > 16; const corta = viva && mal; const los = APARATOS8.filter((a) => r[a.id] === c.id);
    s += D.cuerpo(c.x, c.y, 186, 116, { f: '#fdfefe', g: 2, r: 12 }) + D.din(c.x + 10, c.y + 12, { w: 32, h: 64, txt: ['16 A'], on: !corta }) + texto(c.x + 52, c.y + 26, c.n, { b: true, s: 13 });
    s += rect(c.x + 52, c.y + 34, 122, 12, { f: '#e2e8f0', b: '#94a3b8', g: 1, r: 6 }) + (A ? `<rect x="${c.x + 52}" y="${c.y + 34}" width="${Math.min(122, (122 * A) / 24).toFixed(1)}" height="12" rx="6" fill="${mal ? D.MAL : D.BIEN}"/>` : '') + linea(c.x + 52 + (122 * 16) / 24, c.y + 31, c.x + 52 + (122 * 16) / 24, c.y + 49, { g: 2 });
    s += texto(c.x + 174, c.y + 26, `${num(A)} A`, { s: 12.5, a: 'end', b: true, c: mal ? D.MAL : TINTA });
    // Con todo prendido pasa corriente por el circuito. Si corta, sus aparatos se apagan
    if (viva && A && !mal) s += corre(`M${c.x + 56} ${c.y + 40} H${Math.round(c.x + 48 + (122 * A) / 24)}`, '#fff', 2.4);
    if (corta) s += D.late(los.length > 4 ? D.etiqueta(c.x + 113, c.y + 67, 'Cortó', { f: D.MAL, s: 11 }) : D.etiqueta(c.x + 26, c.y + 95, 'Cortó', { f: D.MAL, s: 11 })) + '<g opacity="0.35">';
    los.forEach((a, i) => { s += aparato(a.id, c.x + (los.length > 4 ? 10 : 52) + i * (los.length > 4 ? 28 : 31), c.y + (los.length > 4 ? 82 : 58), los.length > 4 ? 0.82 : 0.9); });
    if (corta) s += '</g>';
    if (!los.length) s += texto(c.x + 52, c.y + 74, 'Sin aparatos', { s: 12, c: GRIS });
  }
  return { h: 262, cuerpo: s, alt: `Cuatro circuitos de 16 A. ${CIRC8.map((c) => `${c.n}: ${APARATOS8.filter((a) => r[a.id] === c.id).map((a) => a.n.toLowerCase()).join(', ') || 'sin aparatos'}, ${num(amperes8(r, c.id))} A`).join('. ')}.` };
}
const H8 = [
  { id: 'dif', n: 'De dónde sale el circuito', caja: [288, 90, 94, 46], ops: [{ id: 'd1', n: 'Del diferencial 1', d: 'Ya lleva iluminación, enchufes y portón', hay: 3 }, { id: 'd2', n: 'Del diferencial 2', d: 'Ya lleva cocina y horno', hay: 2 }, { id: 'gen', n: 'Directo del general', d: 'Hay un borne libre', hay: 0 }] },
  { id: 'aut', n: 'Automático del lavadero', caja: [300, 142, 74, 84], ops: [{ id: '10', n: '10 A', d: 'Curva C', In: 10 }, { id: '16', n: '16 A', d: 'Curva C', In: 16 }, { id: '25', n: '25 A', d: 'Curva C', In: 25 }] },
  { id: 'cab', n: 'Conductor del circuito', caja: [292, 232, 90, 44], ops: [{ id: '1.5', n: '1,5 mm²', d: 'Embutido, aguanta 14 A', S: 1.5, Iz: 14 }, { id: '2.5', n: '2,5 mm²', d: 'Embutido, aguanta 18 A', S: 2.5, Iz: 18 }, { id: '4', n: '4 mm²', d: 'Embutido, aguanta 24 A', S: 4, Iz: 24 }] },
];
function dibAmpliar(r, { viva = false, hecho = false } = {}) {
  const [dif, aut, cab] = H8.map((h) => elegida(h, r)); const Y = 158;
  let s = D.fondoPared(284) + D.cuerpo(10, 10, 380, 224, { f: '#fdfefe', g: 2.6, r: 12 }) + D.din(172, 18, { polos: 2, h: 62, txt: ['25 A'] });
  const hilo = (d, g = 3) => trazo(d, { c: '#475569', g });
  s += hilo('M196 80 V88 M62 88 H254 M62 88 V94 M254 88 V94') + texto(228, 36, 'General', { s: 12, b: true });
  s += D.din(38, 92, { polos: 2, w: 50, h: 46, txt: [], dif: true }) + texto(62, 105, 'Dif. 1', { s: 11, a: 'middle', b: true }) + D.din(230, 92, { polos: 2, w: 50, h: 46, txt: [], dif: true }) + texto(254, 105, 'Dif. 2', { s: 11, a: 'middle', b: true });
  s += hilo('M62 138 V148 M32 148 H116 M32 148 V158 M74 148 V158 M116 148 V158 M254 138 V148 M190 148 H254 M190 148 V158 M232 148 V158');
  for (const [x, a, t] of [[32, '10 A', 'Ilumin.'], [74, '16 A', 'Enchuf.'], [116, '10 A', 'Portón'], [190, '16 A', 'Cocina'], [232, '16 A', 'Horno']]) s += D.din(x - 17, Y, { w: 34, h: 50, txt: [a] }) + texto(x, 222, t, { s: 11, a: 'middle' });
  const nuevo = dif && { d1: 'M116 148 H150 V142 H337 V158', d2: 'M254 148 H337 V158', gen: 'M254 88 H337 V158' }[dif.id]; const corta = viva && aut?.In < 16; const quema = viva && aut?.In > cab?.Iz;
  if (nuevo) s += trazo(nuevo, { c: hecho ? D.BIEN : '#0a68e8', g: 4 });
  if (viva) s += ['M196 80 V88 H62 V94', 'M196 88 H254 V94', 'M62 138 V148 H32 V158', 'M62 148 H74 V158', 'M74 148 H116 V158', 'M254 138 V148 H232 V158', 'M232 148 H190 V158', ...(corta || !nuevo ? [] : [nuevo])].map((d) => corre(d)).join('');
  if (aut) s += D.din(320, Y, { w: 34, h: 50, txt: [aut.n], on: !corta }) + texto(337, 222, 'Lavadero', { s: 11, a: 'middle', b: true });
  if (cab) s += linea(337, 234, 337, 284, { c: '#1f5fbf', g: { 1.5: 3, 2.5: 5, 4: 7 }[cab.S] }) + (viva && !corta ? corre('M337 234 V284') : '') + (quema ? D.late(rect(331, 235, 12, 49, { f: '#ff4d2e', b: 'none', g: 0, r: 0 })) + D.etiqueta(270, 262, 'Caliente', { f: D.MAL }) : '') + D.etiqueta(337, 262, cab.n, { f: '#1f5fbf' });
  if (corta) s += D.late(D.etiqueta(270, 262, 'Cortó', { f: D.MAL }));
  return { h: 284, cuerpo: s, alt: `Tablero con dos diferenciales. El primero lleva tres circuitos y el segundo dos. Circuito nuevo del lavadero: ${dif ? dif.n.toLowerCase() : 'sin origen'}, automático ${aut ? aut.n : 'sin elegir'}, conductor ${cab ? cab.n : 'sin elegir'}.` };
}
const V8 = {
  id: 'v8', titulo: 'La cocina carga pesado', sub: 'Repartir la carga y sumar un circuito', pieza: 'La cocina',
  orden: 'Con el almuerzo en marcha y la lavadora prendida, el automático de la cocina corta. Reparte los aparatos y después suma el circuito que falta.',
  datos: [['Circuitos', 'Cuatro de 16 A'], ['Cada uno entrega', '16 A × 220 V = 3,5 kW']],
  etapas: [
    {
      tipo: 'ubicar', titulo: 'Reparte la carga', pide: 'Toca un aparato y después el circuito que lo va a alimentar. Los amperes ya incluyen el 10 % adicional.', boton: 'Prender todo a la vez', logro: 'Todo prendido a la vez y ningún automático cortó.',
      piezas: APARATOS8.map((a) => ({ id: a.id, n: `${a.n} (${num(a.kW)} kW)` })), cabe: 6,
      lugares: CIRC8.map((c) => ({ id: c.id, n: c.n, caja: [c.x, c.y, 186, 116] })), dibujo: dibCocina, solucion: { tv: 'c2', ref: 'c3', mic: 'c3', her: 'c3', lav: 'c5', hor: 'c4' },
      pistas: ['El horno va solo en su circuito.', 'Los enchufes de cocina y lavadero no comparten circuito con el resto de la casa.', 'Mira la barra de cada circuito: la raya marca los 16 A.'],
      revisar(r) {
        const pasados = CIRC8.filter((c) => amperes8(r, c.id) > 16); const conHorno = APARATOS8.filter((a) => a.id !== 'hor' && r[a.id] === r.hor);
        const fuera = APARATOS8.filter((a) => a.coc && a.id !== 'hor' && r[a.id] === 'c2');
        const tvMal = r.tv !== 'c2';
        return [
          punto(!pasados.length, 'Ningún circuito pasa de 16 A', pasados.length ? `${enLista(pasados.map((c) => `${c.n} pide ${num(amperes8(r, c.id))} A`))}. El automático corta con el hervidor a medio calentar.` : '', 'La capacidad del circuito cubre la potencia que se le pide más un 10 % (RIC N°10, 5.1.4.1). Si la cocina y el lavadero superan 16 A, se instalan más circuitos (RIC N°10, 5.2.2 f).'),
          punto(!conHorno.length && r.hor !== 'c2', 'El horno tiene su propio circuito', 'Prendes el horno junto con otro aparato y se apagan los dos.', 'Si hay horno o cocina eléctrica, lleva un circuito adicional independiente, de 16 A como mínimo (RIC N°10, 5.2.1 e).'),
          punto(!fuera.length, 'La cocina y el lavadero tienen su propio circuito', `${enLista(fuera.map((a, i) => (i ? a.n.toLowerCase() : a.n)))} ${fuera.length > 1 ? 'quedaron' : 'quedó'} en el circuito del living y los dormitorios.`, 'Los enchufes de cocina y lavadero van en al menos un circuito exclusivo de 16 A o más (RIC N°10, 5.2.1 d).'),
          punto(!tvMal, 'El televisor y el computador van en otro circuito que la cocina', 'Cada vez que corta el hervidor se apaga el computador.', 'El circuito de cocina y lavadero es exclusivo para sus enchufes (RIC N°10, 5.2.1 d).'),
        ];
      },
    },
    {
      tipo: 'montar', titulo: 'Suma el circuito del lavadero', pide: 'El tablero tiene un espacio libre. Elige de dónde sale el circuito, su automático y su conductor.', boton: 'Energizar el lavadero', logro: 'La lavadora tiene su propio circuito.',
      huecos: H8, dibujo: dibAmpliar, solucion: { dif: 'd2', aut: '16', cab: '2.5' },
      pistas: ['Cuenta cuántos circuitos lleva cada diferencial.', 'El circuito de lavadero tiene una capacidad mínima.', 'El automático no puede pasar lo que aguanta el cable.'],
      revisar(r) {
        const [dif, aut, cab] = H8.map((h) => elegida(h, r));
        return [
          punto(dif.id !== 'gen', 'El circuito tiene diferencial', 'La manguera gotea sobre la lavadora y la carcasa queda con tensión. Sin diferencial nada corta.', 'Todo circuito de iluminación o enchufes lleva diferencial de 30 mA o menos (RIC N°10, 5.1.3.5).'),
          punto(dif.id === 'gen' || dif.hay < 3, 'El diferencial queda con 3 circuitos o menos', 'El diferencial 1 quedaría con cuatro circuitos.', 'De un diferencial no se derivan más de 3 circuitos (RIC N°10, 5.1.3.7).'),
          punto(aut.In >= 16, 'El circuito tiene la capacidad mínima', 'La lavadora calentando agua pide 9,1 A, y con el 10 % adicional son 10 A. No queda nada para la plancha: corta apenas la enchufas.', 'El circuito de cocina o lavadero es de 16 A como mínimo (RIC N°10, 5.2.1 d).'),
          punto(aut.In <= cab.Iz, 'El automático protege al cable', `El automático deja pasar ${aut.In} A y el cable de ${cab.n} aguanta ${cab.Iz} A. Se recalienta dentro del muro y nada corta.`, 'La corriente del automático es adecuada para lo que aguantan los conductores (RIC N°10, 5.1.3.4). Los valores son para aislación de 70 °C, embutidos y a 30 °C (RIC N°04, tabla 4.4).'),
          punto(cab.S >= 2.5, 'El conductor tiene la sección mínima', 'En un circuito de enchufes 1,5 mm² queda corto.', 'En circuitos de enchufes el mínimo es 2,5 mm² (RIC N°04, 5.4).'),
          punto(cab.S < 2.5 || aut.In > cab.Iz ? null : cab.S === 2.5 || aut.In > 18, 'El cable tiene la sección justa', 'Cumple, pero 4 mm² cuesta más y entra apretado en la caja del enchufe.', 'Criterio: para 16 A y pocos metros alcanza con 2,5 mm². La sección sube si la caída de tensión lo pide.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['Potencia del circuito más 10 %, y se elige el automático que sigue (RIC N°10, 5.1.4.1).', 'Horno o cocina eléctrica en un circuito independiente (RIC N°10, 5.2.1 e).', 'Si la cocina y el lavadero piden más de 16 A, se agregan circuitos (RIC N°10, 5.2.2 f).', 'Un tablero nuevo se instala con 25 % de espacio para ampliaciones (RIC N°02, 6.1.16.3).'],
  enlaces: [['basicos', 'Corriente y potencia'], ['cableprot', 'Conductor y protección'], ['fallas-casa', 'Fallas domiciliarias']],
};

// ============================== 9. Patio ==============================
export const PATIO = { L: 40, I: 10 };
export const caidaPatio = (S) => caidaTension({ sistema: 'mono', V: 220, I: PATIO.I, L: PATIO.L, S, rho: RHO_CAIDA_CU, X: X_CAIDA }).pct;
export const caidaTotal9 = (S) => caidaAlim(4) + caidaPatio(S);
function dibPatio(r, { viva = false, hecho = false } = {}) {
  const S = Number(r.sec); const V = 220 * (1 - caidaTotal9(S) / 100); const ok = caidaTotal9(S) <= 5;
  let s = `<rect width="400" height="250" fill="#cfe3ee"/><rect y="196" width="400" height="54" fill="#6aa84f"/>`;
  // Casa, reja del jardín y nube
  s += rect(-6, 74, 74, 122, { f: '#f2e3c9', b: '#b89b6c', g: 2 }) + trazo('M-8 78 L34 44 L82 78 Z', { f: '#b5533c', c: '#7d3323', g: 2 }) + rect(20, 104, 30, 40, { f: '#fff', b: '#475569', r: 3 }) + texto(35, 98, 'Tablero', { s: 11, a: 'middle', b: true });
  for (let x = 96; x < 400; x += 22) s += rect(x, 158, 6, 38, { f: '#e8d6b3', b: '#b89b6c', g: 1 }) + (x < 380 ? linea(x, 168, x + 22, 168, { c: '#b89b6c', g: 2 }) : '');
  s += `<path d="M262 34 a16 16 0 0 1 30 -6 a14 14 0 0 1 26 8 a11 11 0 0 1 -4 21 h-48 a12 12 0 0 1 -4 -23 Z" fill="#8fa3b5"/>`;
  for (const [x, y] of [[262, 72], [280, 84], [298, 70], [316, 86], [334, 72], [272, 104], [306, 108], [326, 112]]) s += corre(`M${x + 1} ${y - 3} l-9 25`, '#4a90c2', 2.2, '8 8');
  // Poste con el enchufe y la cortadora
  s += rect(292, 128, 12, 78, { f: '#8a6a45', b: '#5b4327' }) + (r.enc === '20' ? miniToma(298, 132) : rect(280, 112, 36, 40, { f: '#dfe7ee', b: '#475569', g: 2, r: 6 }) + miniToma(298, 134) + rect(280, 110, 36, 9, { f: '#94a3b8', b: '#475569', r: 3 })) + D.etiqueta(298, 170, `IP${r.enc}`);
  // El cordón de la cortadora, el pasto que bota y el agua que entra a una caja que no es para la intemperie
  if (hecho) s += corre('M170 203 q-18 -12 -34 1', '#2f6b26', 3, '2 6') + corre('M170 206 q-16 -5 -30 5', '#2f6b26', 3, '2 6');
  s += trazo('M298 142 C250 152 262 206 214 200', { c: '#e07a1f', g: 3.4 }) + (viva ? corre('M298 142 C250 152 262 206 214 200') : '') + rect(166, 184, 54, 22, { f: '#d8432f', b: '#7d1f14', r: 6 }) + circ(176, 208, 8, { f: '#263445', g: 2 }) + circ(212, 208, 8, { f: '#263445', g: 2 }) + trazo('M172 186 L138 146 H128', { c: '#475569', g: 3.4 });
  // Línea enterrada
  s += trazo('M35 144 V226 H298 V206', { c: '#1f5fbf', g: { 2.5: 3, 4: 4.4, 6: 6 }[S] }) + (viva ? corre('M35 144 V226 H298 V206') : '') + (viva && r.enc !== '55' ? D.chispa(316, 122, 0.9) : '') + D.etiqueta(118, 230, `${PATIO.L} m de 3 × ${num(S)} mm²`, { f: '#1f5fbf' });
  s += D.cuerpo(96, 14, 130, 62, { f: '#f2b705', b: '#8a6500', g: 2, r: 12 }) + D.pantalla(106, 23, 110, 30, num(V, 0), { u: 'V', c: ok ? '#9ff2b8' : '#ffb4a8' }) + texto(161, 69, 'En el enchufe', { s: 11.5, a: 'middle', b: true });
  s += D.etiqueta(362, 236, r.dif === '0' ? 'Sin dif.' : `${r.dif} mA`, { f: hecho ? D.BIEN : '#7a5c00' });
  return { h: 250, cuerpo: s, alt: `Patio con lluvia. Un enchufe IP${r.enc} en un poste alimenta una cortadora de pasto con ${PATIO.L} m de cable de ${num(S)} mm². Llegan ${num(V, 0)} V. Diferencial de ${r.dif} mA.` };
}
const H9 = [
  { id: 'pro', n: 'Profundidad de la zanja', caja: [6, 92, 66, 126], ops: [{ id: '0.3', n: '0,30 m', d: 'Rápido de cavar', m: 0.3 }, { id: '0.45', n: '0,45 m', d: 'Para jardines y veredas', m: 0.45 }, { id: '0.8', n: '0,80 m', d: 'Para el paso de vehículos', m: 0.8 }] },
  { id: 'sen', n: 'Protección sobre el ducto', caja: [112, 104, 122, 44], ops: [{ id: 'nada', n: 'Solo tierra compactada', d: 'No se ve desde arriba' }, { id: 'cinta', n: 'Cinta de peligro', d: 'Avisa al que cava' }, { id: 'mortero', n: 'Mortero coloreado y cinta', d: 'Protege y avisa' }] },
  { id: 'duc', n: 'Ducto', caja: [112, 156, 122, 44], ops: [{ id: '0', n: 'Sin ducto', d: 'El cable directo en la arena', mm: 0 }, { id: '25', n: '25 mm', d: 'El más barato', mm: 25 }, { id: '40', n: '40 mm', d: 'Queda espacio', mm: 40 }] },
  { id: 'cab', n: 'Tipo de conductor', caja: [262, 104, 130, 120], ops: [{ id: 'H07V-K', n: 'H07V-K', d: 'El mismo de los muros' }, { id: 'THHN', n: 'THHN', d: 'Sobró de otra obra' }, { id: 'RZ1-K', n: 'RZ1-K', d: '0,6/1 kV, con cubierta' }] },
];
function dibZanja(r, { viva = false, hecho = false } = {}) {
  const [pro, sen, duc, cab] = H9.map((h) => elegida(h, r)); const Y0 = 92; const E = 122; const y = Y0 + (pro ? pro.m : 0.8) * E;
  let s = `<rect width="400" height="92" fill="#cfe3ee"/><rect y="92" width="400" height="150" fill="#8a6a45"/><rect y="88" width="400" height="8" fill="#8f979f"/>`;
  for (const [x, q] of [[84, 214], [250, 120], [92, 130], [246, 226], [20, 230]]) s += circ(x, q, 3, { f: '#a98a62', b: 'none', g: 0 });
  // Auto que pasa por encima. A poca profundidad, el peso llega al ducto
  const auto = trazo('M96 66 L108 40 Q112 32 122 32 H176 Q186 32 192 40 L206 58 L232 63 Q240 65 240 76 H92 Q90 68 96 66 Z', { f: '#3b82a6', c: '#1f4457', g: 2.4 }) + trazo('M118 40 H146 V58 H108 Z M152 40 H176 L190 58 H152 Z', { f: '#dff1f8', c: '#1f4457', g: 1.6 }) + [120, 206].map((x) => circ(x, 76, 12, { f: '#263445', g: 2 }) + circ(x, 76, 4.6, { f: '#cbd5e1', g: 1 })).join(''); const aplasta = viva && pro?.m < 0.8;
  s += viva ? D.llega(-250, 0, auto) : auto;
  if (pro) {
    s += `<path d="M104 94 V${y + 26} H242 V94 Z" fill="#a5835a"/><rect x="104" y="${y - 6}" width="138" height="32" fill="#e3cf9c"/>` + linea(88, 92, 88, y, { c: '#fff', g: 2 }) + linea(82, 92, 94, 92, { c: '#fff', g: 2 }) + linea(82, y, 94, y, { c: '#fff', g: 2 }) + D.etiqueta(44, 92 + (y - 92) / 2 + 4, pro.n, { f: '#fff', c: TINTA });
    if (sen?.id === 'mortero') s += rect(126, y - 20, 94, 12, { f: '#c0392b', b: '#7d1f14', g: 1.4, r: 1 });
    if (sen && sen.id !== 'nada') s += linea(130, y - 28, 216, y - 28, { c: '#ffd23f', g: 4 }) + linea(130, y - 28, 216, y - 28, { c: '#1f2933', g: 4, d: '8 8' });
    const cy = y + (duc?.mm === 40 ? 10 : 7); const R = { 0: 0, 25: 7, 40: 10 }[duc?.mm ?? 0];
    if (duc && R) s += circ(173, cy, R, { f: '#fff', b: '#e07a1f', g: 2.6 });
    if (duc) for (const [dx, dy, c] of [[-2.6, 1.6, '#1f5fbf'], [2.6, 1.6, '#fff'], [0, -2.6, '#2e9d3a']]) s += circ(173 + dx, cy + dy, 2.4, { f: c, g: 0.7 });
    if (aplasta) s += D.luego(1.4, D.chispa(173, cy, 1.1) + D.etiqueta(173, y + 46, 'Aplastado', { f: D.MAL }));
  }
  // Detalle del conductor
  s += D.cuerpo(262, 104, 130, 120, { f: '#fdfefe', g: 2, r: 12 });
  if (cab) {
    s += texto(327, 124, cab.n, { a: 'middle', b: true, s: 14 });
    if (cab.id === 'RZ1-K') s += [[-15, 9, '#1f5fbf'], [15, 9, '#fff'], [0, -15, '#2e9d3a']].map(([dx, dy, c]) => circ(327 + dx, 168 + dy, 14.5, { f: '#6bbf59', b: '#2f6b26', g: 2 }) + circ(327 + dx, 168 + dy, 9.5, { f: c, g: 1.2 }) + circ(327 + dx, 168 + dy, 5, { f: '#d08a4c', b: '#8d5524', g: 1 })).join('') + texto(327, 214, 'Aislación y cubierta', { s: 11.5, a: 'middle' });
    else s += [[-13, 9, '#1f5fbf'], [13, 9, '#fff'], [0, -13, '#2e9d3a']].map(([dx, dy, c]) => circ(327 + dx, 168 + dy, 11, { f: c, g: 1.4 }) + circ(327 + dx, 168 + dy, 5, { f: '#d08a4c', b: '#8d5524', g: 1 })).join('') + texto(327, 214, 'Solo aislación', { s: 11.5, a: 'middle' });
  }
  if (hecho) s += D.etiqueta(327, 84, 'Listo para tapar', { f: D.BIEN });
  return { h: 242, cuerpo: s, alt: `Corte de la zanja bajo la entrada de autos. Profundidad: ${pro ? pro.n : 'sin elegir'}. Protección: ${sen ? sen.n.toLowerCase() : 'sin elegir'}. Ducto: ${duc ? duc.n : 'sin elegir'}. Conductor: ${cab ? cab.n : 'sin elegir'}.` };
}
const V9 = {
  id: 'v9', titulo: 'Luz en el patio', sub: 'Línea enterrada y enchufe exterior', pieza: 'El patio',
  orden: 'La dueña quiere un enchufe al fondo del patio para la cortadora de pasto. La línea cruza por debajo de la entrada de autos.',
  datos: [['Distancia', `${PATIO.L} m desde el tablero`], ['Cortadora', `2,2 kW, o sea ${PATIO.I} A`], ['Caída en el alimentador', `${num(caidaAlim(4))} %`], ['Enchufe', 'A la intemperie, sin techo']],
  etapas: [
    {
      tipo: 'ajustar', titulo: 'Calcula la línea', pide: 'Elige la sección, el enchufe y el diferencial. El voltímetro muestra lo que le llega a la cortadora.', boton: 'Cortar el pasto', logro: 'A la cortadora le llega la tensión que necesita.',
      controles: [{ id: 'sec', n: 'Sección', t: 'lista', ops: [['2.5', '2,5 mm²'], ['4', '4 mm²'], ['6', '6 mm²']] }, { id: 'enc', n: 'Enchufe', t: 'lista', ops: [['20', 'IP20'], ['44', 'IP44'], ['55', 'IP55']] }, { id: 'dif', n: 'Diferencial', t: 'lista', ops: [['300', '300 mA'], ['30', '30 mA'], ['10', '10 mA']] }],
      inicial: { sec: '2.5', enc: '20', dif: '30' }, dibujo: dibPatio, solucion: { sec: '4', enc: '55', dif: '10' },
      pistas: ['A la caída de esta línea se le suma la del alimentador.', 'IP44 sirve bajo un alero. Aquí no hay techo.', 'La cortadora es un aparato portátil sobre pasto mojado. Eso baja el valor del diferencial.'],
      revisar(r) {
        const S = Number(r.sec); const t = caidaTotal9(S); const mA = Number(r.dif);
        return [
          punto(t <= 5, `La caída total (${num(t)} %) queda dentro del 5 %`, `Llegan ${num(220 * (1 - t / 100), 0)} V. La cortadora pierde fuerza en el pasto alto y el motor se calienta.`, 'La caída hasta el punto más desfavorable no pasa de 5 %, contando el alimentador (RIC N°03, 5.1.3).'),
          punto(r.enc === '55', 'El enchufe aguanta la lluvia', r.enc === '20' ? 'Con la primera lluvia entra agua a la caja y el diferencial no vuelve a subir.' : 'IP44 alcanza bajo un alero, pero este poste recibe la lluvia directa.', 'A la intemperie el mínimo es IP54, y bajo alero IP44 (RIC N°10, 5.2.4). Si le llega el sol, además lleva protección UV (RIC N°10, 5.2.5).'),
          punto(mA <= 10, 'El diferencial sirve para un aparato portátil en el pasto mojado', `La cortadora muerde su propio cordón sobre el pasto mojado. Un diferencial de ${mA} mA no es el que corresponde a un aparato portátil en un lugar mojado.`, 'La intemperie se considera local mojado (RIC N°11, 5.6.2). Los circuitos que alimentan aparatos portátiles ahí llevan diferencial de 10 mA o menos, o usan tensión extra baja (RIC N°11, 5.6.1).'),
          punto(t > 5 ? null : S <= 4, 'El cable tiene la sección justa', 'Cumple, pero 6 mm² cuesta más y pide un ducto enterrado de 50 mm.', 'Criterio: con 4 mm² la caída ya queda bajo el 5 %.', { aviso: true }),
        ];
      },
    },
    {
      tipo: 'montar', titulo: 'Abre la zanja', pide: 'Este tramo pasa bajo la entrada de autos y lleva 3 conductores de 4 mm². Toca cada recuadro y elige.', boton: 'Pasar el auto por encima', logro: 'El auto pasa por encima y el ducto aguanta.',
      huecos: H9, dibujo: dibZanja, solucion: { pro: '0.8', sen: 'mortero', duc: '40', cab: 'RZ1-K' },
      pistas: ['La profundidad cambia según lo que pasa por encima.', 'Un ducto enterrado siempre termina con agua adentro. Elige un conductor que la aguante.', 'La tabla de ductos enterrados es otra: pide más diámetro que la de los muros.'],
      revisar(r) {
        const [pro, sen, duc, cab] = H9.map((h) => elegida(h, r));
        return [
          punto(pro.m >= 0.8, 'La zanja tiene la profundidad para autos', `A ${pro.n} el peso del auto aplasta el ducto y con los meses corta el cable.`, 'La profundidad mínima es 0,45 m en jardines y veredas, y 0,80 m con protección mecánica donde pasan vehículos. Se mide del piso a la parte superior del ducto (RIC N°04, 7.9.7.2).'),
          punto(sen.id === 'mortero', 'El ducto queda protegido y señalizado', sen.id === 'nada' ? 'Alguien cava para plantar un árbol. La pala no encuentra ningún aviso antes del ducto.' : 'La cinta avisa, pero no detiene la pala ni reparte el peso del auto.', 'Sobre el ducto va una capa de mortero coloreado de 0,10 m de espesor que se extiende 0,30 m hacia cada lado, y encima una cinta de peligro eléctrico (RIC N°04, 7.9.7.12).'),
          punto(duc.mm > 0, 'El cable va dentro de un ducto', 'Una piedra rompe la cubierta y la humedad hace el resto. Para cambiar el cable hay que abrir todo de nuevo.', 'No se permiten conductores directos en la tierra, salvo en industrias con personal calificado permanente (RIC N°04, 7.9.3).'),
          punto(duc.mm === 0 ? null : duc.mm >= 40, 'Los conductores caben en el ducto', 'Tres conductores de 4 mm² con cubierta no pasan por 25 mm sin dañarse.', 'Para tres conductores de 4 mm² el ducto enterrado es de 40 mm (RIC N°04, tabla 4.29). El mínimo para cualquier ducto enterrado es 25 mm (RIC N°04, 7.9.7.1).'),
          punto(cab.id === 'RZ1-K', 'El conductor aguanta la humedad', `El ducto junta agua. La aislación del ${cab.n} no es para eso: en unos inviernos el diferencial no sube más.`, 'En canalizaciones subterráneas están prohibidos los conductores para ambientes secos o húmedos, como H07V-K, H07Z1-K, THW y THHN (RIC N°04, 7.9.6). El RZ1-K se puede usar bajo tierra (RIC N°04, tabla 4.2).'),
        ];
      },
    },
  ],
  aprendiste: ['Caída total de 5 % como máximo, contando el alimentador (RIC N°03, 5.1.3).', 'Enchufes a la intemperie con IP54 o más (RIC N°10, 5.2.4) y diferencial de 10 mA si alimentan aparatos portátiles (RIC N°11, 5.6.1 y 5.6.2).', 'Ductos enterrados a 0,45 m, o a 0,80 m donde pasan autos (RIC N°04, 7.9.7.2), con mortero y cinta (RIC N°04, 7.9.7.12).', 'En tramos de hasta 20 m el ducto puede ir en U sin cámaras (RIC N°04, 7.9.7.10). En esta línea de 40 m van cámaras, separadas 90 m como máximo (RIC N°04, 7.9.7.8).'],
  enlaces: [['caida', 'Caída de tensión'], ['ducto', 'Ducto y llenado'], ['ip', 'Grado IP']],
};

// ============================== 10. Pruebas y entrega ==============================
const REGLAS_ORO = [
  ['ab', 'bl', 'Pusiste el candado con el general arriba. Quedó bloqueado, pero conectado.', 'Primero se abre la alimentación y después se bloquea con candado y tarjeta (RIC N°17, 6.3.2.1 y 6.3.2.2).'],
  ['bl', 've', 'Mediste, no había tensión y fuiste a buscar el candado. Mientras tanto alguien subió el general.', 'El bloqueo va antes de comprobar la ausencia de tensión (RIC N°17, 6.3.2.2 y 6.3.2.3).'],
  ['ve', 'ti', 'Pusiste a tierra un conductor que todavía tenía tensión. El cortocircuito te explota en las manos.', 'Antes de poner a tierra se comprueba cada conductor con un detector probado antes y después (RIC N°17, 6.3.2.3 y 6.3.2.4).'],
  ['ti', 'de', 'Marcaste como zona segura un lugar que todavía no estaba a tierra.', 'La zona de trabajo sin tensión se delimita al final (RIC N°17, 6.3.2.4 y 6.3.2.5).'],
];
const TARJ_ORO = [{ id: 've', n: 'Comprobar que no hay tensión con un detector probado' }, { id: 'de', n: 'Delimitar la zona de trabajo' }, { id: 'ab', n: 'Cortar todas las fuentes y ver que quedaron abiertas' }, { id: 'ti', n: 'Poner a tierra los conductores' }, { id: 'bl', n: 'Bloquear con candado y tarjeta' }];
// Cómo va quedando el circuito con los pasos en el orden elegido. Con el candado puesto arriba, el general ya no se baja.
export function estadoOro(orden) {
  const e = { abierto: false, candado: false, lee: null, tierra: false, zona: false, estalla: false };
  for (const paso of orden) {
    if (paso === 'ab' && !e.candado) e.abierto = true;
    if (paso === 'bl') e.candado = true;
    if (paso === 've') e.lee = e.abierto ? 0 : 220;
    if (paso === 'ti') { e.tierra = true; e.estalla = !e.abierto; }
    if (paso === 'de') e.zona = true;
  }
  return e;
}
function dibOro(r, { viva = false, hecho = false } = {}) {
  const e = estadoOro(r); const malo = viva ? ordenMal(r, REGLAS_ORO)[0]?.[0] : ''; const hilo = (d, k) => trazo(d, { c: '#fff', g: 6.4 }) + trazo(d, { c: k, g: 3.6 });
  let s = D.fondoPared(250, { piso: 206 }) + D.cuerpo(12, 14, 150, 180, { f: '#fdfefe', g: 2.4, r: 12 }) + texto(26, 34, 'Tablero', { b: true, s: 13 }) + D.riel(20, 92, 134);
  s += hilo('M52 142 V166 H286 V126', '#1f5fbf') + hilo('M76 142 V176 H322 V126', '#cbd5e1') + rect(24, 180, 60, 8, { f: '#cfe8d2', b: '#2e7d32', g: 1.4, r: 3 }) + trazo('M84 184 H358 V126', { c: '#2e7d32', g: 4 });
  s += D.din(30, 50, { polos: 2, w: 68, h: 94, txt: ['General', '25 A'], on: !e.abierto });
  // Candado y tarjeta en el general
  if (e.candado) s += trazo(`M106 ${e.abierto ? 110 : 92} v-9 a9 9 0 0 1 18 0 v9`, { c: '#64748b', g: 4 }) + rect(102, e.abierto ? 109 : 91, 26, 20, { f: '#f2b705', b: '#8a6500', g: 1.8, r: 4 }) + rect(96, e.abierto ? 133 : 115, 56, 34, { f: D.MAL, b: '#7d1f14', g: 1.4, r: 4 }) + texto(124, e.abierto ? 147 : 129, ['No', 'operar'], { s: 11.5, a: 'middle', b: true, c: '#fff' });
  // Midió antes de poner el candado y alguien volvió a subir el general
  if (malo === 'bl') s += D.luego(1.2, D.din(30, 50, { polos: 2, w: 68, h: 94, txt: ['General', '25 A'], on: true }));
  // Caja 1, con las puntas a la vista
  s += D.cuerpo(262, 72, 122, 62, { f: '#eef2f6', g: 2, r: 10 }) + texto(323, 64, 'Caja 1', { a: 'middle', b: true });
  for (const [x, t] of [[286, 'F'], [322, 'N'], [358, 'PE']]) s += D.borneG(x, 116, t, { r: 8, s: 12.5 });
  if (!e.abierto) s += D.late(D.resplandor(286, 116, 21, { c: '#ff4d2e', o: 0.8 })) + D.borneG(286, 116, 'F', { r: 8, s: 12.5 });
  if (e.lee !== null) s += trazo('M214 74 C214 128 262 96 286 116', { c: D.MAL, g: 3 }) + trazo('M232 74 C232 104 292 84 322 116', { c: '#1b1b1b', g: 3 }) + D.cuerpo(184, 12, 76, 64, { f: '#f2b705', b: '#8a6500', g: 2, r: 12 }) + D.pantalla(192, 20, 60, 28, String(e.lee), { u: 'V', s: 16, c: e.lee ? '#ffb4a8' : '#9ff2b8' }) + texto(222, 66, 'Detector', { s: 11.5, a: 'middle', b: true });
  if (e.tierra) s += [['M286 116 C286 158 322 158 322 116'], ['M322 116 C322 158 358 158 358 116']].map(([d]) => trazo(d, { c: '#2e7d32', g: 5.4 }) + trazo(d, { c: '#ffd23f', g: 2, dash: '5 6' })).join('') + [286, 322, 358].map((x) => circ(x, 116, 5, { f: '#e07a1f', b: '#7a3a06', g: 1.6 })).join('');
  if (e.estalla) s += D.chispa(304, 124, 2);
  if (e.zona) s += [176, 388].map((x) => rect(x - 4, 184, 8, 52, { f: '#e07a1f', b: '#7a3a06', g: 1.4, r: 2 })).join('') + rect(176, 196, 212, 13, { f: '#ffd23f', b: '#1f2933', g: 1.2 }) + `<path d="M182 202.5 H386" stroke="#1f2933" stroke-width="11" stroke-dasharray="11 12"/>` + texto(282, 230, 'Zona de trabajo', { s: 12.5, a: 'middle', b: true });
  if (hecho) s += D.llega(-70, 0, D.minero(236, 196) + trazo('M244 168 L270 128', { c: '#e8b58a', g: 4 }), { seg: 1.2 }) + D.visto(384, 72);
  if (malo === 'bl') s += D.luego(1.6, D.late(D.resplandor(286, 116, 21, { c: '#ff4d2e', o: 0.9 })) + D.chispa(286, 112, 1.3));
  if (malo) s += D.luego(malo === 'bl' ? 1.6 : 0, D.etiqueta(88, 234, { ab: 'Bloqueado con tensión', bl: 'Alguien subió el general', ve: 'A tierra sin medir antes', ti: 'Zona marcada sin tierra' }[malo], { f: D.MAL }));
  return { h: 250, cuerpo: s, alt: `Tablero y caja 1. General ${e.abierto ? 'abierto' : 'conectado'}${e.candado ? ', con candado y tarjeta' : ''}. ${e.lee === null ? 'Sin medir' : `El detector marca ${e.lee} V`}. ${e.tierra ? 'Conductores puestos a tierra' : 'Conductores sin poner a tierra'}.${e.zona ? ' Zona de trabajo delimitada.' : ''}` };
}
const TRAMOS = [{ id: 't1', n: 'Tablero a caja 1', y: 34 }, { id: 't2', n: 'Caja 1 a caja 2', y: 104 }, { id: 't3', n: 'Caja 2 a enchufe', y: 174 }];
const PUNTOS10 = Object.fromEntries(TRAMOS.flatMap((t) => ['F', 'N', 'PE'].map((k, i) => [`${t.id}${k}`, { x: 178 + i * 40, y: t.y + 26, n: k, c: `${k} del ${t.id.replace('t', 'tramo ')}`, l: 'arriba', de: `${{ F: 'Fase', N: 'Neutro', PE: 'Protección' }[k]} del tramo ${t.n.toLowerCase()}` }])));
// Aislación medida entre dos puntos, en MΩ. La falla está en el tramo 2, entre neutro y protección.
export function aislacion10(a, b, V) {
  if (a.slice(0, 2) !== b.slice(0, 2)) return Infinity;
  const par = [a.slice(2), b.slice(2)].sort().join('-'); const base = { 'F-N': 410, 'F-PE': 380, 'N-PE': 395 }[par];
  if (a.startsWith('t2') && par === 'N-PE') return V === '250' ? 0.05 : 0.02;
  return base;
}
function dibMegohmetro(r, { a = '', b = '', modo = '500', viva = false, hecho = false } = {}) {
  let s = D.fondoPared(268);
  TRAMOS.forEach((t, i) => {
    s += D.cuerpo(150, t.y - 6, 142, 58, { f: '#eef2f6', r: 10 }) + texto(302, t.y + 18, `Tramo ${i + 1}`, { b: true, s: 13 }) + texto(302, t.y + 34, t.n.split(' a ').length > 1 ? [`${t.n.split(' a ')[0]} a`, t.n.split(' a ')[1]] : t.n, { s: 11.5, c: GRIS });
  });
  const V = a && b ? aislacion10(a, b, modo) : null; const lee = V === null ? '—' : V > 999 ? '> 999' : num(V, 2);
  s += D.cuerpo(10, 28, 124, 172, { f: '#e8590c', b: '#7a2e06', g: 2, r: 14 }) + D.pantalla(20, 40, 104, 44, lee, { u: V === null ? '' : 'MΩ', s: 18, c: V !== null && V < 0.5 ? '#ffb4a8' : '#9ff2b8' }) + circ(72, 124, 25, { f: '#263445', b: '#101a26', g: 2 }) + linea(72, 124, 84, 108, { c: '#fff', g: 3 }) + texto(72, 166, `${modo === '1000' ? '1.000' : modo} V CC`, { a: 'middle', b: true, c: '#fff' }) + texto(72, 186, 'Megóhmetro', { s: 12, a: 'middle', b: true, c: '#fff' });
  // Las puntas. Si la aislación está mala, la corriente del ensayo encuentra por dónde volver
  if (V !== null) [[PUNTOS10[a], D.MAL, true], [PUNTOS10[b], '#1b1b1b', false]].forEach(([q, c, ida]) => {
    const boca = ida ? 128 : 152; const d = `M134 ${boca} C${q.x - 24} ${boca} ${q.x - 22} ${q.y + 34} ${q.x} ${q.y}`; const vuelve = `M${q.x} ${q.y} C${q.x - 22} ${q.y + 34} ${q.x - 24} ${boca} 134 ${boca}`;
    s += trazo(d, { c, g: 3 }) + (V < 0.5 ? corre(ida ? d : vuelve, D.LUZ, 2) : '');
  });
  // Lo que apareció al abrir la caja que se marcó
  const caja = TRAMOS.find((t) => r.dx?.startsWith(t.id));
  if (hecho) s += trazo('M228 118 l5 4 l-4 4 l6 5', { c: '#94a3b8', g: 4 }) + circ(227, 116, 5, { f: '#cbd5e1', b: '#334155', g: 1.6 }) + D.chispa(238, 132, 0.75) + D.etiqueta(221, 156, 'Aislación rota', { f: D.MAL });
  else if (viva) s += (caja && r.dx !== 't2np' ? D.etiqueta(221, caja.y + 52, 'Cable nuevo', { f: '#1f5fbf' }) : '') + D.luego(caja ? 0.9 : 0.3, D.etiqueta(72, 222, r.dx === 't2np' ? 'Ensayo mal elegido' : 'Volvió a cortar', { f: D.MAL }));
  s += texto(12, 246, 'General abierto, aparatos desenchufados', { s: 12 }) + texto(12, 261, 'y tramos separados en las cajas.', { s: 12 });
  return { h: 268, cuerpo: s, alt: `Megóhmetro en ${modo} V y tres tramos de un circuito de enchufes, separados en las cajas. Lectura: ${lee === '—' ? 'sin medir' : `${lee} megaohms`}.` };
}
const TARJ_PRUEBAS = [{ id: 'fun', n: 'Prueba de funcionamiento' }, { id: 'ais', n: 'Resistencia de aislación' }, { id: 'pol', n: 'Polaridad de los interruptores' }, { id: 'con', n: 'Continuidad del conductor de protección' }, { id: 'cai', n: 'Caída de tensión' }, { id: 'dif', n: 'Disparo de los diferenciales' }];
const REGLAS_PRUEBAS = [
  ['con', 'ais', 'La aislación salió perfecta porque la protección estaba cortada en una caja: mediste contra un cable que no llegaba a ninguna parte.', 'El orden de los ensayos está fijado: primero la continuidad de la protección y después la aislación (RIC N°19, 7.1.3.1 y 7.1.3.2).'],
  ['ais', 'dif', 'Energizaste para probar el diferencial con un cable dañado. Cortó, pero no sabes si fue por la prueba o por la falla.', 'La aislación va antes de la protección complementaria, que es donde se prueban los diferenciales (RIC N°19, 7.1.3.2 y 7.1.3.6).'],
  ['dif', 'pol', 'Anduviste midiendo con tensión en cada interruptor sin saber si el diferencial corta.', 'La protección complementaria va antes de la polaridad (RIC N°19, 7.1.3.6 y 7.1.3.7).'],
  ['pol', 'cai', 'Cargaste los circuitos para medir la caída y uno de los interruptores cortaba el neutro.', 'La polaridad va antes de la caída de tensión (RIC N°19, 7.1.3.7 y 7.1.3.9).'],
  ['cai', 'fun', 'Entregaste la casa funcionando y recién ahí apareció que al fondo llega poca tensión.', 'La caída de tensión va antes de las pruebas de funcionamiento (RIC N°19, 7.1.3.9 y 7.1.3.10).'],
];
// Dónde se hace cada prueba: un circuito de luz arriba y el de enchufes abajo
const LUGAR10 = { con: [290, 172], ais: [236, 159], dif: [70, 128], pol: [192, 96], cai: [383, 82], fun: [315, 78] };
function dibPruebas(r, { viva: probando = false, hecho = false } = {}) {
  const [m1, m2] = (probando && ordenMal(r, REGLAS_PRUEBAS)[0]) || [];
  const viva = ['dif', 'cai', 'fun'].some((x) => r.includes(x)); // desde el disparo de los diferenciales se trabaja con tensión
  const hilo = (d, k) => trazo(d, { c: '#fff', g: 6 }) + trazo(d, { c: HILOS[k].c, g: 3.4 }); const blanco = (d) => trazo(d, { c: '#94a3b8', g: 5 }) + trazo(d, { c: '#fff', g: 3 });
  let s = D.fondoPared(234, { piso: 210 }) + D.cuerpo(12, 26, 108, 154, { f: '#fdfefe', g: 2.4, r: 12 }) + texto(66, 46, 'Tablero', { a: 'middle', b: true, s: 13 }) + D.riel(18, 96, 96);
  s += D.din(20, 62, { w: 26, h: 80, on: viva }) + D.din(49, 62, { polos: 2, w: 42, h: 80, dif: true, on: viva }) + D.din(94, 62, { w: 22, h: 80, on: viva });
  s += blanco('M120 66 H292 V76') + hilo('M120 78 H300 V84', 'PE') + hilo('M120 54 H203 V96', 'F') + hilo('M231 96 V54 H284 V76', 'R');
  if (hecho) s += corre('M120 54 H203 V96') + corre('M231 96 V54 H284 V76') + corre('M292 76 V66 H120', '#d97706');
  s += hilo('M120 154 H338 V130', 'F') + blanco('M120 163 H352 V130') + hilo('M120 172 H366 V130', 'PE');
  s += rect(192, 92, 50, 50, { f: '#fff', g: 2, r: 8 }) + rect(204, hecho ? 100 : 117, 26, 17, { f: '#cbd5e1', b: '#94a3b8', g: 1.2, r: 3 }) + texto(186, 122, 'Interruptor', { s: 11.5, a: 'end' });
  s += D.foco(292, 72, { on: hecho, r: 16, alto: 4 }) + D.toma(352, 106, { r: 21, ancho: 58, alto: 52 }) + texto(352, 192, 'Último enchufe', { s: 11.5, a: 'middle' });
  s += D.etiqueta(66, 200, viva ? 'Con tensión' : 'Sin tensión', { f: viva ? '#c05a00' : D.BIEN });
  // La consecuencia de la primera regla que se saltó
  if (m1 === 'con') s += rect(320, 166, 15, 12, { f: '#f8f2e6', b: 'none', g: 0, r: 0 }) + trazo('M322 167 v10 M333 167 v10', { c: D.MAL, g: 3 });
  if (m1 === 'ais') s += D.chispa(262, 160, 1.1);
  if (m1 === 'dif' || m1 === 'pol') s += D.late(D.resplandor(217, 117, 30, { c: '#ff5a36', o: 0.8 }));
  if (m1 === 'cai') s += D.pantalla(326, 142, 52, 24, '195', { u: 'V', s: 13, c: '#ffb4a8' });
  if (m1) s += D.etiqueta(212, 201, { con: 'La protección está cortada', ais: 'Cable dañado, con tensión', dif: '¿El diferencial corta?', pol: 'El interruptor corta el neutro', cai: 'Al fondo llega poca tensión' }[m1], { f: D.MAL });
  r.forEach((id, i) => { s += (id === m1 || id === m2 ? D.late(circ(...LUGAR10[id], 15, { f: '#ffb4a8', b: 'none', g: 0 })) : '') + D.marca(...LUGAR10[id], i + 1, { f: id === m1 || id === m2 ? D.MAL : '#c05a00', r: 10 }); });
  return { h: 234, cuerpo: s, alt: `Tablero con un circuito de luz y uno de enchufes. Pruebas marcadas: ${r.length}. ${viva ? 'Con tensión' : 'Sin tensión'}.${hecho ? ' La luz está encendida.' : ''}` };
}
const V10 = {
  id: 'v10', titulo: 'La entrega', sub: 'Seguridad, pruebas y mediciones', pieza: 'Las pruebas y la entrega',
  orden: 'La casa está casi lista, pero el diferencial de los enchufes corta apenas lo suben. Trabaja sin tensión, encuentra la falla y haz las pruebas antes de entregar.',
  datos: [['Síntoma', 'Corta aunque no haya nada enchufado'], ['Circuito', 'Tablero, caja 1, caja 2 y enchufe'], ['Tensión', '220 V']],
  etapas: [
    {
      tipo: 'ordenar', titulo: 'Trabaja sin tensión', pide: 'Ordena los cinco pasos para dejar el circuito seguro.', boton: 'Trabajar en la caja', logro: 'El circuito quedó seguro. Ahora sí se puede trabajar en él.', tarjetas: TARJ_ORO, dibujo: dibOro, solucion: ['ab', 'bl', 've', 'ti', 'de'],
      pistas: ['El candado sirve cuando ya está cortado.', 'No se pone a tierra nada sin medir antes.'],
      revisar: revisaOrden(REGLAS_ORO, { ab: 'cortar', bl: 'bloquear', ve: 'comprobar', ti: 'poner a tierra', de: 'delimitar' }),
    },
    {
      tipo: 'medir', titulo: 'Encuentra el tramo malo', pide: 'Elige la tensión de ensayo y toca dos bornes para medir entre ellos. Cuando sepas dónde está la falla, márcala.', boton: 'Abrir esa caja y revisar', logro: 'Al abrir la caja aparece la aislación rota: un tornillo mordió el cable.',
      puntos: PUNTOS10, modoN: 'Tensión de ensayo', modos: [['250', '250 V'], ['500', '500 V'], ['1000', '1.000 V']], modo: '500', dibujo: dibMegohmetro,
      leer: (a, b, modo) => { const v = aislacion10(a, b, modo); return v > 999 ? 'Más de 999 MΩ' : `${num(v, 2)} MΩ`; },
      ops: [{ id: 't1fp', n: 'Tramo 1: fase con protección' }, { id: 't2np', n: 'Tramo 2: neutro con protección' }, { id: 't2fn', n: 'Tramo 2: fase con neutro' }, { id: 't3np', n: 'Tramo 3: neutro con protección' }, { id: 'nada', n: 'El cableado está bueno' }],
      solucion: { dx: 't2np', modo: '500' },
      pistas: ['El diferencial corta sin carga: la corriente se está yendo a tierra por algún lado.', 'En cada tramo hay tres pares para medir. Anota el que marca bajo 0,5 MΩ.'],
      revisar: (r) => [
        punto(r.dx === 't2np', 'El diagnóstico calza con las mediciones', r.dx === 'nada' ? 'Subiste el diferencial y volvió a cortar.' : 'Abriste ese tramo, cambiaste el cable y el diferencial volvió a cortar.', 'Con 500 V de ensayo cada par debe marcar 0,5 MΩ o más (RIC N°19, 7.3.2 y tabla 19.1). También se mide entre neutro y protección (RIC N°19, 7.3.1.4).'),
        punto((r.modo ?? '500') === '500', 'Mediste con la tensión de ensayo que corresponde', r.modo === '250' ? 'Con 250 V un cable apenas dañado puede pasar por bueno.' : '1.000 V es para instalaciones de más de 500 V. Puede dañar lo que haya quedado conectado.', 'En circuitos de hasta 500 V se ensaya con 500 V de corriente continua (RIC N°19, tabla 19.1).'),
      ],
    },
    {
      tipo: 'ordenar', titulo: 'Pruebas de entrega', pide: 'Reparaste el tramo. Ordena las pruebas, de la primera a la última.', boton: 'Entregar la casa', logro: 'La casa quedó probada y lista para la entrega.', tarjetas: TARJ_PRUEBAS, dibujo: dibPruebas, solucion: ['con', 'ais', 'dif', 'pol', 'cai', 'fun'],
      pistas: ['Las dos primeras se hacen sin tensión.', 'La última es ver que todo funcione.'],
      revisar: revisaOrden(REGLAS_PRUEBAS, { con: 'la continuidad', ais: 'la aislación', dif: 'el disparo de los diferenciales', pol: 'la polaridad', cai: 'la caída de tensión', fun: 'el funcionamiento' }),
    },
  ],
  aprendiste: ['Las cinco reglas de oro, en orden (RIC N°17, 6.3.2).', 'Aislación: 500 V de ensayo y 0,5 MΩ o más, durante un minuto y con los aparatos desconectados (RIC N°19, 7.3.2 y tabla 19.1).', 'Orden de los ensayos: continuidad, aislación, diferenciales, polaridad, caída y funcionamiento (RIC N°19, 7.1.3).', 'Si un ensayo sale mal, se repara y se repite, junto con los anteriores que la falla pueda haber alterado (RIC N°19, 7.1.6).'],
  enlaces: [['esquemas/medir-aislacion', 'Cómo medir el aislamiento'], ['verificacion', 'Informes de verificación'], ['trabajo-seguro', 'Checklist de trabajo seguro']],
};

export const VIVIENDA_2 = [V6, V7, V8, V9, V10];
