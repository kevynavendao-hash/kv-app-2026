// Piezas de dibujo del modo práctica. Usa las básicas de esquemas-svg.js y agrega aparatos más grandes, con bornes
// separados para poder tocarlos con el dedo. Funciones puras que devuelven texto SVG.
import { texto, rect, circ, linea, trazo, camino, HILOS, TINTA, GRIS } from './esquemas-svg.js';

const n = (x) => Math.round(x * 10) / 10;
const BORDE = '#475569';

export const NOCHE = '#16243a';
export const AGUA = '#4aa8d8';
export const LUZ = '#ffd35c';
export const BIEN = '#1f8a4c';
export const MAL = '#c62828';

// ---------- Fondos ----------
export const fondoPared = (h, { piso = 0, tono = '#f8f2e6' } = {}) => `<rect width="400" height="${n(h)}" fill="${tono}"/>${piso ? `<rect y="${n(piso)}" width="400" height="${n(h - piso)}" fill="#e4d3b6"/>${linea(0, piso, 400, piso, { c: '#b89b6c', g: 2 })}` : ''}`;
export function fondoTecnico(h) {
  let s = `<rect width="400" height="${n(h)}" fill="#eef4f8"/>`;
  for (let x = 20; x < 400; x += 20) s += linea(x, 0, x, h, { c: '#dfe9f0', g: 0.7 });
  for (let y = 20; y < h; y += 20) s += linea(0, y, 400, y, { c: '#dfe9f0', g: 0.7 });
  return s;
}
export const sombra = (x, y, w, h, r = 8) => `<rect x="${n(x + 2)}" y="${n(y + 3)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="#0f172a" opacity="0.13"/>`;
export const cuerpo = (x, y, w, h, op = {}) => sombra(x, y, w, h, op.r ?? 8) + rect(x, y, w, h, { r: 8, ...op });
export const etiqueta = (x, y, txt, { f = TINTA, c = '#fff', s = 11.5, a = 'middle' } = {}) => {
  const w = String(txt).length * s * 0.58 + 12; const x0 = a === 'middle' ? x - w / 2 : a === 'end' ? x - w : x;
  return `<rect x="${n(x0)}" y="${n(y - s)}" width="${n(w)}" height="${n(s + 7)}" rx="${n((s + 7) / 2)}" fill="${f}"/>${texto(x0 + w / 2, y + 1.6, txt, { s, a: 'middle', b: true, c })}`;
};
// Letra o número de un punto del dibujo
export const marca = (x, y, t, { f = '#12324f', r = 11 } = {}) => circ(x, y, r, { f, b: '#fff', g: 1.8 }) + texto(x, y + 4.4, t, { s: 12.5, a: 'middle', b: true, c: '#fff' });
export const resplandor = (cx, cy, r, { c = LUZ, o = 0.55 } = {}) => [1, 0.72, 0.46].map((k, i) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * k)}" fill="${c}" opacity="${n(o * (0.35 + i * 0.3) * 10) / 10}"/>`).join('');
export const chispa = (x, y, k = 1) => `<path d="M0 -16 L4 -5 L15 -9 L7 1 L16 9 L4 7 L1 18 L-4 7 L-15 11 L-8 1 L-16 -7 L-4 -5 Z" fill="#ffd23f" stroke="#e8590c" stroke-width="1.6" stroke-linejoin="round" transform="translate(${n(x)} ${n(y)}) scale(${k})"/>`;

// ---------- Fondos de las escenas ----------
export const forma = (d, f, mas = '') => `<path d="${d}" fill="${f}"${mas}/>`;
export const degradado = (id, paradas) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${paradas.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
// Color intermedio entre dos, con t de 0 a 1
export function mezcla(a, b, t) {
  const p = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}
export const estrellas = (o = 1) => [[34, 22], [70, 44], [112, 18], [150, 34], [226, 16], [262, 40], [306, 20], [338, 52], [372, 28], [388, 74], [54, 78], [322, 84]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.4}" fill="#fff" opacity="${n(o * (i % 2 ? 0.6 : 0.9) * 10) / 10}"/>`).join('');

// ---------- Lo que se mueve ----------
// Línea de trazos que avanza: la corriente, una señal o el agua. El trazo suma 8 o 16, lo que avanza en cada vuelta; si no, pega saltos
export const corre = (d, c = '#fff7c2', g = 1.8, dash = '4 12') => trazo(d, { c, g, dash }).replace('/>', ' class="pr-corre"/>');
// Una señal de instrumento: puntos que viajan por su línea
export const viaja = (d, c = '#ff7a1a', g = 6) => corre(d, c, g, '0 16');
// Lo que se ve recién a los t segundos, cuando ya pasó lo anterior. Al probar, la página baja hasta el dibujo: por eso los
// movimientos que pasan una sola vez parten 0,4 s después (aquí y en styles.css)
export const luego = (t, s) => `<g class="pr-luego" style="animation-delay:${n(t + 0.4)}s">${s}</g>`;
// Al revés: se ve hasta los t segundos y se borra
export const hasta = (t, s) => `<g class="pr-luego" style="animation-delay:${n(t + 0.4)}s;animation-direction:reverse">${s}</g>`;
// Algo que llega a su lugar desde x, y en seg segundos. cae: parte lento y termina rápido
export const llega = (x, y, s, { seg = 1.8, cae = false } = {}) => `<g class="pr-mueve" style="--x:${n(x)}px;--y:${n(y)}px;animation-duration:${seg}s${cae ? ';animation-timing-function:cubic-bezier(.6,0,1,.7)' : ''}">${s}</g>`;
// Luz de aviso, que late. Si trae letras late apenas, para que se alcancen a leer
export const late = (s) => `<g class="${s.includes('<text') ? 'pr-avisa' : 'pr-late'}">${s}</g>`;

// ---------- Cables ----------
// Hacia dónde sale el cable de cada borne
const SALE = { arriba: [0, -1], abajo: [0, 1], izq: [-1, 0], der: [1, 0] };
export function curva(a, b, extra = 0) {
  const d = Math.hypot(b.x - a.x, b.y - a.y); const k = Math.min(96, Math.max(24, d * 0.42)) + extra;
  const [ax, ay] = SALE[a.d || 'abajo']; const [bx, by] = SALE[b.d || 'abajo'];
  return `M${n(a.x)} ${n(a.y)} C${n(a.x + ax * k)} ${n(a.y + ay * k)} ${n(b.x + bx * k)} ${n(b.y + by * k)} ${n(b.x)} ${n(b.y)}`;
}
// Color de la corriente que se ve pasar: oscuro en el neutro, que es blanco, y rojo en la protección, que solo lleva la de una falla
const PASA = { N: '#d97706', PE: '#e02410' };
// vivo: 1 si la corriente va de a hasta b, −1 si va al revés. senal: lo mismo para la señal de un instrumento o de un relé
export function cable(a, b, k, { sel = false, vivo = 0, senal = 0, extra = 0, w = 4.6 } = {}) {
  const h = HILOS[k]; const p = curva(a, b, extra);
  const t = (c, g, mas = '') => `<path d="${p}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round"${mas}/>`;
  return (sel ? t('#ff9f1c', w + 7) : t('#ffffff', w + 3, ' opacity="0.85"'))
    + t(h.borde || '#0b1520', w + 1.6, h.borde ? '' : ' opacity="0.35"') + t(h.c, w)
    + (h.franja ? t(h.franja, w - 1.8, ' stroke-dasharray="6 8"') : '')
    + (vivo ? corre(vivo > 0 ? p : curva(b, a, extra), PASA[k] || '#fff7c2', 2, '4 12') : '')
    + (senal ? viaja(senal > 0 ? p : curva(b, a, extra)) : '');
}
// dd: en un borne, otra salida del cable según el borne al que va
const saliendo = (b, otro) => (b.dd?.[otro] ? { ...b, d: b.dd[otro] } : b);
// Todos los cables de una respuesta, con su índice para poder tocarlos. vivos: los que llevan corriente, como los entrega
// corrientes(). senales: los que llevan una señal
export const cables = (bornes, lista, { sel = -1, vivos = [], senales = [] } = {}) => lista.map((c, i) => {
  const va = (q) => (q.includes(i) ? 1 : q.includes(~i) ? -1 : 0);
  const a = saliendo(bornes[c.a], c.b); const b = saliendo(bornes[c.b], c.a); const extra = (i % 3) * 5;
  // La franja ancha e invisible es para acertarle con el dedo
  return `<g data-cable="${i}">${cable(a, b, c.k, { sel: i === sel, vivo: va(vivos), senal: va(senales), extra })}<path d="${curva(a, b, extra)}" fill="none" stroke="#000" stroke-opacity="0" stroke-width="20"/></g>`;
}).join('');
// Borne de tornillo. Lo toca la pantalla, así que va grande.
export const borneG = (x, y, t = '', { lado = 'arriba', f = '#fff', r = 9, s = 13 } = {}) => {
  const p = { arriba: [x, y - r - 4, 'middle'], abajo: [x, y + r + s, 'middle'], izq: [x - r - 5, y + s * 0.35, 'end'], der: [x + r + 5, y + s * 0.35, 'start'] }[lado];
  return circ(x, y, r, { f, g: 2 }) + linea(x - r * 0.5, y + r * 0.5, x + r * 0.5, y - r * 0.5, { c: BORDE, g: 2 }) + (t ? texto(p[0], p[1], t, { a: p[2], s, b: true }) : '');
};
export const bornesG = (bs, { sel = '', usados = null } = {}) => Object.entries(bs).map(([id, b]) => (id === sel ? circ(b.x, b.y, 16, { f: '#ffe8c2', b: '#ff9f1c', g: 3 }) : '')
  + borneG(b.x, b.y, b.n, { lado: b.l || 'arriba', f: usados && !usados.has(id) ? '#fff' : '#f1f5f9' })).join('');

// ---------- Aparatos de una casa ----------
// Automático o diferencial de riel. polos de 24 de ancho. txt: líneas del rótulo
export function din(x, y, { polos = 1, txt = [], on = true, dif = false, h = 78, tono = '#fff', w = polos * 24 } = {}) {
  let s = cuerpo(x, y, w, h, { f: tono, r: 4 });
  s += rect(x + 3, y + h * 0.42, w - 6, h * 0.3, { f: '#dbe4ee', b: '#94a3b8', g: 0.8, r: 3 });
  const px = dif ? x + 14 : x + w / 2;
  s += `<rect x="${n(px - 6)}" y="${n(on ? y + h * 0.37 : y + h * 0.55)}" width="12" height="${n(h * 0.24)}" rx="2.5" fill="${on ? '#1f2933' : MAL}"/>`;
  if (dif) s += `<rect x="${n(x + w - 22)}" y="${n(y + h * 0.48)}" width="15" height="15" rx="3" fill="#f2b705" stroke="#8a6500"/>${texto(x + w - 14.5, y + h * 0.48 + 11.4, 'T', { s: 11, a: 'middle', b: true })}`;
  txt.forEach((t, i) => { s += texto(x + w / 2, y + 14 + i * 13, t, { s: 11.5, a: 'middle', b: i === 0 }); });
  s += texto(x + w / 2, y + h - 6, on ? 'I' : 'O', { s: 10.5, a: 'middle', b: true, c: on ? BIEN : MAL });
  return s;
}
export const riel = (x, y, w) => `${rect(x, y, w, 12, { f: '#c3ccd6', b: '#8e9aa8', g: 1, r: 2 })}${linea(x + 4, y + 6, x + w - 4, y + 6, { c: '#eef2f6', g: 1.4 })}`;

// Ampolleta con su portalámparas. on: encendida
export function foco(cx, y, { on = false, r = 24, alto = 14 } = {}) {
  const cy = y + alto + r + 8;
  return `${on ? resplandor(cx, cy, r * 2.5) : ''}${linea(cx, y, cx, y + alto, { c: '#64748b', g: 3 })}${rect(cx - 11, y + alto - 2, 22, 14, { f: '#94a3b8', b: '#475569', r: 3 })}${circ(cx, cy, r, { f: on ? '#ffe680' : '#eef2f6', b: on ? '#d99a00' : '#7b8794', g: 2.2 })}${
    trazo(`M${n(cx - 8)} ${n(cy + 3)} l5 -9 l4 9 l4 -9 l4 9`, { c: on ? '#d97706' : '#94a3b8', g: 2 })}`;
}
// Interruptor visto de frente, con la tecla hacia arriba o hacia abajo
export const tecla = (x, y, { w = 46, h = 62, arriba = false } = {}) => `${cuerpo(x, y, w, h, { f: '#fff', r: 7 })}${rect(x + 8, y + 9, w - 16, h - 18, { f: '#f1f5f9', b: '#cbd5e1', g: 1.2, r: 4 })}${
  rect(x + 8, arriba ? y + 9 : y + h / 2, w - 16, h / 2 - 9, { f: '#dbe4ee', b: '#94a3b8', g: 1, r: 4 })}`;
// Enchufe chileno de tres alvéolos en línea; el del centro es la protección
export const toma = (cx, cy, { r = 25, ancho = 66, alto = 62 } = {}) => `${cuerpo(cx - ancho / 2, cy - alto / 2, ancho, alto, { f: '#fff', r: 10 })}${circ(cx, cy, r, { f: '#f1f5f9', b: '#94a3b8' })}${[-13, 0, 13].map((d) => circ(cx + d, cy, 4, { f: TINTA, g: 0.5 })).join('')}`;

// ---------- Rótulos y piezas de la mina ----------
export const ROCA = '#8b7a68'; export const TIERRA = '#c9ab7e';
export const en = (x, y, k, s) => `<g transform="translate(${n(x)} ${n(y)})${k === 1 ? '' : ` scale(${k})`}">${s}</g>`;
// Algo que gira sobre x, y: seg es lo que tarda una vuelta, negativo al revés y 0 quieto
export const gira = (x, y, seg, s) => en(x, y, 1, seg ? `<g class="pr-gira" style="animation-duration:${n(Math.abs(seg) * 10) / 10}s${seg < 0 ? ';animation-direction:reverse' : ''}">${s}</g>` : s);
export const visto = (x, y) => circ(x, y, 9, { f: BIEN, b: '#fff', g: 1.8 }) + trazo(`M${n(x - 4)} ${n(y)} l3 3.4 l5.4 -6.6`, { c: '#fff', g: 2.2 });
// Recuadro con título, para mostrar de cerca una parte
export const panel = (x, y, w, h, t, f = '#fdfefe') => cuerpo(x, y, w, h, { f, g: 1.8, r: 10 }) + texto(x + w / 2, y + 15, t, { s: 12, a: 'middle', b: true });
// Jumbo de perforación, de lado y con el brazo a la derecha. x, y: el suelo bajo la rueda de atrás
export const jumbo = (x, y, { k = 1, on = false, c = '#f2a900' } = {}) => en(x, y, k, `${rect(4, -40, 88, 24, { f: c, b: '#7a5200', g: 2, r: 5 })}${rect(22, -70, 32, 32, { f: c, b: '#7a5200', g: 2, r: 4 })}${rect(27, -64, 22, 16, { f: '#dff1f8', b: '#7a5200', g: 1.4, r: 2 })}${
  linea(88, -34, 132, -52, { c: '#7a5200', g: 9 })}${linea(88, -34, 132, -52, { c, g: 6 })}${rect(104, -64, 74, 9, { f: '#64748b', b: '#334155', g: 1.6, r: 2 })}${linea(178, -59.5, 192, -59.5, { c: '#334155', g: 3.4 })}${[20, 74].map((w) => circ(w, -13, 13, { f: '#263445', g: 2 }) + circ(w, -13, 5, { f: '#cbd5e1', g: 1 })).join('')}${on ? circ(58, -76, 5, { f: '#ffb703', b: '#7a5200', g: 1.4 }) : ''}`);
// Trabajador de pie. x, y: el suelo. casco: false para la gente de un edificio
export const minero = (x, y, { k = 1, c = '#e8590c', casco = true } = {}) => en(x, y, k, `${rect(-8, -34, 16, 22, { f: c, b: '#7a2e06', g: 1.4, r: 4 })}${linea(-8, -24, 8, -24, { c: '#ffe066', g: 3 })}${rect(-7, -13, 6, 13, { f: '#334155', b: 'none', g: 0, r: 2 })}${rect(1, -13, 6, 13, { f: '#334155', b: 'none', g: 0, r: 2 })}${circ(0, -41, 6.5, { f: '#e8b58a', b: '#7a4a2a', g: 1.2 })}${casco ? '<path d="M-8.5 -42 a8.5 8.5 0 0 1 17 0 Z" fill="#fff" stroke="#475569" stroke-width="1.4"/>' : '<path d="M-6.8 -42 a6.8 6.8 0 0 1 13.6 0 q-7 -3 -13.6 0 Z" fill="#4a3322" stroke="#2b1c10" stroke-width="1"/>'}`);

// ---------- Instrumentos ----------
// Pantalla con cifras claras sobre fondo oscuro
export const pantalla = (x, y, w, h, txt, { u = '', c = '#9ff2b8', s = 22, f = '#0d1f17' } = {}) => `${rect(x, y, w, h, { f, b: '#0b1520', g: 1.6, r: 6 })}${texto(x + w - 8, y + h / 2 + s * 0.36, `${txt}${u ? ` ${u}` : ''}`, { s, a: 'end', b: true, c })}`;
export function multimetro(x, y, { lectura = '—', modo = 'V', u = '', w = 118, h = 150 } = {}) {
  return `${cuerpo(x, y, w, h, { f: '#f2b705', b: '#8a6500', g: 2, r: 14 })}${pantalla(x + 10, y + 12, w - 20, 40, lectura, { u, s: String(lectura).length > 7 ? 15 : 19 })}${
    circ(x + w / 2, y + 88, 25, { f: '#263445', b: '#101a26', g: 2 })}${linea(x + w / 2, y + 88, x + w / 2 + 12, y + 72, { c: '#fff', g: 3 })}${texto(x + w / 2, y + 129, modo, { s: 13, a: 'middle', b: true })}`;
}
// Puntas de prueba en los puntos elegidos
export const puntas = (a, b) => (a ? marca(a.x, a.y, '+', { f: MAL, r: 10 }) : '') + (b ? marca(b.x, b.y, '−', { f: '#1b1b1b', r: 10 }) : '');

// Agua en un espacio de w por h. nivel de 0 a 1. sigue: niveles por los que pasa, en seg segundos, hasta quedar en nivel
export function agua(x, y, w, h, nivel, { c = AGUA, sigue = null, seg = 3 } = {}) {
  const lim = (k) => Math.min(1, Math.max(0, k)); const v = lim(nivel); const ola = n(w / 4);
  const llena = (x0, y0, alto) => `<rect x="${n(x0)}" y="${n(y0)}" width="${n(w)}" height="${n(alto)}" rx="3" fill="${c}" opacity="0.85"/><path d="M${n(x0)} ${n(y0 + 2)} q${n(ola / 2)} -5 ${ola} 0 t${ola} 0 t${ola} 0 t${ola} 0" fill="none" stroke="#fff" stroke-width="1.6" opacity="0.8"/>`;
  if (!sigue) return v > 0.004 ? llena(x, y + h * (1 - v), h * v) : '';
  // Sube y baja dentro de un recorte del porte del espacio. La curva de la animación son los mismos niveles
  const paso = sigue.map((k) => Math.round((1 - v + lim(k)) * 1000) / 1000);
  return `<svg x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"><g class="pr-sube" style="--h:${n(h)}px;animation-duration:${seg}s;animation-timing-function:linear(${paso.join(',')})">${llena(0, h * (1 - v), h * 2)}</g></svg>`;
}
// Estanque con agua. Si el nivel pasa de 1, rebalsa
export function estanque(x, y, w, h, nivel, { nombre = '', c = AGUA, sigue = null, seg = 3 } = {}) {
  const llena = sigue ? (seg * Math.max(0, sigue.findIndex((k) => k >= 1))) / (sigue.length - 1) : 0;
  const cae = [-1, 1].map((l) => `M${n(l < 0 ? x - 2 : x + w + 2)} ${n(y + 2)} q${9 * l} 14 ${5 * l} ${n(h * 0.5)}`).join(' ');
  const rebalse = nivel > 1 ? trazo(cae, { c, g: 5 }) + corre(cae, '#e8f6fd', 2, '5 11') : '';
  return `${sombra(x, y, w, h, 6)}${rect(x, y, w, h, { f: '#f8fafc', r: 6, g: 2.4 })}${agua(x + 3, y + 3, w - 6, h - 6, nivel, { c, sigue, seg })}${sigue && rebalse ? luego(llena, rebalse) : rebalse}${nombre ? texto(x + w / 2, y - 7, nombre, { a: 'middle', b: true }) : ''}`;
}
// Niveles de un estanque que pasa de a a b, rápido al principio y lento al final
export const hacia = (a, b) => Array.from({ length: 13 }, (_, i) => (i === 12 ? b : b + (a - b) * Math.exp(-i / 3)));
// Tubería de proceso con agua
export const canieria = (pts, { w = 14, c = '#9fb4c4', agua = false } = {}) => { const p = camino(pts, 10); return `<path d="${p}" fill="none" stroke="#5f7486" stroke-width="${w + 3}" stroke-linejoin="round"/><path d="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>${agua ? `<path d="${p}" fill="none" stroke="${AGUA}" stroke-width="${n(w * 0.5)}" stroke-linejoin="round" stroke-dasharray="9 7" class="pr-corre"/>` : ''}`; };
// Trazo que cierra justo en un círculo de radio r, para que al girar no se note la unión
const anillo = (r) => { const k = Math.round((Math.PI * r) / 5); return `${Math.round((Math.PI * r * 1000) / k) / 1000}`; };
export const bomba = (cx, cy, { r = 20, on = false, c = '#3b82a6' } = {}) => `${circ(cx, cy, r, { f: c, b: '#1f4457', g: 2.4 })}<path d="M${n(cx - r * 0.42)} ${n(cy - r * 0.55)} L${n(cx + r * 0.68)} ${n(cy)} L${n(cx - r * 0.42)} ${n(cy + r * 0.55)} Z" fill="#fff"/>${on ? gira(cx, cy, 2, circ(0, 0, r + 5, { f: 'none', b: BIEN, g: 2.4, d: anillo(r + 5) })) : ''}`;
// Válvula de control con su actuador
export const valvula = (cx, cy, { abierta = true, r = 14, c = '#e07a1f' } = {}) => `<path d="M${n(cx - r)} ${n(cy - r * 0.7)} L${n(cx + r)} ${n(cy + r * 0.7)} L${n(cx + r)} ${n(cy - r * 0.7)} L${n(cx - r)} ${n(cy + r * 0.7)} Z" fill="${abierta ? '#fff' : '#334155'}" stroke="${BORDE}" stroke-width="2" stroke-linejoin="round"/>${linea(cx, cy, cx, cy - r * 1.5, { c: BORDE, g: 2.4 })}<path d="M${n(cx - r)} ${n(cy - r * 1.5)} a${r} ${n(r * 0.8)} 0 0 1 ${2 * r} 0 Z" fill="${c}" stroke="${BORDE}" stroke-width="2"/>`;
// Globo de un instrumento en un plano (ISA-5.1-2024, tabla 2). panel: con la raya de lo que está a la vista en el tablero
// principal o en la pantalla. compartido: dentro de un cuadrado, para las funciones de un PLC o un DCS
export const globo = (cx, cy, tag, { panel = false, compartido = false, r = 21, f = '#fff', b = TINTA } = {}) => {
  const [a, c] = String(tag).split('-');
  return `${compartido ? rect(cx - r, cy - r, 2 * r, 2 * r, { f, b, g: 2, r: 1 }) : ''}${circ(cx, cy, r, { f, b, g: 2 })}${panel ? linea(cx - r, cy, cx + r, cy, { c: b, g: 1.6 }) : ''}${texto(cx, cy - 3.5, a, { s: 12, a: 'middle', b: true, c: b })}${texto(cx, cy + 12.5, c || '', { s: 11.5, a: 'middle', c: b })}`;
};

// ---------- Curvas en el tiempo ----------
// series: [{ pts: [[x, y], …], c, g, d }]. Devuelve el gráfico con sus ejes. traza: segundos que demora en dibujarse de
// izquierda a derecha, como en un registrador. Las series cortadas (d) son referencias y están desde el principio
export function grafico({ x, y, w, h, x0, x1, y0, y1, series, ejeX = '', ejeY = '', marcasY = [], marcasX = [], bandas = [], traza = 0 }) {
  const X = (v) => x + ((v - x0) / (x1 - x0)) * w; const Y = (v) => y + h - ((Math.min(y1, Math.max(y0, v)) - y0) / (y1 - y0)) * h;
  let s = rect(x, y, w, h, { f: '#0f1b2a', b: '#0b1520', r: 6 });
  for (const [a, b, c] of bandas) s += `<rect x="${n(x)}" y="${n(Y(b))}" width="${n(w)}" height="${n(Math.max(1, Y(a) - Y(b)))}" fill="${c}" opacity="0.22"/>`;
  for (const [v, t] of marcasY) s += linea(x, Y(v), x + w, Y(v), { c: '#2b3d52', g: 1 }) + texto(x - 5, Y(v) + 4, t, { s: 11, a: 'end', c: GRIS });
  for (const [v, t] of marcasX) s += linea(X(v), y, X(v), y + h, { c: '#223246', g: 1 }) + texto(X(v), y + h + 14, t, { s: 11, a: 'middle', c: GRIS });
  const curvas = (qs) => qs.filter((q) => q.pts.length).map((q) => `<path d="${q.pts.map(([a, b], i) => `${i ? 'L' : 'M'}${n(X(a))} ${n(Y(b))}`).join(' ')}" fill="none" stroke="${q.c}" stroke-width="${q.g || 2.4}" stroke-linejoin="round"${q.d ? ` stroke-dasharray="${q.d}"` : ''}/>`).join('');
  s += traza ? `${curvas(series.filter((q) => q.d))}<g class="pr-traza" style="animation-duration:${traza}s">${curvas(series.filter((q) => !q.d))}</g>` : curvas(series);
  if (ejeY) s += texto(x + 2, y - 6, ejeY, { s: 11.5, c: GRIS });
  if (ejeX) s += texto(x + w, y + h + 28, ejeX, { s: 11.5, a: 'end', c: GRIS });
  return s;
}
export { texto, rect, circ, linea, trazo, camino, HILOS, TINTA, GRIS };
