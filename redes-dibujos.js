// Dibujos de las fichas de redes industriales (redes.js). Cada función devuelve { h, alt, cuerpo } sobre una hoja de 400
// de ancho, igual que los esquemas de conexión. Son dibujos propios: los aparatos son genéricos, sin marcas ni logos.
import { texto, rect, circ, linea, trazo, camino, flecha, TINTA, GRIS } from './esquemas-svg.js';
import { cuerpo, etiqueta as rotulo, visto, marca, en, BIEN, MAL } from './practica-dibujos.js';
import { TOPOLOGIAS, topologiaPorId, estadoRed, claveCable, bitsIP, seVen, PROFIBUS_LARGOS, mensajeModbus, separacionDatos, miles } from './redes-calculo.js';

const n = (x) => Math.round(x * 10) / 10;
// Cubiertas de los cables de datos. No están en HILOS (esquemas-svg.js) porque ahí el verde es solo la protección.
export const CABLE = { eth: '#1f7fc4', pn: '#4f9e3c', pb: '#7b3fa0', rs: '#d97706', asi: '#e3b100', io: '#475569', campo: '#2f7fb8' };
const FILO = '#1b2632'; const OSCURO = '#2f3d4c'; const MEDIO = '#46596c'; const CLARO = '#e6ecf2'; const AMBAR = '#b45309';

// Texto con borde blanco, para que se lea encima de un cable
const sobre = (s) => `<g stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${s}</g>`;
const nombre = (x, y, t, op = {}) => sobre(texto(x, y, t, { s: 12, a: 'middle', b: true, ...op }));
const detalle = (x, y, t, op = {}) => sobre(texto(x, y, t, { s: 11, a: 'middle', c: GRIS, ...op }));
// halo: borde blanco que separa los cables que se cruzan sin tocarse
const cable = (k, pts, { g = 4, d = '', radio = 9, halo = false } = {}) => { const p = camino(pts, radio); return `${halo ? `<path d="${p}" fill="none" stroke="#fff" stroke-width="${g + 5}" stroke-linejoin="round"/>` : ''}<path d="${p}" fill="none" stroke="${CABLE[k] || k}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"${d ? ` stroke-dasharray="${d}"` : ''}/>`; };
const cruz = (x, y, r = 10) => circ(x, y, r, { f: MAL, b: '#fff', g: 1.8 }) + linea(x - r * 0.38, y - r * 0.38, x + r * 0.38, y + r * 0.38, { c: '#fff', g: 2.4 }) + linea(x - r * 0.38, y + r * 0.38, x + r * 0.38, y - r * 0.38, { c: '#fff', g: 2.4 });

// ---------- Aparatos ----------
// Cada uno se dibuja desde su esquina, con su tamaño: [ancho, alto, dibujo]
const b = (x, y, w, h, f, r = 2) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${f}"/>`;
const led = (x, y, c = '#46d36a') => `<circle cx="${x}" cy="${y}" r="1.8" fill="${c}"/>`;
const puerto = (x, y, w = 8, h = 7) => `<rect x="${n(x)}" y="${n(y)}" width="${w}" height="${h}" rx="1" fill="#0f1720" stroke="#8aa0b4" stroke-width="0.8"/>`;
const marco = (w, h, f, r = 4) => rect(0, 0, w, h, { f, b: FILO, g: 1.6, r });
const veces = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('');
export const APARATOS = {
  plc: [78, 44, marco(78, 44, OSCURO) + b(3, 3, 24, 38, '#3d5064') + b(6, 7, 18, 11, '#9fd0ee', 1.5) + led(8, 23) + led(13, 23, '#f2b705') + puerto(8, 29, 9, 8)
    + veces(4, (i) => b(29 + i * 12, 3, 10.5, 38, MEDIO, 1.5) + led(34.2 + i * 12, 8) + veces(5, (j) => b(31.5 + i * 12, 14 + j * 5, 5.5, 2.4, '#b9c6d3', 0.5)))],
  sw: [34, 54, marco(34, 54, OSCURO) + led(6, 7) + led(6, 13) + led(6, 19) + veces(4, (j) => puerto(12, 5 + j * 12, 8.5, 8) + puerto(22.5, 5 + j * 12, 8.5, 8))],
  hmi: [64, 46, marco(64, 46, '#3a4a5a', 5) + b(5, 5, 54, 32, '#dff0fb', 2) + b(10, 25, 5, 9, '#2f7fb8', 0.5) + b(17, 20, 5, 14, '#2f7fb8', 0.5) + b(24, 28, 5, 6, '#e07a1f', 0.5)
    + trazo('M35 30 l6 -8 l5 5 l8 -13', { c: BIEN, g: 1.8 }) + b(9, 9, 20, 3, '#94a3b8', 1) + led(32, 41.5, '#b9c6d3')],
  es: [60, 40, marco(60, 40, MEDIO, 3) + b(2.5, 3, 14, 34, OSCURO) + led(6, 8) + led(12, 8) + puerto(5.5, 24, 8, 7)
    + veces(4, (i) => b(18.5 + i * 10, 3, 8.6, 34, CLARO, 1) + led(22.8 + i * 10, 7.5) + veces(4, (j) => b(20.6 + i * 10, 13 + j * 5.6, 4.4, 3, '#64748b', 0.5)))],
  var: [38, 54, marco(38, 54, '#5d7083') + b(5, 5, 28, 13, '#0d1f17') + texto(19, 15, '50.0', { s: 9.5, a: 'middle', b: true, c: '#9ff2b8' }) + veces(3, (i) => circ(10 + i * 9, 25, 2.8, { f: i === 2 ? '#e0584f' : '#d5dee7', b: FILO, g: 0.6 }))
    + veces(4, (i) => linea(7, 34 + i * 4.6, 31, 34 + i * 4.6, { c: '#3b4c5e', g: 1.6 }))],
  med: [44, 48, rect(0, 0, 44, 48, { f: CLARO, b: '#475569', g: 1.6, r: 4 }) + rect(5, 6, 34, 16, { f: '#cfe3c9', b: '#64748b', g: 0.8, r: 2 }) + texto(22, 18, '230.4', { s: 10, a: 'middle', b: true }) + texto(22, 33, 'kWh', { s: 9, a: 'middle', c: GRIS })
    + veces(3, (i) => b(9 + i * 10, 38, 6, 4, '#64748b', 1))],
  pc: [62, 42, rect(9, 0, 44, 30, { f: OSCURO, b: FILO, g: 1.4, r: 3 }) + b(12, 3, 38, 24, '#dff0fb', 1) + b(15, 6, 18, 2.6, '#2f7fb8', 1) + b(15, 11, 28, 2, '#94a3b8', 1) + b(15, 15, 24, 2, '#94a3b8', 1) + b(15, 19, 30, 2, '#94a3b8', 1)
    + '<path d="M2 40 L9 31 H53 L60 40 Z" fill="#b9c6d3" stroke="#1b2632" stroke-width="1.4" stroke-linejoin="round"/>'],
  inv: [46, 52, rect(0, 0, 46, 52, { f: '#f8fafc', b: '#475569', g: 1.6, r: 5 }) + b(6, 6, 34, 12, '#1f3a2c') + texto(23, 15.6, '5.0 kW', { s: 8.6, a: 'middle', b: true, c: '#9ff2b8' }) + trazo('M9 40 h8 M9 44 h2.4 M13 44 h4', { c: TINTA, g: 1.4 }) + trazo('M27 42 q3 -6 5.5 0 t5.5 0', { c: TINTA, g: 1.6 }) + linea(20, 48, 27, 30, { c: '#94a3b8', g: 1.2 }) + led(8, 25) + led(14, 25)],
  rt: [54, 34, linea(12, 12, 8, -6, { c: FILO, g: 2.4 }) + linea(42, 12, 46, -6, { c: FILO, g: 2.4 }) + rect(0, 10, 54, 24, { f: OSCURO, b: FILO, g: 1.6, r: 4 }) + led(7, 17) + led(13, 17) + led(19, 17, '#f2b705') + veces(4, (i) => puerto(8 + i * 10.5, 22, 8, 7))],
  srv: [38, 54, marco(38, 54, OSCURO, 3) + veces(3, (i) => b(5, 6 + i * 13, 28, 9, '#3d5064', 1.5) + led(9, 10.5 + i * 13) + b(15, 9.4 + i * 13, 14, 2, '#8aa0b4', 1)) + veces(3, (i) => linea(9 + i * 7, 47.5, 13 + i * 7, 47.5, { c: '#8aa0b4', g: 1.4 }))],
  nube: [86, 50, '<path d="M22 46 C6 46 2 28 17 25 C16 8 40 3 47 16 C57 8 73 15 70 28 C86 29 84 46 70 46 Z" fill="#e3f1fb" stroke="#2f7fb8" stroke-width="2"/>'],
  cel: [26, 46, rect(0, 0, 26, 46, { f: OSCURO, b: FILO, g: 1.4, r: 5 }) + b(3, 5, 20, 34, '#dff0fb', 1.5) + b(6, 26, 4, 9, '#2f7fb8', 0.5) + b(12, 20, 4, 15, '#2f7fb8', 0.5) + trazo('M6 15 l5 -5 l4 3 l5 -5', { c: BIEN, g: 1.6 })],
  sensor: [46, 18, rect(12, 2, 34, 14, { f: '#c3ccd6', b: '#475569', g: 1.3, r: 3 }) + veces(4, (i) => linea(20 + i * 5, 3, 20 + i * 5, 15, { c: '#8e9aa8', g: 1 })) + rect(0, 4, 13, 10, { f: OSCURO, b: FILO, g: 1, r: 2 }) + `<circle cx="17" cy="9" r="1.8" fill="#f2a900"/>`],
  boton: [34, 34, rect(0, 6, 34, 28, { f: '#f2c94c', b: '#8a6500', g: 1.4, r: 4 }) + circ(17, 20, 9, { f: '#e0584f', b: '#7f1d1d', g: 1.4 })],
  baliza: [20, 48, b(2, 2, 16, 11, '#e0584f') + b(2, 14, 16, 11, '#f2b705') + b(2, 26, 16, 11, '#3aa757') + rect(2, 2, 16, 35, { f: 'none', b: FILO, g: 1.2, r: 2 }) + b(8, 37, 4, 9, '#64748b', 0)],
  tx: [44, 60, rect(16, 42, 12, 16, { f: '#cbd5e1', b: '#475569', g: 1.2, r: 1 }) + circ(22, 22, 20, { f: CLARO, b: '#475569', g: 1.8 }) + rect(9, 14, 26, 14, { f: '#cfe3c9', b: '#64748b', g: 0.8, r: 2 }) + texto(22, 24.6, '4.2', { s: 9.5, a: 'middle', b: true })],
  motor: [58, 36, rect(10, 4, 36, 26, { f: '#3b82a6', b: '#1f4457', g: 1.6, r: 4 }) + veces(5, (i) => linea(15 + i * 6.5, 6, 15 + i * 6.5, 28, { c: '#2a6482', g: 1.4 })) + rect(3, 8, 8, 18, { f: '#2a6482', b: '#1f4457', g: 1.2, r: 2 }) + b(46, 14, 11, 6, '#94a3b8', 1) + b(14, 30, 8, 5, '#1f4457', 1) + b(34, 30, 8, 5, '#1f4457', 1)],
  pas: [40, 48, marco(40, 48, '#2a6482') + texto(20, 13, 'TCP', { s: 9, a: 'middle', b: true, c: '#fff' }) + puerto(15, 17, 10, 8) + linea(5, 29, 35, 29, { c: '#9fd0ee', g: 1 }) + texto(20, 39, 'RTU', { s: 9, a: 'middle', b: true, c: '#fff' }) + led(6, 43) + led(12, 43)],
  muro: [40, 44, rect(0, 0, 40, 44, { f: '#c2552d', b: '#7a2e06', g: 1.6, r: 2 }) + veces(3, (i) => linea(1, 11 + i * 11, 39, 11 + i * 11, { c: '#f3c9b5', g: 1.4 })) + veces(4, (i) => linea(i % 2 ? 13 : 20, i * 11, i % 2 ? 13 : 20, i * 11 + 11, { c: '#f3c9b5', g: 1.4 }) + (i % 2 ? linea(28, i * 11, 28, i * 11 + 11, { c: '#f3c9b5', g: 1.4 }) : ''))],
};
// Aparato centrado en (x, y)
export const aparato = (t, x, y, k = 1) => { const [w, h, d] = APARATOS[t]; return en(x - (w * k) / 2, y - (h * k) / 2, k, d); };
const alto = (t) => APARATOS[t][1]; const ancho = (t) => APARATOS[t][0];
// Aparato con su nombre y hasta dos líneas de detalle (dirección, rol)
function equipo(t, x, y, nom, sub = [], { k = 1 } = {}) {
  const y0 = y + (alto(t) * k) / 2 + 14;
  return aparato(t, x, y, k) + nombre(x, y0, nom) + [].concat(sub).map((s, i) => detalle(x, y0 + 13.5 * (i + 1), s)).join('');
}
// Dirección, puerto o dato destacado
const chapa = (x, y, t, c = '#12324f') => rotulo(x, y, t, { f: c, s: 11 });
const hoja = (h, alt, cuerpoSvg) => ({ h: Math.ceil(h), alt, cuerpo: cuerpoSvg });

// ============================== TOPOLOGÍAS ==============================
// Punto medio de un camino, para poner la cruz del corte
function medio(pts) {
  const largos = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])); let r = largos.reduce((a, c) => a + c, 0) / 2;
  for (let i = 0; i < largos.length; i++) { if (r <= largos[i]) { const q = r / largos[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * q, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * q]; } r -= largos[i]; }
  return pts[0];
}
// Por dónde va cada cable. En línea, sale por abajo de un equipo y entra por abajo del siguiente
function recorrido(t, a, c) {
  if (t.id === 'linea') { const y = a.y + 46; return [[a.x + 11, a.y + 12], [a.x + 11, y], [c.x - 11, y], [c.x - 11, c.y + 12]]; }
  if (t.id === 'arbol' && a.x !== c.x) { const y = a.y + (a.id === 'sw1' ? 37 : 40); return [[a.x, a.y], [a.x, y], [c.x, y], [c.x, c.y]]; }
  return [[a.x, a.y], [c.x, c.y]];
}
const NOMBRE_ESTADO = { ok: 'comunicado', roto: 'fuera de servicio', sin: 'sin comunicación', duda: 'puede fallar' };

export function dibujoTopologia(id = 'estrella', fallas = [], { tocable = false } = {}) {
  const t = topologiaPorId(id); const e = estadoRed(id, fallas); const mal = new Set(fallas);
  const de = Object.fromEntries(t.nodos.map((q) => [q.id, q]));
  const boton = (clave, quees, s) => (tocable ? `<g class="rd-t" data-falla="${clave}" role="button" tabindex="0" aria-pressed="${mal.has(clave)}" aria-label="${quees}">${s}</g>` : s);
  const cables = t.enlaces.map(([x, y], i) => {
    const k = claveCable(i); const pts = recorrido(t, de[x], de[y]); const [mx, my] = medio(pts); const roto = mal.has(k);
    const quees = `Cable entre ${de[x].nombre || 'dos equipos'} y ${de[y].nombre || 'el bus'}${t.bus ? `, tramo ${i + 1}` : ''}: ${roto ? 'cortado' : 'bueno'}`;
    return boton(k, quees, (roto ? cable('#94a3b8', pts, { d: '3 9', radio: 7 }) : cable(t.bus ? 'pb' : 'eth', pts, { g: t.bus ? 5 : 4, radio: 7, halo: t.id === 'malla' }))
      + (tocable ? `<path d="${camino(pts, 7)}" fill="${t.id === 'linea' ? '#000' : 'none'}" fill-opacity="0" stroke="#000" stroke-opacity="0" stroke-width="24"/>` : '') + (roto ? cruz(mx, my) : ''));
  }).join('');
  const bajadas = (t.derivaciones || []).map(([x, y]) => cable('pb', [[de[x].x, de[x].y], [de[y].x, de[y].y]]) + circ(de[y].x, de[y].y, 5, { f: CABLE.pb, b: '#fff', g: 1.6 })).join('');
  const terminadores = t.bus ? [[de.u1.x, -1], [de.u5.x, 1]].map(([x, m]) => cable('pb', [[x, de.u1.y], [x + m * 24, de.u1.y]], { g: 5 }) + rect(x + m * 24 - 7, de.u1.y - 12, 14, 24, { f: '#fff', b: TINTA, g: 1.8, r: 2 })).join('')
    + detalle(14, 166, 'Terminador', { a: 'start' }) + detalle(388, 166, 'Terminador', { a: 'end' }) : '';
  const equipos = t.nodos.filter((q) => q.tipo !== 'union').map((q) => {
    const est = e.nodos[q.id]; const [w, h] = APARATOS[q.tipo]; const apagado = est === 'roto' || est === 'sin';
    const rot = q.lado === 'der' ? nombre(q.x + w / 2 + 6, q.y + 4, q.nombre, { a: 'start' }) : nombre(q.x, q.lado === 'arriba' ? q.y - h / 2 - 7 : q.y + h / 2 + 14, q.nombre);
    const señal = est === 'roto' ? cruz(q.x, q.y, 12) : est === 'sin' ? circ(q.x + w / 2 - 2, q.y - h / 2 + 2, 8.5, { f: '#64748b', b: '#fff', g: 1.8 }) + linea(q.x + w / 2 - 6, q.y - h / 2 + 2, q.x + w / 2 + 2, q.y - h / 2 + 2, { c: '#fff', g: 2.4 })
      : est === 'duda' ? marca(q.x + w / 2 - 2, q.y - h / 2 + 2, '?', { f: AMBAR, r: 8.5 }) : e.falla ? visto(q.x + w / 2 - 2, q.y - h / 2 + 2) : '';
    return boton(q.id, `${q.nombre}: ${NOMBRE_ESTADO[est]}`, `${apagado ? b(q.x - w / 2, q.y - h / 2, w, h, '#fff', 5) : ''}<g${apagado ? ' opacity="0.4"' : ''}>${aparato(q.tipo, q.x, q.y)}</g>${tocable ? `<rect x="${n(q.x - w / 2 - 4)}" y="${n(q.y - h / 2 - 4)}" width="${w + 8}" height="${h + 8}" fill="#000" fill-opacity="0"/>` : ''}${señal}`) + rot;
  }).join('');
  return hoja(t.h, `Topología en ${t.nombre.toLowerCase()} con ${t.nodos.filter((q) => q.tipo !== 'union').map((q) => q.nombre).join(', ')}${e.falla ? '. Los equipos marcados muestran a quién afecta la falla' : ''}`, bajadas + cables + terminadores + equipos);
}

// Las seis juntas, en chico, para la lámina
export function dibujoSeisTopologias() {
  const w = 196; const h = 136;
  const s = TOPOLOGIAS.map((t, i) => { const x = 4 + (i % 2) * w; const y = 4 + Math.floor(i / 2) * h; const d = dibujoTopologia(t.id); const k = Math.min(0.46, 100 / d.h);
    return rect(x, y, w - 4, h - 4, { f: '#f8fafc', b: '#cbd5e1', g: 1.2, r: 8 }) + b(x, y, w - 4, 20, '#12324f', 6) + texto(x + (w - 4) / 2, y + 14.5, t.nombre, { s: 12.5, a: 'middle', b: true, c: '#fff' })
      + en(x + (w - 4 - 400 * k) / 2, y + 24 + (104 - d.h * k) / 2, k, sinRotulos(d.cuerpo)); }).join('');
  return hoja(8 + 3 * h, 'Las seis topologías de red: estrella, línea, bus con terminadores, anillo, árbol y malla', s);
}
const sinRotulos = (s) => s.replace(/<g stroke="#fff" stroke-width="4"[^>]*>.*?<\/g>/g, '');

// ============================== DIRECCIÓN IP ==============================
const RED = { f: '#d7e8f7', c: '#1b5e91' }; const EQ = { f: '#ffe4c4', c: '#9a4a00' };
export function dibujoIP({ ip = '192.168.0.10', prefijo = 24, ip2 = '192.168.0.50' } = {}) {
  const v = bitsIP(ip, prefijo) || bitsIP('192.168.0.10', 24); const p = v.prefijo; const X = (i) => 12 + Math.floor(i / 8) * 95 + (i % 8) * 11; let s = '';
  v.octetos.forEach((o, i) => { // cada casilla se pinta según cuántos de sus 8 bits son de la red
    const x = 12 + i * 95; const r = Math.max(0, Math.min(8, p - i * 8)); const c = r === 8 ? RED.c : r === 0 ? EQ.c : TINTA;
    s += b(x, 10, 88, 40, EQ.f, 6) + (r ? b(x, 10, r * 11, 40, RED.f, 6) : '') + rect(x, 10, 88, 40, { f: 'none', b: '#7b8ea1', g: 1.4, r: 6 }) + texto(x + 44, 38, o, { s: 23, a: 'middle', b: true, c }) + (i < 3 ? texto(x + 91.5, 44, '.', { s: 22, a: 'middle', b: true }) : '');
  });
  v.bits.forEach((q, i) => { const r = i < p; s += b(X(i) + 0.5, 58, 10, 18, r ? RED.f : EQ.f, 2) + texto(X(i) + 5.5, 71.5, q, { s: 11, a: 'middle', b: true, c: r ? RED.c : EQ.c }); });
  const fin = (i) => X(i - 1) + 11; const tramo = (a, z, y, c, t) => trazo(`M${n(a)} ${y - 5} V${y} H${n(z)} V${y - 5}`, { c, g: 1.8 }) + texto((a + z) / 2 < 96 ? a : (a + z) / 2 > 304 ? z : (a + z) / 2, y + 14, t, { s: 12, a: (a + z) / 2 < 96 ? 'start' : (a + z) / 2 > 304 ? 'end' : 'middle', b: true, c });
  if (p > 0) s += tramo(12, fin(p), 86, RED.c, `Red: ${p} bits`);
  if (p < 32) s += tramo(X(p), 385, p > 20 ? 108 : 86, EQ.c, `Equipo: ${32 - p} ${p === 31 ? 'bit' : 'bits'}`);
  const r = seVen(ip, ip2, p); const y = 176;
  const enlace = r && !r.ok ? cable('#94a3b8', [[80, y], [320, y]], { d: '3 9' }) + cruz(200, y) : cable('eth', [[80, y], [320, y]]) + visto(200, y);
  s += enlace + equipo('plc', 62, y, 'PLC', ip) + equipo('pc', 338, y, 'Notebook', ip2);
  return hoja(y + 58, `La dirección ${ip}/${p} en binario: ${p} bits de red y ${32 - p} de equipo. Abajo, un PLC y un notebook ${r?.ok ? 'de la misma red' : 'que no se ven'}`, s);
}

// ============================== CABLES Y CONECTORES ==============================
const COLOR = { naranjo: '#e8720c', verde: '#2f9e44', azul: '#1c62b8', café: '#7a4a21', amarillo: '#f2c200', blanco: '#ffffff', rojo: '#c92a2a' };
// Hilo de color, liso o blanco con franja. de (x, y) a (x2, y2)
function hiloUTP(nom, x, y, x2, y2, g = 6) {
  const [base, franja] = nom.startsWith('blanco-') ? ['blanco', nom.slice(7)] : [nom, null];
  return linea(x, y, x2, y2, { c: '#64748b', g: g + 1.6 }) + linea(x, y, x2, y2, { c: COLOR[base], g }) + (franja ? `<line x1="${n(x)}" y1="${n(y)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${COLOR[franja]}" stroke-width="${g}" stroke-dasharray="5 5"/>` : '');
}
export const T568B = ['blanco-naranjo', 'naranjo', 'blanco-verde', 'azul', 'blanco-azul', 'verde', 'blanco-café', 'café'];
export const T568A = ['blanco-verde', 'verde', 'blanco-naranjo', 'azul', 'blanco-azul', 'naranjo', 'blanco-café', 'café'];
const mayus = (t) => t[0].toUpperCase() + t.slice(1);

export function dibujoRJ45() {
  let s = ''; const X = (i) => 25 + i * 10.6;
  s += rect(34, 146, 56, 62, { f: '#2f7fb8', b: '#1b4f76', g: 1.6, r: 5 });
  T568B.forEach((c, i) => { s += hiloUTP(c, X(i), 62, X(i), 118, 5.4) + linea(X(i), 118, 45 + i * 4.9, 146, { c: c.startsWith('blanco') ? '#cbd5e1' : COLOR[c], g: 3.6 }); });
  s += rect(14, 30, 96, 94, { f: 'none', b: '#64748b', g: 2, r: 5 }) + `<rect x="14" y="30" width="96" height="94" rx="5" fill="#bcd3e3" fill-opacity="0.28"/>`;
  for (let i = 0; i < 8; i++) s += rect(X(i) - 3, 36, 6, 22, { f: '#e9b949', b: '#8a6500', g: 0.8, r: 1 }) + texto(X(i), 24, i + 1, { s: 11, a: 'middle', b: true });
  s += texto(62, 224, ['Contactos hacia ti,', 'pestaña por atrás'], { s: 11, a: 'middle', c: GRIS });
  const y0 = 46; s += texto(132, 28, 'N°', { s: 12, a: 'middle', b: true }) + texto(148, 28, 'T568B', { s: 12, b: true }) + texto(270, 28, 'T568A', { s: 12, b: true });
  for (let i = 0; i < 8; i++) {
    const y = y0 + i * 22; if ([0, 1, 2, 5].includes(i)) s += b(121, y - 14, 273, 20, '#fff3cf', 3);
    s += texto(132, y, i + 1, { s: 12.5, a: 'middle', b: true }) + hiloUTP(T568B[i], 151, y - 4, 170, y - 4) + texto(178, y, mayus(T568B[i]), { s: 11.5 }) + hiloUTP(T568A[i], 273, y - 4, 292, y - 4) + texto(300, y, mayus(T568A[i]), { s: 11.5 });
  }
  s += texto(122, 224, ['Con fondo: los 2 pares que usa 100 Mbit/s.', 'A 1 Gbit/s trabajan los 4 pares.'], { s: 11, c: GRIS });
  return hoja(244, 'Conector RJ45 visto por los contactos, con el orden de los ocho hilos en T568B y en T568A', s);
}

export function dibujoPinesProfinet() {
  const filas = [['amarillo', 'TD+  transmite', 1, 1], ['naranjo', 'TD−  transmite', 2, 3], ['blanco', 'RD+  recibe', 3, 2], ['azul', 'RD−  recibe', 6, 4]];
  let s = rect(-6, 72, 62, 28, { f: CABLE.pn, b: '#2c5f20', g: 1.6, r: 5 }) + b(56, 75, 12, 22, '#c9d2db', 1) + texto(10, 124, ['Cable', 'PROFINET'], { s: 11, c: GRIS });
  s += texto(118, 28, 'Hilo', { b: true, s: 12 }) + texto(196, 28, 'Señal', { b: true, s: 12 }) + texto(312, 28, 'RJ45', { b: true, s: 12, a: 'middle' }) + texto(366, 22, ['M12', 'código D'], { b: true, s: 11, a: 'middle' });
  filas.forEach(([c, señal, rj, m], i) => { const y = 56 + i * 28;
    s += trazo(`M68 ${80 + i * 4} C88 ${80 + i * 4} 86 ${y - 4} 108 ${y - 4}`, { c: '#64748b', g: 6 }) + trazo(`M68 ${80 + i * 4} C88 ${80 + i * 4} 86 ${y - 4} 108 ${y - 4}`, { c: COLOR[c], g: 4.4 })
      + texto(118, y, mayus(c), { s: 12.5, b: true }) + texto(196, y, señal, { s: 12 }) + circ(312, y - 4, 11, { f: '#12324f', b: '#12324f' }) + texto(312, y + 0.5, rj, { a: 'middle', b: true, c: '#fff' }) + circ(366, y - 4, 11, { f: '#fff', b: '#12324f', g: 2 }) + texto(366, y + 0.5, m, { a: 'middle', b: true })
      + (i < 3 ? linea(112, y + 11, 390, y + 11, { c: '#e2e8f0', g: 1 }) : ''); });
  return hoja(160, 'Los cuatro hilos del cable PROFINET y el contacto de cada uno en el conector RJ45 y en el M12 de código D', s);
}

export function dibujoDB9() {
  const pines = [[1, 40, 62], [2, 66, 62], [3, 92, 62], [4, 118, 62], [5, 144, 62], [6, 53, 92], [7, 79, 92], [8, 105, 92], [9, 131, 92]];
  const tono = { 3: COLOR.rojo, 8: COLOR.verde, 5: '#334155', 6: COLOR.naranjo };
  let s = '<path d="M26 40 H158 Q168 40 165 50 L154 108 Q152 116 144 116 H40 Q32 116 30 108 L19 50 Q16 40 26 40 Z" fill="#dde4eb" stroke="#475569" stroke-width="2"/>';
  for (const [p, x, y] of pines) s += circ(x, y, 10.5, { f: tono[p] || '#fff', b: '#475569', g: 1.4 }) + texto(x, y + 4.4, p, { a: 'middle', b: true, s: 12, c: tono[p] ? '#fff' : TINTA });
  s += texto(92, 26, 'Conector del cable, de frente', { s: 11.5, a: 'middle', c: GRIS }) + texto(92, 136, 'DB9 macho', { s: 11.5, a: 'middle', c: GRIS });
  [['3', 'B, hilo rojo'], ['8', 'A, hilo verde'], ['5', '0 V del terminador (DGND)'], ['6', '+5 V del terminador']].forEach(([p, t], i) => { const y = 42 + i * 25; s += circ(196, y - 4, 10, { f: tono[p], b: '#475569', g: 1.2 }) + texto(196, y + 0.4, p, { a: 'middle', b: true, s: 12, c: '#fff' }) + texto(213, y, t, { s: 12.5, b: i < 2 }); });
  s += texto(186, 136, 'Los demás casi nunca se usan', { s: 11.5, c: GRIS });
  return hoja(150, 'Conector DB9 de PROFIBUS visto de frente: el hilo B rojo va al contacto 3 y el A verde al 8', s);
}

// Corte de la canalización: fuerza a la izquierda y datos a la derecha
export function dibujoSeparacion(datos = { pantalla: 'doble', barrera: 'nada', mono: 10 }) {
  const r = separacionDatos(datos) || separacionDatos({ pantalla: 'doble', barrera: 'nada', mono: 10 }); const f = datos.barrera || 'nada'; const y = 104;
  const fuerza = (x, yy) => circ(x, yy, 13, { f: '#3b4754', b: '#1b2632' }) + circ(x - 4, yy - 3.5, 4, { f: '#1f5fbf', b: '#fff', g: 0.8 }) + circ(x + 4.5, yy - 2.5, 4, { f: '#fff', b: '#94a3b8', g: 0.8 }) + circ(x, yy + 5, 4, { f: '#2e9d3a', b: '#fff', g: 0.8 });
  const dato = (x, yy, c, h1, h2) => circ(x, yy, 9.5, { f: c, b: '#1b2632' }) + circ(x, yy, 6, { f: '#dfe6ec', b: '#8a97a5', g: 1.2 }) + circ(x - 2.4, yy, 2, { f: COLOR[h1], b: 'none', g: 0 }) + circ(x + 2.4, yy, 2, { f: COLOR[h2], b: 'none', g: 0 });
  let s = [[52, y - 13], [80, y - 13], [108, y - 13], [66, y - 37], [94, y - 37]].map(([x, yy]) => fuerza(x, yy)).join('') + dato(292, y - 9.5, CABLE.pb, 'verde', 'rojo') + dato(313, y - 9.5, CABLE.eth, 'naranjo', 'azul') + dato(334, y - 9.5, CABLE.eth, 'naranjo', 'azul');
  const suelo = (a, z) => (f === 'nada' ? linea(a, y + 3, z, y + 3, { c: '#a3adb8', g: 4 }) : f === 'malla' ? linea(a, y + 3, z, y + 3, { c: '#64748b', g: 3 }) + Array.from({ length: Math.floor((z - a) / 12) }, (_, i) => circ(a + 8 + i * 12, y + 3, 3, { f: '#94a3b8', b: '#475569', g: 1 })).join('')
    : linea(a, y + 3, z, y + 3, { c: '#64748b', g: 5, d: f === 'perforada' ? '11 7' : '' })) + (f === 'nada' ? '' : linea(a, y + 3, a, y - 34, { c: '#64748b', g: f === 'malla' ? 3 : 5, d: f === 'perforada' ? '11 7' : f === 'malla' ? '2 6' : '' }) + linea(z, y + 3, z, y - 34, { c: '#64748b', g: f === 'malla' ? 3 : 5, d: f === 'perforada' ? '11 7' : f === 'malla' ? '2 6' : '' }) + (f === 'cerrada' ? linea(a, y - 34, z, y - 34, { c: '#64748b', g: 5 }) : ''));
  s = suelo(268, 358) + linea(26, y + 3, 134, y + 3, { c: '#a3adb8', g: 4 }) + s;
  const x1 = 122; const x2 = f === 'nada' ? 282 : 266; const yy = y - 20;
  s += linea(x1, yy - 16, x1, yy + 16, { c: '#94a3b8', g: 1.2 }) + linea(x2, yy - 16, x2, yy + 16, { c: '#94a3b8', g: 1.2 }) + linea(x1 + 6, yy, x2 - 6, yy, { c: MAL, g: 2 }) + flecha(x1 + 6, yy, 180, MAL) + flecha(x2 - 6, yy, 0, MAL);
  s += texto((x1 + x2) / 2, yy - 9, r.minimo ? `${miles(r.minimo)} mm mínimo` : 'sin distancia mínima', { a: 'middle', b: true, s: 13 }) + texto((x1 + x2) / 2, yy + 18, r.minimo ? `${miles(r.recomendado)} mm recomendado` : 'por la canalización', { a: 'middle', s: 11.5, c: GRIS });
  s += texto(80, y + 24, 'Fuerza', { a: 'middle', b: true }) + texto(313, y + 24, 'Datos', { a: 'middle', b: true });
  return hoja(y + 36, `Cables de fuerza a la izquierda y de datos a la derecha, separados ${r.minimo ? `${miles(r.minimo)} milímetros como mínimo` : 'por una canalización de acero cerrada'}`, s);
}

// ============================== PROFINET ==============================
export function dibujoProfinet() {
  const eq = [['plc', 62, 40, 'PLC', ['controlador', 'plc-linea1', '192.168.0.10']], ['hmi', 338, 40, 'Pantalla HMI', ['hmi-linea1', '192.168.0.20']], ['es', 62, 212, 'E/S remota', ['dispositivo', 'es-llenado', '192.168.0.30']], ['var', 200, 218, 'Variador', ['dispositivo', 'var-cinta', '192.168.0.40']], ['pc', 338, 212, 'Notebook', ['supervisor', '192.168.0.200']]];
  const s = cable('pn', [[62, 40], [138, 40], [138, 128], [200, 128]]) + cable('pn', [[338, 40], [262, 40], [262, 128], [200, 128]]) + cable('pn', [[62, 212], [62, 152], [200, 152]]) + cable('pn', [[338, 212], [338, 152], [200, 152]]) + cable('pn', [[200, 218], [200, 140]])
    + aparato('sw', 200, 136) + nombre(200, 103, 'Switch') + eq.map((q) => equipo(...q)).join('');
  return hoja(306, 'Red PROFINET en estrella: el PLC es el controlador, la E/S remota y el variador son dispositivos, y el notebook es el supervisor. Cada equipo tiene nombre y dirección IP', s);
}
// Cómo reconoce el controlador a un equipo nuevo
export function dibujoNombrePN() {
  const paso = (i, t) => { const y = 8 + i * 74; return rect(8, y, 384, 66, { f: i % 2 ? '#fff' : '#f6f9fc', b: '#d5dee7', g: 1.2, r: 8 }) + marca(28, y + 33, i + 1) + texto(48, y + 29, t, { s: 12.5 }); };
  const X = 268; const Y = (i) => 41 + i * 74; let s = '';
  s += paso(0, ['De fábrica no tiene nombre,', 'solo su dirección MAC.']) + aparato('es', X + 46, Y(0) - 8, 0.8) + detalle(X + 46, Y(0) + 23, '08-00-06-6B-80-C0');
  s += paso(1, ['Le grabas el nombre', 'con el software del PLC.']) + cable('pn', [[X - 12, Y(1) - 8], [X + 86, Y(1) - 8]]) + aparato('pc', X - 12, Y(1) - 8, 0.72) + aparato('es', X + 90, Y(1) - 8, 0.72) + chapa(X + 38, Y(1) + 22, 'es-llenado');
  s += paso(2, ['El PLC lo busca por ese', 'nombre y le da su IP.']) + cable('pn', [[X - 12, Y(2) - 8], [X + 86, Y(2) - 8]]) + aparato('plc', X - 12, Y(2) - 8, 0.64) + aparato('es', X + 90, Y(2) - 8, 0.72) + chapa(X + 38, Y(2) + 22, '192.168.0.30');
  s += paso(3, ['Se pasan los datos en cada', 'ciclo, por ejemplo 2 ms.']) + cable('pn', [[X - 12, Y(3) - 8], [X + 86, Y(3) - 8]]) + flecha(X + 34, Y(3) - 8, 180, '#2c5f20') + flecha(X + 48, Y(3) - 8, 0, '#2c5f20') + aparato('plc', X - 12, Y(3) - 8, 0.64) + aparato('es', X + 90, Y(3) - 8, 0.72) + detalle(X + 38, Y(3) + 22, 'entradas y salidas');
  return hoja(308, 'Cuatro pasos de un equipo PROFINET nuevo: sale de fábrica sin nombre, se le graba uno, el PLC lo busca por ese nombre y le asigna la IP, y empieza el intercambio de datos', s);
}

// ============================== PROFIBUS ==============================
const conectorPB = (x, y, on) => rect(x - 17, y - 13, 34, 26, { f: '#5b6775', b: FILO, g: 1.4, r: 3 }) + rect(x - 13, y - 5, 26, 10, { f: '#fff', b: FILO, g: 1, r: 2 }) + b(on ? x : x - 12, y - 4, 12, 8, on ? '#e0584f' : '#94a3b8', 1);
export function dibujoProfibus() {
  const eq = [['plc', 46, 'Maestro', 'dir. 2', true], ['hmi', 128, 'Panel', 'dir. 1', false], ['es', 208, 'Esclavo', 'dir. 3', false], ['var', 280, 'Esclavo', 'dir. 4', false], ['es', 354, 'Esclavo', 'dir. 5', true]];
  const Y = 182; let s = '';
  eq.slice(1).forEach((q, i) => { s += cable('pb', [[eq[i][1] + 8, Y - 14], [eq[i][1] + 8, Y + 24], [q[1] - 8, Y + 24], [q[1] - 8, Y - 14]], { g: 5 }); });
  for (const [t, x, nom, dir, on] of eq) s += linea(x, 82, x, Y - 40, { c: '#5b6775', g: 5 }) + aparato(t, x, 66) + nombre(x, 22, nom) + chapa(x, 108, dir, '#4b2a66') + conectorPB(x, Y - 26, on) + texto(x + 7, Y - 47, on ? 'ON' : 'OFF', { s: 11, b: true, c: on ? MAL : GRIS });
  s += texto(200, 232, 'Terminador en ON solo en los dos extremos del cable', { a: 'middle', s: 12, b: true });
  return hoja(244, 'Red PROFIBUS DP: el PLC maestro, un panel y tres esclavos en cadena, cada uno con su dirección. El terminador está encendido solo en los dos conectores de los extremos', s);
}
// Por dentro del conector: tres resistencias entre +5 V, B, A y 0 V
export function dibujoTerminadorPB() {
  const x = 84; const ys = [26, 84, 142, 200]; const nom = [['6', '+5 V', COLOR.naranjo], ['3', 'B, rojo', COLOR.rojo], ['8', 'A, verde', COLOR.verde], ['5', '0 V (DGND)', '#334155']]; const R = ['390 Ω', '220 Ω', '390 Ω']; let s = '';
  R.forEach((r, i) => { s += linea(x, ys[i], x, ys[i + 1], { g: 2.2 }) + rect(x - 9, ys[i] + 14, 18, 30, { f: '#f3e3c3', b: '#7a5200', g: 1.6, r: 3 }) + texto(x - 18, ys[i] + 33.5, r, { a: 'end', b: true, s: 13 }); });
  nom.forEach(([p, t, c], i) => { s += linea(x, ys[i], 146, ys[i], { c, g: i === 1 || i === 2 ? 4 : 2.2 }) + circ(x, ys[i], 4.6, { f: TINTA, b: '#fff', g: 1.2 }) + circ(158, ys[i], 11, { f: c, b: '#475569', g: 1.2 }) + texto(158, ys[i] + 4.4, p, { a: 'middle', b: true, s: 12, c: '#fff' }) + texto(176, ys[i] + 4.4, t, { s: 13, b: true }); });
  s += texto(222, 24, ['Los da el equipo: si se apaga,', 'el terminador deja de trabajar'], { s: 11.5, c: GRIS }) + trazo('M252 82 h8 v62 h-8 M260 113 h8', { c: '#94a3b8', g: 1.4 }) + texto(274, 104, ['Con el conector', 'suelto mides 220 Ω', 'entre A y B'], { s: 11.5, c: GRIS });
  return hoja(220, 'Terminador de PROFIBUS dentro del conector: 390 ohm entre +5 V y B, 220 ohm entre B y A, y 390 ohm entre A y 0 V', s);
}
export function dibujoLargosPB() {
  const X = 134; const W = 200; let s = '';
  PROFIBUS_LARGOS.forEach((f, i) => { const y = 14 + i * 32; const w = (f.m / 1200) * W; s += texto(X - 8, y + 13, f.nombre, { a: 'end', s: 12 }) + `<path d="M${X} ${y} H${n(X + w - 4)} Q${n(X + w)} ${y} ${n(X + w)} ${y + 4} V${y + 14} Q${n(X + w)} ${y + 18} ${n(X + w - 4)} ${y + 18} H${X} Z" fill="${CABLE.pb}"/>` + texto(X + w + 7, y + 13.5, `${miles(f.m)} m`, { b: true, s: 12.5 }); });
  s += linea(X, 8, X, 168, { c: '#94a3b8', g: 1 }) + texto(200, 188, 'Largo máximo de un segmento, con cable tipo A', { s: 11.5, c: GRIS, a: 'middle' });
  return hoja(196, 'Largo máximo de un segmento PROFIBUS según la velocidad: 1.200 metros hasta 93,75 kbit/s, 1.000 a 187,5, 400 a 500 kbit/s, 200 a 1,5 Mbit/s y 100 metros de 3 a 12 Mbit/s', s);
}

// ============================== RS-485 Y MODBUS RTU ==============================
// Par trenzado entre x1 y x2, a la altura y
function par(x1, x2, y, { a = 5, paso = 26, c1 = '#7a4a21', c2 = '#e0a800' } = {}) {
  const v = Math.max(1, Math.round((x2 - x1) / paso)); const p = (x2 - x1) / v; let d1 = `M${n(x1)} ${n(y - a)}`; let d2 = `M${n(x1)} ${n(y + a)}`;
  for (let i = 0; i < v; i++) { const s = i % 2 ? 1 : -1; const xm = x1 + p * i + p / 2; const xf = x1 + p * (i + 1); d1 += ` C${n(xm)} ${n(y + s * a)} ${n(xm)} ${n(y - s * a)} ${n(xf)} ${n(y - s * a)}`; d2 += ` C${n(xm)} ${n(y - s * a)} ${n(xm)} ${n(y + s * a)} ${n(xf)} ${n(y + s * a)}`; }
  const t = (d, c) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="5.4"/><path d="${d}" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/>`;
  return t(d1, c1) + t(d2, c2);
}
const resistencia = (x, y, txt) => rect(x - 8, y - 15, 16, 30, { f: '#f3e3c3', b: '#7a5200', g: 1.6, r: 3 }) + texto(x, y - 22, txt, { a: 'middle', b: true, s: 12 });
const A485 = '#7a4a21'; const B485 = '#e0a800'; const COMUN = '#64748b';
export function dibujoRS485() {
  const eq = [['plc', 66, 'Maestro', 'PLC'], ['med', 164, 'Esclavo 1', 'medidor'], ['var', 250, 'Esclavo 2', 'variador'], ['med', 336, 'Esclavo 3', 'medidor']]; const y = 176; let s = '';
  s += rect(18, y - 15, 366, 30, { f: '#eef2f6', b: '#c3ccd6', g: 1.4, r: 15 }) + linea(26, y + 27, 366, y + 27, { c: COMUN, g: 3 });
  s += par(34, 368, y, { c1: A485, c2: B485, paso: 24 });
  for (const [t, x, nom, sub] of eq) s += linea(x - 7, 78, x - 7, y - 4, { c: '#fff', g: 6 }) + linea(x - 7, 78, x - 7, y - 4, { c: A485, g: 3 }) + linea(x + 1, 78, x + 1, y + 4, { c: '#fff', g: 6 }) + linea(x + 1, 78, x + 1, y + 4, { c: B485, g: 3 }) + linea(x + 9, 78, x + 9, y + 27, { c: '#fff', g: 6 }) + linea(x + 9, 78, x + 9, y + 27, { c: COMUN, g: 2.6 }) + circ(x - 7, y - 4, 3.2, { f: A485, b: '#fff', g: 1 }) + circ(x + 1, y + 4, 3.2, { f: B485, b: '#fff', g: 1 }) + circ(x + 9, y + 27, 3.2, { f: COMUN, b: '#fff', g: 1 })
    + aparato(t, x, 66) + nombre(x, 18, nom) + detalle(x, 31.5, sub);
  s += resistencia(24, y, '') + resistencia(377, y, '') + texto(12, y + 52, '120 Ω', { b: true, s: 12 }) + texto(388, y + 52, '120 Ω', { b: true, s: 12, a: 'end' });
  let x = 14; for (const [c, t] of [[A485, 'A (D0)'], [B485, 'B (D1)'], [COMUN, 'Común']]) { s += linea(x, y + 76, x + 16, y + 76, { c, g: 5 }) + texto(x + 24, y + 80, t, { s: 12 }); x += 96; }
  s += linea(14, y + 97, 30, y + 97, { c: '#c3ccd6', g: 9 }) + texto(38, y + 101, 'Pantalla del cable, a tierra en un solo extremo', { s: 12 });
  return hoja(y + 112, 'Bus RS-485 con un maestro y tres esclavos en cadena: par trenzado con los hilos A y B, el conductor común, la pantalla y una resistencia de 120 ohm en cada extremo', s);
}
// Bien en cadena, mal en estrella
export function dibujoCadena() {
  const caja = (x, y, t = '') => rect(x - 13, y - 11, 26, 22, { f: OSCURO, b: FILO, g: 1.4, r: 3 }) + led(x - 7, y - 5) + (t ? texto(x, y + 4.4, t, { a: 'middle', s: 11, b: true, c: '#fff' }) : '');
  const T = (x, y) => rect(x - 4, y - 8, 8, 16, { f: '#f3e3c3', b: '#7a5200', g: 1.3, r: 2 }); let s = '';
  s += rect(6, 6, 190, 158, { f: '#f1faf4', b: '#bfe3cc', g: 1.2, r: 8 }) + visto(24, 25) + texto(39, 29.5, 'En cadena', { b: true, s: 13 });
  s += cable('rs', [[30, 72], [160, 72], [160, 128], [44, 128]], { radio: 12 }) + T(24, 72) + T(38, 128) + caja(58, 72, 'M') + caja(108, 72, '1') + caja(160, 100, '2') + caja(108, 128, '3') + caja(64, 128, '4') + texto(101, 156, 'terminador en las dos puntas', { a: 'middle', s: 11, c: GRIS });
  s += rect(204, 6, 190, 158, { f: '#fdf3f2', b: '#f2c4c0', g: 1.2, r: 8 }) + cruz(222, 25, 9) + texto(237, 29.5, 'En estrella', { b: true, s: 13 });
  s += [[240, 66], [358, 66], [240, 128], [358, 128]].map(([x, y]) => cable('rs', [[299, 97], [x, y]])).join('') + circ(299, 97, 5, { f: CABLE.rs, b: '#fff', g: 1.4 }) + caja(240, 66, 'M') + caja(358, 66, '1') + caja(240, 128, '2') + caja(358, 128, '3') + texto(299, 156, 'la señal rebota en cada punta', { a: 'middle', s: 11, c: GRIS });
  return hoja(170, 'A la izquierda, equipos RS-485 en cadena con terminador en las dos puntas, que es lo correcto. A la derecha, en estrella, donde la señal rebota', s);
}
// Las dos medidas con el multímetro
export function dibujoMedir485() {
  const tester = (x, y, lee, modo) => rect(x, y, 78, 98, { f: '#f2b705', b: '#8a6500', g: 1.8, r: 10 }) + rect(x + 8, y + 9, 62, 27, { f: '#0d1f17', b: '#0b1520', g: 1.2, r: 4 }) + texto(x + 64, y + 28, lee, { a: 'end', s: 15, b: true, c: '#9ff2b8' }) + circ(x + 39, y + 60, 15, { f: '#263445', b: '#101a26' }) + linea(x + 39, y + 60, x + 46, y + 50, { c: '#fff', g: 2.4 }) + texto(x + 39, y + 91, modo, { a: 'middle', s: 11, b: true });
  const cuadro = (x, t, lee, modo, l) => rect(x, 6, 190, 206, { f: '#f6f9fc', b: '#d5dee7', g: 1.2, r: 8 }) + texto(x + 95, 25, t, { a: 'middle', b: true, s: 12.5 }) + linea(x + 14, 58, x + 82, 58, { c: A485, g: 4 }) + linea(x + 14, 82, x + 82, 82, { c: B485, g: 4 }) + texto(x + 12, 51, 'A (D0)', { s: 11, b: true }) + texto(x + 12, 98, 'B (D1)', { s: 11, b: true })
    + trazo(`M${x + 70} 58 C${x + 96} 62 ${x + 76} 112 ${x + 104} 112`, { c: '#1b1b1b', g: 2.6 }) + trazo(`M${x + 62} 82 C${x + 74} 96 ${x + 70} 128 ${x + 104} 127`, { c: COLOR.rojo, g: 2.6 }) + tester(x + 102, 40, lee, modo) + texto(x + 95, 172, l, { a: 'middle', s: 11.5 });
  return hoja(218, 'Dos medidas con multímetro en RS-485: con todo apagado, cerca de 60 ohm entre A y B; con energía y sin mensajes, B más positivo que A por más de 0,2 volt', cuadro(6, 'Todo apagado', '61', 'Ω', ['Cerca de 60 Ω: están los dos', 'terminadores de 120 Ω.', 'Con 120 Ω falta uno.']) + cuadro(204, 'Con energía, sin mensajes', '0.31', 'V CC', ['B más positivo que A por más', 'de 0,2 V. Cerca de 0 V, falta', 'polarización.']));
}

// ============================== MODBUS TCP ==============================
export function dibujoModbusTCP() {
  const s = cable('eth', [[62, 48], [140, 48], [140, 130], [200, 130]]) + cable('eth', [[338, 48], [260, 48], [260, 130], [200, 130]]) + cable('eth', [[62, 214], [62, 152], [200, 152]]) + cable('eth', [[200, 214], [200, 140]])
    + cable('rs', [[200, 222], [338, 222]], { g: 4 }) + aparato('sw', 200, 140) + nombre(200, 106, 'Switch')
    + equipo('plc', 62, 48, 'PLC', ['cliente: pregunta']) + equipo('srv', 338, 48, 'SCADA', ['cliente: pregunta']) + equipo('var', 62, 222, 'Variador', ['servidor: responde', 'puerto 502']) + equipo('pas', 200, 222, 'Pasarela', ['pasa de TCP a RTU']) + equipo('med', 338, 222, 'Medidor', ['esclavo RTU', 'dirección 1']) + nombre(266, 212, 'RS-485', { s: 11 });
  return hoja(302, 'Red Modbus TCP: el PLC y el SCADA son clientes que preguntan, el variador es un servidor en el puerto 502 y una pasarela lleva las consultas a un medidor Modbus RTU por RS-485', s);
}
// Colores de cada parte del mensaje
export const PARTE = { Transacción: '#64748b', Protocolo: '#8796a8', Largo: '#64748b', Unidad: '#b45309', Esclavo: '#b45309', Función: '#6d3a9c', Dirección: '#1f7a4a', Cantidad: '#1c62b8', Valor: '#1c62b8', CRC: '#b3261e' };
export function dibujoTramas(m = null) {
  const q = m?.tcp ? m : mensajeModbus({ fn: 3, unidad: 1, dir: 107, cantidad: 3 }); const largo = (p) => p.reduce((a, [, y]) => a + y.length, 0);
  const W = Math.min(30, 376 / Math.max(largo(q.tcp), q.rtu ? 6 + largo(q.rtu) : 0)); const h = 28;
  const fila = (partes, x0, y) => { let x = x0; let s = ''; partes.forEach(([nom, bytes], i) => { const w = bytes.length * W; const c = PARTE[nom]; const m0 = x + w / 2; const solo = bytes.length === 1; const der = solo && i > 0 && partes[i - 1][1].length === 1;
    s += b(x + 1, y, w - 2, h, c, 4) + bytes.map((v, j) => texto(x + j * W + W / 2, y + 18.8, v.toString(16).toUpperCase().padStart(2, '0'), { a: 'middle', b: true, s: Math.min(13, W * 0.46), c: '#fff' })).join('');
    s += solo ? linea(m0, y + h, m0, y + h + 6, { c, g: 1.4 }) + texto(m0 + (der ? -7 : 7), y + h + 17, nom, { a: der ? 'start' : 'end', s: 11, b: true, c }) : texto(m0, y - 6, bytes.length * W < nom.length * 6.2 ? nom.slice(0, 6) + '.' : nom, { a: 'middle', s: 11, b: true, c }); x += w; }); return s; };
  let s = texto(12, 18, 'Por Modbus TCP', { b: true, s: 13 }) + fila(q.tcp, 12, 42); if (!q.rtu) return hoja(96, 'Mensaje Modbus TCP, byte por byte, con su encabezado de 7 bytes', s);
  const x0 = 12 + 6 * W; const f = x0 + (largo(q.rtu) - 2) * W;
  s += `<path d="M${n(x0)} 74 V134 M${n(f)} 74 V134" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="4 4" fill="none"/>` + texto(12, 122, 'Por Modbus RTU', { b: true, s: 13 }) + fila(q.rtu, x0, 140);
  return hoja(192, 'La misma consulta Modbus en TCP y en RTU, byte por byte: en TCP lleva delante un encabezado de 7 bytes y en RTU termina con el control de errores CRC', s);
}

// ============================== NIVELES Y REDES DE CAMPO ==============================
export function dibujoPiramide() {
  const f = [['srv', 'Gestión', 'ERP, informes', 'Ethernet de oficina', '#dbe7f3'], ['pc', 'Supervisión', 'SCADA, historial', 'Ethernet, OPC UA', '#e2eefc'], ['plc', 'Control', 'PLC, HMI', 'PROFINET, Modbus TCP, PROFIBUS', '#e6f4ea'], ['sensor', 'Campo', 'sensores, motores', 'AS-i, IO-Link, HART, Modbus RTU', '#fff3cf']]; let s = '';
  f.forEach(([t, nom, que, red, c], i) => { const y = 10 + i * 62; const m = 78 - i * 19; const m2 = m - 16; s += `<path d="M${m} ${y} H${232 - m} L${232 - m2} ${y + 54} H${m2} Z" fill="${c}" stroke="#94a3b8" stroke-width="1.3" stroke-linejoin="round"/>` + texto(116, y + 24, nom, { a: 'middle', b: true, s: 13.5 }) + texto(116, y + 41, que, { a: 'middle', s: 11, c: GRIS }); const l = red.split(', '); const g = l.length > 2 ? [l.slice(0, 2).join(', '), l.slice(2).join(', ')] : [l.join(', ')]; s += texto(238, y + (g.length > 1 ? 24 : 32), g, { s: 12 }) + linea(232 - (m + m2) / 2 + 3, y + 28, 232, y + 28, { c: '#94a3b8', g: 1.2, d: '3 4' }); });
  return hoja(262, 'Los cuatro niveles de una red industrial, de abajo hacia arriba: campo, control, supervisión y gestión, con las redes que se usan en cada uno', s);
}
export function dibujoASi() {
  const eq = [['boton', 128, 'Botonera'], ['sensor', 212, 'Sensor'], ['baliza', 290, 'Baliza'], ['es', 356, 'Módulo']]; const Y = 128; let s = '';
  s += cable('asi', [[48, 92], [48, Y], [366, Y]], { g: 9 }) + linea(48, Y, 366, Y, { c: '#b38600', g: 1.2 });
  for (const [t, x, nom] of eq) { const k = t === 'es' ? 0.72 : t === 'baliza' ? 0.86 : 1; const top = Y + 34; s += rect(x - 9, Y - 8, 18, 16, { f: '#334155', b: FILO, g: 1.3, r: 3 }) + linea(x, Y + 8, x, top + 3, { c: '#334155', g: 4 }) + aparato(t, x, top + (alto(t) * k) / 2, k) + nombre(x, Y + 92, nom); }
  s += rect(18, 38, 60, 48, { f: OSCURO, b: FILO, g: 1.6, r: 4 }) + texto(48, 58, 'AS-i', { a: 'middle', b: true, s: 13, c: '#fff' }) + led(26, 78) + led(32, 78) + nombre(48, 28, 'Maestro') + rect(104, 40, 62, 40, { f: '#e8edf2', b: FILO, g: 1.5, r: 5 }) + texto(135, 57, 'Fuente', { a: 'middle', s: 11, b: true }) + texto(135, 71, 'AS-i', { a: 'middle', s: 11, b: true }) + cable('asi', [[135, 80], [135, Y - 4]], { g: 5 });
  s += texto(182, 52, ['Un solo cable plano amarillo', 'de 2 hilos lleva datos y energía.'], { s: 12 });
  return hoja(232, 'Red AS-i: el maestro y su fuente alimentan un cable plano amarillo de dos hilos, y los módulos se pinchan en él para conectar botonera, sensor y baliza', s);
}
export function dibujoIOLink() {
  const eq = [['sensor', 78, 'Sensor', 'mide y avisa'], ['baliza', 200, 'Baliza', 'cambia de color'], ['tx', 322, 'Transmisor', 'manda el valor']]; let s = cable('pn', [[36, 48], [120, 48]]) + nombre(68, 36, 'PROFINET', { s: 11 }) + texto(12, 70, 'hacia el PLC', { s: 11, c: GRIS });
  eq.forEach(([t, x, nom, sub], i) => { const px = 152 + i * 48; const y = 122 + alto(t) / 2; s += cable('io', [[px, 66], [px, 96], [x, 96], [x, 126]], { g: 4 }) + aparato(t, x, y) + nombre(x, 200, nom) + detalle(x, 214, sub); });
  s += rect(116, 24, 168, 44, { f: '#263445', b: FILO, g: 1.6, r: 6 }) + texto(200, 41, 'Maestro IO-Link', { a: 'middle', b: true, s: 12, c: '#fff' }) + [152, 200, 248].map((x) => circ(x, 56, 6, { f: '#94a3b8', b: '#dfe6ec', g: 1.4 })).join('') + texto(300, 40, ['un cable', 'por aparato,', 'hasta 20 m'], { s: 11.5 });
  return hoja(224, 'IO-Link: un maestro conectado a la red del PLC y un cable punto a punto, de hasta 20 metros, para cada sensor o actuador', s);
}
export function dibujoHART() {
  // Los dos hilos del lazo salen del transmisor y llegan a la entrada, con los 250 Ω en el de arriba
  let s = cable('#475569', [[70, 60], [84, 60], [84, 30], [340, 30], [340, 56]], { g: 2.6 }) + cable('#475569', [[70, 74], [84, 74], [84, 102], [340, 102], [340, 88]], { g: 2.6 });
  // Encima de la medida, un 1 es una onda lenta y un 0 una más rápida (1.200 y 2.200 Hz)
  const y = (x) => 71 - x * 0.045; let d = `M112 ${n(y(0))}`; let fase = 0;
  for (let x = 1; x <= 176; x++) { fase += Math.floor(x / 44) % 2 ? 0.88 : 0.48; d += ` L${112 + x} ${n(y(x) + 9 * Math.sin(fase))}`; }
  s += `<path d="${d}" fill="none" stroke="#c2410c" stroke-width="1.8" stroke-linejoin="round"/><path d="M112 ${n(y(0))} L288 ${n(y(176))}" stroke="#1c62b8" stroke-width="2.4" stroke-dasharray="6 4"/>`;
  s += equipo('tx', 52, 72, 'Transmisor') + aparato('plc', 340, 72, 0.86) + nombre(340, 115, 'Entrada 4-20 mA') + rect(188, 20, 30, 20, { f: '#f3e3c3', b: '#7a5200', g: 1.6, r: 3 }) + texto(203, 14, '250 Ω', { a: 'middle', b: true, s: 12 });
  s += linea(20, 144, 38, 144, { c: '#1c62b8', g: 2.4, d: '6 4' }) + texto(46, 148, 'la medida, 4-20 mA', { s: 11.5 }) + linea(196, 144, 214, 144, { c: '#c2410c', g: 2.4 }) + texto(222, 148, 'los datos HART, encima', { s: 11.5 });
  return hoja(160, 'HART: sobre los mismos dos hilos del lazo de 4 a 20 miliampere viaja una señal digital de frecuencia, con al menos 250 ohm en el lazo', s);
}

// ============================== NUBE Y SEGURIDAD ==============================
export function dibujoMQTT() {
  const va = (x, y, x2, y2) => { const g = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI; return linea(x, y, x2, y2, { c: '#1f7fc4', g: 2.6 }) + flecha(x2, y2, g, '#1f7fc4'); };
  const s = va(98, 66, 158, 96) + va(98, 178, 158, 142) + va(242, 104, 312, 70) + va(242, 136, 312, 172)
    + equipo('plc', 54, 52, 'PLC', ['publica']) + equipo('med', 54, 178, 'Medidor WiFi', ['publica']) + aparato('nube', 200, 118, 1.14) + texto(200, 127, 'Broker', { a: 'middle', b: true, s: 13 }) + equipo('cel', 340, 58, 'Celular', ['suscrito']) + equipo('pc', 340, 180, 'Panel web', ['suscrito'])
    + chapa(200, 30, 'planta/bomba1/corriente = 12,4', '#1f5f94') + texto(200, 48, 'el tema y su valor', { a: 'middle', s: 11, c: GRIS }) + linea(200, 54, 200, 84, { c: '#94a3b8', g: 1.4, d: '3 4' });
  return hoja(246, 'MQTT: el PLC y un medidor publican sus valores en un broker con un tema, y el celular y el panel web, suscritos a ese tema, los reciben', s);
}
export function dibujoZonasRed() {
  const zona = (x, y, w, h, f, bo, t) => rect(x, y, w, h, { f, b: bo, g: 1.4, r: 10 }) + texto(x + 10, y + 18, t, { b: true, s: 12.5 });
  const rotulo = (x, y, t) => texto(x, y, t, { s: 12, a: 'middle', b: true }); // dentro de una zona de color no lleva borde blanco
  const s = zona(6, 6, 186, 116, '#eef4fb', '#b9d0e8', 'Oficina') + zona(208, 6, 186, 116, '#f6f2fb', '#d3c3e6', 'Internet') + zona(6, 206, 388, 110, '#f1faf4', '#b7dec5', 'Planta (red de control)')
    + cable('eth', [[62, 111], [62, 146], [186, 146], [186, 160]]) + cable('#7b3fa0', [[340, 112], [340, 146], [214, 146], [214, 160]], { d: '2 8' }) + cable('eth', [[200, 170], [200, 262]]) + cable('eth', [[62, 262], [338, 262]])
    + aparato('muro', 200, 164) + nombre(228, 172, 'Cortafuegos', { a: 'start' }) + nombre(228, 186, 'solo pasa lo autorizado', { a: 'start', s: 11, b: false, c: GRIS })
    + aparato('pc', 62, 60) + rotulo(62, 102, 'Equipos') + aparato('srv', 142, 58, 0.9) + rotulo(142, 102, 'Correo, ERP') + aparato('nube', 262, 60) + aparato('pc', 340, 60) + rotulo(340, 102, 'Soporte') + chapa(276, 146, 'VPN cifrada', '#5b2d80')
    + aparato('srv', 62, 262, 0.86) + rotulo(62, 304, 'SCADA') + aparato('sw', 200, 262, 0.8) + rotulo(200, 304, 'Switch') + aparato('plc', 284, 262, 0.8) + rotulo(284, 304, 'PLC') + aparato('hmi', 356, 262, 0.8) + rotulo(356, 304, 'HMI');
  return hoja(322, 'Red separada en zonas: la oficina y la planta se unen solo a través de un cortafuegos, y el soporte remoto entra por una VPN cifrada, nunca directo al PLC', s);
}

// ============================== COMPARACIÓN Y DIAGNÓSTICO ==============================
// Largo máximo por tramo, sin repetidores. Cada dato con su velocidad
export const ALCANCES = [['IO-Link', 20], ['Ethernet cobre', 100, 'PROFINET, Modbus TCP'], ['AS-i', 100], ['DeviceNet', 500, 'a 125 kbit/s'], ['CANopen', 500, 'a 125 kbit/s'], ['RS-485', 1000, 'a 9,6 kbit/s'], ['PROFIBUS DP', 1200, 'hasta 93,75 kbit/s'], ['PROFIBUS PA y FF', 1900, 'a 31,25 kbit/s']];
export function dibujoAlcances() {
  const X = 146; const W = 184; let s = '';
  ALCANCES.forEach(([nom, m, sub], i) => { const y = 10 + i * 33; const w = Math.max(5, (m / 1900) * W); s += texto(X - 8, y + (sub ? 9 : 14), nom, { a: 'end', s: 12, b: true }) + (sub ? texto(X - 8, y + 22, sub, { a: 'end', s: 11, c: GRIS }) : '') + `<path d="M${X} ${y} H${n(X + w - 4)} Q${n(X + w)} ${y} ${n(X + w)} ${y + 4} V${y + 14} Q${n(X + w)} ${y + 18} ${n(X + w - 4)} ${y + 18} H${X} Z" fill="#2a78d6"/>` + texto(X + w + 7, y + 13.5, `${miles(m)} m`, { b: true, s: 12.5 }); });
  s += linea(X, 4, X, 268, { c: '#94a3b8', g: 1 });
  return hoja(276, `Largo máximo de un tramo, sin repetidores: ${ALCANCES.map(([nom, m]) => `${nom} ${m} metros`).join(', ')}`, s);
}
export function dibujoEscaleraDiag() {
  const f = [['Energía y luces', 'Hay 24 V y el equipo no marca falla'], ['Cable y conector', 'Enlace encendido, terminadores, sin golpes'], ['Dirección', 'IP, nombre o número único y correcto'], ['Configuración', 'Velocidad, paridad, GSD, mismo modelo'], ['Datos', 'Registro, formato y tiempo de respuesta']];
  const dib = [(x, y) => circ(x - 16, y, 7, { f: '#46d36a', b: '#1c6b35', g: 1.6 }) + circ(x + 2, y, 7, { f: '#f2b705', b: '#8a6500', g: 1.6 }) + circ(x + 20, y, 7, { f: '#e0584f', b: '#7f1d1d', g: 1.6 }), (x, y) => cable('eth', [[x - 26, y], [x - 4, y]], { g: 6 }) + rect(x - 4, y - 9, 26, 18, { f: '#dfeaf3', b: '#475569', g: 1.5, r: 3 }) + veces(4, (i) => b(x + 6 + i * 4, y - 6, 2, 12, '#c9a227', 0)),
    (x, y) => chapa(x, y, '.0.30'), (x, y) => rect(x - 24, y - 12, 48, 24, { f: '#fff', b: '#475569', g: 1.5, r: 3 }) + texto(x, y + 4.4, '9600 8E1', { a: 'middle', s: 9.5, b: true }), (x, y) => b(x - 26, y - 9, 16, 18, '#6d3a9c', 3) + b(x - 8, y - 9, 16, 18, '#1f7a4a', 3) + b(x + 10, y - 9, 16, 18, '#1c62b8', 3)];
  let s = ''; f.forEach(([t, d], i) => { const y = 6 + i * 60; s += rect(8, y, 384, 45, { f: '#f6f9fc', b: '#cbd5e1', g: 1.3, r: 8 }) + marca(30, y + 23, i + 1) + texto(52, y + 19.5, t, { b: true, s: 13.5 }) + texto(52, y + 36, d, { s: 11.5, c: GRIS }) + dib[i](352, y + 23) + (i < 4 ? flecha(30, y + 52.5, 90, '#12324f') : ''); });
  return hoja(298, 'Orden para buscar una falla de red en cinco pasos: energía y luces, cable y conector, dirección, configuración y al final los datos', s);
}

// ============================== CASOS ==============================
// Cadena de equipos con el cable por arriba: sale de uno y entra al siguiente
const cadena = (k, xs, y, arriba, op = {}) => xs.slice(1).map((x, i) => cable(k, [[xs[i] + 7, y], [xs[i] + 7, arriba], [x - 7, arriba], [x - 7, y]], { radio: 7, ...op })).join('');
const R120 = (x, y) => rect(x - 5, y - 11, 10, 22, { f: '#f3e3c3', b: '#7a5200', g: 1.4, r: 2 });
export function dibujoCasoMaquina() {
  const xs = [52, 150, 246, 346]; const y = 92; let s = cadena('pn', xs, y, 40);
  s += equipo('plc', 52, y, 'PLC', ['plc-envasadora', '192.168.0.10'], { k: 0.94 }) + equipo('hmi', 150, y, 'HMI', ['hmi-envasadora', '192.168.0.20']) + equipo('var', 246, y, 'Variador', ['var-cinta', '192.168.0.40']) + equipo('es', 346, y, 'E/S remota', ['es-llenado', '192.168.0.30'], { k: 1.05 });
  s += texto(200, 24, 'PROFINET en línea: cada equipo tiene dos puertos', { a: 'middle', b: true, s: 12.5 }) + cable('#64748b', [[246, 168], [246, 186]]) + aparato('motor', 246, 206) + nombre(246, 240, 'Motor') + cable('#64748b', [[346, 162], [346, 192]]) + aparato('sensor', 346, 206) + nombre(346, 240, 'Sensor') + rect(8, 170, 196, 74, { f: '#fdf3f2', b: '#f2c4c0', g: 1.2, r: 8 }) + texto(18, 187, 'Parada de emergencia', { s: 12, b: true, c: MAL }) + texto(18, 202, ['Obligatoria (RIC N°07, 5.4.9).', 'Criterio: por cable o por red de', 'seguridad, no por la red común.'], { s: 11.5, c: MAL });
  return hoja(250, 'Máquina envasadora con PROFINET en línea: PLC, HMI, variador de la cinta y E/S remota, cada uno con su nombre y su IP', s);
}
export function dibujoCasoMedidores() {
  const xs = [122, 196, 270, 344]; const y = 168; let s = cable('eth', [[52, 44], [52, 128]]) + cable('rs', [[60, 128], [60, 112], [xs[0] - 7, 112], [xs[0] - 7, y]], { radio: 7 }) + cadena('rs', xs, y, 112) + cable('rs', [[xs[3] + 7, y], [xs[3] + 7, 112], [380, 112]], { radio: 7 }) + R120(384, 112) + linea(24, 150, 36, 150, { c: CABLE.rs, g: 4 }) + R120(20, 150);
  s += equipo('srv', 52, 36, '') + nombre(80, 32, 'SCADA', { a: 'start' }) + nombre(80, 46, 'lee por Modbus TCP', { a: 'start', s: 11, b: false, c: GRIS }) + equipo('pas', 52, 150, 'Pasarela', ['192.168.0.50']) + xs.map((x, i) => equipo('med', x, y, ['General', 'Fuerza', 'Clima', 'Bombas'][i], [`dir. ${i + 1}`])).join('');
  s += texto(232, 80, ['RS-485 en cadena, 120 Ω en las dos puntas', '9.600 bit/s, paridad par'], { a: 'middle', s: 12 });
  return hoja(228, 'Cuatro medidores de energía en cadena por Modbus RTU, con direcciones 1 a 4 y terminador en las dos puntas, unidos al SCADA por una pasarela', s);
}
export function dibujoCasoHMI() {
  const eq = [['hmi', 48, 'Panel', 'dir. 1', 1], ['plc', 148, 'PLC maestro', 'dir. 2', 0], ['plc', 250, 'PLC esclavo', 'dir. 3', 0], ['es', 350, 'E/S remota', 'dir. 4', 1]]; const y = 104; let s = cadena('pb', eq.map((q) => q[1]), y, 52, { g: 5 });
  for (const [t, x, nom, dir, on] of eq) s += conectorPB(x, 66, on) + equipo(t, x, y + 4, nom, [], { k: t === 'es' ? 1.05 : t === 'hmi' ? 1 : 0.92 }) + chapa(x, y + 58, dir, '#4b2a66') + (on ? nombre(x, 24, 'ON', { c: MAL, s: 12 }) + nombre(x, 37, 'terminador', { s: 10.5, b: false, c: GRIS }) : nombre(x, 37, 'OFF', { c: GRIS, s: 11 }));
  const arco = (a, z, yy, t, c) => trazo(`M${a} 180 V${yy} H${z} V182`, { c, g: 2.2 }) + flecha(a, 178, -90, c) + flecha(z, 178, -90, c) + nombre((a + z) / 2, yy - 6, t, { s: 11.5, c });
  s += arco(152, 350, 212, 'lee y escribe en cada ciclo', '#4b2a66') + arco(48, 144, 236, 'pide valores', '#1c62b8');
  return hoja(246, 'Red PROFIBUS del ejemplo: panel con dirección 1, PLC maestro 2, PLC esclavo 3 y E/S remota 4. El panel lee la E/S remota a través del maestro', s);
}
export function dibujoCasoInversores() {
  const xs = [150, 236, 322]; const y = 70; let s = cable('rs', [[62, 62], [62, 26], [xs[0] - 7, 26], [xs[0] - 7, y]], { radio: 7 }) + cadena('rs', xs, y, 26) + cable('rs', [[xs[2] + 7, y], [xs[2] + 7, 26], [372, 26]], { radio: 7 }) + R120(378, 26);
  s += linea(24, 176, 386, 176, { c: '#334155', g: 5 }) + xs.map((x) => trazo(`M${x + 23} 88 H${x + 37} V176`, { c: '#334155', g: 3 })).join('') + linea(62, 150, 62, 176, { c: '#334155', g: 3 }) + cable('rs', [[54, 100], [54, 132]]) + texto(386, 194, 'tablero general', { a: 'end', s: 11.5, c: GRIS });
  s += equipo('plc', 62, 68, 'Controlador', [], { k: 0.94 }) + xs.map((x, i) => aparato('inv', x, y + 4) + nombre(x - 4, 114, `Inversor ${i + 1}`) + detalle(x - 4, 128, `dir. ${i + 1}`)).join('') + aparato('med', 62, 142, 0.84) + texto(14, 194, 'medidor en el empalme', { s: 11.5, c: GRIS });
  s += rect(10, 204, 380, 42, { f: '#fdf3f2', b: '#f2c4c0', g: 1.2, r: 8 }) + texto(200, 221.5, 'Sin comunicación, bajar a lo autorizado en 5 segundos', { a: 'middle', b: true, s: 12, c: MAL }) + texto(200, 237, 'RGR N°02/2024, 16.3.4', { a: 'middle', s: 11, c: MAL });
  return hoja(254, 'Tres inversores fotovoltaicos en cadena por RS-485 con un controlador que lee el medidor del empalme y limita la inyección', s);
}

// ============================== MINIATURAS PARA EL ÍNDICE ==============================
// Una por ficha, de 160 × 92, sin textos chicos
const linea2 = (k, pts, op) => cable(k, pts, { g: 3, radio: 5, ...op });
const byteMini = (x, y, c, t, w = 15) => b(x, y, w, 15, c, 2.5) + texto(x + w / 2, y + 11.2, t, { a: 'middle', s: 8.6, b: true, c: '#fff' });
const MINIATURAS = {
  topologias: () => [[30, 22], [130, 22], [30, 72], [130, 72]].map(([x, y]) => linea2('eth', [[80, 47], [x, y]])).join('') + aparato('sw', 80, 47, 0.72) + aparato('plc', 30, 20, 0.62) + aparato('hmi', 130, 20, 0.66) + aparato('es', 30, 73, 0.66) + aparato('pc', 130, 72, 0.7),
  ip: () => ['192', '168', '0', '10'].map((o, i) => b(9 + i * 36.5, 16, 32, 30, i < 3 ? RED.f : EQ.f, 5) + texto(25 + i * 36.5, 36.5, o, { a: 'middle', b: true, s: 14.5, c: i < 3 ? RED.c : EQ.c })).join('')
    + bitsIP('192.168.0.10', 24).bits.map((q, i) => b(9 + Math.floor(i / 8) * 36.5 + (i % 8) * 4.1, 56, 3.3, 18, q === '1' || q === 1 ? (i < 24 ? RED.c : EQ.c) : (i < 24 ? RED.f : EQ.f), 0.8)).join(''),
  cables: () => en(12, 6, 0.86, rect(0, 6, 62, 58, { f: '#eef4f9', b: '#64748b', g: 1.6, r: 4 }) + veces(8, (i) => b(6 + i * 6.5, 11, 4.4, 12, '#d9a62e', 0.6)) + T568B.map((c, i) => hiloUTP(c, 8.2 + i * 6.5, 26, 8.2 + i * 6.5, 62, 3.6)).join('') + b(12, 64, 38, 26, CABLE.eth, 4)) + en(86, 14, 0.62, `<path d="M4 8 H108 L100 50 H12 Z" fill="#dfe6ec" stroke="#475569" stroke-width="2" stroke-linejoin="round"/>` + veces(5, (i) => circ(20 + i * 18, 21, 5, { f: i === 2 ? COLOR.rojo : '#475569', b: 'none', g: 0 })) + veces(4, (i) => circ(29 + i * 18, 38, 5, { f: i === 2 ? COLOR.verde : '#475569', b: 'none', g: 0 }))) + linea2('pb', [[120, 45], [120, 86]], { g: 8 }),
  profinet: () => linea2('pn', [[34, 36], [80, 36]]) + linea2('pn', [[128, 36], [80, 36]]) + linea2('pn', [[34, 74], [34, 56], [126, 56], [126, 74]]) + linea2('pn', [[80, 56], [80, 40]]) + aparato('plc', 34, 24, 0.66) + aparato('hmi', 128, 24, 0.66) + aparato('sw', 80, 40, 0.72) + aparato('es', 34, 74, 0.66) + aparato('var', 126, 72, 0.62),
  profibus: () => linea2('pb', [[26, 34], [26, 76], [62, 76], [62, 40]], { g: 4 }) + linea2('pb', [[70, 40], [70, 76], [100, 76], [100, 40]], { g: 4 }) + linea2('pb', [[108, 40], [108, 76], [138, 76], [138, 40]], { g: 4 }) + aparato('plc', 27, 24, 0.52) + aparato('hmi', 68, 24, 0.46) + aparato('es', 104, 24, 0.5) + aparato('var', 140, 24, 0.56) + en(14, 46, 0.7, conectorPB(17, 13, true)) + en(54, 46, 0.7, conectorPB(17, 13, false)) + en(92, 46, 0.7, conectorPB(17, 13, false)) + en(126, 46, 0.7, conectorPB(17, 13, true)),
  rs485: () => par(20, 140, 62, { c1: A485, c2: B485, paso: 20, a: 6 }) + [30, 80, 130].map((x) => linea(x - 3, 36, x - 3, 56, { c: A485, g: 2.2 }) + linea(x + 3, 36, x + 3, 66, { c: B485, g: 2.2 })).join('') + aparato('plc', 30, 26, 0.6) + aparato('med', 80, 24, 0.62) + aparato('var', 130, 24, 0.6) + rect(10, 50, 11, 24, { f: '#f3e3c3', b: '#7a5200', g: 1.4, r: 2 }) + rect(139, 50, 11, 24, { f: '#f3e3c3', b: '#7a5200', g: 1.4, r: 2 }),
  'modbus-tcp': () => b(12, 14, 50, 15, PARTE.Largo, 2.5) + texto(37, 25.2, '00 01 00…', { a: 'middle', s: 8.6, b: true, c: '#fff' }) + [['11', 'Unidad'], ['03', 'Función'], ['00', 'Dirección'], ['6B', 'Dirección'], ['00', 'Cantidad']].map(([t, p], i) => byteMini(64 + i * 17, 14, PARTE[p], t)).join('')
    + [['11', 'Unidad'], ['03', 'Función'], ['00', 'Dirección'], ['6B', 'Dirección'], ['00', 'Cantidad'], ['03', 'Cantidad'], ['76', 'CRC'], ['87', 'CRC']].map(([t, p], i) => byteMini(12 + i * 17.1, 40, PARTE[p], t)).join('') + texto(80, 79, 'puerto 502', { a: 'middle', b: true, s: 12.5 }),
  campo: () => [['#dbe7f3', 18], ['#cfe0f7', 30], ['#cdeacf', 42], ['#ffe39a', 54]].map(([c, m], i) => `<path d="M${80 - m + 5} ${8 + i * 20} H${80 + m - 5} L${80 + m + 5} ${25 + i * 20} H${80 - m - 5} Z" fill="${c}" stroke="#64748b" stroke-width="1.2" stroke-linejoin="round"/>`).join('') + aparato('plc', 80, 57, 0.32) + aparato('sensor', 60, 76, 0.5) + aparato('motor', 100, 76, 0.38) + aparato('hmi', 80, 37, 0.3),
  nube: () => linea2('eth', [[36, 34], [80, 34]]) + linea2('eth', [[80, 34], [126, 34]]) + linea2('eth', [[126, 34], [126, 70]]) + aparato('nube', 34, 32, 0.62) + aparato('muro', 82, 34, 0.84) + aparato('plc', 126, 32, 0.62) + aparato('es', 126, 72, 0.6) + chapa(46, 74, 'MQTT', '#1f5f94'),
  comparar: () => [[22, '#2a78d6'], [40, '#2a78d6'], [68, '#2a78d6'], [92, '#2a78d6'], [118, '#2a78d6']].map(([w, c], i) => `<path d="M22 ${8 + i * 16} h${w - 3} q3 0 3 3 v5 q0 3 -3 3 h${-(w - 3)} Z" fill="${c}"/>`).join('') + linea(22, 4, 22, 87, { c: '#94a3b8', g: 1.2 }),
  diagnostico: () => linea2('eth', [[36, 46], [124, 46]], { d: '2 7' }) + aparato('plc', 32, 46, 0.66) + aparato('pc', 128, 46, 0.76) + cruz(80, 46, 14),
  casos: () => linea2('pn', [[34, 30], [34, 12], [80, 12], [80, 30]]) + linea2('pn', [[88, 30], [88, 12], [128, 12], [128, 30]]) + linea2('#64748b', [[84, 48], [84, 66]]) + linea2('#64748b', [[128, 44], [128, 68]]) + aparato('plc', 32, 34, 0.66) + aparato('var', 84, 36, 0.62) + aparato('es', 128, 34, 0.62) + aparato('motor', 84, 74, 0.62) + aparato('sensor', 130, 74, 0.7),
};
export const miniatura = (id) => `<svg viewBox="0 0 160 92" aria-hidden="true" focusable="false" font-family="system-ui,-apple-system,Roboto,Arial,sans-serif"><rect width="160" height="92" fill="#fff"/>${MINIATURAS[id]()}</svg>`;

// ============================== LÁMINA PARA COMPARTIR ==============================
// Ancho aproximado de un texto en px. Cada teléfono usa su propia letra, así que se calcula con holgura
const anchoTexto = (t, s, negrita) => [...String(t)].reduce((a, c) => a + (/[iljtfI.,;:'’|!()[\] ]/.test(c) ? 0.32 : /[mwMW%Ω]/.test(c) ? 0.9 : /[A-ZÁÉÍÓÚÑ]/.test(c) ? 0.7 : 0.58), 0) * s * (negrita ? 1.06 : 1);
export function partirTexto(t, max, s, negrita = false) {
  const r = []; let l = '';
  for (const p of String(t).split(' ')) { const x = l ? `${l} ${p}` : p; if (l && anchoTexto(x, s, negrita) > max) { r.push(l); l = p; } else l = x; }
  return l ? [...r, l] : r;
}
// La ficha en una sola imagen: título, dibujos, datos clave y fuentes. dibujos: [[pie, dibujo]]
export function lamina({ n: num, titulo, sub = '', datos = [], dibujos = [], fuentes = '' }) {
  const alto1 = (s) => s * 1.22; // lo que baja cada línea en texto()
  const tit = partirTexto(titulo, 318, 17, true); const sb = sub ? partirTexto(sub, 318, 11.5) : []; const y1 = 28 + (tit.length - 1) * alto1(17); const banda = y1 + sb.length * alto1(11.5) + 14;
  let s = b(0, 0, 400, banda, '#12324f', 0) + rect(12, 12, 34, 30, { f: '#f2a900', b: 'none', g: 0, r: 7 }) + texto(29, 32.5, num, { a: 'middle', b: true, s: 16, c: '#14202b' })
    + texto(56, 28, tit, { b: true, s: 17, c: '#fff' }) + texto(56, y1 + 17, sb, { s: 11.5, c: '#d3e0ec' });
  let y = banda + 6;
  for (const [pie, d] of dibujos) { if (pie) { s += b(12, y + 6, 4, 15, '#f2a900', 1) + texto(23, y + 18.5, pie, { b: true, s: 13.5 }); y += 28; } s += `<g transform="translate(0 ${n(y)})">${d.cuerpo}</g>`; y += d.h + 6; }
  if (datos.length) {
    s += b(0, y, 400, 26, '#e3edf6', 0) + texto(12, y + 17.5, 'Datos clave', { b: true, s: 13.5, c: '#12324f' }); y += 26;
    datos.forEach(([k, v], i) => {
      const a = partirTexto(k, 114, 11.5, true); const c = partirTexto(v, 246, 11.5); const h = Math.max(a.length, c.length) * alto1(11.5) + 10;
      s += (i % 2 ? b(0, y, 400, h, '#f5f8fb', 0) : '') + texto(12, y + 16, a, { b: true, s: 11.5 }) + texto(138, y + 16, c, { s: 11.5 }); y += h;
    });
  }
  const f = fuentes ? partirTexto(`Fuentes: ${fuentes}`, 372, 9.5) : [];
  s += linea(12, y + 8, 388, y + 8, { c: '#cbd5e1', g: 1 }) + texto(12, y + 22, f, { s: 9.5, c: GRIS }) + texto(388, y + 25 + f.length * alto1(9.5), 'Calculadoras RIC · lámina referencial', { s: 10.5, a: 'end', c: GRIS });
  return hoja(y + 34 + f.length * alto1(9.5), `Lámina ${num}, ${titulo}`, s);
}
