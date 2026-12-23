// Modo práctica, ruta Vivienda, niveles 1 a 5: empalme, tierra, tablero, luz y escalera. Los niveles 6 a 10 están en
// practica-vivienda-2.js. Cada etapa trae su dibujo, lo que revisa y lo que pasa con cada error. Las citas del RIC se
// contrastaron con el texto de los pliegos.
import { punto, redes, corrientes, hayCable, malColor, num, minus, elegida } from './practica-motor.js';
import * as D from './practica-dibujos.js';
import { demandaAlumbrado, caidaTension, capacidadCorregida, RHO_CAIDA_CU, X_CAIDA } from './calc.js';
import { electrodo } from './electrodos.js';

const { texto, rect, circ, linea, trazo, corre, HILOS, TINTA, GRIS } = D;

// ============================== 1. Empalme y alimentador ==============================
export const CASA = { kW: 8, largoAlim: 18, tipo: '70', metodo: 'B1' };
const DEM = demandaAlumbrado({ tipo: 'casa', kW: CASA.kW }).total;
export const I_DEM = (DEM * 1000) / 220;
export const iz = (S, metodo = CASA.metodo, tipo = CASA.tipo) => capacidadCorregida({ S, tipo, metodo, temp: 30, nConductores: 3 }).Ic;
export const caidaAlim = (S) => caidaTension({ sistema: 'mono', V: 220, I: I_DEM, L: CASA.largoAlim, S, rho: RHO_CAIDA_CU, X: X_CAIDA }).pct;

const H1 = [
  { id: 'aut', n: 'Automático del empalme', caja: [66, 128, 50, 44], ops: [{ id: '16', n: '16 A', d: '3 kW contratados', In: 16, kW: 3 }, { id: '25', n: '25 A', d: '5 kW contratados', In: 25, kW: 5 }, { id: '63', n: '63 A', d: '13 kW contratados', In: 63, kW: 13 }] },
  { id: 'duc', n: 'Ducto del medidor al tablero', caja: [120, 214, 74, 32], ops: [{ id: '20', n: '20 mm', d: 'Entra justo', mm: 20 }, { id: '25', n: '25 mm', d: 'Queda algo de espacio', mm: 25 }, { id: '32', n: '32 mm', d: 'Queda espacio para crecer', mm: 32 }] },
  { id: 'cab', n: 'Conductores del alimentador', caja: [166, 74, 84, 84], ops: [{ id: '2.5', n: '2,5 mm²', d: `Aguanta ${num(iz(2.5), 0)} A en ducto a la vista`, S: 2.5 }, { id: '4', n: '4 mm²', d: `Aguanta ${num(iz(4), 0)} A en ducto a la vista`, S: 4 }, { id: '6', n: '6 mm²', d: `Aguanta ${num(iz(6), 0)} A en ducto a la vista`, S: 6 }] },
];
function dibEmpalme(r, { viva = false, hecho = false, puntos = false, luz = '' } = {}) {
  const [aut, duc, cab] = H1.map((h) => elegida(h, r));
  // Al energizar: un automático chico corta con la casa cargada y un cable delgado se recalienta
  const corta = viva && aut?.In < 25; const quema = viva && !corta && cab && iz(cab.S) < aut?.In; const anda = puntos || (viva && !corta);
  let s = `<rect width="400" height="262" fill="#dfeaf3"/><rect y="232" width="400" height="30" fill="#b9a27c"/>`;
  // Poste y acometida
  s += rect(14, 20, 11, 214, { f: '#9a7b56', b: '#6b5236', r: 2 }) + rect(2, 32, 35, 7, { f: '#9a7b56', b: '#6b5236', r: 2 });
  s += trazo('M20 38 C44 62 58 62 78 58', { c: '#263445', g: 3.4 }) + (anda ? corre('M20 38 C44 62 58 62 78 58', D.LUZ, 2) : '');
  // Muro de la casa
  s += `<rect x="54" y="48" width="346" height="184" fill="#f8f2e6"/>${linea(54, 48, 54, 232, { c: '#b89b6c', g: 3 })}`;
  // Ducto
  const w = duc ? { 20: 10, 25: 13, 32: 17 }[duc.mm] : 13;
  s += D.canieria([[92, 180], [92, 224], [330, 224], [330, 168]], { w, c: quema ? '#f0a58f' : duc ? '#b9c5d0' : '#e4eaef' }) + (anda ? corre(D.camino([[92, 180], [92, 224], [330, 224], [330, 168]], 10), quema ? '#d92d20' : '#e07a00', 3, '9 7') : '');
  // Caja del medidor
  s += D.cuerpo(60, 56, 64, 124, { f: '#eef2f6', g: 2 }) + texto(92, 71, 'Empalme', { s: 11.5, a: 'middle', b: true });
  s += circ(92, 98, 20, { f: '#fff', g: 2 }) + rect(80, 90, 24, 9, { f: '#0d1f17', r: 2, g: 0.8 }) + texto(92, 112, 'kWh', { s: 11, a: 'middle' }) + D.gira(92, 98, anda ? 2.4 : 0, circ(0, -15.6, 2.6, { f: D.MAL, b: 'none', g: 0 }));
  if (aut) s += D.din(74, 126, { polos: 1, w: 36, h: 48, txt: [aut.n], on: !corta });
  if (corta) s += D.late(D.etiqueta(92, 202, 'Cortó', { f: D.MAL }));
  // Lupa con el corte del ducto
  s += linea(208, 216, 208, 158, { c: '#64748b', g: 1.4, d: '4 4' }) + circ(208, 116, 42, { f: '#dbe4ee', b: '#64748b', g: 2 });
  const R = duc ? { 20: 25, 25: 31, 32: 39 }[duc.mm] : 31;
  s += circ(208, 116, R, { f: '#fff', b: '#94a3b8', g: 4 });
  if (cab) {
    const q = { 2.5: 8, 4: 9.4, 6: 11 }[cab.S];
    s += circ(208 - q, 122, q, { f: '#1f5fbf' }) + circ(208 + q, 122, q, { f: '#fff' }) + circ(208, 122 - q * 1.72, q, { f: '#2e9d3a' });
    for (const [x, y] of [[208 - q, 122], [208 + q, 122], [208, 122 - q * 1.72]]) s += circ(x, y, q * 0.5, { f: '#d08a4c', b: '#8d5524', g: 1 });
  }
  if (quema) s += D.late(circ(208, 116, R - 3, { f: 'none', b: '#ff4d2e', g: 6 })) + D.etiqueta(208, 184, 'Se recalienta', { f: D.MAL });
  s += texto(208, 66, cab ? `3 × ${cab.n}` : 'Corte del ducto', { s: 12, a: 'middle', b: true });
  // Tablero de la casa
  s += D.cuerpo(292, 72, 80, 96, { f: '#fff', g: 2 }) + texto(332, 88, 'Tablero', { s: 12.5, a: 'middle', b: true }) + D.riel(300, 122, 64);
  for (let i = 0; i < 3; i++) s += rect(303 + i * 20, 106, 17, 42, { f: '#f1f5f9', b: '#94a3b8', g: 1.2, r: 3 }) + rect(308 + i * 20, 114, 7, 12, { f: hecho ? D.BIEN : '#94a3b8', b: 'none', g: 0, r: 2 });
  s += texto(puntos ? 170 : 286, 251, `${CASA.largoAlim} m de ducto a la vista`, { s: 11.5, a: 'middle', c: TINTA });
  if (puntos) {
    s += D.marca(124, 98, 'A') + D.marca(262, 224, 'B') + D.marca(372, 84, 'C');
    const p = { med: [124, 98], duc: [262, 224], tab: [372, 84] }[luz];
    if (p) s += D.resplandor(p[0], p[1] - 26, 17) + circ(p[0], p[1] - 26, 7, { f: D.LUZ, b: '#b97700' });
    if (p && viva && !hecho) s += D.late(circ(p[0], p[1] - 26, 13, { f: 'none', b: D.MAL, g: 3.4 })) + D.etiqueta(326, 251, 'Sin diferencial', { f: D.MAL });
  }
  return { h: 262, cuerpo: s, alt: `Frente de la casa con el empalme, el ducto y el tablero. Automático: ${aut ? aut.n : 'sin elegir'}. Ducto: ${duc ? duc.n : 'sin elegir'}. Conductores: ${cab ? cab.n : 'sin elegir'}.` };
}

const V1 = {
  id: 'v1', titulo: 'Llega la luz', sub: 'Empalme y alimentador', pieza: 'El empalme con su medidor',
  orden: `Una casa nueva de 70 m² con ${CASA.kW} kW instalados entre iluminación y enchufes. Falta decidir el empalme y tender el alimentador hasta el tablero.`,
  datos: [['Potencia instalada', `${CASA.kW} kW`], ['Demanda', `3 kW + 35 % de 5 kW = ${num(DEM, 2)} kW, o sea ${num(I_DEM)} A`], ['Del medidor al tablero', `${CASA.largoAlim} m`]],
  etapas: [
    {
      tipo: 'montar', titulo: 'Monta el empalme', pide: 'Toca cada recuadro del dibujo y elige la pieza.', boton: 'Energizar', logro: 'El medidor gira y el tablero tiene energía.',
      huecos: H1, dibujo: dibEmpalme, solucion: { aut: '25', duc: '32', cab: '4' },
      pistas: [`La demanda es de ${num(I_DEM)} A. El automático tiene que dejarla pasar sin quedarse corto ni pedir más de lo instalado.`, 'El cable tiene que aguantar más corriente que la del automático que lo protege.', 'El ducto que sale del medidor tiene un diámetro mínimo y deja espacio para duplicar la sección.'],
      revisar(r) {
        const [aut, duc, cab] = H1.map((h) => elegida(h, r)); const Iz = iz(cab.S); const dv = caidaAlim(cab.S);
        return [
          punto(aut.In >= 25, 'El empalme alcanza para la casa', `Con ${aut.n} el automático del medidor corta apenas prenden el hervidor y la estufa: la casa pide ${num(I_DEM)} A. Quedan a oscuras.`, 'La protección del empalme de una vivienda es de 25 A como mínimo (RIC N°10, 5.2.1).'),
          punto(aut.kW <= CASA.kW, 'El empalme pide lo instalado o menos', `Pediste ${aut.kW} kW para una casa que tiene ${CASA.kW} kW instalados.`, 'La capacidad del empalme puede ser igual o menor que la potencia total instalada, pero nunca mayor, salvo el mínimo de las viviendas (RIC N°01, 5.3).'),
          punto(Iz >= aut.In, 'El automático protege al cable', `El cable aguanta ${num(Iz, 0)} A y el automático deja pasar ${aut.In} A. Con la casa cargada el cable se recalienta dentro del ducto y nada corta.`, 'La protección del alimentador no puede pasar la capacidad de sus conductores (RIC N°03, 5.2.2), que sale de la tabla 4.4 del RIC N°04.'),
          punto(cab.S >= 4, 'El alimentador tiene la sección mínima', `${cab.n} es muy delgado para un alimentador.`, 'El alimentador de una vivienda es de 4 mm² o más (RIC N°10, 5.2.1).'),
          punto(dv <= 3, `La caída de tensión (${num(dv)} %) queda dentro del 3 %`, 'Las luces bajan cuando parte el refrigerador.', 'En el alimentador la caída no pasa de 3 % (RIC N°03, 5.1.3).'),
          punto(duc.mm >= 32, 'El ducto sirve para una ampliación', `Con ${duc.n} no se puede cambiar el alimentador por uno más grueso: habría que picar el muro para poner otro ducto.`, 'El ducto entre el medidor y el primer tablero es de 32 mm o más y permite aumentar la sección en 100 % (RIC N°01, 7.15).'),
        ];
      },
    },
    {
      tipo: 'ubicar', titulo: 'Una luz más para el portón', pide: 'El cliente quiere una luz en el portón, justo donde pasa el alimentador. Elige de dónde la alimentas.', boton: 'Conectar', logro: 'El portón tiene luz y el alimentador quedó sin tocar.',
      piezas: [{ id: 'luz', n: 'Luz del portón' }],
      lugares: [{ id: 'med', n: 'A. Bornes del medidor', x: 124, y: 98 }, { id: 'duc', n: 'B. Una caja en el alimentador', x: 262, y: 224 }, { id: 'tab', n: 'C. Un circuito desde el tablero', x: 372, y: 84 }],
      dibujo: (r, op = {}) => dibEmpalme({ aut: '25', duc: '32', cab: '4' }, { ...op, puntos: true, luz: r.luz }), solucion: { luz: 'tab' },
      pistas: ['Pregúntate qué protecciones quedan antes de esa luz en cada punto.', 'El diferencial está en el tablero. Solo protege lo que sale de ahí.'],
      revisar: (r) => [
        punto(r.luz === 'tab', 'La luz sale del tablero, con su automático y su diferencial', r.luz === 'med' ? 'Esa luz queda sin diferencial: si el agua entra a la caja, el portón queda con tensión y nada corta. Además abriste el empalme.' : 'Esa luz queda sin automático propio ni diferencial. Si el portón se electriza, nada corta.', 'No se puede derivar entre el empalme y el primer tablero (RIC N°01, 7.19 y RIC N°03, 5.2.6). Cada circuito sale con automático y diferencial (RIC N°10, 5.2.1 c).'),
      ],
    },
  ],
  aprendiste: ['Empalme de vivienda de 25 A o más y alimentador de 4 mm² o más (RIC N°10, 5.2.1).', 'Demanda de una casa: los primeros 3 kW completos y el resto, hasta 120 kW, al 35 % (RIC N°03, tabla 3.1).', 'La protección del alimentador nunca pasa la capacidad de su cable (RIC N°03, 5.2.2).', 'Ducto de 32 mm o más desde el medidor (RIC N°01, 7.15) y ninguna derivación antes del tablero (RIC N°01, 7.19).'],
  enlaces: [['demanda', 'Demanda del alimentador'], ['cableprot', 'Conductor y protección'], ['empalmes', 'Empalmes por distribuidora']],
};

// ============================== 2. Puesta a tierra ==============================
export const SUELO = { rho: 60, L: 1.5, d: 16 };
export const rTierra = (k, s) => electrodo({ forma: k > 1 ? 'linea' : 'barra', n: k, s, rho: SUELO.rho, L: SUELO.L, dBarra: SUELO.d, h: 0.6 }).R;
function dibTierra(r, { viva = false } = {}) {
  const k = Number(r.n); const s = Number(r.s); const R = rTierra(k, s); const esc = 44; const x0 = 200 - ((k - 1) * s * esc) / 2;
  let g = `<rect width="400" height="96" fill="#cfe4f2"/><rect y="96" width="400" height="154" fill="#8a6a45"/><rect y="96" width="400" height="9" fill="#5d8a3a"/>`;
  for (const [x, y] of [[40, 150], [90, 215], [330, 170], [370, 225], [250, 232], [150, 236], [20, 226]]) g += circ(x, y, 3, { f: '#a98a62', b: 'none', g: 0 });
  // Telurímetro
  g += D.cuerpo(14, 12, 134, 66, { f: '#f2b705', b: '#8a6500', r: 12, g: 2 }) + D.pantalla(26, 22, 110, 32, num(R), { u: 'Ω', c: R <= 20 ? '#9ff2b8' : '#ffb4a8' }) + texto(81, 71, 'Telurímetro', { s: 11.5, a: 'middle', b: true });
  g += trazo(`M118 78 C118 96 ${x0} 78 ${x0} 100`, { c: '#2e9d3a', g: 3 }) + corre(`M118 78 C118 96 ${x0} 78 ${x0} 100`);
  const visibles = [];
  for (let i = 0; i < k; i++) visibles.push(x0 + i * s * esc);
  // Cada barra ocupa un pedazo de terreno tan ancho como su largo hacia cada lado. Si dos se topan, se estorban
  const zona = SUELO.L * esc; g += visibles.map((x) => `<path d="M${x - zona} 105 A${zona} 104 0 0 0 ${x + zona} 105 Z" fill="${D.LUZ}" opacity="0.17"/>`).join('');
  // Donde dos zonas se pisan, el terreno trabaja una sola vez
  const pisan = viva && 2 * zona - s * esc > 1; if (pisan) g += D.late(visibles.slice(1).map((x) => { const m = x - (s * esc) / 2; const y = 105 + 104 * Math.sqrt(1 - ((s * esc) / 2 / zona) ** 2); return `<path d="M${x - zona} 105 A${zona} 104 0 0 0 ${m} ${y.toFixed(1)} A${zona} 104 0 0 0 ${x - s * esc + zona} 105 Z" fill="#ff5a36" opacity="0.5"/>`; }).join(''));
  for (const x of visibles) for (const [y, dx, dy] of [[132, 34, 6], [158, 40, 12], [184, 34, 26]]) for (const l of [-1, 1]) g += corre(`M${x + 5 * l} ${y} q${(dx * l) / 2} ${dy / 4} ${dx * l} ${dy}`, D.LUZ, 1.8);
  if (k > 1) g += linea(visibles[0], 122, visibles.at(-1), 122, { c: '#c67a3c', g: 3.4 });
  for (const x of visibles) g += rect(x - 9, 98, 18, 14, { f: '#cbd5e1', b: '#475569', g: 1.4, r: 2 }) + rect(x - 3.2, 112, 6.4, 78, { f: '#d08a4c', b: '#8d5524', g: 1.2, r: 2 }) + trazo(`M${x - 5} 189 L${x} 199 L${x + 5} 189 Z`, { f: '#d08a4c', c: '#8d5524', g: 1.2 });
  if (k > 1) g += linea(visibles[0], 216, visibles[1], 216, { c: '#fff', g: 1.6 }) + D.etiqueta((visibles[0] + visibles[1]) / 2, 221, `${num(s)} m`, { f: '#fff', c: TINTA });
  if (viva) { // una lavadora con falla: con mala tierra, su carcasa queda con más tensión
    g += rect(238, 56, 34, 40, { f: '#fdfefe', b: '#475569', g: 2, r: 4 }) + circ(255, 79, 11, { f: '#bfe0f0', b: '#475569', g: 2 }) + linea(243, 62, 254, 62, { c: '#94a3b8', g: 3 }) + D.minero(216, 96, { c: '#7c5cc4', casco: false }) + trazo('M222 68 L238 70', { c: '#e8b58a', g: 4 });
    g += R > 20 ? D.late(D.resplandor(216, 70, 24, { c: '#ff5a36', o: 0.9 })) + D.chispa(237, 68, 0.9) + D.etiqueta(218, 22, 'Da la corriente', { f: D.MAL }) : D.visto(272, 54);
    if (pisan && k > 1) g += D.etiqueta(200, 243, 'Las barras se estorban', { f: D.MAL });
  }
  g += D.etiqueta(388, 34, `Barra de ${num(SUELO.L)} m`, { f: '#8d5524', a: 'end' }) + D.etiqueta(388, 60, `Suelo: ${SUELO.rho} Ω·m`, { f: '#5b4327', a: 'end' });
  return { h: 250, cuerpo: g, alt: `Corte del terreno con ${k} ${k > 1 ? `barras separadas ${num(s)} m` : 'barra'}. El telurímetro marca ${num(R)} Ω.` };
}
const B2 = {
  bn: { x: 96, y: 92, n: '', d: 'abajo', de: 'Barra de neutro, antes del diferencial' },
  bt: { x: 226, y: 164, n: '', d: 'abajo', dd: { bn: 'izq', dn: 'der' }, de: 'Barra de tierra de protección' },
  dn: { x: 322, y: 92, n: '', d: 'abajo', de: 'Barra de neutro, después del diferencial' },
  el: { x: 148, y: 254, n: '', d: 'arriba', de: 'Conector del electrodo, en la camarilla' },
};
function dibTNS(r, { viva = false, hecho = false } = {}) {
  let s = D.fondoPared(300, { piso: 226 }) + `<rect y="226" width="400" height="74" fill="#8a6a45"/><rect y="226" width="400" height="6" fill="#5d8a3a"/>`;
  s += D.cuerpo(24, 14, 352, 182, { f: '#fff', g: 2.4, r: 12 }) + texto(364, 33, 'Tablero principal', { b: true, a: 'end' });
  // Neutro que llega del general, y el diferencial entre las dos barras
  const blanco = (d) => trazo(d, { c: '#6b7785', g: 6 }) + trazo(d, { c: '#fff', g: 3.6 });
  s += blanco('M64 14 V84') + texto(72, 42, 'Neutro del general', { s: 11.5, c: GRIS }) + blanco('M136 92 H180 M254 92 H286') + D.din(180, 52, { polos: 2, w: 74, txt: ['Diferencial', '30 mA'], dif: true });
  const barra = (x, y, w, pe) => rect(x, y, w, 18, { f: pe ? '#cfe8d2' : '#e2e8f0', b: pe ? '#2e7d32' : '#475569', r: 4 }) + [14, w - 14].map((q) => circ(x + q, y + 9, 3.4, { f: '#fff', g: 1.2 })).join('');
  // El neutro vuelve por el diferencial. Si parte de la corriente se devuelve por otro lado, corta
  if (viva) s += ['M280 92 H254', 'M180 92 H138', 'M64 84 V16'].map((d) => corre(d, '#e07a00', 2.2, '5 3')).join('') + (['bn', 'bt', 'el'].some((x) => hayCable(r, 'dn', x)) ? D.late(D.etiqueta(217, 145, 'Corta', { f: D.MAL })) : '');
  s += barra(54, 83, 84, false) + barra(184, 155, 84, true) + barra(280, 83, 84, false);
  s += texto(42, 118, 'Neutro', { s: 12, b: true }) + texto(276, 168, 'Tierra (PE)', { s: 12, b: true }) + texto(322, 118, ['Neutro de los', 'circuitos'], { s: 12, a: 'middle', b: true });
  // Camarilla y electrodo
  s += rect(124, 236, 48, 36, { f: '#cbd5e1', b: '#475569', r: 4 }) + rect(144.5, 264, 7, 36, { f: '#d08a4c', b: '#8d5524', g: 1.2, r: 2 }) + texto(184, 260, 'Electrodo, en su camarilla', { s: 12, b: true, c: '#fff' });
  return { h: 300, cuerpo: s, alt: `Tablero principal con la barra de neutro, la de tierra, el diferencial y el electrodo. Cables puestos: ${r.length}.${hecho ? ' Todo conectado.' : ''}` };
}
const V2 = {
  id: 'v2', titulo: 'Los pies en la tierra', sub: 'Electrodo y esquema TN-S', pieza: 'La puesta a tierra',
  orden: 'La casa ya tiene empalme, pero todavía no tiene tierra. Clava el electrodo, mide hasta llegar al valor y une el neutro con la protección donde corresponde.',
  datos: [['Suelo', `${SUELO.rho} Ω·m`], ['Barra', `Cobre de ${num(SUELO.L)} m`], ['Valor buscado', '20 Ω o menos']],
  etapas: [
    {
      tipo: 'ajustar', titulo: 'Clava las barras y mide', pide: 'Cambia la cantidad de barras y la separación. El telurímetro mide al tiro.', boton: 'Dejar así', logro: 'La casa ya tiene una tierra que sirve.',
      controles: [{ id: 'n', n: 'Barras', t: 'lista', ops: [['1', '1'], ['2', '2'], ['3', '3']] }, { id: 's', n: 'Separación entre barras', t: 'rango', min: 0.5, max: 4, paso: 0.5, u: 'm' }],
      inicial: { n: '1', s: 0.5 }, dibujo: dibTierra, solucion: { n: '2', s: 3 },
      pistas: ['Dos barras juntas se estorban: comparten el mismo pedazo de terreno.', 'La separación mínima depende del largo de la barra: el doble.'],
      revisar(r) {
        const k = Number(r.n); const R = rTierra(k, r.s); const sep = k === 1 || r.s >= 2 * SUELO.L;
        return [
          punto(R <= 20, 'La puesta a tierra mide 20 Ω o menos', `Con ${num(R)} Ω, una falla a tierra encuentra un camino malo de vuelta y las carcasas quedan con más tensión.`, 'La tierra de servicio mide 20 Ω o menos (RIC N°06, 6.1). Hasta 80 Ω solo si se cumple todo lo que piden los puntos 6.2.1 o 6.2.2, y esta casa no tiene esas protecciones.'),
          punto(sep, 'Las barras quedan bien separadas', `A ${num(r.s)} m las barras se estorban y se pierde parte de lo que gastaste en cobre.`, 'Entre barras se deja como mínimo el doble del largo de cada una, y se unen con conductor de 16 mm² o más (RIC N°06, 8.3.2). Con barras de 1,5 m son 3 m.'),
        ];
      },
    },
    {
      tipo: 'cablear', titulo: 'Une neutro y tierra', pide: 'Conecta las barras del tablero con el electrodo. Elige el color y toca los dos bornes que une cada cable.', boton: 'Energizar', logro: 'Una falla a la carcasa vuelve por el cable de protección y el automático corta.',
      bornes: B2, hilos: ['N', 'PE'], dibujo: dibTNS,
      // Lo que vuelve de los circuitos entra por dn. En servicio normal por la tierra no pasa nada
      vivos: (r) => corrientes(r, { fase: 220, bn: 0 }, [['fase', 'dn', 100]], [['dn', 'bn']]),
      solucion: [{ a: 'bn', b: 'el', k: 'N' }, { a: 'bt', b: 'el', k: 'PE' }, { a: 'bn', b: 'bt', k: 'PE' }],
      pistas: ['En TN-S el neutro y la protección bajan al electrodo cada uno con su cable.', 'Las dos barras se unen también en el tablero principal.', 'Mira el diferencial: todo lo que une neutro y tierra queda antes de él.'],
      revisar(r) {
        const dos = hayCable(r, 'bn', 'el') && hayCable(r, 'bt', 'el'); const mal = hayCable(r, 'dn', 'bt') || hayCable(r, 'dn', 'el');
        const ts = r.filter((c) => (c.a === 'bn' && c.b === 'el') || (c.a === 'el' && c.b === 'bn')); const tp = r.filter((c) => (c.a === 'bt' && c.b === 'el') || (c.a === 'el' && c.b === 'bt'));
        return [
          punto(dos, 'La tierra de servicio y la de protección bajan por separado', 'Con una sola bajada, si ese cable se corta quedan sin tierra el neutro y las carcasas a la vez.', 'En TN-S las dos bajadas al electrodo son conductores independientes (RIC N°05, 6.4.3). En las viviendas el esquema es TN-S (RIC N°10, 5.2.1 f).'),
          punto(hayCable(r, 'bn', 'bt'), 'Neutro y protección están unidos en el tablero', 'Una falla a la carcasa tiene que dar la vuelta por el electrodo: más cable, más impedancia y el automático demora más en cortar.', 'Las dos tierras se unen en el electrodo y en el tablero principal (RIC N°05, 6.4.3).'),
          punto(!hayCable(r, 'bn', 'dn'), 'Todo el neutro de los circuitos pasa por el diferencial', 'Puenteaste el diferencial: parte de la corriente vuelve por fuera de él y corta apenas prendes algo.', 'Criterio: el diferencial compara lo que sale por la fase con lo que vuelve por el neutro. Un puente entre las dos barras de neutro lo engaña.'),
          punto(!mal, 'La unión queda antes del diferencial', 'Parte del neutro vuelve por la tierra sin pasar por el diferencial: corta sin motivo aparente y no hay cómo encontrar la falla.', 'El diferencial va siempre aguas abajo de la unión entre neutro y protección (RIC N°05, 6.4.3).'),
          punto(ts.every((c) => c.k === 'N') && tp.every((c) => c.k === 'PE'), 'Cada tierra lleva su color', 'El próximo que abra el tablero va a confundir el neutro con la protección.', 'La tierra de servicio va en blanco, como el neutro, y la de protección en verde o verde con amarillo (RIC N°04, 5.32). El verde es solo para protección (RIC N°04, 5.33).'),
        ];
      },
    },
  ],
  aprendiste: ['La tierra de servicio mide 20 Ω o menos (RIC N°06, 6.1).', 'Barras separadas el doble de su largo y unidas con 16 mm² o más (RIC N°06, 8.3.2).', 'TN-S: dos bajadas, unidas en el electrodo y en el tablero principal, y el diferencial después (RIC N°05, 6.4.3).', 'Las dos bajadas son de 4 mm² como mínimo (RIC N°06, 6.6.2 y 7.11 b).'],
  enlaces: [['electrodos', 'Electrodos de tierra'], ['tierra', 'Puesta a tierra'], ['esquemas/medir-tierra', 'Cómo medir la tierra']],
};

// ============================== 3. Tablero ==============================
const H3 = [
  { id: 'gen', n: 'Automático general', caja: [22, 58, 54, 90], ops: [{ id: '1p25', n: '25 A, 1 polo', d: 'Corta solo la fase', polos: 1, In: 25 }, { id: '2p25', n: '25 A, 2 polos', d: 'Corta fase y neutro', polos: 2, In: 25 }, { id: '2p63', n: '63 A, 2 polos', d: 'Corta fase y neutro', polos: 2, In: 63 }] },
  { id: 'dif', n: 'Los dos diferenciales', caja: [82, 58, 120, 90], ops: [{ id: 'ac30', n: '2 × 25 A, 30 mA, clase AC', d: 'Solo fugas de corriente alterna', mA: 30, cl: 'AC', In: 25 }, { id: 'a30', n: '2 × 25 A, 30 mA, clase A', d: 'Fugas de alterna y continua pulsante', mA: 30, cl: 'A', In: 25 }, { id: 'a300', n: '2 × 25 A, 300 mA, clase A', d: 'Fugas de alterna y continua pulsante', mA: 300, cl: 'A', In: 25 }, { id: 'b30', n: '2 × 25 A, 30 mA, clase B', d: 'También fugas de corriente continua lisa', mA: 30, cl: 'B', In: 25 }] },
  { id: 'ilu', n: 'Automático de iluminación', caja: [218, 58, 60, 90], ops: [{ id: '10', n: '10 A', d: 'Curva B', In: 10 }, { id: '16', n: '16 A', d: 'Curva B', In: 16 }, { id: '20', n: '20 A', d: 'Curva B', In: 20 }] },
  { id: 'enc', n: 'Automático de enchufes', caja: [310, 58, 60, 90], ops: [{ id: '10', n: '10 A', d: 'Curva C', In: 10 }, { id: '16', n: '16 A', d: 'Curva C', In: 16 }, { id: '25', n: '25 A', d: 'Curva C', In: 25 }] },
];
function dibTablero(r, { viva = false, hecho = false } = {}) {
  const [gen, dif, ilu, enc] = H3.map((h) => elegida(h, r));
  let s = D.fondoPared(228) + D.cuerpo(12, 12, 376, 176, { f: '#fdfefe', g: 2.6, r: 12 }) + texto(26, 34, 'Tablero general de la casa', { b: true, s: 13 }) + D.riel(22, 98, 356);
  // Energizado: la fase baja del general a los diferenciales y de ahí a los automáticos
  const pasa = (d) => trazo(d, { c: HILOS.F.c, g: 3 }) + corre(d); const quema = (x, a, Iz) => viva && a?.In > Iz && x;
  if (viva) s += ['M49 64 V47 H112 V64', 'M112 47 H172 V64', 'M112 142 V152 H210 V52 H248 V64', 'M172 142 V147 H216 V46 H340 V64'].map(pasa).join('');
  if (gen) s += D.din(gen.polos === 1 ? 37 : 25, 64, { polos: gen.polos, txt: [`${gen.In} A`, `${gen.polos}P`], on: true });
  if (dif) for (const x of [85, 145]) s += D.din(x, 64, { polos: 2, w: 54, txt: [`${dif.mA} mA`, `clase ${dif.cl}`], dif: true });
  if (ilu) s += D.din(234, 64, { polos: 1, w: 28, txt: [`B${ilu.In}`] });
  if (enc) s += D.din(326, 64, { polos: 1, w: 28, txt: [`C${enc.In}`] });
  for (const [x, t] of [[49, 'General'], [142, 'Diferenciales'], [248, 'Iluminación'], [340, 'Enchufes']]) s += texto(x, 164, t, { s: 11.5, a: 'middle' });
  s += texto(248, 178, '1,5 mm²: 14 A', { s: 11, a: 'middle', c: GRIS }) + texto(340, 178, '2,5 mm²: 18 A', { s: 11, a: 'middle', c: GRIS });
  s += D.canieria([[49, 188], [49, 228]], { w: 14 }) + D.canieria([[248, 188], [248, 228]], { w: 10 }) + D.canieria([[340, 188], [340, 228]], { w: 12 });
  if (viva) s += corre('M49 228 V190', '#e07a00', 3, '9 7') + [248, 340].map((x) => corre(`M${x} 190 V228`, '#e07a00', 3, '9 7')).join('');
  // Un automático más grande que su cable no corta: el cable se recalienta
  for (const x of [quema(248, ilu, 14), quema(340, enc, 18)].filter(Boolean)) s += D.late(rect(x - 9, 189, 18, 40, { f: '#ff4d2e', b: 'none', g: 0, r: 0 })) + D.etiqueta(x - 11, 212, 'Caliente', { f: D.MAL, a: 'end' });
  if (hecho) s += D.etiqueta(148, 214, 'Tablero con energía', { f: D.BIEN });
  return { h: 228, cuerpo: s, alt: `Tablero con riel. General: ${gen ? gen.n : 'vacío'}. Diferenciales: ${dif ? dif.n : 'vacío'}. Iluminación: ${ilu ? ilu.n : 'vacío'}. Enchufes: ${enc ? enc.n : 'vacío'}.` };
}
export const CIRC3 = [{ id: 'c1', n: 'Iluminación', In: 10 }, { id: 'c2', n: 'Enchufes', In: 16 }, { id: 'c3', n: 'Cocina y lavadero', In: 16 }, { id: 'c4', n: 'Horno', In: 16 }];
function dibReparto(r, { viva = false } = {}) {
  let s = D.fondoPared(236);
  [['d1', 12, 'Diferencial 1'], ['d2', 206, 'Diferencial 2']].forEach(([id, x, t]) => {
    s += D.cuerpo(x, 14, 182, 208, { f: '#fdfefe', g: 2.2, r: 12 }) + D.din(x + 12, 26, { polos: 2, w: 54, h: 58, txt: ['25 A'], dif: true, on: !(viva && r.c3 === id) }) + texto(x + 76, 48, t, { b: true, s: 13 }) + texto(x + 76, 66, '30 mA, clase A', { s: 11.5, c: GRIS });
    const los = CIRC3.filter((c) => r[c.id] === id);
    const corta = viva && r.c3 === id; // la fuga de la lavadora abre su diferencial y apaga todo lo que cuelga de él
    los.forEach((c, i) => { s += rect(x + 12, 96 + i * 30, 158, 25, { f: corta ? '#f3d6d2' : '#e7eef6', b: corta ? D.MAL : '#94a3b8', g: 1.2 }) + texto(x + 22, 113 + i * 30, c.n, { b: true, s: 12.5 }) + texto(x + 162, 113 + i * 30, corta ? '0 A' : `${c.In} A`, { s: 12, a: 'end', c: corta ? D.MAL : GRIS }) + (viva && !corta ? corre(`M${x + 14} ${121 + i * 30} H${x + 168}`, '#e07a00', 2.4) : ''); });
    if (corta) s += D.late(D.etiqueta(x + 76, 84, 'Cortó', { f: D.MAL, a: 'start' }));
    if (!los.length) s += rect(x + 12, 96, 158, 25, { f: '#fff', b: '#94a3b8', g: 1.2, d: '5 5' }) + texto(x + 91, 113, 'Sin circuitos', { s: 12, a: 'middle', c: GRIS });
  });
  return { h: 236, cuerpo: s, alt: `Reparto de circuitos: ${CIRC3.map((c) => `${c.n} en ${r[c.id] === 'd1' ? 'diferencial 1' : r[c.id] === 'd2' ? 'diferencial 2' : 'ninguno'}`).join(', ')}.` };
}
const V3 = {
  id: 'v3', titulo: 'El corazón de la casa', sub: 'Tablero, automáticos y diferenciales', pieza: 'El tablero general',
  orden: 'Arma el tablero de la casa. Llega un alimentador de 4 mm² y salen cuatro circuitos. La iluminación es LED y van a conectar computadores y una lavadora electrónica.',
  datos: [['Alimentador', `4 mm², aguanta ${num(iz(4), 0)} A`], ['Iluminación', '1,5 mm² embutido, aguanta 14 A'], ['Enchufes', '2,5 mm² embutido, aguanta 18 A']],
  etapas: [
    {
      tipo: 'montar', titulo: 'Monta las protecciones', pide: 'Toca cada espacio del riel y elige el aparato.', boton: 'Energizar', logro: 'El tablero tiene energía y cada cable tiene quien lo proteja.',
      huecos: H3, dibujo: dibTablero, solucion: { gen: '2p25', dif: 'a30', ilu: '10', enc: '16' },
      pistas: ['El general corta los dos conductores activos: la fase y el neutro.', 'La iluminación LED y los computadores no consumen en forma senoidal. Eso cambia la clase del diferencial.', 'Compara cada automático con lo que aguanta su cable.'],
      revisar(r) {
        const [gen, dif, ilu, enc] = H3.map((h) => elegida(h, r));
        return [
          punto(gen.polos === 2, 'El general corta fase y neutro', 'Bajas el general para trabajar tranquilo, pero el neutro sigue conectado a la red. Si en la calle se cruzan los cables, ese neutro queda con tensión.', 'El tablero general de la vivienda lleva un termomagnético general omnipolar, de fase y neutro. El que está junto al medidor no cuenta como general (RIC N°10, 5.1.3.3).'),
          punto(gen.In <= iz(4), 'El general protege al alimentador', `El general deja pasar ${gen.In} A y el alimentador aguanta ${num(iz(4), 0)} A.`, 'La protección del alimentador no puede pasar la capacidad de sus conductores (RIC N°03, 5.2.2). Criterio: el general se elige igual, para no depender solo del automático del medidor.'),
          punto(dif.mA <= 30, 'Los diferenciales protegen a las personas', 'Un niño toca un cable pelado y pasan 100 mA por su cuerpo. El diferencial de 300 mA no corta.', 'Cada circuito de iluminación y enchufes lleva diferencial de 30 mA o menos (RIC N°10, 5.1.3.5).'),
          punto(dif.cl !== 'AC', 'La clase del diferencial calza con las cargas', 'La lavadora electrónica tiene una fuga con corriente continua pulsante. El diferencial clase AC no la ve y sigue conectado.', 'Con cargas no lineales el diferencial es de clase A, y de clase B si la corriente puede no pasar por cero (RIC N°05, 7.8.3). La iluminación LED y los sistemas informáticos son cargas no lineales (RIC N°03, 6.4.3).'),
          punto(dif.In >= gen.In, 'El diferencial aguanta la corriente que le llega', `Por el diferencial de ${dif.In} A pueden pasar ${gen.In} A y se quema por dentro. El día de la fuga no va a cortar.`, 'La corriente nominal del diferencial es igual o mayor que la del automático de aguas arriba, o que la suma de los de aguas abajo (RIC N°10, 5.1.3.6).'),
          punto(ilu.In <= 14, 'El automático de iluminación protege su cable', `El cable de 1,5 mm² aguanta 14 A y el automático es de ${ilu.In} A: se recalienta dentro del muro y nada corta.`, 'La corriente del automático es adecuada para lo que aguantan los conductores (RIC N°10, 5.1.3.4). Con aislación de 70 °C, embutidos y a 30 °C, los de 1,5 mm² aguantan 14 A (RIC N°04, tabla 4.4).'),
          punto(enc.In <= 18, 'El automático de enchufes protege su cable', `El cable de 2,5 mm² aguanta 18 A y el automático es de ${enc.In} A: el cable se calienta primero.`, 'La corriente del automático es adecuada para lo que aguantan los conductores (RIC N°10, 5.1.3.4). Con aislación de 70 °C, embutidos y a 30 °C, los de 2,5 mm² aguantan 18 A (RIC N°04, tabla 4.4).'),
          punto(enc.In >= 16, 'El circuito de enchufes alcanza para lo que se usa', 'Con 10 A corta cada vez que usan la estufa y la aspiradora.', 'Criterio: con 10 A caben solo 7 enchufes de 250 W y con 16 A caben 12, contando el 90 % del circuito (RIC N°10, 5.1.4.4 y 5.1.4.6).', { aviso: true }),
        ];
      },
    },
    {
      tipo: 'ubicar', titulo: 'Reparte los circuitos', pide: 'Toca un circuito y después el diferencial que lo va a proteger.', boton: 'Simular una fuga en la lavadora', logro: 'La fuga cortó un solo diferencial. El resto de la casa sigue con energía.',
      piezas: CIRC3.map((c) => ({ id: c.id, n: c.n })), cabe: 4,
      lugares: [{ id: 'd1', n: 'Diferencial 1', caja: [12, 14, 182, 208] }, { id: 'd2', n: 'Diferencial 2', caja: [206, 14, 182, 208] }],
      dibujo: dibReparto, solucion: { c1: 'd1', c2: 'd1', c3: 'd2', c4: 'd2' },
      pistas: ['Piensa qué se apaga en la casa cuando la lavadora tiene una fuga.', 'Hay un máximo de circuitos por diferencial.'],
      revisar(r) {
        const por = ['d1', 'd2'].map((d) => CIRC3.filter((c) => r[c.id] === d)); const max = Math.max(...por.map((x) => x.length)); const conLavadora = por.find((x) => x.some((c) => c.id === 'c3'));
        return [
          punto(max <= 3, 'Cada diferencial tiene 3 circuitos o menos', 'Pusiste los cuatro circuitos en el mismo diferencial.', 'De un diferencial no se derivan más de 3 circuitos (RIC N°10, 5.1.3.7).'),
          punto(max < 4, 'Una fuga apaga solo una parte de la casa', 'La lavadora tuvo una fuga y se apagó todo: la luz, el refrigerador y el internet.', 'Si un diferencial agrupa más de un circuito, no puede operar sobre el 100 % de la instalación (RIC N°10, 5.1.3.7).'),
          punto(!conLavadora.some((c) => c.id === 'c1'), 'La luz sigue prendida si falla la lavadora', 'La casa queda a oscuras justo cuando alguien va a revisar el tablero.', 'Criterio: conviene que la iluminación no comparta el diferencial con la cocina y el lavadero, que es donde aparecen más fugas. El RIC no lo exige.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['General omnipolar en el tablero de la vivienda (RIC N°10, 5.1.3.3).', 'Diferencial de 30 mA o menos (RIC N°10, 5.1.3.5), de clase A o B con cargas no lineales (RIC N°05, 7.8.3).', 'Hasta 3 circuitos por diferencial de 30 mA, y nunca toda la casa en uno solo (RIC N°10, 5.1.3.7).', 'Del diferencial a dos o más automáticos se pasa con barra o peine (RIC N°02, 6.2.4.2).'],
  enlaces: [['cableprot', 'Conductor y protección'], ['selectividad', 'Selectividad de protecciones'], ['instalacion', 'Armar el tablero de una instalación']],
};

// ============================== 4. Luz simple ==============================
const H4 = [
  { id: 'alt', n: 'Altura del interruptor', caja: [70, 60, 64, 158], ops: [{ id: '0.5', n: '0,50 m', d: 'Junto a los enchufes', m: 0.5 }, { id: '1.1', n: '1,10 m', d: 'A la altura de la mano', m: 1.1 }, { id: '1.7', n: '1,70 m', d: 'Lejos de los niños', m: 1.7 }] },
  { id: 'cab', n: 'Conductor del circuito', caja: [168, 6, 84, 40], ops: [{ id: '1', n: '1 mm²', d: 'Sobraba en la camioneta', S: 1 }, { id: '1.5', n: '1,5 mm²', d: 'Rollo nuevo', S: 1.5 }, { id: '2.5', n: '2,5 mm²', d: 'El de los enchufes', S: 2.5 }] },
  { id: 'caj', n: 'Remate del centro de luz', caja: [262, 40, 86, 46], ops: [{ id: 'colgada', n: 'Colgada de los cables', d: 'Más rápido', caja: false }, { id: 'caja', n: 'Caja de derivación con gancho', d: 'La luminaria se afirma en la caja', caja: true }] },
];
function dibPieza(r, { viva = false, hecho = false } = {}) {
  const [alt, cab, caj] = H4.map((h) => elegida(h, r)); const Y = (m) => 232 - m * 84;
  let s = `<rect width="400" height="262" fill="${hecho ? '#fdf3d6' : '#e9e6e0'}"/><rect width="400" height="28" fill="#d9cfbd"/>${linea(0, 28, 400, 28, { c: '#b89b6c', g: 2 })}<rect y="232" width="400" height="30" fill="#c9a877"/>`;
  s += rect(18, 60, 46, 172, { f: '#b98a57', b: '#7a5732', g: 2, r: 2 }) + circ(56, 150, 3.4, { f: '#f2d38b' });
  // Regla de altura
  for (const m of [0, 0.5, 1, 1.5]) s += linea(142, Y(m), 150, Y(m), { c: '#94a3b8', g: 1.4 }) + texto(154, Y(m) + 4, `${num(m)} m`, { s: 11, c: GRIS });
  s += linea(142, Y(0), 142, Y(1.8), { c: '#94a3b8', g: 1.4 });
  const yi = alt ? Y(alt.m) - 32 : 0;
  s += trazo(alt ? `M102 14 V${yi}` : 'M102 14 V60', { c: '#cbd5e1', g: 9 }) + trazo('M102 14 H305', { c: '#cbd5e1', g: 9 });
  if (cab) s += trazo(alt ? `M102 14 V${yi} M102 14 H305` : 'M102 14 H305', { c: '#1f5fbf', g: { 1: 2, 1.5: 3, 2.5: 4.4 }[cab.S] }) + D.etiqueta(210, 32, cab.n, { f: '#1f5fbf' });
  if (hecho) s += corre(`M102 ${yi} V14 H305`);
  if (alt) s += D.tecla(84, yi, { w: 36, h: 32, arriba: hecho });
  const cama = rect(232, 196, 150, 24, { f: '#8fb4d9', b: '#4d7299', r: 6 }) + rect(238, 184, 40, 18, { f: '#fff', b: '#94a3b8', r: 6 }) + rect(370, 176, 12, 56, { f: '#8a6a45', b: '#5b4327', r: 3 }) + rect(228, 214, 154, 14, { f: '#8a6a45', b: '#5b4327', r: 3 }); s += cama;
  // Colgada de sus cables, con los meses la lámpara termina en la cama
  const cae = viva && caj && !caj.caja; const foco = caj ? D.foco(305, caj.caja ? 28 : 40, { on: hecho, r: 19 }) : '';
  if (caj) s += (caj.caja ? rect(284, 8, 42, 22, { f: '#94a3b8', b: '#475569', r: 3 }) : trazo(cae ? 'M305 14 l-3 9 l5 8' : 'M305 14 V40', { c: '#1f5fbf', g: 3 })) + (cae ? D.llega(0, -92, `<g transform="translate(0 92)">${foco}</g>`, { seg: 0.7, cae: true }) + D.luego(0.7, D.chispa(305, 30, 0.9)) : foco);
  if (viva && cab && cab.S < 1.5) s += D.luego(0.8, D.chispa(102, yi + 2, 0.8) + D.etiqueta(210, 58, 'Se corta en el borne', { f: D.MAL }));
  if (viva && alt && (alt.m < 0.8 || alt.m > 1.4)) s += D.minero(206, 232, alt.m > 1.4 ? { k: 1.75, c: '#d9488b', casco: false } : { k: 2.6, c: '#3b82a6', casco: false }) + (alt.m > 1.4 ? trazo('M194 178 L150 146', { c: '#e8b58a', g: 7 }) : '') + D.etiqueta(102, yi + 50, alt.m > 1.4 ? 'No lo alcanza' : 'Muy abajo', { f: D.MAL });
  return { h: 262, cuerpo: s, alt: `Dormitorio con el interruptor a ${alt ? alt.n : 'una altura sin elegir'}, conductor ${cab ? cab.n : 'sin elegir'} y luminaria ${caj ? caj.n.toLowerCase() : 'sin elegir'}.` };
}
const B4 = {
  F: { x: 52, y: 122, n: 'F', d: 'abajo', de: 'Fase que llega a la caja' }, N: { x: 96, y: 122, n: 'N', d: 'abajo', de: 'Neutro que llega a la caja' }, PE: { x: 140, y: 122, n: 'PE', d: 'abajo', de: 'Protección que llega a la caja' },
  sL: { x: 60, y: 238, n: 'L', l: 'der', d: 'arriba', de: 'Borne L del interruptor' }, s1: { x: 124, y: 238, n: '1', l: 'der', d: 'arriba', de: 'Borne 1 del interruptor' },
  lL: { x: 262, y: 122, n: 'L', d: 'abajo', de: 'Borne L de la luminaria' }, lN: { x: 306, y: 122, n: 'N', d: 'abajo', de: 'Borne N de la luminaria' }, lPE: { x: 350, y: 122, n: 'PE', d: 'abajo', de: 'Borne de tierra de la luminaria' },
};
// Luminaria con su ampolleta arriba y los bornes abajo, para que los cables no la tapen
const luminaria = (x, y, on) => D.cuerpo(x, y, 148, 134, { f: on ? '#fff8df' : '#f1f5f9', b: '#94a3b8', r: 10 }) + texto(x + 10, y + 18, 'Luminaria', { s: 12, b: true }) + D.foco(x + 92, y, { on, r: 22, alto: 8 });
const dice = (x, t) => (t ? D.etiqueta(x, 89, t, { f: D.MAL }) : '');
// Con dos interruptores: cada uno, movido solo, cambia la luz
const cadaUno = ([q, r, s, t]) => q.on !== r.on && q.on !== s.on && r.on !== t.on && s.on !== t.on;
// Qué se nota en la luminaria con cada posición de los interruptores. ahora: cómo está en este momento
const avisoLuz = (r, todas, ahora) => (ahora.corto ? '' : todas.some((e) => e.corto) ? 'Corto en otra posición' : !todas.some((e) => e.on) ? 'No prende' : todas.every((e) => e.on) ? 'No se apaga' : todas.length > 2 && !cadaUno(todas) ? 'No siempre prende' : !ahora.on && ahora.conFase ? 'Apagada, con 220 V' : redes(r).juntos('lPE', 'PE') ? '' : 'Carcasa sin tierra');
function dibSimple(r, { mandos = {}, viva = false } = {}) {
  const cerrado = !!mandos.s; const e = viva ? estadoLuz(r, cerrado) : {};
  let s = D.fondoPared(336) + D.cuerpo(22, 82, 148, 62, { f: '#f1f5f9', b: '#94a3b8', r: 10 }) + texto(96, 72, 'Caja: viene del tablero', { s: 12, a: 'middle', b: true });
  s += luminaria(232, 10, e.on) + (viva ? dice(300, avisoLuz(r, [estadoLuz(r, false), estadoLuz(r, true)], e)) : '');
  // Interruptor por atrás, con su contacto
  s += D.cuerpo(30, 216, 124, 104, { f: '#eef2f6', r: 10 }) + linea(60, 247, 60, 274, { g: 2.4 }) + linea(124, 247, 124, 274, { g: 2.4 }) + linea(60, 274, cerrado ? 122 : 112, cerrado ? 274 : 254, { g: 4, c: cerrado ? D.BIEN : TINTA }) + circ(60, 274, 3.4, { f: TINTA }) + circ(124, 274, 3.4, { f: TINTA }) + texto(92, 308, 'Interruptor 9/12', { s: 12.5, a: 'middle', b: true });
  if (e.corto) s += D.chispa(190, 190, 1.8);
  return { h: 336, cuerpo: s, alt: `Caja, interruptor y luminaria con ${r.length} cables. Interruptor ${cerrado ? 'cerrado' : 'abierto'}, luz ${e.on ? 'encendida' : 'apagada'}.` };
}
// Estado de una luz con su interruptor abierto o cerrado
export function estadoLuz(cs, cerrado) {
  const red = redes(cs, cerrado ? [['sL', 's1']] : []);
  const corto = red.juntos('F', 'N') || red.juntos('F', 'PE');
  const directa = red.juntos('lL', 'F') && red.juntos('lN', 'N'); const invertida = red.juntos('lL', 'N') && red.juntos('lN', 'F');
  return { corto, on: !corto && (directa || invertida), conFase: red.juntos('lL', 'F') || red.juntos('lN', 'F') };
}
// Colores de un circuito de luz: fase azul, neutro blanco, protección verde y retorno de otro color
function coloresLuz(r) {
  const red = redes(r); const mal = [...malColor(r, red, 'N', ['N']), ...malColor(r, red, 'PE', ['PE']), ...malColor(r, red, 'F', ['F'])];
  const retorno = r.filter((c) => !['N', 'PE', 'F'].some((b) => red.juntos(c.a, b)) && ['N', 'PE'].includes(c.k));
  return punto(!mal.length && !retorno.length, 'Cada conductor lleva su color', 'El próximo que abra la caja va a creer que un cable con tensión es neutro o tierra.', 'Fase 1 azul, fase 2 negro, fase 3 rojo, neutro blanco y protección verde o verde con amarillo (RIC N°04, 5.32). El verde es solo para protección (RIC N°04, 5.33).');
}
const PE_LUZ = (ok) => punto(ok, 'La luminaria tiene su tierra', 'La fase toca la carcasa metálica y la lámpara queda con 220 V. El primero que la toque recibe la descarga.', 'Todos los centros de iluminación llevan conductor de protección (RIC N°10, 5.1.2.13).');
const V4 = {
  id: 'v4', titulo: 'La primera luz', sub: 'Interruptor simple (9/12)', pieza: 'La luz del dormitorio',
  orden: 'La dueña quiere dormir esta noche en su pieza. Monta el interruptor y la luminaria del dormitorio y cabléalos.',
  datos: [['Circuito', 'Iluminación, 10 A'], ['Interruptor', '9/12, de un polo']],
  etapas: [
    {
      tipo: 'montar', titulo: 'Monta los aparatos', pide: 'Toca cada recuadro y elige cómo queda.', boton: 'Revisar el montaje', logro: 'La luminaria quedó firme y el interruptor, a la mano.',
      huecos: H4, dibujo: dibPieza, solucion: { alt: '1.1', cab: '1.5', caj: 'caja' },
      pistas: ['La altura del interruptor se mide desde su punto más bajo hasta el piso terminado.', 'Los cables llevan corriente, no peso.'],
      revisar(r) {
        const [alt, cab, caj] = H4.map((h) => elegida(h, r));
        return [
          punto(alt.m >= 0.8 && alt.m <= 1.4, 'El interruptor queda a la altura correcta', alt.m < 0.8 ? 'Hay que agacharse a oscuras para prender la luz.' : 'Una niña o una persona en silla de ruedas no lo alcanza.', 'El interruptor va entre 0,80 m y 1,40 m, medidos desde su punto más bajo hasta el piso terminado, y desde donde se vea su efecto (RIC N°10, 5.1.2.4).'),
          punto(cab.S >= 1.5, 'El conductor tiene la sección mínima', 'El conductor de 1 mm² trabaja al límite con 10 A y se corta fácil al apretarlo en el borne.', 'En los circuitos de iluminación el mínimo es 1,5 mm² (RIC N°04, 5.4).'),
          punto(cab.S < 1.5 ? null : cab.S === 1.5, 'El cable tiene la sección justa', 'Cumple, pero 2,5 mm² es más caro y más difícil de meter en la caja del interruptor.', 'Criterio: para un circuito de 10 A con pocas luces LED alcanza con 1,5 mm².', { aviso: true }),
          punto(caj.caja, 'La luminaria está sujeta a su caja', 'Con los meses el cable se estira, la aislación se corta en el borde y la lámpara cae sobre la cama.', 'Los conductores no pueden sostener la luminaria (RIC N°10, 5.1.2.11). El centro de luz termina en una caja de derivación, salvo las luminarias embutidas (RIC N°10, 5.1.2.12).'),
        ];
      },
    },
    {
      tipo: 'cablear', titulo: 'Cablea la luz', pide: 'Elige el conductor y toca los dos bornes que une. Después energiza y prueba el interruptor.', boton: 'Energizar', logro: 'Hay luz en la pieza. Mueve el interruptor para apagarla y prenderla.',
      bornes: B4, hilos: ['F', 'N', 'PE', 'R'], dibujo: dibSimple, mandos: [{ id: 's', n: 'Interruptor' }], mandos0: { s: true },
      solucion: [{ a: 'F', b: 'sL', k: 'F' }, { a: 's1', b: 'lL', k: 'R' }, { a: 'N', b: 'lN', k: 'N' }, { a: 'PE', b: 'lPE', k: 'PE' }],
      vivos: (r, m) => (estadoLuz(r, !!m.s).corto ? [] : corrientes(r, { F: 220, N: 0, PE: 0 }, [['lL', 'lN', 5000]], m.s ? [['sL', 's1']] : [])),
      pistas: ['La fase pasa primero por el interruptor. Al cable que vuelve a la luminaria se le llama retorno.', 'El neutro va directo a la luminaria.', 'La luminaria tiene tres bornes. Úsalos todos.'],
      revisar(r) {
        const on = estadoLuz(r, true); const off = estadoLuz(r, false); const red = redes(r);
        const manda = on.on && !off.on;
        return [
          punto(!on.corto && !off.corto, 'El circuito está libre de cortos', '¡Chispazo! La fase quedó unida directo con el neutro o con la tierra. El automático corta apenas lo subes.', 'La aislación se mide entre fase, neutro y protección (RIC N°19, 7.3.1), antes de la puesta en servicio (RIC N°19, sección 8). Este corto ya se nota con un probador de continuidad.'),
          punto(on.corto || off.corto ? null : on.on, 'La luz prende', 'Subes el interruptor y no pasa nada: falta un tramo del camino entre la fase, la luminaria y el neutro.', 'Criterio: sigue el camino con el dedo. Tiene que ir del tablero al interruptor, a la luminaria y volver por el neutro.'),
          punto(on.on ? manda : null, 'El interruptor la apaga', 'La luz queda prendida siempre: el interruptor no está en el camino.', 'Cada centro de luz de la vivienda tiene su propio interruptor (RIC N°10, 5.2.2 a).'),
          punto(manda ? !off.conFase : null, 'El interruptor corta la fase', 'La luz se apaga, pero el portalámparas queda con 220 V. Quien cambie la ampolleta recibe la descarga.', 'Criterio: el interruptor corta la fase, nunca el neutro. Se comprueba con el ensayo de polaridad (RIC N°19, 7.8.1).'),
          PE_LUZ(red.juntos('lPE', 'PE')),
          coloresLuz(r),
        ];
      },
    },
  ],
  aprendiste: ['Interruptor entre 0,80 m y 1,40 m del piso (RIC N°10, 5.1.2.4).', 'Criterio: la fase pasa por el interruptor y el neutro va directo. Se comprueba con el ensayo de polaridad (RIC N°19, 7.8.1).', 'Toda luminaria lleva su conductor de protección (RIC N°10, 5.1.2.13).', 'Las uniones van dentro de cajas (RIC N°10, 5.1.2.2).'],
  enlaces: [['esquemas/interruptor-simple', 'Esquema del 9/12'], ['colores', 'Código de colores']],
};

// ============================== 5. Escalera ==============================
const OPS5 = [{ id: '9/12', n: '9/12', d: 'Simple: prende y apaga desde un punto' }, { id: '9/15', n: '9/15', d: 'Doble: dos luces desde un punto' }, { id: '9/24', n: '9/24', d: 'De combinación: cambia entre dos salidas' }];
const H5 = [{ id: 'aba', n: 'Interruptor de abajo', caja: [36, 178, 56, 70], ops: OPS5 }, { id: 'arr', n: 'Interruptor de arriba', caja: [312, 34, 56, 70], ops: OPS5 }];
function dibEscala(r, { viva = false, hecho = false } = {}) {
  const escena = (on) => {
    let s = `<rect width="400" height="270" fill="${on ? '#fdf3d6' : '#e9e6e0'}"/><rect y="252" width="400" height="18" fill="#c9a877"/>`;
    let p = 'M100 252'; for (let i = 0; i < 7; i++) p += ` V${252 - (i + 1) * 20} H${100 + (i + 1) * 28}`;
    s += trazo(`${p} H400 V270 H100 Z`, { c: '#7a5732', g: 2, f: '#d9b98a' }) + trazo('M88 214 L286 72 H396', { c: '#7a5732', g: 5 });
    for (let i = 0; i < 7; i++) s += linea(112 + i * 28, 252 - (i + 1) * 20, 112 + i * 28, 252 - (i + 1) * 20 - 36, { c: '#7a5732', g: 2 });
    // El ducto une los dos puntos con la luz del centro
    s += trazo('M64 184 V9 H340 V40', { c: '#cbd5e1', g: 8 }) + (on ? corre('M64 184 V9 H196', '#e07a00', 2.4) + corre('M340 40 V9 H204', '#e07a00', 2.4) : '');
    s += D.foco(200, 0, { on, r: 20, alto: 20 });
    for (const h of H5) { const o = elegida(h, r); const [x, y] = h.caja; if (o) s += D.tecla(x + 6, y + 6, { w: 44, h: 44 }) + D.etiqueta(x + 28, y + 66, o.n); }
    return s;
  };
  // Con un simple o un doble, alguien la apaga abajo y arriba queda a oscuras
  const s = viva && !hecho ? escena(true) + D.luego(1.4, `${escena(false)}<rect width="400" height="270" fill="${D.NOCHE}" opacity="0.5"/>${D.minero(386, 112, { c: '#7c5cc4', casco: false })}${trazo('M380 82 L364 66', { c: '#e8b58a', g: 4 })}${D.etiqueta(104, 108, 'Alguien quedó a oscuras', { f: D.MAL, s: 12.5 })}`) : escena(hecho);
  return { h: 270, cuerpo: s, alt: `Escalera con una luz al centro. Interruptor de abajo: ${r.aba || 'sin elegir'}. Interruptor de arriba: ${r.arr || 'sin elegir'}.` };
}
const B5 = {
  F: { x: 40, y: 122, n: 'F', d: 'abajo', de: 'Fase del tablero' }, N: { x: 80, y: 122, n: 'N', d: 'abajo', de: 'Neutro del tablero' }, PE: { x: 120, y: 122, n: 'PE', d: 'abajo', de: 'Protección del tablero' },
  aL: { x: 46, y: 256, n: 'L', l: 'der', d: 'arriba', de: 'Borne L del interruptor de abajo' }, a1: { x: 94, y: 256, n: '1', l: 'der', d: 'arriba', de: 'Borne 1 del interruptor de abajo' }, a2: { x: 142, y: 256, n: '2', l: 'der', d: 'arriba', de: 'Borne 2 del interruptor de abajo' },
  b1: { x: 252, y: 256, n: '1', l: 'der', d: 'arriba', de: 'Borne 1 del interruptor de arriba' }, b2: { x: 300, y: 256, n: '2', l: 'der', d: 'arriba', de: 'Borne 2 del interruptor de arriba' }, bL: { x: 348, y: 256, n: 'L', l: 'der', d: 'arriba', de: 'Borne L del interruptor de arriba' },
  lL: { x: 268, y: 122, n: 'L', d: 'abajo', de: 'Borne L de la luminaria' }, lN: { x: 312, y: 122, n: 'N', d: 'abajo', de: 'Borne N de la luminaria' }, lPE: { x: 356, y: 122, n: 'PE', d: 'abajo', de: 'Borne de tierra de la luminaria' },
};
export function estadoEscala(cs, a, b) {
  const red = redes(cs, [['aL', a ? 'a2' : 'a1'], ['bL', b ? 'b2' : 'b1']]);
  const corto = red.juntos('F', 'N') || red.juntos('F', 'PE');
  const on = !corto && ((red.juntos('lL', 'F') && red.juntos('lN', 'N')) || (red.juntos('lL', 'N') && red.juntos('lN', 'F')));
  return { corto, on, conFase: red.juntos('lL', 'F') || red.juntos('lN', 'F') };
}
function dibCombinacion(r, { mandos = {}, viva = false } = {}) {
  const a = !!mandos.a; const b = !!mandos.b; const e = viva ? estadoEscala(r, a, b) : {};
  let s = D.fondoPared(356) + D.cuerpo(16, 82, 128, 62, { f: '#f1f5f9', b: '#94a3b8', r: 10 }) + texto(80, 72, 'Viene del tablero', { s: 12, a: 'middle', b: true });
  s += luminaria(238, 10, e.on) + (viva ? dice(312, avisoLuz(r, COMBOS.map(([x, y]) => estadoEscala(r, x, y)), e)) : '');
  const inter = (x, L, u, d, pos, t) => D.cuerpo(x, 234, 156, 106, { f: '#eef2f6', r: 10 }) + [L, u, d].map((q) => linea(q, 265, q, q === L ? 304 : 278, { g: 2.4 })).join('') + linea(L, 304, (u + d) / 2, 304, { g: 2.4 }) + linea((u + d) / 2, 304, pos ? d : u, 280, { g: 4, c: D.BIEN }) + circ((u + d) / 2, 304, 3.4, { f: TINTA }) + texto(x + 78, 330, t, { s: 12.5, a: 'middle', b: true });
  s += inter(20, 46, 94, 142, a, 'Abajo, 9/24') + inter(226, 348, 252, 300, b, 'Arriba, 9/24');
  if (e.corto) s += D.chispa(200, 190, 1.8);
  return { h: 356, cuerpo: s, alt: `Dos interruptores 9/24 y una luminaria con ${r.length} cables. Luz ${e.on ? 'encendida' : 'apagada'}.` };
}
const COMBOS = [[0, 0], [0, 1], [1, 0], [1, 1]];
const V5 = {
  id: 'v5', titulo: 'Arriba y abajo', sub: 'Escalera con dos interruptores (9/24)', pieza: 'La luz de la escalera',
  orden: 'La escalera tiene una luz al centro. Hay que prenderla abajo y apagarla arriba, y al revés.',
  datos: [['Circuito', 'Iluminación, 1,5 mm²'], ['Puntos de mando', '2']],
  etapas: [
    {
      tipo: 'montar', titulo: 'Elige los interruptores', pide: 'Toca cada punto y elige qué interruptor va.', boton: 'Probar', logro: 'Los dos puntos pueden mandar la misma luz.', huecos: H5, dibujo: dibEscala, solucion: { aba: '9/24', arr: '9/24' },
      pistas: ['Los dos puntos hacen el mismo trabajo, así que llevan el mismo aparato.', 'Hace falta uno con tres bornes: la corriente entra por uno y sale por cualquiera de los otros dos.'],
      revisar: (r) => H5.map((h) => punto(r[h.id] === '9/24', `El ${minus(h.n)} es de combinación`, r[h.id] === '9/12' ? 'Con un simple, si alguien apaga abajo ya no hay cómo prender desde arriba.' : 'El doble maneja dos luces distintas, no una luz desde dos lados.', 'Criterio: para mandar una luz desde dos puntos se usan dos interruptores 9/24. El RIC pide que cada centro tenga su interruptor (RIC N°10, 5.2.2 a) y que se vea su efecto (RIC N°10, 5.1.2.4), pero no fija el modelo.')),
    },
    {
      tipo: 'cablear', titulo: 'Cablea la combinación', pide: 'Lleva la fase al primer interruptor, une los dos con los viajeros y cierra el camino por la luminaria.', boton: 'Energizar', logro: 'La escalera tiene luz desde abajo y desde arriba. Mueve los dos y pruébala.',
      bornes: B5, hilos: ['F', 'N', 'PE', 'V', 'R'], dibujo: dibCombinacion, mandos: [{ id: 'a', n: 'Abajo' }, { id: 'b', n: 'Arriba' }],
      solucion: [{ a: 'F', b: 'aL', k: 'F' }, { a: 'a1', b: 'b1', k: 'V' }, { a: 'a2', b: 'b2', k: 'V' }, { a: 'bL', b: 'lL', k: 'R' }, { a: 'N', b: 'lN', k: 'N' }, { a: 'PE', b: 'lPE', k: 'PE' }],
      vivos: (r, m) => (estadoEscala(r, !!m.a, !!m.b).corto ? [] : corrientes(r, { F: 220, N: 0, PE: 0 }, [['lL', 'lN', 5000]], [['aL', m.a ? 'a2' : 'a1'], ['bL', m.b ? 'b2' : 'b1']])),
      pistas: ['Los viajeros son los dos cables que unen los bornes 1 y 2 de un interruptor con los del otro.', 'La fase entra por el L de un interruptor y sale por el L del otro.', 'El neutro no pasa por ningún interruptor.'],
      revisar(r) {
        const est = COMBOS.map(([a, b]) => estadoEscala(r, a, b)); const corto = est.some((e) => e.corto); const algunaOn = est.some((e) => e.on);
        const cambia = cadaUno(est);
        const red = redes(r, [['aL', 'a1'], ['bL', 'b1']]);
        return [
          punto(!corto, 'Las cuatro posiciones están libres de cortos', '¡Chispazo! En una de las cuatro posiciones la fase queda unida con el neutro o con la tierra.', 'Criterio: con dos interruptores hay cuatro posiciones. Se prueban las cuatro sin tensión, midiendo continuidad, antes de energizar.'),
          punto(corto ? null : algunaOn, 'La luz prende', 'No prende en ninguna de las cuatro posiciones: el camino está cortado.', 'Criterio: sigue el camino desde la fase. Entra por un L, pasa por un viajero, sale por el otro L y llega a la luminaria.'),
          punto(algunaOn ? cambia : null, 'Cualquiera de los dos prende y apaga', 'Funciona solo si el otro interruptor está en cierta posición. Alguien queda a oscuras a mitad de la escalera.', 'Criterio: en una combinación, mover cualquiera de los dos interruptores siempre cambia la luz.'),
          punto(algunaOn ? est.every((e) => e.on || !e.conFase) : null, 'La luminaria queda sin tensión al apagarla', 'La luz se apaga, pero el portalámparas sigue con 220 V porque cortaste el neutro.', 'Criterio: los interruptores cortan la fase, nunca el neutro. Se comprueba con el ensayo de polaridad (RIC N°19, 7.8.1).'),
          PE_LUZ(red.juntos('lPE', 'PE')),
          coloresLuz(r),
        ];
      },
    },
  ],
  aprendiste: ['Criterio: dos interruptores 9/24 unidos por dos viajeros mandan una luz desde dos puntos.', 'Criterio: la fase entra por un común y sale por el otro. El neutro va directo a la luminaria.', 'La polaridad se comprueba con su ensayo (RIC N°19, 7.8.1).', 'Criterio: los viajeros y el retorno no tienen color en el RIC. No uses blanco ni verde y marca las puntas.'],
  enlaces: [['esquemas/escalera', 'Esquema del 9/24'], ['fallas-casa', 'Fallas domiciliarias']],
};

export const VIVIENDA_1 = [V1, V2, V3, V4, V5];
