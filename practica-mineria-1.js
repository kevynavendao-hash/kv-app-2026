// Modo práctica, ruta Minería, niveles 1 a 5: subestación móvil, cable de arrastre, neutro con impedancia, correa
// transportadora y su motor. Una mina chica de cobre, desde la explanada vacía hasta el primer día de producción. Las
// reglas salen de la sección 13 del RIC N°11. Los niveles 6 a 10 están en practica-mineria-2.js.
import { punto, redes, corrientes, malColor, num, elegida } from './practica-motor.js';
import { corrienteMotor, protectorSobrecarga } from './calc.js';
import * as D from './practica-dibujos.js';

const { texto, rect, circ, linea, trazo, corre, visto, panel, jumbo, minero, TINTA, GRIS, ROCA, TIERRA } = D;

// ============================== 1. Subestación móvil y polvorín ==============================
// El plano está a escala: una unidad del dibujo es un metro.
const POSTE = [170, 40]; const PORTAL = [352, 150]; const LARGO1 = 90; const num2 = (x) => Math.round(x * 10) / 10;
export const LUG1 = [
  { id: 'A', n: 'A. Junto al último poste', x: 214, y: 56 }, { id: 'B', n: 'B. Explanada del portal', x: 296, y: 108 }, { id: 'C', n: 'C. Al costado del camino', x: 270, y: 200 },
  { id: 'D', n: 'D. Al pie del cerro chico', x: 60, y: 95 }, { id: 'E', n: 'E. Quebrada del sur', x: 96, y: 232 }, { id: 'F', n: 'F. Patio de camiones', x: 200, y: 122 },
];
const metros = (a, [x, y]) => Math.hypot(a.x - x, a.y - y);
// Distancias en metros. La red aérea corre por y = 40 y termina en el último poste.
export function distancias1(r) {
  const [se, pv] = [r.se, r.pv].map((id) => LUG1.find((l) => l.id === id));
  return { linea: pv && metros(pv, [Math.min(pv.x, POSTE[0]), POSTE[1]]), se: se && pv && metros(pv, [se.x, se.y]), portal: se && metros(se, PORTAL), lugSE: se, lugPV: pv };
}
// Líneas de distancia con su rótulo, corrido sobre la línea para que no tape a otro rótulo ni a un punto. Cajas: [centro x, centro y, ancho, alto]
const seTocan = (p, q) => Math.abs(p[0] - q[0]) < (p[2] + q[2]) / 2 && Math.abs(p[1] - q[1]) < (p[3] + q[3]) / 2;
function cotas(lista, ocupado) {
  const cajas = [...ocupado]; let lineas = ''; let rotulos = '';
  for (const { a, b, t, c = '#7a2e06' } of lista) {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]; const largo = Math.hypot(dx, dy) || 1;
    const en = (k, lado) => [a[0] + dx * k - (dy / largo) * lado, a[1] + dy * k + 2 + (dx / largo) * lado, t.length * 6.4 + 14, 20];
    const sitios = [0, 14, -14, 24, -24].flatMap((lado) => [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74].map((k) => en(k, lado)));
    const caja = sitios.find((q) => q[1] > 12 && !cajas.some((o) => seTocan(q, o))) || sitios[0];
    cajas.push(caja); lineas += linea(a[0], a[1], b[0], b[1], { c, g: 1.8, d: '6 4' }); rotulos += D.etiqueta(caja[0], caja[1] + 2, t, { f: c, s: 11 });
  }
  return { lineas, rotulos };
}
function dibPlano(r, { viva = false, hecho = false } = {}) {
  const d = distancias1(r); let s = `<rect width="400" height="284" fill="#eadfc8"/>`;
  s += [[330, 0, 8], [346, 0, 26], [364, 0, 48]].map(([x, , g]) => `<path d="M${x} 0 C${x - 26} 60 ${x + 16} 96 ${x - 6} 150 S${x - 24} 232 ${x + 8} 284 H400 V0 Z" fill="${ROCA}" opacity="${0.35 + g / 160}"/>`).join('');
  s += trazo('M20 112 C40 84 84 84 100 110 M10 128 C36 96 92 94 116 126', { c: '#c2ab84', g: 1.8 }) + trazo('M52 262 C70 214 116 206 142 250', { c: '#c2ab84', g: 1.8 });
  // Camino de los camiones
  const camino = 'M-6 186 C70 168 112 158 168 164 S290 168 350 152';
  s += trazo(camino, { c: '#bfa77f', g: 20 }) + trazo(camino, { c: '#d8c5a0', g: 16 }) + trazo(camino, { c: '#fff', g: 1.6, dash: '8 9' }) + texto(44, 194, 'Camino de camiones', { s: 11, c: '#6b5636' });
  // Red aérea
  if (viva) s += `<path d="M0 -20 H170 A60 60 0 0 1 170 100 H0 Z" fill="${D.MAL}" opacity="0.13"/>` + trazo('M0 100 H170 A60 60 0 0 0 230 40 V0', { c: D.MAL, g: 1.4, dash: '4 4' }) + texto(8, 92, '60 m', { s: 11.5, b: true, c: D.MAL });
  s += linea(0, 38, 170, 38, { c: '#1b1b1b', g: 1.6 }) + linea(0, 42, 170, 42, { c: '#1b1b1b', g: 1.6 }) + [22, 96, 170].map((x) => circ(x, 40, 5, { f: '#7d6147', b: '#3b2c1c', g: 1.6 })).join('') + texto(28, 28, 'Red aérea', { s: 12, b: true });
  s += `<path d="M338 164 V146 a14 14 0 0 1 28 0 V164 Z" fill="#1c2430" stroke="#fff" stroke-width="2"/>` + texto(352, 180, 'Portal', { s: 12, a: 'middle', b: true, c: '#fff' });
  if (d.lugSE && viva) s += circ(d.lugSE.x, d.lugSE.y, 100, { f: 'none', b: D.MAL, g: 1.4, d: '4 4' }) + texto(d.lugSE.x - 96, d.lugSE.y - 6, '100 m', { s: 11.5, b: true, c: D.MAL });
  const pv = d.lugPV && [d.lugPV.x, d.lugPV.y]; const se = d.lugSE && [d.lugSE.x, d.lugSE.y];
  const medidas = cotas([
    ...(pv ? [{ a: pv, b: [Math.min(pv[0], POSTE[0]), POSTE[1]], t: `${num(d.linea, 0)} m` }] : []),
    ...(d.se && d.lugSE !== d.lugPV ? [{ a: pv, b: se, t: `${num(d.se, 0)} m` }] : []),
    ...(se ? [{ a: se, b: PORTAL, t: `${num(d.portal, 0)} m`, c: '#12324f' }] : []),
  ], [...LUG1.map((l) => (l === d.lugSE || l === d.lugPV ? [l.x, l.y, 36, 32] : [l.x, l.y, 24, 24])), [352, 158, 40, 52]]);
  s += medidas.lineas;
  // El cable tiene 90 m. Si no alcanza, se ve cuánto le falta
  if (viva && se && d.lugSE !== d.lugPV) {
    const k = Math.min(1, LARGO1 / d.portal); const fin = [se[0] + (PORTAL[0] - se[0]) * k, se[1] + (PORTAL[1] - se[1]) * k]; const cable = `M${se[0]} ${se[1]} L${num2(fin[0])} ${num2(fin[1])}`;
    s += trazo(cable, { c: '#1b1b1b', g: 6 }) + trazo(cable, { c: '#e07a1f', g: 3.6 }) + (k < 1 ? D.late(circ(fin[0], fin[1], 7, { f: D.MAL, b: '#fff', g: 2 })) : corre(cable, '#fff', 2));
  }
  for (const l of LUG1) if (l !== d.lugSE && l !== d.lugPV) s += D.marca(l.x, l.y, l.id);
  if (d.lugSE) s += rect(d.lugSE.x - 17, d.lugSE.y - 13, 34, 26, { f: '#dbe4ee', b: '#12324f', g: 2.4, r: 4 }) + trazo(`M${d.lugSE.x + 3} ${d.lugSE.y - 9} l-8 10 h9 l-6 8`, { c: '#d9480f', g: 2.6 });
  if (d.lugPV) s += trazo(`M${d.lugPV.x - 15} ${d.lugPV.y + 13} v-17 l15 -10 l15 10 v17 Z`, { f: '#c62828', c: '#6b1414', g: 2.2 }) + texto(d.lugPV.x, d.lugPV.y + 9, 'EX', { s: 12, a: 'middle', b: true, c: '#fff' });
  if (viva && pv && (d.linea < 60 || d.se < 100)) s += D.late(D.resplandor(pv[0], pv[1], 32, { c: '#ff5a36', o: 0.9 }) + D.chispa(pv[0] + 19, pv[1] - 17, 1.1));
  s += medidas.rotulos + (viva && d.portal > LARGO1 ? D.etiqueta(200, 270, `Al cable le faltan ${num(d.portal - LARGO1, 0)} m`, { f: D.MAL }) : '') + linea(312, 268, 362, 268, { g: 2.4 }) + linea(312, 263, 312, 273, { g: 2.4 }) + linea(362, 263, 362, 273, { g: 2.4 }) + texto(337, 260, '50 m', { s: 11.5, a: 'middle', b: true });
  if (hecho && d.lugSE && d.lugPV) s += visto(d.lugSE.x + 22, d.lugSE.y - 16) + visto(d.lugPV.x + 22, d.lugPV.y - 16);
  return { h: 284, cuerpo: s, alt: `Plano a escala de la faena, con la red aérea, el camino de camiones y el portal del túnel. Subestación ${d.lugSE ? `en ${d.lugSE.n.slice(3).toLowerCase()}, a ${num(d.portal, 0)} m del portal` : 'sin ubicar'}. Polvorín ${d.lugPV ? `en ${d.lugPV.n.slice(3).toLowerCase()}, a ${num(d.linea, 0)} m de la red aérea` : 'sin ubicar'}.` };
}
const H1 = [
  { id: 'tra', n: 'Transformador', caja: [132, 78, 96, 108], ops: [{ id: '160', n: '160 kVA', d: 'Igual que el jumbo', kVA: 160 }, { id: '200', n: '200 kVA', d: 'Un 25 % más que el jumbo', kVA: 200 }, { id: '315', n: '315 kVA', d: 'El doble que el jumbo', kVA: 315 }] },
  { id: 'des', n: 'Desconexión en 1.000 V', caja: [240, 78, 88, 108], ops: [{ id: 'con', n: 'Contactor y botonera', d: 'La luz verde dice que está detenido' }, { id: 'caj', n: 'Automático de caja moldeada', d: 'No se ven los contactos y nadie los comprueba' }, { id: 'sec', n: 'Interruptor con mirilla', d: 'Se ven los tres contactos abiertos' }] },
  { id: 'cie', n: 'Cierre', caja: [8, 70, 92, 116], ops: [{ id: 'cin', n: 'Cinta de peligro', d: 'Se cambia cuando se corta', m: 1 }, { id: 'm15', n: 'Malla de 1,5 m', d: 'La que hay en bodega', m: 1.5 }, { id: 'm2', n: 'Malla de 2 m', d: 'Con puerta y candado', m: 2 }] },
  { id: 'bas', n: 'Base', caja: [112, 194, 224, 46], ops: [{ id: 'sue', n: 'Sobre el suelo', d: 'Apoyada en durmientes' }, { id: 'rad', n: 'Radier de hormigón', d: 'Con pernos de anclaje' }, { id: 'pat', n: 'Patín de acero', d: 'Con orejas para la grúa' }] },
];
function dibSubestacion(r, { viva = false, hecho = false } = {}) {
  const [tra, des, cie, bas] = H1.map((h) => elegida(h, r)); let s = `<rect width="400" height="196" fill="#d6e8f2"/><path d="M0 120 L60 66 L104 104 L170 40 L236 98 L300 60 L400 118 V200 H0 Z" fill="#b8a58c"/><rect y="196" width="400" height="84" fill="${TIERRA}"/>`;
  const w = { 160: 74, 200: 84, 315: 94 }[tra?.id]; const [quema, salta, quieta] = [viva && tra?.kVA < 200, viva && cie?.m < 2, viva && bas && bas.id !== 'pat'];
  // Poste y bajada al transformador. La salida de 1.000 V pasa por la desconexión y sigue por el suelo hacia el túnel
  const baja = `M346 32 C330 74 250 34 200 ${190 - (w || 84)}`; const sale = `M${180 + (w || 84) / 2} 178 H246`; const tunel = 'M322 180 H338 Q346 180 346 190 V216 Q346 226 356 226 H400';
  s += rect(352, 20, 9, 190, { f: '#7d6147', b: '#54402d', g: 1.4, r: 1 }) + rect(332, 30, 48, 6, { f: '#7d6147', b: '#54402d', g: 1.2, r: 1 }) + trazo(`M400 24 L370 30 M400 40 L344 30 ${tra ? baja : ''}`, { c: '#1b1b1b', g: 2 }) + (tra && des ? trazo(`${sale} ${tunel}`, { c: '#1b1b1b', g: 6 }) + trazo(`${sale} ${tunel}`, { c: '#e07a1f', g: 3.6 }) : '');
  if (bas) s += bas.id === 'pat' ? rect(116, 200, 216, 14, { f: '#475569', b: '#1f2933', g: 2, r: 3 }) + trazo('M116 207 q-14 2 -16 -8 M332 207 q14 2 16 -8', { c: '#1f2933', g: 5 }) + [124, 324].map((x) => circ(x, 196, 6, { f: 'none', b: '#1f2933', g: 3.4 })).join('') : bas.id === 'rad' ? rect(108, 200, 232, 34, { f: '#b8bec5', b: '#7b8794', g: 2, r: 1 }) + [130, 220, 316].map((x) => rect(x, 196, 6, 14, { f: '#475569', g: 1, r: 1 })).join('') : [118, 210, 302].map((x) => rect(x, 200, 30, 12, { f: '#8a6a45', b: '#5b4327', g: 1.6, r: 1 })).join('');
  if (tra) s += [-20, 0, 20].map((x) => rect(177 + x, 184 - w, 6, 9, { f: '#8d5524', b: '#54402d', g: 1.2, r: 1 })).join('') + D.cuerpo(180 - w / 2, 192 - w, w, w, { f: '#9fb4c4', b: '#475569', g: 2.2, r: 4 }) + [0, 1, 2, 3, 4].map((i) => linea(180 - w / 2 + 10 + i * ((w - 20) / 4), 200 - w * 0.62, 180 - w / 2 + 10 + i * ((w - 20) / 4), 184, { c: '#64748b', g: 3 })).join('') + D.etiqueta(180, 212 - w, tra.n, { f: '#12324f' });
  if (des) s += D.cuerpo(246, 100, 76, 92, { f: '#eef2f6', b: '#475569', g: 2.2, r: 4 }) + (des.id === 'sec' ? rect(256, 110, 56, 38, { f: '#dff1f8', b: '#475569', g: 2, r: 3 }) + [268, 284, 300].map((x) => circ(x, 116, 2.6, { f: TINTA }) + circ(x, 142, 2.6, { f: TINTA }) + (viva ? linea(x, 142, x, 116, { c: D.BIEN, g: 3 }) : linea(x, 142, x - 8, 122, { c: D.MAL, g: 2.6 }))).join('') + rect(280, viva ? 152 : 160, 8, 24, { f: D.MAL, b: '#7d1f14', g: 1.4, r: 2 }) : des.id === 'caj' ? rect(262, 112, 44, 62, { f: '#334155', b: '#1f2933', g: 2, r: 3 }) + rect(278, 130, 12, 22, { f: '#cbd5e1', g: 1.2, r: 2 }) : circ(284, 118, 7, { f: '#37c871', g: 1.6 }) + circ(270, 146, 9, { f: D.BIEN, g: 1.6 }) + circ(298, 146, 9, { f: D.MAL, g: 1.6 }) + texto(284, 178, 'Marcha  Paro', { s: 10, a: 'middle', c: GRIS }));
  // Cierre alrededor, dibujado a la izquierda para que no tape
  if (cie) { const H = 46 * cie.m; const y = 214 - H; s += cie.id === 'cin' ? [14, 92].map((x) => linea(x, 214, x, 166, { c: '#e07a1f', g: 4 })).join('') + linea(14, 176, 92, 176, { c: '#ffd23f', g: 6 }) + linea(14, 176, 92, 176, { c: '#1f2933', g: 6, d: '9 9' }) : [14, 53, 92].map((x) => linea(x, 214, x, y, { c: '#64748b', g: 3.6 })).join('') + Array.from({ length: Math.round(H / 11) }, (_, i) => linea(14, y + 4 + i * 11, 92, y + 4 + i * 11, { c: '#94a3b8', g: 1.3 })).join('') + Array.from({ length: 7 }, (_, i) => linea(14 + i * 13, y, 14 + i * 13, 214, { c: '#94a3b8', g: 1.3 })).join(''); s += (salta ? D.llega(-68, 26, minero(121, 236, { k: 1.05 })) + D.luego(1.8, D.chispa(140, 194, 1.2)) : minero(53, 262, { k: 1.05 })) + D.etiqueta(53, y - 8, cie.id === 'cin' ? 'Cinta' : `${num(cie.m)} m`, { f: '#475569', s: 11 }); }
  if (viva && tra && des) s += [baja, sale, tunel].map((d) => corre(d, '#fff', 2)).join('');
  if (quema) s += D.late(D.resplandor(180, 164, 40, { c: '#ff5a36', o: 0.9 }) + D.etiqueta(180, 172, 'Se recalienta', { f: D.MAL }));
  if (viva && des && des.id !== 'sec') s += D.late(D.etiqueta(284, 92, '¿Abrió de verdad?', { f: D.MAL }));
  if (quieta) s += D.late(D.etiqueta(262, 262, 'No se puede trasladar', { f: D.MAL }));
  if (hecho) s += D.etiqueta(224, 262, 'Entrega 1.000 V', { f: D.BIEN, s: 13 });
  return { h: 280, cuerpo: s, alt: `Subestación móvil. Transformador: ${tra ? tra.n : 'sin elegir'}. Desconexión: ${des ? des.n.toLowerCase() : 'sin elegir'}. Cierre: ${cie ? cie.n.toLowerCase() : 'sin elegir'}. Base: ${bas ? bas.n.toLowerCase() : 'sin elegir'}.` };
}
const M1 = {
  id: 'm1', titulo: 'Llega la energía', sub: 'Subestación móvil y distancias', pieza: 'La subestación móvil',
  orden: 'La mina parte de cero: hay una red aérea, un camino y el portal del túnel. Ubica la subestación y el polvorín, y después elige cómo se arma la subestación.',
  datos: [['Equipo que alimenta', 'Un jumbo de perforación de 160 kVA'], ['Tensión del jumbo', '1.000 V'], ['Cable de la subestación al portal', '90 m'], ['Polvorín', 'En superficie']],
  etapas: [
    {
      tipo: 'ubicar', titulo: 'Reparte el terreno', pide: 'El plano está a escala. Toca una letra para la subestación y otra para el polvorín: aparecen las distancias.', boton: 'Aprobar el plano', logro: 'El polvorín quedó lejos de la electricidad y el cable alcanza hasta el portal.',
      piezas: [{ id: 'se', n: 'Subestación móvil' }, { id: 'pv', n: 'Polvorín' }], cabe: 1, lugares: LUG1, dibujo: dibPlano, solucion: { se: 'B', pv: 'E' },
      pistas: ['El cable de la subestación al portal tiene 90 m. Mira cuál letra queda dentro de ese largo.', 'El polvorín tiene dos distancias mínimas: 60 m a la red aérea y 100 m a la subestación.'],
      revisar(r) {
        const d = distancias1(r); const m = (x) => `${num(x, 0)} m`;
        return [
          punto(d.portal <= LARGO1, 'El cable alcanza desde la subestación hasta el portal', `Desde la subestación hasta el portal hay ${m(d.portal)} y el cable tiene 90 m. El jumbo no llega a trabajar.`, 'Criterio: la subestación va cerca de la carga. Así hay menos cable de arrastre en el suelo y menos caída de tensión. El RIC no fija esta distancia.'),
          punto(d.linea >= 60, 'El polvorín queda a 60 m o más de la red aérea', `Quedó a ${m(d.linea)} de la red aérea. Si el viento corta un conductor, cae cerca de los explosivos.`, 'Los polvorines en superficie se ubican como mínimo a 60 m de las redes aéreas (RIC N°11, 13.5.12).'),
          punto(d.se >= 100, 'El polvorín queda a 100 m o más de la subestación', `Quedó a ${m(d.se)} de la subestación. Un transformador que se incendia alcanza a calentar el polvorín.`, 'Los polvorines en superficie se ubican como mínimo a 100 m de las subestaciones eléctricas (RIC N°11, 13.5.12).'),
        ];
      },
    },
    {
      tipo: 'montar', titulo: 'Arma la subestación', pide: 'La subestación se va a mover varias veces, siguiendo a la faena. Toca cada recuadro y elige.', boton: 'Energizar', logro: 'La subestación entrega 1.000 V, está cerrada y se puede trasladar.',
      huecos: H1, dibujo: dibSubestacion, solucion: { tra: '200', des: 'sec', cie: 'm2', bas: 'pat' },
      pistas: ['El transformador lleva un margen sobre la potencia del equipo móvil.', 'Para trabajar en el cable hay que ver que quedó desconectado. ¿Qué opción lo muestra?', 'La base tiene que servir en terreno disparejo o dejarse levantar.'],
      revisar(r) {
        const [tra, des, cie, bas] = H1.map((h) => elegida(h, r));
        return [
          punto(tra.kVA >= 200, 'El transformador tiene el margen que pide la norma', 'Trabaja al límite. Cuando el jumbo parte se calienta, y la tensión se cae justo al empezar a perforar.', 'El transformador que alimenta un equipo móvil de más de 300 V ca tiene al menos el 125 % de la potencia de ese equipo (RIC N°11, 13.7.4.3). Aquí son 160 × 1,25 = 200 kVA.'),
          punto(tra.kVA < 200 ? null : tra.kVA === 200, 'El transformador tiene el tamaño justo', 'Cumple, pero pesa más, cuesta más y sube la corriente de cortocircuito que tienen que cortar las protecciones.', 'Criterio: con 200 kVA ya se cumple. Uno más grande se justifica si van a entrar más equipos.', { aviso: true }),
          punto(des.id === 'sec', 'Se puede comprobar que las tres fases están abiertas', des.id === 'con' ? 'La luz verde dice «detenido», pero una fase quedó pegada en el contactor. El eléctrico toma el cable y está energizado.' : 'La palanca bajó, pero una fase quedó soldada por dentro. Desde afuera no se nota.', 'Sobre 380 V la desconexión es de apertura visible, u otra que indique que los contactos están abiertos, lo más cerca posible del suministro. Un automático de caja moldeada se permite solo con medidas que aseguren que todas las fases quedan abiertas (RIC N°11, 13.5.13).'),
          punto(cie.m >= 2, 'El cierre mide 2 m o más', cie.id === 'cin' ? 'La cinta se corta la primera noche con viento, y cualquiera llega hasta los bornes.' : 'Alguien pasa el brazo por arriba para recoger un casco que cayó adentro.', 'El transformador y los demás componentes van dentro de una cubierta totalmente cerrada, o de una malla o barrera equivalente de 2 m de alto como mínimo (RIC N°11, 13.7.4.2).'),
          punto(bas.id === 'pat', 'La subestación se puede trasladar', bas.id === 'rad' ? 'El frente avanza y la subestación se queda anclada al radier. Hay que hacer otra.' : 'Al levantarla sin orejas se tuerce la estructura y se rompe un aislador.', 'La estructura es apta para moverse por terreno irregular o trae medios de izaje para subirla a un transporte (RIC N°11, 13.7.4.1).'),
        ];
      },
    },
  ],
  aprendiste: ['Polvorín en superficie: 60 m a las redes aéreas y 100 m a las subestaciones, como mínimo (RIC N°11, 13.5.12).', 'El transformador de un equipo móvil tiene el 125 % de su potencia o más (RIC N°11, 13.7.4.3), y va encerrado o con un cierre de 2 m (RIC N°11, 13.7.4.2).', 'Sobre 380 V tiene que verse, o quedar indicado, que los contactos están abiertos (RIC N°11, 13.5.13).', 'Las distancias de la red aérea se aumentan según la altura máxima que alcanzan los equipos de transporte y extracción (RIC N°11, 13.5.5).'],
  enlaces: [['zonas/mineria', 'Faenas mineras: lo que pide el RIC N°11'], ['basicos', 'Corriente y potencia']],
};

// ============================== 2. Cable de arrastre ==============================
const H2 = [
  { id: 'cab', n: 'Cable de arrastre', caja: [6, 146, 93, 128], ops: [{ id: 'goma', n: 'H07RN-F', d: 'Goma, 450/750 V, sin pantalla' }, { id: 'w', n: 'Tipo W', d: 'Minero, 2 kV, sin pantalla' }, { id: 'shd', n: 'SHD-GC', d: 'Fases apantalladas, tierra y chequeo' }] },
  { id: 'emp', n: 'Empalme', caja: [104, 146, 93, 128], ops: [{ id: 'cin', n: 'Cinta aislante', d: 'Hilos torcidos y tres vueltas de cinta' }, { id: 'vul0', n: 'Vulcanizado', d: 'Prensado y sellado, se energiza altiro' }, { id: 'vul', n: 'Vulcanizado y probado', d: 'Se mide antes de usarlo' }] },
  { id: 'aco', n: 'Acoplador', caja: [202, 146, 93, 128], ops: [{ id: 'ind', n: 'Enchufe industrial', d: 'El cable cuelga de los bornes' }, { id: 'min', n: 'Acoplador minero', d: 'Amarra mecánica, alivio de tracción y sello' }] },
  { id: 'ent', n: 'Entrada al jumbo', caja: [300, 146, 93, 128], ops: [{ id: 'sil', n: 'Perforación con silicona', d: 'Tapa el agua por ahora' }, { id: 'con', n: 'Conector de entrada', d: 'Aprieta el cable y sella' }] },
];
function dibArrastre(r, { viva = false, hecho = false } = {}) {
  const [cab, emp, aco, ent] = H2.map((h) => elegida(h, r)); const falla = viva && cab && (cab.id !== 'shd' || emp?.id === 'cin' || aco?.id === 'ind' || ent?.id === 'sil'); const dice = (x, y, ok, si, no) => (viva ? texto(x, y, ok ? si : no, { s: 11.5, a: 'middle', b: true, c: ok ? D.BIEN : D.MAL }) : ''); // cómo resultó, después de probar
  let s = `<rect width="400" height="284" fill="#4d4238"/><path d="M0 0 H400 V30 L372 22 L330 34 L286 20 L240 32 L190 20 L140 34 L92 22 L44 34 L0 22 Z" fill="#2f2822"/><rect y="118" width="400" height="22" fill="#6b5a49"/>`;
  s += D.cuerpo(8, 62, 44, 58, { f: '#dbe4ee', b: '#475569', g: 2, r: 4 }) + trazo('M33 72 l-9 13 h11 l-7 12', { c: '#d9480f', g: 3 }) + (viva ? D.llega(-26, 0, jumbo(196, 122, { k: 0.98, on: !falla })) : jumbo(196, 122, { k: 0.98 })) + minero(180, 122, { k: 0.8 });
  s += trazo('M52 104 C72 140 96 118 118 128 S172 132 200 104', { c: '#1b1b1b', g: 6 }) + trazo('M52 104 C72 140 96 118 118 128 S172 132 200 104', { c: cab?.id === 'shd' ? '#e07a1f' : '#4b5563', g: 3.4 }) + rect(82, 121, 20, 10, { f: '#94a3b8', b: '#1f2933', g: 1.4, r: 3 });
  // El jumbo tira del cable. Si aguanta, sigue llegando corriente y la broca trabaja
  if (viva) s += D.luego(1.6, falla ? D.late(D.chispa(...(cab.id === 'shd' ? emp?.id === 'cin' ? [92, 124] : aco?.id === 'ind' ? [140, 128] : [200, 104] : [152, 130]), 1.2)) + D.etiqueta(300, 24, 'Sin energía', { f: D.MAL }) : corre('M52 104 C72 140 96 118 118 128 S172 132 200 104') + corre('M386 64 l12 -8 M386 64 l13 0 M386 64 l12 8', '#cbb79c', 2.4, '4 4'));
  s += H2.map((h) => panel(h.caja[0], h.caja[1], h.caja[2], h.caja[3], h.n.replace(' de arrastre', '').replace(' al jumbo', ''))).join('');
  if (cab) {
    const [cx, cy] = [52, 214]; const [cz, cw] = { goma: ['#2b2f36', 34], w: ['#33383f', 38], shd: ['#e07a1f', 41] }[cab.id]; s += circ(cx, cy, cw, { f: cz, b: '#111827', g: 2 });
    const hilos = cab.id === 'goma' ? [[-12, -12, '#1f5fbf'], [12, -12, '#4b5563'], [-12, 12, '#c62828'], [12, 12, '#2e9d3a']].map((q) => [...q, 9.5]) : [[0, -17, '#1f5fbf'], [-16, 11, '#4b5563'], [16, 11, '#c62828']].map((q) => [...q, 13]);
    s += hilos.map(([dx, dy, c, R]) => (cab.id === 'shd' ? circ(cx + dx, cy + dy, R + 2, { f: '#f1f5f9', b: '#94a3b8', g: 1.6, d: '2 1.6' }) : '') + circ(cx + dx, cy + dy, R - 1, { f: c, g: 1 }) + circ(cx + dx, cy + dy, R * 0.52, { f: '#d08a4c', b: '#8d5524', g: 1 })).join('');
    if (cab.id === 'shd') s += [[-24, -10, '#2e9d3a'], [24, -10, '#2e9d3a'], [0, 27, '#8e3fb5']].map(([dx, dy, c]) => circ(cx + dx, cy + dy, 6, { f: c, g: 1 }) + circ(cx + dx, cy + dy, 2.8, { f: '#d08a4c', b: '#8d5524', g: 0.8 })).join('');
    if (cab.id === 'w') s += circ(cx, cy + 25, 7.5, { f: '#2e9d3a', g: 1 }) + circ(cx, cy + 25, 3.4, { f: '#d08a4c', b: '#8d5524', g: 0.8 });
    s += texto(cx, 268, cab.n, { s: 11.5, a: 'middle', b: true });
  }
  if (emp) {
    s += linea(110, 210, 191, 210, { c: '#1b1b1b', g: 15 }) + (emp.id === 'cin' ? rect(134, 200, 34, 20, { f: '#111827', b: '#000', g: 1, r: 4 }) + trazo('M136 204 l8 14 M144 201 l8 18 M152 201 l8 18 M160 202 l7 15', { c: '#64748b', g: 2 }) + trazo('M168 206 q9 6 5 16', { c: '#d08a4c', g: 2.4 }) : rect(126, 196, 50, 28, { f: '#c2410c', b: '#7a2e06', g: 2, r: 11 }) + linea(134, 203, 168, 203, { c: '#fdba74', g: 2.4 }));
    s += dice(150.5, 252, emp.id === 'vul', 'Probado', emp.id === 'cin' ? 'Entra agua' : 'Sin probar') + (emp.id === 'vul' ? visto(182, 190) : '');
  }
  if (aco) {
    const f = aco.id === 'min'; s += linea(204, 210, 293, 210, { c: '#1b1b1b', g: 11 }) + (f ? rect(222, 194, 25, 32, { f: '#94a3b8', b: '#334155', g: 2, r: 4 }) + rect(250, 194, 25, 32, { f: '#94a3b8', b: '#334155', g: 2, r: 4 }) + [199, 221].map((y) => linea(232, y, 265, y, { c: '#1f2933', g: 3 }) + circ(234, y, 3, { f: '#ffd23f' }) + circ(263, y, 3, { f: '#ffd23f' })).join('') + trazo('M206 206 l8 8 M212 206 l8 8 M278 206 l8 8 M284 206 l8 8', { c: '#cbd5e1', g: 2 }) : rect(222, 198, 24, 24, { f: '#d6453d', b: '#7f1d1d', g: 2, r: 5 }) + rect(252, 198, 24, 24, { f: '#d6453d', b: '#7f1d1d', g: 2, r: 5 }) + linea(246, 210, 252, 210, { c: '#d08a4c', g: 3 }) + (viva ? D.chispa(249, 194, 0.7) : ''));
    s += dice(248.5, 252, f, 'No se suelta', 'Se separa');
  }
  if (ent) {
    const f = ent.id === 'con'; s += rect(352, 176, 32, 62, { f: '#f2a900', b: '#7a5200', g: 2, r: 4 }) + linea(303, 210, 366, 210, { c: '#1b1b1b', g: 11 }) + (f ? rect(338, 196, 14, 28, { f: '#cbd5e1', b: '#334155', g: 2, r: 2 }) + rect(328, 200, 10, 20, { f: '#94a3b8', b: '#334155', g: 1.8, r: 2 }) : `<path d="M340 200 q8 -8 14 -2 q8 8 2 18 q-6 10 -14 4 q-8 -10 -2 -20 Z" fill="#e7eaee" stroke="#94a3b8" stroke-width="1.6"/>` + (viva ? [[336, 226], [344, 234]].map(([x, y]) => linea(x, y, x - 3, y + 8, { c: '#4a90c2', g: 2.4 })).join('') : ''));
    s += dice(334, 256, f, 'Sellado', 'Entra agua');
  }
  return { h: 284, cuerpo: s, alt: `Jumbo dentro del túnel con su cable de arrastre. Cable: ${cab ? cab.n : 'sin elegir'}. Empalme: ${emp ? emp.n.toLowerCase() : 'sin elegir'}. Acoplador: ${aco ? aco.n.toLowerCase() : 'sin elegir'}. Entrada: ${ent ? ent.n.toLowerCase() : 'sin elegir'}.` };
}
const HILOS2 = [['F1', 'Fase 1'], ['F2', 'Fase 2'], ['F3', 'Fase 3'], ['PE', 'Tierra'], ['CH', 'Chequeo']];
const COL2 = { F1: 'F1', F2: 'F2', F3: 'F3', PE: 'PE', CH: 'C' };
const PUNTOS2 = Object.fromEntries(['a', 'b'].flatMap((lado, j) => HILOS2.map(([k, n], i) => [lado + k, { x: j ? 332 : 68, y: 112 + i * 36, n: k, c: `${k} ${j ? 'del otro lado' : 'de este lado'}`, l: j ? 'der' : 'izq', de: `${n}, ${j ? 'punta del jumbo' : 'punta de la subestación'}` }])));
// Lo que marca el instrumento en el cable empalmado. La falla es humedad entre la fase 2 y la tierra.
export function leer2(a, b, modo) {
  const [x, y] = [a.slice(1), b.slice(1)];
  if (modo === 'ohm') return x === y ? '0,2 Ω' : 'sin continuidad';
  if (x === y) return '0 MΩ';
  return [x, y].sort().join() === 'F2,PE' ? '0,3 MΩ' : 'más de 1.000 MΩ';
}
function dibEmpalme(r, { a = '', b = '', modo = 'ohm', viva = false, hecho = false } = {}) {
  let s = D.fondoTecnico(284); const lee = a && b ? leer2(a, b, modo) : '—'; const baja = lee === '0,3 MΩ';
  s += HILOS2.map(([k, n], i) => { const y = 112 + i * 36; const c = D.HILOS[COL2[k]].c; return linea(68, y, 150, y, { c, g: 6 }) + linea(250, y, 332, y, { c, g: 6 }) + texto(110, y - 7, n, { s: 11, a: 'middle', c: GRIS }); }).join('');
  s += `<path d="M150 98 C132 130 132 250 150 270 H250 C268 250 268 130 250 98 Z" fill="#c2410c" stroke="#7a2e06" stroke-width="2.4"/>` + texto(200, 180, 'Empalme', { a: 'middle', b: true, c: '#fff' }) + texto(200, 197, 'vulcanizado', { s: 11.5, a: 'middle', c: '#fff' });
  s += D.cuerpo(96, 8, 208, 74, { f: modo === 'meg' ? '#e8590c' : '#f2b705', b: '#7a2e06', g: 2, r: 13 }) + D.pantalla(106, 16, 188, 34, lee === '—' ? 'Toca dos puntas' : lee, { s: lee.length > 9 || lee === '—' ? 14.5 : 20, c: baja ? '#ffb4a8' : '#9ff2b8' }) + texto(200, 70, modo === 'meg' ? 'Megóhmetro, 1.000 V CC' : 'Óhmetro', { s: 12.5, a: 'middle', b: true, c: modo === 'meg' ? '#fff' : TINTA });
  if (lee === '0,2 Ω') s += corre(`M${PUNTOS2[a].x} ${PUNTOS2[a].y} H${PUNTOS2[b].x}`, '#fff', 2.4);
  if (baja || hecho) s += D.late(trazo('M164 148 q9 12 0 24 q-9 12 0 24 q9 12 0 24', { c: '#8fd3f4', g: 4 })) + (baja ? corre(`M${PUNTOS2[a].x} ${PUNTOS2[a].y} H164 V${PUNTOS2[b].y} H${PUNTOS2[b].x}`, '#fff', 2.4) : '') + D.etiqueta(200, 246, 'Humedad', { f: '#1d6f9c', s: 11 });
  if (viva && !hecho && r.dx) s += r.dx === 'ok' ? D.late(D.resplandor(176, 172, 56, { c: '#ff5a36', o: 0.9 })) + D.chispa(172, 172, 2.6) + D.etiqueta(200, 246, 'El empalme estalló', { f: D.MAL }) : D.etiqueta(200, 246, 'La falla sigue adentro', { f: D.MAL });
  return { h: 284, cuerpo: s, alt: `Las dos puntas de un cable empalmado, con tres fases, tierra y chequeo, desconectadas de los equipos. ${modo === 'meg' ? 'Megóhmetro en 1.000 V' : 'Óhmetro'}, lectura: ${lee === '—' ? 'sin medir' : lee}.` };
}
const B2 = {
  s1: { x: 92, y: 62, n: 'F1', l: 'izq', d: 'der', de: 'Fase 1 de la subestación' }, s2: { x: 92, y: 98, n: 'F2', l: 'izq', d: 'der', de: 'Fase 2 de la subestación' }, s3: { x: 92, y: 134, n: 'F3', l: 'izq', d: 'der', de: 'Fase 3 de la subestación' },
  st: { x: 92, y: 180, n: 'PE', l: 'izq', d: 'der', de: 'Tierra de la subestación', dd: { sc: 'der' } }, sc: { x: 92, y: 226, n: 'CH', l: 'izq', d: 'der', de: 'Relé de chequeo de tierra' },
  j1: { x: 300, y: 62, n: 'F1', l: 'der', d: 'izq', de: 'Fase 1 del jumbo' }, j2: { x: 300, y: 98, n: 'F2', l: 'der', d: 'izq', de: 'Fase 2 del jumbo' }, j3: { x: 300, y: 134, n: 'F3', l: 'der', d: 'izq', de: 'Fase 3 del jumbo' },
  jt: { x: 300, y: 180, n: 'Chasis', l: 'der', d: 'izq', de: 'Chasis del jumbo' }, jc: { x: 300, y: 226, n: 'CH', l: 'der', d: 'izq', de: 'Terminal de chequeo en el jumbo' },
};
// El relé manda una señal por el conductor de chequeo y espera que vuelva por la tierra. corte: se rompe la tierra del
// cable, o sea el conductor que llega al chasis. directa: la tierra llega al chasis sin pasar por el chequeo
export function estado2(cs, { corte = false } = {}) {
  const une = (c, otro) => [c.a, c.b].includes('st') && [c.a, c.b].some(otro); const alChasis = (x) => x === 'jt';
  const esTierra = cs.some((c) => une(c, alChasis)) ? alChasis : (x) => x[0] === 'j';
  const puestos = corte ? cs.filter((c) => !une(c, esTierra)) : cs; const red = redes(puestos);
  const F = ['s1', 's2', 's3']; const J = ['j1', 'j2', 'j3'];
  const corto = F.some((f, i) => F.slice(i + 1).some((g) => red.juntos(f, g)) || ['st', 'jt', 'sc'].some((t) => red.juntos(f, t)));
  const llegan = F.every((f) => J.some((j) => red.juntos(f, j))); const orden = F.every((f, i) => red.juntos(f, J[i]));
  const lazo = red.juntos('sc', 'st');
  const directa = redes(puestos.filter((c) => ![c.a, c.b].includes('jc'))).juntos('st', 'jt');
  return { puestos, corto, llegan, orden, tierra: red.juntos('st', 'jt'), directa, lazo, energizado: !corto && llegan && lazo };
}
function dibChequeo(r, { viva = false, mandos = {} } = {}) {
  const corte = !!mandos.corte; const e = viva ? estado2(r, { corte }) : {}; let s = D.fondoTecnico(284);
  s += D.cuerpo(8, 12, 116, 262, { f: '#eef2f6', b: '#475569', g: 2.2, r: 12 }) + texto(66, 32, 'Subestación', { a: 'middle', b: true }) + D.cuerpo(268, 12, 124, 262, { f: '#fff6db', b: '#7a5200', g: 2.2, r: 12 }) + texto(330, 32, 'Jumbo', { a: 'middle', b: true });
  s += rect(18, 242, 96, 24, { f: '#263445', b: '#101a26', g: 1.6, r: 5 }) + circ(30, 254, 6, { f: viva ? (e.lazo ? '#37c871' : '#ff5a4d') : '#64748b', g: 1.4 }) + texto(42, 258, viva ? (e.lazo ? 'Tierra OK' : 'Desconecta') : 'Relé', { s: 11.5, b: true, c: '#fff' });
  s += rect(284, 242, 92, 24, { f: '#f2a900', b: '#7a5200', g: 1.8, r: 5 }) + texto(330, 258, !viva ? 'Chasis' : e.energizado ? 'Con energía' : 'Sin energía', { s: 11.5, a: 'middle', b: true });
  if (e.corto) s += D.chispa(196, 98, 2);
  if (viva && corte) s += trazo('M186 170 L206 190 M206 170 L186 190', { c: D.MAL, g: 4.4 }) + D.etiqueta(196, 160, e.energizado ? 'Nadie se entera' : 'El relé quitó la energía', { f: e.energizado ? D.MAL : D.BIEN, s: 11 });
  return { h: 284, cuerpo: s, alt: `Acoplador entre la subestación y el jumbo con ${r.length} cables, de fases, tierra y chequeo. ${viva ? `El jumbo está ${e.energizado ? 'energizado' : 'sin energía'}${corte ? ', con la tierra del cable cortada' : ''}.` : 'Sin energizar.'}` };
}
const M2 = {
  id: 'm2', titulo: 'El cable que arrastra el jumbo', sub: 'Cable minero, empalme y chequeo de tierra', pieza: 'El jumbo de perforación',
  orden: 'El jumbo trabaja con un cable tirado en el suelo, entre agua y rocas. Anoche una piedra lo cortó y hubo que empalmarlo. Déjalo listo para volver a perforar.',
  datos: [['Tensión', '1.000 V entre fases'], ['Esquema', 'IT: el neutro va a tierra a través de una resistencia'], ['Equipo', 'Jumbo móvil de 160 kVA, 92 A'], ['Cable', '80 m, con un empalme permanente']],
  etapas: [
    {
      tipo: 'montar', titulo: 'Elige el cable y sus uniones', pide: 'Toca cada recuadro y elige con qué va a trabajar el jumbo.', boton: 'Arrastrar el cable', logro: 'El cable aguanta el agua, los tirones y las rocas.',
      huecos: H2, dibujo: dibArrastre, solucion: { cab: 'shd', emp: 'vul', aco: 'min', ent: 'con' },
      pistas: ['Son 1.000 V. Compáralo con la tensión de cada cable.', 'Sobre 750 V cada fase lleva su propia pantalla.', 'Un empalme no se energiza por confianza: primero se mide.'],
      revisar(r) {
        const [cab, emp, aco, ent] = H2.map((h) => elegida(h, r));
        return [
          punto(cab.id === 'shd', 'El cable es para esta tensión y para minería', cab.id === 'goma' ? 'El H07RN-F es de 450/750 V y la red es de 1.000 V. La aislación se perfora con el primer golpe.' : 'Una roca aplasta el cable. Sin pantalla en cada fase, la falla pasa de una fase a otra y el arco revienta la cubierta.', 'Sobre 750 V los cables portátiles llevan cada fase apantallada y conductor de tierra, como el SHD o el SHD-GC, son a prueba de llama y lo dicen en el rótulo (RIC N°11, 13.5.9). En equipos móviles van certificados para minería (RIC N°11, 13.7.2).'),
          punto(emp.id !== 'cin', 'El empalme aguanta el arrastre y la humedad', 'El primer tirón abre los hilos torcidos y el agua del suelo entra por la cinta.', 'Un empalme permanente en un cable de arrastre es mecánicamente fuerte, conduce bien y queda aislado y sellado contra la humedad (RIC N°11, 13.5.16).'),
          punto(emp.id === 'vul', 'El empalme se probó antes de usarlo', 'Se ve perfecto por fuera. Nadie sabe si la tierra quedó unida o si le entró agua al sellarlo.', 'La continuidad y la aislación del empalme las prueban profesionales competentes antes de ponerlo en servicio (RIC N°11, 13.5.16).'),
          punto(aco.id === 'min', 'El acoplador aguanta el tirón', 'El jumbo retrocede, el cable se tensa y los enchufes se separan con 1.000 V.', 'Sobre 300 V el acoplador lleva una sujeción mecánica más resistente a la tracción que el cable, alivio de esfuerzos y protección contra la humedad (RIC N°11, 13.5.17).'),
          punto(ent.id === 'con', 'La entrada del cable queda sellada', 'La silicona se suelta con la vibración. El agua del frente termina en la caja de conexiones.', 'Los conectores de entrada del cable impiden el paso de agua y polvo a las cajas de empalme y de interruptores (RIC N°11, 13.7.2).'),
        ];
      },
    },
    {
      tipo: 'medir', titulo: 'Prueba el empalme', pide: 'El cable está desconectado en las dos puntas. Mide la continuidad y la aislación, y di si se puede energizar.', boton: 'Entregar el informe', logro: 'Encontraste la humedad antes de energizar. El empalme se rehace y se vuelve a medir.',
      puntos: PUNTOS2, modoN: 'Instrumento', modo: 'ohm', modos: [['ohm', 'Óhmetro'], ['meg', 'Megóhmetro 1.000 V']], leer: leer2, dibujo: dibEmpalme, solucion: { dx: 'hum', modo: 'meg' },
      ops: [{ id: 'ok', n: 'Está bueno, se puede energizar' }, { id: 'cor', n: 'La tierra quedó cortada' }, { id: 'hum', n: 'Hay humedad entre la fase 2 y la tierra' }, { id: 'fas', n: 'Dos fases quedaron en corto' }],
      pistas: ['La continuidad se mide entre las dos puntas del mismo conductor.', 'La aislación se mide con el megóhmetro, entre conductores distintos. Con 1.000 V tiene que dar 1 MΩ o más.', 'Prueba cada fase contra la tierra.'],
      revisar: (r) => [punto(r.dx === 'hum', 'El informe dice lo que tiene el empalme', { ok: 'Energizas el cable. Entre la fase 2 y la tierra hay 0,3 MΩ: a las pocas horas el empalme estalla.', cor: 'La tierra tiene continuidad entre las dos puntas. Rehaces la unión equivocada y la humedad sigue adentro.', fas: 'Entre las fases hay más de 1.000 MΩ. Buscas un corto que no existe y la humedad sigue adentro.' }[r.dx], 'Antes de ponerlo en servicio se prueban la continuidad y la aislación del empalme (RIC N°11, 13.5.16). En circuitos de más de 500 V la aislación se mide con 1.000 V CC y da 1 MΩ como mínimo (RIC N°19, tabla 19.1).')],
    },
    {
      tipo: 'cablear', titulo: 'Conecta la tierra vigilada', pide: 'El relé manda una señal por el conductor de chequeo (CH) y espera que vuelva por la tierra. Une las fases, la tierra y el chequeo.', boton: 'Energizar el jumbo', logro: 'Si la tierra del cable se corta, el relé quita la energía antes de que alguien toque el chasis.',
      bornes: B2, hilos: ['F1', 'F2', 'F3', 'PE', 'C'], mandos: [{ id: 'corte', n: 'Tierra del cable', t: 'Cortar la tierra del cable' }], dibujo: dibChequeo,
      vivos: (cs, m) => (estado2(cs, m).energizado ? corrientes(cs, { s1: 1, s2: 1, s3: 1, motor: 0 }, ['j1', 'j2', 'j3'].map((j) => [j, 'motor', 1])) : []),
      senales: (cs, m) => { const { puestos } = estado2(cs, m); return corrientes(cs.map((c) => (puestos.includes(c) ? c : { a: '', b: '' })), { sc: 24, st: 0 }, []); },
      solucion: [{ a: 's1', b: 'j1', k: 'F1' }, { a: 's2', b: 'j2', k: 'F2' }, { a: 's3', b: 'j3', k: 'F3' }, { a: 'st', b: 'jt', k: 'PE' }, { a: 'sc', b: 'jc', k: 'C' }, { a: 'jc', b: 'jt', k: 'C' }],
      pistas: ['La señal sale por CH, llega al jumbo y vuelve por la tierra. ¿Dónde se cierra ese circuito?', 'Si unes CH con la tierra en la subestación, el relé se mira a sí mismo y no vigila el cable.'],
      revisar(cs) {
        const e = estado2(cs); const c = estado2(cs, { corte: true }); const red = redes(cs);
        const mal = [...['s1', 's2', 's3'].flatMap((b, i) => malColor(cs, red, b, [`F${i + 1}`])), ...cs.filter((x) => [x.a, x.b].includes('st') && [x.a, x.b].includes('jt') && x.k !== 'PE'), ...cs.filter((x) => x.k === 'PE' && ![x.a, x.b].some((b) => ['st', 'jt'].includes(b))), ...cs.filter((x) => x.k[0] === 'F' && !red.juntos(x.a, `s${x.k[1]}`))];
        const VIG = 'En un sistema IT se vigila en forma permanente la continuidad del circuito de tierra, con un circuito a prueba de fallas. La protección desconecta en 1,5 s como máximo o activa una alarma (RIC N°11, 13.6.1). El conductor de chequeo del SHD-GC sirve para eso.';
        return [
          punto(!e.corto, 'Las fases están libres de cortos', 'Una fase quedó unida a otra o a la tierra. El interruptor de la subestación salta con un estallido.', 'La aislación se mide entre las fases, y entre cada fase y la protección (RIC N°19, 7.3.1). Así un corto aparece antes de energizar.'),
          punto(e.corto ? null : e.llegan, 'Las tres fases llegan al jumbo', 'Falta una fase. El motor de la bomba hidráulica zumba y no parte.', 'Criterio: un motor trifásico necesita sus tres fases para partir.'),
          punto(e.corto || !e.llegan ? null : e.orden, 'Las fases llegan en su orden', 'Dos fases quedaron cruzadas: la bomba hidráulica gira al revés.', 'En los circuitos trifásicos se verifica con un instrumento que se respeta el orden de las fases (RIC N°19, 7.9.1). Dos fases cambiadas invierten el giro.'),
          punto(e.directa, 'El chasis del jumbo está a tierra', e.tierra ? 'La tierra llega al chasis solo a través del chequeo. Si ese cable se suelta, el chasis queda sin tierra y el relé no lo nota.' : 'El chasis quedó sin tierra. Una falla de aislación lo deja energizado y el operador baja apoyándose en él.', 'En el esquema IT las masas se conectan a tierra (RIC N°05, 8.7.8.4), y el cable portátil lleva para eso su conductor de tierra (RIC N°11, 13.5.9).'),
          punto(e.lazo, 'El relé recibe de vuelta su señal', 'La señal del relé no vuelve. No deja energizar el jumbo.', VIG),
          punto(e.lazo ? !c.lazo : null, 'Si la tierra se corta, el relé se da cuenta', 'El circuito de chequeo se cierra sin pasar por la tierra del chasis. Cortas esa tierra y el relé sigue diciendo que todo está bien.', VIG),
          punto(!mal.length, 'Cada conductor lleva su color', 'Usaste un color que corresponde a otro conductor. En el próximo empalme alguien va a unir una fase con la tierra.', 'Fase 1 azul, fase 2 negro, fase 3 rojo y protección verde o verde/amarillo (RIC N°04, 5.32). Para el chequeo el RIC no fija color.'),
        ];
      },
    },
  ],
  aprendiste: ['Cable portátil sobre 750 V: fases apantalladas y tierra, tipo SHD o SHD-GC, a prueba de llama (RIC N°11, 13.5.9). Hasta 750 V también va certificado para minería, aislado para 1.000 V o más (RIC N°11, 13.5.7).', 'Un empalme se prueba antes de usarlo: continuidad y aislación (RIC N°11, 13.5.16).', 'Los acopladores de más de 300 V aguantan más tracción que el cable (RIC N°11, 13.5.17).', 'Criterio: el conductor de chequeo se une con la tierra en el equipo, no en la subestación. Solo así vigila todo el cable.'],
  enlaces: [['zonas/mineria', 'Faenas mineras: lo que pide el RIC N°11'], ['esquemas/medir-aislacion', 'Medir la aislación'], ['colores', 'Colores de los conductores']],
};

// ============================== 3. Neutro con impedancia ==============================
export const RED3 = { V: 1000, Vf: 1000 / Math.sqrt(3), Rtierra: 1.8 };
const FALLA_DIRECTA = 1900; // A, con el neutro unido directo a tierra y 0,3 Ω de lazo
const B3 = {
  x1: { x: 112, y: 66, n: 'X1', l: 'der', d: 'der', de: 'Fase 1 del transformador' }, x0: { x: 112, y: 112, n: 'X0', l: 'arriba', d: 'der', de: 'Neutro del transformador' },
  r1: { x: 212, y: 96, n: '', d: 'arriba', de: 'Borne de arriba de la resistencia', dd: { m1: 'der', x0: 'izq', x1: 'izq' } }, r2: { x: 212, y: 208, n: '', d: 'abajo', de: 'Borne de abajo de la resistencia', dd: { m2: 'der', bt: 'izq' } },
  m1: { x: 306, y: 112, n: '1', l: 'der', d: 'izq', de: 'Borne 1 del monitor' }, m2: { x: 306, y: 192, n: '2', l: 'der', d: 'izq', de: 'Borne 2 del monitor' },
  bt: { x: 112, y: 208, n: 'Tierra', l: 'izq', d: 'der', de: 'Barra de tierra' },
};
// Cómo queda el neutro. corte: la resistencia se abre. falla: una fase toca el chasis
export function estado3(cs, { corte = false, falla = false } = {}) {
  const red = redes(cs); const J = (a, b) => red.juntos(a, b);
  const fase = J('x1', 'bt') || J('x1', 'x0') || J('x1', 'r1') || J('x1', 'r2') || J('x1', 'm1') || J('x1', 'm2');
  const directo = J('x0', 'bt'); const anulada = J('r1', 'r2');
  const porR = !directo && !anulada && ((J('x0', 'r1') && J('bt', 'r2')) || (J('x0', 'r2') && J('bt', 'r1')));
  const monitor = !anulada && ((J('m1', 'r1') && J('m2', 'r2')) || (J('m1', 'r2') && J('m2', 'r1')));
  const apaga = corte && porR && monitor;
  return { fase, directo, porR, monitor, apaga, I: !falla || apaga || fase ? 0 : directo ? FALLA_DIRECTA : porR && !corte ? 5 : 0 };
}
function dibNeutro(r, { viva = false, mandos = {} } = {}) {
  const { corte = false, falla = false } = mandos; const e = viva ? estado3(r, { corte, falla }) : {}; let s = D.fondoTecnico(290);
  // Transformador en estrella y resistencia
  s += D.cuerpo(8, 14, 142, 122, { f: '#eef2f6', b: '#475569', g: 2.2, r: 12 }) + texto(78, 32, 'Transformador', { a: 'middle', b: true }) + trazo('M40 104 V62 M40 104 L18 122 M40 104 L62 122 M40 62 V54 H88 V66 H102', { c: '#475569', g: 3.4 }) + linea(40, 104, 102, 111, { c: '#475569', g: 2, d: '4 4' });
  s += D.cuerpo(178, 80, 68, 144, { f: '#fff', b: '#475569', g: 2, r: 10 }) + trazo(corte && viva ? 'M212 106 V118 l-11 6 l22 11 l-22 11 M206 172 l17 8 l-11 6 V198' : 'M212 106 V118 l-11 6 l22 11 l-22 11 l22 11 l-22 11 l11 6 V198', { c: corte && viva ? D.MAL : '#7a5200', g: 4 }) + texto(212, 244, 'Resistencia', { s: 12, a: 'middle', b: true }) + texto(212, 259, '115 Ω', { s: 12, a: 'middle', c: GRIS });
  s += D.cuerpo(284, 80, 104, 144, { f: '#eef2f6', b: '#475569', g: 2.2, r: 12 }) + texto(336, 98, 'Monitor', { s: 12.5, a: 'middle', b: true }) + rect(332, 128, 48, 54, { f: '#263445', b: '#101a26', g: 1.4, r: 6 }) + circ(356, 146, 8, { f: !viva ? '#64748b' : e.monitor && !corte ? '#37c871' : '#ff5a4d', g: 1.6 }) + texto(356, 173, !viva ? '' : !e.monitor ? 'Ciego' : corte ? 'Corta' : 'OK', { s: 11.5, a: 'middle', b: true, c: '#fff' });
  s += rect(58, 218, 98, 9, { f: '#cfe8d2', b: '#2e7d32', g: 1.6, r: 3 }) + trazo('M107 228 V240 M92 240 H122 M97 246 H117 M102 252 H112', { c: '#2e7d32', g: 3 });
  // El jumbo, con su chasis a tierra
  const fase = 'M112 57 V46 H276'; const chasis = 'M292 58 V68';
  s += trazo(fase, { c: '#1f5fbf', g: 3.4 }) + trazo(`${chasis} M281 68 H303 M285 72 H299 M289 76 H295`, { c: '#2e7d32', g: 2.4 }) + jumbo(272, 60, { k: 0.46, on: viva && !e.apaga && !e.fase }) + texto(388, 56, 'Jumbo', { s: 12, a: 'end', b: true });
  if (e.I) s += [fase, chasis, 'M107 252 V228'].map((d) => corre(d, '#e02410', 2.4)).join('') + D.late(D.chispa(284, 40, e.I > 100 ? 1.7 : 0.8));
  if (viva) {
    s += D.cuerpo(284, 236, 108, 46, { f: '#fdfefe', g: 1.6, r: 10 }) + texto(338, 253, 'Corriente de falla', { s: 11, a: 'middle', c: GRIS }) + texto(338, 273, e.fase ? 'Sin control' : e.apaga ? 'Fuente apagada' : `${num(e.I, 0)} A`, { s: e.fase || e.apaga ? 12.5 : 16, a: 'middle', b: true, c: e.fase || e.I > 100 ? D.MAL : TINTA });
    if (falla || e.fase) s += D.etiqueta(118, 280, e.fase ? 'La fase X1 quedó mal conectada' : e.apaga ? 'No hay tensión en el jumbo' : e.I > 100 ? 'Arco en el jumbo' : e.I ? 'Una falla de 5 A no quema el cable' : 'Hay una falla y nadie la ve', { f: e.apaga || (e.I && e.I < 100) ? D.BIEN : D.MAL, s: 11 });
    if (e.fase) s += D.chispa(160, 80, 1.8);
  }
  return { h: 290, cuerpo: s, alt: `Transformador con su neutro X0, resistencia de 115 ohms, monitor de la resistencia y barra de tierra, con ${r.length} cables. ${viva ? `${falla ? 'Una fase toca el chasis del jumbo. ' : ''}${e.apaga ? 'La fuente está apagada' : `Corriente de falla: ${num(e.I, 0)} A`}.` : ''}` };
}
export const RN3 = { 23: 25, 58: 10, 115: 5 }; // ohms de la resistencia y amperes que deja pasar con 577 V
export const chasis3 = (rn) => RN3[rn] * RED3.Rtierra;
function dibFalla(r, { viva = false, hecho = false } = {}) {
  const I = RN3[r.rn]; const V = chasis3(r.rn);
  let s = `<rect width="400" height="262" fill="#eef4f8"/>` + D.grafico({ traza: viva ? 3 : 0, x: 44, y: 28, w: 204, h: 116, x0: 0, x1: 3, y0: 0, y1: 30, ejeY: 'Corriente de falla, en ampere', ejeX: 'Segundos', marcasY: [[0, '0'], [10, '10'], [20, '20'], [30, '30']], marcasX: [[0, '0'], [1, '1'], [2, '2'], [3, '3']], series: [{ pts: [[0, 0], [0.02, I], [r.t, I], [r.t, 0], [3, 0]], c: viva && !hecho ? '#ffb703' : '#59d38c', g: 3.4 }, ...(viva ? [{ pts: [[1.5, 0], [1.5, 30]], c: '#ff6b5e', g: 2, d: '5 4' }] : [])] });
  if (viva) s += texto(150, 42, '1,5 s', { s: 11.5, b: true, c: '#ff8a7f' });
  s += rect(0, 236, 400, 26, { f: TIERRA, b: '#a5835a', g: 0, r: 0 }) + jumbo(258, 236, { k: 0.72, on: true }) + (viva ? D.luego(r.t, circ(299.8, 181.3, 5, { f: '#94a3b8', b: '#475569', g: 1.4 }) + D.etiqueta(334, 164, `Cortó a los ${num(r.t)} s`, { f: r.t <= 1.5 ? D.BIEN : D.MAL, s: 11 })) : '') + minero(238, 236, { k: 1 }) + trazo('M236 208 L262 210', { c: '#e8b58a', g: 4 });
  s += D.cuerpo(262, 28, 128, 84, { f: '#fdfefe', g: 1.8, r: 10 }) + texto(272, 48, 'Tensión del chasis', { s: 12, b: true }) + D.pantalla(272, 56, 108, 34, num(V, 0), { u: 'V', c: viva && V > 24 ? '#ffb4a8' : '#9ff2b8' }) + texto(326, 106, 'durante la falla', { s: 11.5, a: 'middle', c: GRIS });
  s += texto(44, 196, `Diferencial: ${r.dif === '3000' ? '3 A' : `${r.dif} mA`}`, { s: 13, b: true }) + texto(44, 216, `Corta en ${num(r.t)} s`, { s: 13, b: true });
  if (viva && V > 24) s += D.hasta(Math.max(1.2, r.t), D.late(D.resplandor(238, 212, 27, { c: '#ff5a36', o: 0.9 }) + D.chispa(262, 206, 1.1)));
  return { h: 262, cuerpo: s, alt: `Falla a tierra en el jumbo. La resistencia deja pasar ${I} A, el chasis queda a ${num(V, 0)} V y la protección corta en ${num(r.t)} s.` };
}
const M3 = {
  id: 'm3', titulo: 'Una falla que no hace daño', sub: 'Neutro con resistencia y protección', pieza: 'La resistencia del neutro',
  orden: 'La red del jumbo es un esquema IT: el neutro no va directo a tierra. Conecta la resistencia que limita la falla y ajusta la protección.',
  datos: [['Tensión', '1.000 V entre fases, 577 V a tierra'], ['Resistencia del neutro', '115 Ω, deja pasar 5 A'], ['Tierra hasta el chasis', `${num(RED3.Rtierra)} Ω`], ['Frente de trabajo', 'Mojado']],
  etapas: [
    {
      tipo: 'cablear', titulo: 'Conecta el neutro', pide: 'Une el neutro con la tierra a través de la resistencia, y conecta el monitor que la vigila.', boton: 'Energizar la red', logro: 'Una fase a tierra ya no pasa de 5 A, y si la resistencia se corta la fuente se apaga.',
      bornes: B3, hilos: ['N', 'PE', 'C'], mandos: [{ id: 'falla', n: 'Falla a tierra', t: 'Hacer una falla en el jumbo' }, { id: 'corte', n: 'Resistencia', t: 'Cortar la resistencia' }], mandos0: { falla: true }, dibujo: dibNeutro, vivos: (cs, m) => (estado3(cs, m).I ? corrientes(cs, { bt: 577, x0: 0 }, [['r1', 'r2', 115]]) : []),
      solucion: [{ a: 'x0', b: 'r1', k: 'N' }, { a: 'r2', b: 'bt', k: 'N' }, { a: 'm1', b: 'r1', k: 'C' }, { a: 'm2', b: 'r2', k: 'C' }],
      pistas: ['La corriente de falla vuelve al transformador por el neutro. La resistencia tiene que quedar en ese camino.', 'El monitor va en paralelo con la resistencia, uno en cada extremo.'],
      revisar(cs) {
        const e = estado3(cs); const red = redes(cs); const delMonitor = (x) => [x.a, x.b].some((b) => ['m1', 'm2'].includes(b));
        const mal = [...cs.filter((c) => [c.a, c.b].includes('x0') && c.k !== 'N'), ...cs.filter((c) => [c.a, c.b].includes('bt') && c.k === 'C'), ...cs.filter((x) => delMonitor(x) && x.k === 'PE' && !red.juntos(x.a, 'bt'))];
        return [
          punto(!e.fase, 'Las fases quedaron separadas del neutro y de la tierra', 'Conectaste X1, que es una fase. Al energizar hay un cortocircuito en el transformador.', 'En el esquema IT ningún conductor activo se conecta directamente a tierra (RIC N°05, 8.7.8.3).'),
          punto(!e.directo, 'El neutro quedó sin unión directa a tierra', `Una fase toca el chasis y pasan ${num(FALLA_DIRECTA, 0)} A. El arco revienta el cable y el chasis queda con tensión hasta que corta la protección.`, 'Cuando se usa un sistema IT, la alimentación va a tierra a través de una impedancia limitadora (RIC N°11, 13.6.1).'),
          punto(e.directo ? null : e.porR, 'La resistencia quedó entre el neutro y la tierra', 'El neutro quedó en el aire. La primera falla no se nota, y la segunda, en otra fase, es un cortocircuito a través de la roca.', 'La impedancia limitadora se conecta al neutro, tan cerca de la fuente como sea posible (RIC N°11, 13.6.2). Si el cable entre el neutro y la puesta a tierra pasa de 2 m, se protege contra daños (RIC N°11, 13.7.4.4).'),
          punto(e.monitor, 'El monitor vigila la resistencia', 'La resistencia se quema y nadie se entera. La red sigue funcionando sin protección contra fallas a tierra.', 'La impedancia se monitorea de manera que la fuente se desenergice si se abre (RIC N°11, 13.6.2).'),
          ...(e.porR ? [punto(estado3(cs.filter((x) => !delMonitor(x))).porR, 'Los cables del monitor quedan fuera del camino de la falla', 'Funciona, pero la falla pasa por un cable delgado del monitor. Si se suelta, el neutro queda en el aire.', 'Criterio: el neutro, la resistencia y la tierra van unidos entre ellos. El monitor solo mira la resistencia desde sus extremos.', { aviso: true })] : []),
          punto(!mal.length, 'Cada conductor lleva su color', 'El neutro o la tierra quedaron con el color de otro conductor.', 'El neutro y la tierra de servicio van en blanco, y la protección en verde o verde/amarillo (RIC N°04, 5.32). Para el monitor el RIC no fija color.'),
        ];
      },
    },
    {
      tipo: 'ajustar', titulo: 'Ajusta la protección', pide: 'Mira la falla en el gráfico: cuántos amperes pasan, por cuánto tiempo y con qué tensión queda el chasis.', boton: 'Probar con una falla', logro: 'El chasis queda en una tensión segura y la falla se corta a tiempo.',
      controles: [{ id: 'rn', n: 'Resistencia del neutro', t: 'lista', ops: [['23', '23 Ω (25 A)'], ['58', '58 Ω (10 A)'], ['115', '115 Ω (5 A)']] }, { id: 'dif', n: 'Sensibilidad', t: 'lista', ops: [['30', '30 mA'], ['300', '300 mA'], ['3000', '3 A']] }, { id: 't', n: 'Tiempo de corte', t: 'rango', min: 0.1, max: 3, paso: 0.1, u: 's' }],
      inicial: { rn: '23', dif: '3000', t: 2.5 }, dibujo: dibFalla, solucion: { rn: '115', dif: '30', t: 0.5 },
      pistas: ['El chasis queda a la corriente de falla por los 1,8 Ω de la tierra. En un lugar mojado no puede pasar de 24 V.', 'La sección minera fija el tiempo máximo: 1,5 segundos.', 'La sensibilidad del esquema IT está en el RIC N°05.'],
      revisar(r) {
        const V = chasis3(r.rn);
        return [
          punto(V <= 24, 'El chasis queda en 24 V o menos durante la falla', `El chasis queda a ${num(V, 0)} V y el operador está parado en el agua con la mano apoyada.`, 'En el esquema IT la resistencia de tierra por la corriente de falla no pasa de la tensión de contacto límite (RIC N°05, 8.7.8.5), que en lugares húmedos o mojados es de 24 V ca (RIC N°05, 5.8).'),
          punto(r.t <= 1.5, 'La falla se corta en 1,5 s o menos', `La falla sigue ${num(r.t)} s. El arco alcanza a perforar la cubierta del cable.`, 'La protección desconecta en 1,5 segundos como máximo, o activa una alarma (RIC N°11, 13.6.1).'),
          punto(r.dif === '30', 'El diferencial tiene la sensibilidad exigida', `Una fuga de ${r.dif === '300' ? '200 mA' : '2 A'} calienta el empalme durante días y la protección no la ve.`, 'En el esquema IT los protectores diferenciales son de 30 mA como máximo (RIC N°05, 8.7.8.6 b). La sección de faenas mineras no fija otro valor.'),
          punto(r.t >= 0.3, 'El retardo aguanta los golpes de la partida', 'Cumple, pero con tan poco tiempo también corta con la corriente que se va a tierra un instante cuando parte el jumbo.', 'Criterio: un retardo corto evita cortes sin falla. El RIC fija solo el máximo.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['En un esquema IT de una mina el neutro va a tierra por una impedancia, y la falla se corta en 1,5 s como máximo o da alarma (RIC N°11, 13.6.1).', 'Si la impedancia se abre, la fuente se apaga (RIC N°11, 13.6.2).', 'La impedancia se dimensiona para funcionamiento continuo, salvo que haya un disparo por falla a tierra (RIC N°11, 13.6.2).', 'Otro esquema también se permite, con un monitor de corriente residual y sus alarmas (RIC N°11, 13.6.1).'],
  enlaces: [['zonas/mineria', 'Faenas mineras: lo que pide el RIC N°11'], ['tierra', 'Puesta a tierra']],
};

// ============================== 4. Correa transportadora ==============================
const H4 = [
  { id: 'cor', n: 'Cordón de seguridad', caja: [108, 34, 176, 62], ops: [{ id: 'bot', n: 'Sin cordón', d: 'Un botón en cada punta' }, { id: 'uno', n: 'Por el pasillo norte', d: 'El que más se usa' }, { id: 'dos', n: 'Por los dos pasillos', d: 'A lo largo de todo lo accesible' }] },
  { id: 'rep', n: 'Interruptor del cordón', caja: [6, 186, 92, 96], ops: [{ id: 'aut', n: 'Vuelve solo', d: 'Al soltar el cordón queda listo' }, { id: 'man', n: 'Se repone a mano', d: 'Hay que ir hasta el interruptor' }] },
  { id: 'par', n: 'Paradas de emergencia', caja: [104, 186, 92, 96], ops: [{ id: '40', n: 'Cada 40 m', d: '4 paradas', m: 40 }, { id: '20', n: 'Cada 20 m', d: '7 paradas', m: 20 }] },
  { id: 'det', n: 'Detectores de la banda', caja: [202, 186, 92, 96], ops: [{ id: 'no', n: 'Ninguno', d: 'El operador mira la pantalla' }, { id: 'des', n: 'Solo de desvío', d: 'La banda se corre hacia un lado' }, { id: 'amb', n: 'De desvío y de atollo', d: 'También ve si se obstruye' }] },
  { id: 'gua', n: 'Guarda del acoplamiento', caja: [300, 186, 94, 96], ops: [{ id: 'no', n: 'Sin guarda', d: 'Se ve girar el acoplamiento' }, { id: 'mar', n: 'Con mariposas', d: 'Se saca con la mano' }, { id: 'per', n: 'Con pernos', d: 'Se saca con llave' }] },
];
function dibCorrea(r, { viva = false, hecho = false } = {}) {
  const [cor, rep, par, det, gua] = H4.map((h) => elegida(h, r)); const tono = (ok) => (viva ? { c: ok ? D.BIEN : D.MAL, b: true } : {});
  let s = `<rect width="400" height="288" fill="#d6e8f2"/><path d="M0 0 H92 V20 L104 44 L96 78 L108 112 L98 140 L104 178 H0 Z" fill="${ROCA}"/><path d="M0 34 H84 L92 60 L88 100 L96 150 V178 H0 Z" fill="#3b332b"/><rect y="166" width="400" height="122" fill="${TIERRA}"/>`;
  // La correa vista de lado: retorno a la izquierda, motor y descarga a la derecha
  const y = 128; s += [30, 84, 138, 192, 246, 300].map((x) => trazo(`M${x} ${y + 6} L${x - 8} 166 M${x} ${y + 6} L${x + 8} 166`, { c: '#64748b', g: 3 })).join('') + rect(10, y - 7, 330, 15, { f: '#1f2933', b: '#0b1520', g: 1.4, r: 7.5 }) + (viva ? corre(`M18 ${y - 7} H332`, '#ffd23f', 2.4, '9 7') : '') + [18, 332].map((x) => circ(x, y, 10, { f: '#94a3b8', b: '#334155', g: 2 })).join('') + (viva ? corre(`M22 ${y - 12} H326`, '#a8703a', 11, '3 13') : '') + (viva ? [] : [[60, 6], [112, 8], [166, 6], [222, 8], [274, 7]]).map(([x, h]) => trazo(`M${x - 13} ${y - 8} Q${x} ${y - 8 - h * 2} ${x + 13} ${y - 8} Z`, { f: '#a8703a', c: '#6b4422', g: 1.6 })).join('');
  s += rect(342, 106, 40, 26, { f: '#2f7fb8', b: '#163b58', g: 2, r: 4 }) + texto(362, 100, 'Motor', { s: 11.5, a: 'middle', b: true }) + `<path d="M330 166 q26 -26 58 0 Z" fill="#a8703a" stroke="#6b4422" stroke-width="1.6"/>` + texto(44, 62, 'En el túnel', { s: 11.5, a: 'middle', c: '#fff' }) + texto(219, 160, '120 m', { s: 12.5, a: 'middle', b: true });
  // Lo que pasa si algo falta: nadie alcanza el cordón, o la banda se quema dentro del túnel
  const atrapado = viva && cor && cor.id !== 'dos'; const quema = viva && det && det.id !== 'amb';
  s += (atrapado ? D.late(D.resplandor(268, 80, 26, { c: '#ff5a36', o: 0.9 })) : '') + minero(268, 96, { k: 0.72 }) + (atrapado ? D.etiqueta(318, 42, cor.id === 'bot' ? 'El botón queda lejos' : 'No alcanza el cordón', { f: D.MAL, s: 11 }) : '');
  if (quema) s += D.late([[34, 1], [50, 0.8], [66, 1.05]].map(([x, k]) => D.en(x, 120, k, `<path d="M0 0 C-11 -4 -10 -16 -3 -24 C-2 -17 3 -18 3 -27 C12 -18 12 -4 0 0 Z" fill="#ff7a1a" stroke="#c2410c" stroke-width="1.4"/><path d="M0 -1 C-5 -4 -4 -10 0 -14 C5 -9 5 -4 0 -1 Z" fill="#ffd23f"/>`)).join('')) + D.etiqueta(50, 82, 'Se quema', { f: D.MAL, s: 11 });
  if (cor) s += cor.id === 'bot' ? [34, 312].map((x) => circ(x, 106, 7, { f: D.MAL, b: '#7d1f14', g: 1.8 })).join('') : linea(24, 104, 326, 104, { c: '#d6453d', g: 2.6 }) + [24, 124, 224, 326].map((x) => circ(x, 104, 3.4, { f: '#ffd23f', g: 1.2 })).join('') + (cor.id === 'dos' ? linea(24, 142, 326, 142, { c: '#d6453d', g: 2.6 }) + [24, 124, 224, 326].map((x) => circ(x, 142, 3.4, { f: '#ffd23f', g: 1.2 })).join('') : '');
  s += cor ? D.etiqueta(182, 70, cor.n, { f: '#475569', s: 11.5 }) : texto(182, 70, 'Cordón de seguridad', { s: 12.5, a: 'middle', b: true });
  s += H4.slice(1).map((h, i) => panel(h.caja[0], h.caja[1], h.caja[2], h.caja[3], ['Interruptor', 'Paradas', 'Detectores', 'Guarda'][i])).join('');
  if (rep) s += rect(34, 212, 36, 40, { f: '#f2b705', b: '#8a6500', g: 2, r: 5 }) + linea(52, 232, rep.id === 'man' ? 66 : 52, rep.id === 'man' ? 220 : 218, { g: 4 }) + circ(52, 232, 4, { f: TINTA }) + texto(52, 271, rep.id === 'man' ? 'A mano' : 'Vuelve solo', { s: 11.5, a: 'middle', ...tono(rep.id === 'man') });
  if (par) s += linea(114, 238, 186, 238, { c: '#1f2933', g: 5 }) + Array.from({ length: 120 / par.m + 1 }, (_, i) => circ(114 + (72 * i * par.m) / 120, 226, 4.6, { f: D.MAL, b: '#7d1f14', g: 1.2 })).join('') + texto(150, 271, par.n, { s: 11.5, a: 'middle', ...tono(par.m <= 20) });
  if (det) s += (det.id === 'no' ? texto(248, 236, 'Sin detectores', { s: 11.5, a: 'middle', c: GRIS, ...tono(false) }) : rect(212, 224, 72, 14, { f: '#1f2933', b: '#0b1520', g: 1, r: 3 }) + [218, 278].map((x) => linea(x, 214, x, 246, { c: '#e07a1f', g: 4 })).join('') + (det.id === 'amb' ? circ(248, 212, 6, { f: '#8e3fb5', b: '#4c1d68', g: 1.6 }) : '') + texto(248, 271, det.id === 'amb' ? 'Desvío y atollo' : 'Desvío', { s: 11.5, a: 'middle', ...tono(det.id === 'amb') }));
  if (gua) s += rect(308, 216, 30, 30, { f: '#2f7fb8', b: '#163b58', g: 1.8, r: 3 }) + circ(376, 231, 14, { f: '#94a3b8', b: '#334155', g: 2 }) + D.gira(376, 231, viva ? 0.9 : 0, linea(-9, 0, 9, 0, { c: '#334155', g: 2.4 }) + linea(0, -9, 0, 9, { c: '#334155', g: 2.4 })) + linea(338, 231, 362, 231, { c: '#475569', g: 7 }) + (gua.id === 'no' ? '' : rect(338, 214, 26, 34, { f: '#ffd23f', b: '#8a6500', g: 2, r: 3 }) + [[343, 219], [359, 219], [343, 243], [359, 243]].map(([x, q]) => (gua.id === 'per' ? circ(x, q, 2.8, { f: '#334155', g: 0.8 }) : trazo(`M${x - 4} ${q} h8`, { c: '#334155', g: 3.4 }))).join('')) + texto(347, 271, gua.n, { s: 11.5, a: 'middle', ...tono(gua.id === 'per') });
  return { h: 288, cuerpo: s, alt: `Correa transportadora de 120 m, que parte dentro del túnel, con pasillo por los dos lados. Cordón: ${cor ? cor.n.toLowerCase() : 'sin elegir'}. Interruptor: ${rep ? rep.n.toLowerCase() : 'sin elegir'}. Paradas: ${par ? par.n.toLowerCase() : 'sin elegir'}. Detectores: ${det ? det.n.toLowerCase() : 'sin elegir'}. Guarda: ${gua ? gua.n.toLowerCase() : 'sin elegir'}.` };
}
const B4 = {
  L: { x: 34, y: 62, n: 'L', d: 'abajo', de: 'Salida del control, L' }, S: { x: 34, y: 232, n: 'S', l: 'abajo', d: 'arriba', de: 'Entrada de seguridad del partidor, S' },
  h1: { x: 118, y: 104, n: '11', d: 'arriba', de: 'Contacto 11 del cordón' }, h2: { x: 118, y: 194, n: '12', l: 'abajo', d: 'abajo', de: 'Contacto 12 del cordón' }, h3: { x: 172, y: 104, n: '13', d: 'arriba', de: 'Contacto 13 del cordón' }, h4: { x: 172, y: 194, n: '14', l: 'abajo', d: 'abajo', de: 'Contacto 14 del cordón' },
  z1: { x: 238, y: 104, n: '11', d: 'arriba', de: 'Contacto 11 del desvío' }, z2: { x: 238, y: 194, n: '12', l: 'abajo', d: 'abajo', de: 'Contacto 12 del desvío' }, z3: { x: 292, y: 104, n: '13', d: 'arriba', de: 'Contacto 13 del desvío' }, z4: { x: 292, y: 194, n: '14', l: 'abajo', d: 'abajo', de: 'Contacto 14 del desvío' },
};
// ¿Llega la señal de seguridad al partidor? cordon y desvio: el aparato está accionado
export const cadena4 = (cs, { cordon = false, desvio = false } = {}) => redes(cs, [cordon ? ['h3', 'h4'] : ['h1', 'h2'], desvio ? ['z3', 'z4'] : ['z1', 'z2']]).juntos('L', 'S');
// Cada toque en los mandos. La correa se detiene si se corta la cadena y no vuelve a partir sola: espera la orden de marcha.
export function mueve4(m, v, cs) {
  const e = { ...m, anda: !!m.anda }; if (v !== 'marcha') e[v] = !e[v];
  const listo = cadena4(cs, e); e.anda = listo && (e.anda || v === 'marcha');
  return e;
}
function dibCadena(r, { viva = false, mandos = {} } = {}) {
  const { cordon = false, desvio = false } = mandos; const pasa = viva && cadena4(r, mandos); const anda = pasa && !!mandos.anda; let s = D.fondoTecnico(296);
  s += D.cuerpo(8, 26, 54, 246, { f: '#eef2f6', b: '#475569', g: 2.2, r: 12 }) + texto(35, 142, 'Tablero', { s: 12, a: 'middle', b: true }) + circ(35, 164, 8, { f: !viva ? '#94a3b8' : pasa ? '#37c871' : '#ff5a4d', g: 1.6 });
  const caja = (x, t, tag, act) => {
    const c = (a, on, cerrado) => linea(a, 114, a, 130, { g: 3 }) + linea(a, 168, a, 184, { g: 3 }) + linea(a, 168, cerrado ? a : a + 15, cerrado ? 130 : 136, { c: on ? '#d9480f' : TINTA, g: 3.6 });
    return D.cuerpo(x - 46, 50, 116, 178, { f: act ? '#fff1d6' : '#fdfefe', b: act ? '#d9480f' : '#475569', g: 2.2, r: 12 }) + texto(x + 12, 42, tag, { a: 'middle', b: true, s: 13 }) + texto(x + 12, 68, t, { s: 11.5, a: 'middle', c: GRIS }) + c(x - 15, act, !act) + c(x + 39, act, act) + linea(x - 9, 149, x + 33, 149, { c: '#94a3b8', g: 1.6, d: '4 4' });
  };
  s += caja(133, 'Cordón', 'HS-401', cordon) + caja(253, 'Desvío de banda', 'ZS-402', desvio);
  // Correa en marcha o detenida
  s += D.cuerpo(332, 50, 60, 178, { f: '#fdfefe', b: '#475569', g: 1.8, r: 12 }) + texto(362, 72, 'Correa', { s: 12, a: 'middle', b: true }) + rect(342, 128, 40, 12, { f: '#1f2933', b: '#0b1520', g: 1, r: 6 }) + (anda ? corre('M346 128 H378', '#ffd23f', 3, '4 4') : '') + [347, 377].map((x) => circ(x, 134, 7, { f: '#94a3b8', b: '#334155', g: 1.6 })).join('') + texto(362, 172, !viva ? '' : anda ? 'Anda' : 'Parada', { s: 13, a: 'middle', b: true, c: anda ? D.BIEN : D.MAL }) + (viva && pasa && !anda ? texto(362, 190, ['espera la', 'marcha'], { s: 10.5, a: 'middle', c: GRIS }) : '');
  if (viva && anda && (cordon || desvio)) s += D.etiqueta(212, 286, cordon ? 'Tiraron el cordón y la correa sigue' : 'La banda se desvió y la correa sigue', { f: D.MAL, s: 11.5 });
  else if (viva && (cordon || desvio)) s += D.etiqueta(212, 286, 'La correa se detuvo', { f: D.BIEN, s: 11.5 });
  return { h: 296, cuerpo: s, alt: `Cadena de seguridad de la correa: tablero, interruptor del cordón HS-401 y detector de desvío ZS-402, con ${r.length} cables. ${viva ? `Cordón ${cordon ? 'tirado' : 'en reposo'}, banda ${desvio ? 'desviada' : 'centrada'}. La correa ${anda ? 'anda' : 'está parada'}.` : 'Sin probar.'}` };
}
const M4 = {
  id: 'm4', titulo: 'La correa que se detiene', sub: 'Cordón, detectores y cadena de seguridad', pieza: 'La correa transportadora',
  orden: 'La correa saca el mineral del túnel hasta el patio. Nadie la mira todo el tiempo, así que tiene que poder detenerse desde cualquier parte.',
  datos: [['Correa', 'CV-401, de 120 m'], ['Recorrido', 'Parte dentro del túnel y descarga en el patio'], ['Pasillos', 'Uno a cada lado, los dos accesibles']],
  etapas: [
    {
      tipo: 'montar', titulo: 'Protege la correa', pide: 'Toca cada recuadro y elige cómo se detiene la correa y cómo se cubre lo que gira.', boton: 'Hacer andar la correa', logro: 'La correa anda, y se detiene desde cualquier punto de los dos pasillos.',
      huecos: H4, dibujo: dibCorrea, solucion: { cor: 'dos', rep: 'man', par: '20', det: 'amb', gua: 'per' },
      pistas: ['El cordón cubre toda sección a la que pueda llegar una persona. Aquí hay dos pasillos.', 'Si el cordón se repone solo, nadie va a mirar por qué lo tiraron.', 'La correa pasa por mina subterránea: eso agrega una exigencia.'],
      revisar(r) {
        const [cor, rep, par, det, gua] = H4.map((h) => elegida(h, r));
        const DET = 'En mina subterránea, o con más de 15 m dentro de un edificio u otra estructura cerrada, la correa lleva un detector que para el motor si la banda se obstruye o se desvía (RIC N°11, 13.5.15).';
        return [
          punto(cor.id === 'dos', 'El cordón está al alcance en todo lo accesible', cor.id === 'bot' ? 'Un rodillo le toma la manga a una persona en el medio de la correa. El botón más cercano está a 60 m.' : 'La persona atrapada está en el pasillo sur. El cordón pasa por el otro lado.', 'Toda sección accesible lleva un cordón de seguridad a lo largo, que pare la banda en una emergencia (RIC N°11, 13.5.15).'),
          punto(rep.id === 'man', 'Después de una parada alguien va a mirar', 'Sueltan el cordón y la correa queda lista para partir, con una persona todavía adentro.', 'El interruptor que opera el cordón es de reposición manual (RIC N°11, 13.5.15).'),
          punto(par.m <= 20, 'Hay una parada de emergencia cada 20 m o menos', 'Con 40 m entre paradas hay que correr hasta 20 m para detener la correa.', 'En las bandas transportadoras las paradas de emergencia van cada 20 metros como máximo (RIC N°07, 5.4.9).'),
          punto(det.id === 'amb', 'El motor para si la banda se desvía o se obstruye', det.id === 'no' ? 'La banda se corre y roza la estructura toda la noche. El calor la enciende dentro del túnel.' : 'Una roca atolla la descarga. La banda queda quieta, el tambor sigue girando y se calienta hasta quemarla.', DET),
          punto(gua.id === 'per', 'El acoplamiento queda cubierto y solo se destapa con herramienta', gua.id === 'no' ? 'El acoplamiento gira a la vista. Un cordón de zapato basta para un accidente.' : 'Alguien sacó la guarda con la mano para limpiar y no la volvió a poner.', 'Los acoplamientos llevan una barrera que evita el contacto y que se monta y desmonta con una herramienta (RIC N°07, 5.4.10).'),
        ];
      },
    },
    {
      tipo: 'cablear', titulo: 'Arma la cadena de seguridad', pide: 'Lleva la señal desde L hasta S pasando por los dos aparatos. Cada uno trae un contacto cerrado (11-12) y uno abierto (13-14).', boton: 'Dar marcha', logro: 'La correa se detiene con el cordón o con un desvío, y no vuelve a partir sola.',
      bornes: B4, hilos: ['C'], mandos: [{ id: 'cordon', n: 'Cordón', t: 'Tirar o reponer el cordón' }, { id: 'desvio', n: 'Banda', t: 'Desviar o centrar la banda' }, { id: 'marcha', n: 'Marcha', t: 'Dar marcha' }], mandos0: { anda: true }, mueve: mueve4, dibujo: dibCadena,
      vivos: (cs, { cordon, desvio }) => corrientes(cs, { L: 24, cero: 0 }, [['S', 'cero', 500]], [cordon ? ['h3', 'h4'] : ['h1', 'h2'], desvio ? ['z3', 'z4'] : ['z1', 'z2']]), solucion: [{ a: 'L', b: 'h1', k: 'C' }, { a: 'h2', b: 'z1', k: 'C' }, { a: 'z2', b: 'S', k: 'C' }],
      pistas: ['La señal tiene que estar presente cuando todo va bien. Así, un cable cortado también detiene la correa.', 'Uno detrás del otro: si cualquiera se abre, la señal se corta.'],
      revisar(cs) {
        const [ok, cor, des] = [{}, { cordon: true }, { desvio: true }].map((x) => cadena4(cs, x)); const sobran = cs.some((_, i) => cadena4(cs.filter((__, j) => j !== i)));
        return [
          punto(ok, 'La correa parte cuando todo está normal', cor || des ? 'La correa no parte, y arranca justo cuando alguien tira el cordón o se desvía la banda. Usaste los contactos al revés.' : 'La señal no llega a S. La correa no parte.', 'Criterio: la cadena usa los contactos cerrados en reposo, uno detrás del otro. El RIC no dibuja este circuito.'),
          punto(cor ? false : ok || null, 'Tirar el cordón detiene la correa', 'Tiran el cordón y la correa no se detiene: la señal llega igual a S por otro camino.', 'El cordón de seguridad para la banda en caso de emergencia (RIC N°11, 13.5.15). Los mandos y los enclavamientos se comprueban con un ensayo funcional (RIC N°19, 7.11.1).'),
          punto(des ? false : ok || null, 'Un desvío de la banda detiene la correa', 'La banda se sale de los rodillos y la correa sigue andando: la señal llega igual a S.', 'El dispositivo de detección para el motor si la banda se desvía (RIC N°11, 13.5.15).'),
          punto(!ok || cor || des ? null : !sobran, 'Un cable cortado también detiene la correa', 'Funciona, pero hay un cable de más. Si uno se corta, la cadena sigue cerrada y nadie se entera.', 'Criterio: falla segura. La cadena tiene un solo camino y perder la señal detiene el motor.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['Cordón de seguridad en toda sección accesible, con interruptor de reposición manual (RIC N°11, 13.5.15).', 'Bajo tierra, la correa lleva detector de desvío y de obstrucción (RIC N°11, 13.5.15).', 'Paradas de emergencia cada 20 m como máximo (RIC N°07, 5.4.9).', 'Criterio: los aparatos de seguridad van en serie y con contactos cerrados en reposo. Un cable cortado se nota de inmediato.'],
  enlaces: [['comandos/marcha-seco', 'Circuitos de mando: marcha y paro'], ['zonas/mineria', 'Faenas mineras: lo que pide el RIC N°11']],
};

// ============================== 5. Motor de la correa ==============================
export const MOTOR5 = { kW: 30, V: 380, fp: 0.87, eta: 0.92, FS: 1 };
export const In5 = Math.round(corrienteMotor({ PkW: MOTOR5.kW, V: MOTOR5.V, fp: MOTOR5.fp, eta: MOTOR5.eta, sistema: 'tri' }));
export const maxTermico5 = Math.floor(protectorSobrecarga({ In: In5, fs115: MOTOR5.FS >= 1.15 }).Imax);
function dibMotor(r, { viva = false, hecho = false } = {}) {
  const A = r.rt; const corta = viva && A < In5; const quema = viva && A > maxTermico5; const anda = viva && !corta; const ang = (x) => Math.PI * (1 - (x - 40) / 40); const P = (x, R) => [106 + R * Math.cos(ang(x)), 128 - R * Math.sin(ang(x))];
  const arco = (a, b, c, g) => { const [p, q] = [P(a, 78), P(b, 78)]; return trazo(`M${p[0].toFixed(1)} ${p[1].toFixed(1)} A78 78 0 0 1 ${q[0].toFixed(1)} ${q[1].toFixed(1)}`, { c, g }).replace('stroke-linecap="round"', 'stroke-linecap="butt"'); };
  let s = D.fondoTecnico(266) + D.cuerpo(10, 12, 192, 150, { f: '#fdfefe', b: '#475569', g: 2, r: 14 }) + arco(40, 80, '#cbd5e1', 15);
  if (viva) s += arco(40, In5, '#d9a400', 15) + arco(In5, maxTermico5 + 0.5, D.BIEN, 15) + arco(maxTermico5 + 0.5, 80, D.MAL, 15);
  s += [40, 50, 60, 70, 80].map((x) => { const [a, b] = P(x, 56); return texto(a, b + 4, String(x), { s: 11, a: 'middle', c: GRIS }); }).join('');
  const [px, py] = P(A, 66); s += linea(106, 128, px, py, { g: 4 }) + circ(106, 128, 8, { f: TINTA }) + texto(106, 153, `Térmico en ${num(A, 0)} A`, { s: 13, a: 'middle', b: true });
  // Placa del motor
  s += D.cuerpo(214, 12, 176, 100, { f: '#dbe4ee', b: '#475569', g: 2, r: 8 }) + [[222, 20], [382, 20], [222, 104], [382, 104]].map(([x, y]) => circ(x, y, 2.6, { f: '#94a3b8', g: 1 })).join('') + texto(302, 32, 'Placa del motor', { a: 'middle', b: true }) + texto(228, 52, [`${MOTOR5.kW} kW (40 HP), ${MOTOR5.V} V`, `${In5} A, cos φ ${num(MOTOR5.fp, 2)}`, 'Factor de servicio 1,00'], { s: 12.5 });
  // Lo que hace cada protección
  const chip = (x, y, ok, t) => D.cuerpo(x, y, 84, 40, { f: !viva ? '#fdfefe' : ok ? '#e3f5e8' : '#f8dcd8', b: !viva ? '#475569' : ok ? D.BIEN : D.MAL, g: 1.8, r: 9 }) + texto(x + 42, y + 17, t[0], { s: 11, a: 'middle', b: true }) + texto(x + 42, y + 32, t[1], { s: 11, a: 'middle' });
  s += chip(214, 120, r.asi === '1', ['Asimetría', r.asi === '1' ? 'Con relé' : 'Sin relé']) + chip(306, 120, r.dif === '30', ['Diferencial', r.dif === '0' ? 'No hay' : `${r.dif} mA`]);
  // Motor y tambor
  s += rect(0, 234, 400, 32, { f: TIERRA, b: '#a5835a', g: 0, r: 0 }) + rect(40, 184, 88, 50, { f: '#2f7fb8', b: '#163b58', g: 2.2, r: 8 }) + [0, 1, 2, 3, 4].map((i) => linea(54 + i * 14, 191, 54 + i * 14, 227, { c: '#9cc9e6', g: 2.4 })).join('') + rect(128, 203, 40, 12, { f: '#94a3b8', b: '#334155', g: 1.6, r: 2 }) + circ(196, 209, 25, { f: '#cbd5e1', b: '#334155', g: 2.4 }) + D.gira(196, 209, anda ? 1.6 : 0, [0, 60, 120].map((g) => `<path d="M-19 0 H19" stroke="#64748b" stroke-width="3" stroke-linecap="round" transform="rotate(${g})"/>`).join('')) + trazo('M196 184 H400 M196 234 H400', { c: '#1f2933', g: 6 }) + (anda ? corre('M200 184 H396', '#ffd23f', 2.6, '9 7') + corre('M396 234 H200', '#ffd23f', 2.6, '9 7') : '');
  s += D.etiqueta(306, 213, r.arr === 'solo' ? 'Vuelve la luz: parte sola' : 'Vuelve la luz: espera', { f: viva ? (r.arr === 'solo' ? D.MAL : D.BIEN) : '#475569', s: 11 });
  if (quema) s += D.late(D.resplandor(84, 208, 44, { c: '#ff5a36', o: 0.9 })) + D.etiqueta(84, 214, 'Se quema', { f: D.MAL });
  if (corta) s += D.late(D.etiqueta(84, 214, 'Cortó', { f: D.MAL }));
  return { h: 266, cuerpo: s, alt: `Motor de la correa de ${MOTOR5.kW} kW, ${In5} A y factor de servicio ${num(MOTOR5.FS, 2)}. Relé térmico en ${num(A, 0)} A, ${r.asi === '1' ? 'con' : 'sin'} protección de asimetría, ${r.dif === '0' ? 'sin diferencial' : `diferencial de ${r.dif} mA`}. Al volver la tensión ${r.arr === 'solo' ? 'parte sola' : 'espera la orden de marcha'}.` };
}
const X5 = [120, 200, 280];
const P5 = Object.fromEntries([['L', 78, 'entrada'], ['T', 196, 'salida']].flatMap(([k, y, t]) => X5.map((x, i) => [`${k}${i + 1}`, { x, y, n: `${k}${i + 1}`, l: 'izq', c: `${k}${i + 1}`, de: `${k}${i + 1}, ${t} del polo ${i + 1}` }])));
// Tensión entre dos puntos con el contactor cerrado y el motor zumbando. El polo 2 no hace contacto: T2 queda a media
// distancia entre las fases 1 y 3, a través del motor.
export function leer5(a, b) {
  const q = (x) => { const f = Number(x[1]); const v = { 1: [0, 219.4], 2: [190, -109.7], 3: [-190, -109.7] }; return x[0] === 'T' && f === 2 ? [(v[1][0] + v[3][0]) / 2, (v[1][1] + v[3][1]) / 2] : v[f]; };
  const d = Math.hypot(q(a)[0] - q(b)[0], q(a)[1] - q(b)[1]);
  return `${num(d < 1 ? 0.1 : Math.round(d), 1)} V`;
}
function dibContactor(r, { a = '', b = '', viva = false, hecho = false } = {}) {
  let s = D.fondoTecnico(280); const lee = a && b ? leer5(a, b) : '—';
  s += D.cuerpo(84, 96, 232, 82, { f: '#eef2f6', b: '#475569', g: 2.2, r: 12 }) + texto(160, 134, 'KM1', { a: 'middle', b: true }) + texto(160, 150, 'contactor', { s: 11.5, a: 'middle', c: GRIS }) + texto(240, 134, 'Cerrado', { a: 'middle', b: true, c: D.BIEN }) + texto(240, 150, 'con marcha', { s: 11.5, a: 'middle', c: GRIS });
  s += X5.map((x, i) => linea(x, 0, x, 68, { c: ['#1f5fbf', '#1b1b1b', '#c62828'][i], g: 5 }) + linea(x, 206, x, 240, { c: ['#1f5fbf', '#1b1b1b', '#c62828'][i], g: 5 }) + linea(x, 88, x, 122, { g: 3 }) + linea(x, 154, x, 186, { g: 3 }) + linea(x, 154, x + 5, 120, { g: 4 })).join('');
  s += rect(150, 238, 100, 34, { f: '#2f7fb8', b: '#163b58', g: 2.2, r: 8 }) + trazo('M120 240 V254 H150 M280 240 V254 H250', { c: '#475569', g: 3 }) + texto(200, 260, 'Motor: zumba', { s: 12.5, a: 'middle', b: true, c: '#fff' });
  s += D.cuerpo(6, 100, 70, 80, { f: '#f2b705', b: '#8a6500', g: 2, r: 10 }) + D.pantalla(11, 108, 60, 30, lee, { s: lee.length > 5 ? 14 : 16 }) + texto(41, 164, 'V ca', { a: 'middle', b: true });
  s += D.cuerpo(324, 100, 70, 80, { f: '#fff6db', b: '#8a6500', g: 1.8, r: 10 }) + texto(359, 122, ['Relé de', 'asimetría:', 'corta a', 'los 5 s'], { s: 11.5, a: 'middle', b: true });
  // Ya encontrada la falla: el motor trabaja con dos fases, y el polo 2 no conduce
  if (hecho) s += corre('M120 2 V122 L120 154 V254 H150', '#fff', 2.2) + corre('M250 254 H280 V154 V2', '#fff', 2.2) + D.late(circ(202, 137, 14, { f: '#ff5a3655', b: D.MAL, g: 3 })) + D.etiqueta(200, 176, 'Polo quemado', { f: D.MAL });
  // Lo que se cambió estaba bueno, y el motor sigue con dos fases
  else if (viva && r.dx) s += D.etiqueta(62, 262, { red: 'Red completa', mot: 'Motor nuevo', ter: 'Térmico más alto' }[r.dx], { f: '#1f5fbf' }) + D.luego(0.8, D.late(D.resplandor(200, 255, r.dx === 'ter' ? 58 : 40, { c: '#ff5a36', o: 0.8 })) + D.etiqueta(338, 262, r.dx === 'ter' ? 'Se quemó' : 'Sigue zumbando', { f: D.MAL }));
  return { h: 280, cuerpo: s, alt: `Contactor con tres entradas L1, L2 y L3 y tres salidas T1, T2 y T3 hacia el motor, que zumba y no parte. Lectura del voltímetro: ${lee === '—' ? 'sin medir' : lee}.` };
}
const M5 = {
  id: 'm5', titulo: 'El motor que zumba', sub: 'Protecciones y diagnóstico del motor', pieza: 'El motor de la correa',
  orden: 'El motor de la correa parte cargado, con polvo y con rocas que la atollan. Ajusta sus protecciones y después busca por qué hoy zumba y no gira.',
  datos: [['Motor', `${MOTOR5.kW} kW, ${MOTOR5.V} V, ${In5} A`], ['Factor de servicio', '1,00'], ['Régimen', 'Permanente']],
  etapas: [
    {
      tipo: 'ajustar', titulo: 'Ajusta las protecciones', pide: 'Lee la placa del motor y ajusta el tablero.', boton: 'Partir con la correa cargada', logro: 'La correa parte cargada, y el tablero protege al motor y a las personas.',
      controles: [{ id: 'rt', n: 'Relé térmico', t: 'rango', min: 40, max: 80, paso: 1, u: 'A' }, { id: 'asi', n: 'Protección de asimetría', t: 'lista', ops: [['0', 'Sin relé'], ['1', 'Con relé']] }, { id: 'dif', n: 'Diferencial', t: 'lista', ops: [['0', 'No hay'], ['300', '300 mA'], ['30', '30 mA']] }, { id: 'arr', n: 'Cuando vuelve la tensión', t: 'lista', ops: [['solo', 'Parte sola'], ['orden', 'Espera la marcha']] }],
      inicial: { rt: 75, asi: '0', dif: '0', arr: 'solo' }, dibujo: dibMotor, solucion: { rt: In5, asi: '1', dif: '30', arr: 'orden' },
      pistas: ['El factor de servicio cambia el límite del térmico. Aquí es 1,00.', 'Con factor de servicio menor que 1,15 el térmico no pasa de 1,15 veces la corriente de placa.', 'Un motor de 40 HP lleva una protección que uno de 3 HP puede no llevar.'],
      revisar(r) {
        return [
          punto(r.rt <= maxTermico5, 'El térmico protege al motor', `Una roca atolla la correa y el motor pide 70 A. El térmico, en ${num(r.rt, 0)} A, lo deja quemarse.`, `Con factor de servicio menor que 1,15, el protector se regula a no más de 1,15 veces la corriente nominal (RIC N°07, 5.6.1.2). Aquí son ${maxTermico5} A.`),
          punto(r.rt >= In5, 'El térmico deja trabajar al motor', `Está en ${num(r.rt, 0)} A y el motor a plena carga pide ${In5} A. Corta en la mitad del turno.`, 'Criterio: el térmico no va por debajo de la corriente de placa si el motor trabaja a plena carga.'),
          punto(r.asi === '1', 'El motor para si le falta una fase', 'Se quema un fusible y el motor sigue con dos fases. Zumba, se calienta y se quema en minutos.', 'La protección de asimetría es obligatoria en los motores de 5 HP o más (RIC N°07, 5.6.2.8).'),
          punto(r.dif === '30', 'El motor tiene el diferencial que corresponde', r.dif === '0' ? 'La aislación del motor falla y la estructura de la correa queda con tensión.' : 'Una fuga de 200 mA por la estructura de la correa no lo hace cortar.', 'Todo motor lleva un protector diferencial (RIC N°07, 5.6.2.9). La sensibilidad no pasa de 30 mA en ninguno de los esquemas de tierra (RIC N°05, 8.7.6.3, 8.7.7.4 y 8.7.8.6).'),
          punto(r.arr === 'orden', 'La correa espera que alguien dé la marcha', 'Se corta la luz, alguien sube a la banda a destrabar una roca y la luz vuelve.', 'Si un arranque espontáneo al volver la tensión puede provocar accidentes, un dispositivo corta la alimentación automáticamente (RIC N°07, 5.6.3.14).'),
        ];
      },
    },
    {
      tipo: 'medir', titulo: 'Encuentra la falla', pide: 'Dan la marcha, el motor zumba sin girar y a los segundos corta el relé. Mide en el contactor durante la partida, con guantes y puntas aisladas.', boton: 'Decir qué cambiar', logro: 'El polo 2 del contactor estaba quemado. Se cambia el contactor y la correa parte.',
      puntos: P5, leer: leer5, dibujo: dibContactor, solucion: { dx: 'polo' },
      ops: [{ id: 'red', n: 'Falta una fase en la red' }, { id: 'polo', n: 'Un polo del contactor no hace contacto' }, { id: 'mot', n: 'El motor tiene una bobina cortada' }, { id: 'ter', n: 'El térmico está muy bajo' }],
      pistas: ['Primero mira si llegan las tres fases: L1 con L2, L2 con L3 y L1 con L3.', 'Con el contactor cerrado, entre la entrada y la salida del mismo polo tiene que haber casi 0 V.'],
      revisar: (r) => [punto(r.dx === 'polo', 'El diagnóstico explica por qué el motor no gira', { red: 'Las tres fases llegan completas: hay 380 V entre cada par de entradas. Llamas a la distribuidora y la falla sigue en el tablero.', mot: 'Bajas el motor y lo mandas a rebobinar. Vuelve bueno, y sigue zumbando.', ter: 'Subes el térmico. Ahora el motor zumba más rato y se quema.' }[r.dx], 'Criterio: con el contactor cerrado, un polo sano marca casi 0 V entre su entrada y su salida. Una lectura alta señala el contacto malo. El RIC no trata este diagnóstico: lo que exige es la protección de asimetría que alcanzó a parar el motor (RIC N°07, 5.6.2.8).')],
    },
  ],
  aprendiste: ['Térmico: hasta 1,25 veces la corriente nominal si el factor de servicio es 1,15 o más, y hasta 1,15 veces en los demás casos (RIC N°07, 5.6.1.2).', 'Asimetría obligatoria desde 5 HP (RIC N°07, 5.6.2.8) y diferencial en todo motor (RIC N°07, 5.6.2.9).', 'Desde 3 A, el motor lleva termomagnético y guardamotor exclusivos (RIC N°07, 5.4.11).', 'La potencia del motor se corrige por la altura sobre el nivel del mar (RIC N°07, 5.4.7). En una mina de cordillera cambia el tamaño del motor.', 'Criterio: para encontrar un polo malo se mide la caída entre la entrada y la salida de cada polo, con carga.'],
  enlaces: [['cableprot', 'Conductor y protección'], ['comandos/marcha-seco', 'Circuitos de mando: marcha y paro']],
};
export const MINERIA_1 = [M1, M2, M3, M4, M5];
