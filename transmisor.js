// Conexión de transmisores de temperatura de cabezal a 2 hilos (lazo de 4-20 mA): bornes por modelo, dibujo y tablas.
// La numeración y la polaridad cambian entre marcas. Cada borne sale de la figura de la hoja de datos citada en `hoja`,
// nunca de otro modelo. Solo las hojas de Endress+Hauser dan los colores de la PT100: en las demás, rojo y blanco son los
// de la IEC 60751 (con 3 hilos, el par es rojo). El RIC no trata esta conexión: lo que sí pide está en RIC_TRANSMISOR.
// Dibujo propio con currentColor, como bornes.js: se ve en tema claro y oscuro.
import { etiqueta } from './diagramas.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (x, d = 2) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: d });

export const SENSORES_TX = {
  tc: { nombre: 'Termocupla', boton: 'Termocupla' },
  mv: { nombre: 'Señal en mV', boton: 'mV' },
  rtd2: { nombre: 'PT100 de 2 hilos', boton: 'PT100 2 hilos' },
  rtd3: { nombre: 'PT100 de 3 hilos', boton: 'PT100 3 hilos' },
  rtd4: { nombre: 'PT100 de 4 hilos', boton: 'PT100 4 hilos' },
};

// orden: bornes del sensor de izquierda a derecha en el dibujo (null: no hay borne en ese lugar)
// lazo: bornes + y −. tc y mv: { mas, menos }. rtd: { rojo, blanco } con los bornes de cada lado, y puente si lo pide
// carga: resistencia máxima del lazo = (V − Vmin) / I. notas: solo lo que dice la hoja de ese modelo
export const TRANSMISORES = [
  {
    id: 'novus', marca: 'Novus', modelo: 'TxBlock-USB', orden: ['3', '4', '5', '6'], lazo: { mas: '2', menos: '1' },
    con: {
      tc: { mas: '4', menos: '5' }, mv: { mas: '4', menos: '5', rango: '0 a 50 mV' },
      rtd2: { rojo: ['4'], blanco: ['5'], puente: ['3', '4'] }, rtd3: { rojo: ['3', '4'], blanco: ['5'] }, rtd4: { rojo: ['3', '4'], blanco: ['5', '6'] },
    },
    notas: { rtd2: 'Con 2 hilos, el manual pide que el cable de la PT100 mida menos de 30 cm.' },
    V: [10, 35], carga: { Vmin: 10, I: 0.02 }, seccion: '0,14 a 1,5 mm²', apriete: '0,8 Nm', aislacion: 'No', falla: 'menos de 3,6 mA o más de 22 mA', hilo: 'hasta 25 Ω', fabrica: 'PT100 de 3 hilos, 0 a 100 °C',
    hoja: { txt: 'Manual V1.0x J, figuras 2, 3, 4, 6 y 7', url: 'https://cdn.shopify.com/s/files/1/2586/3536/files/manual_txblock_transmitter_usb_4-20ma_v10x_i_en.pdf' },
  },
  {
    id: 'tmt71', marca: 'Endress+Hauser', modelo: 'TMT71', orden: ['6', '5', '4', '3'], lazo: { mas: '1', menos: '2' },
    con: {
      tc: { mas: '5', menos: '6' }, mv: { mas: '5', menos: '6', rango: '−20 a 100 mV' },
      rtd2: { rojo: ['6'], blanco: ['4'] }, rtd3: { rojo: ['6', '5'], blanco: ['4'] }, rtd4: { rojo: ['6', '5'], blanco: ['4', '3'] },
    },
    notas: { rtd2: 'Con 2 hilos se puede descontar el cable en la programación, de 0 a 30 Ω.', tc: 'Si la unión fría se mide con una PT100 externa de 2 hilos, esa PT100 va en los bornes 4 y 6.' },
    V: [10, 36], seccion: 'hasta 2,5 mm² con tornillo', apriete: '0,35 Nm como máximo', aislacion: 'Sí, 2 kV CA por 1 min', falla: '3,6 mA o menos, o 21 mA o más', hilo: 'hasta 50 Ω',
    hoja: { txt: 'TI01393T/ES 05.26, figura 3', url: 'https://bdih-download.endress.com/file/16b1047f39deda0e9f8990fdafbf7fc9/TI01393TES_0526-00.pdf' },
  },
  {
    id: 'tmt180', marca: 'Endress+Hauser', modelo: 'TMT180', orden: ['6', '5', '4', '3'], lazo: { mas: '1', menos: '2' },
    con: { rtd2: { rojo: ['6'], blanco: ['3'] }, rtd3: { rojo: ['6', '5'], blanco: ['3'] }, rtd4: { rojo: ['6', '5'], blanco: ['4', '3'] } },
    notas: { rtd2: 'Con 2 hilos se puede descontar el cable en la programación, de 0 a 20 Ω.' },
    V: [10, 35], carga: { Vmin: 10, I: 0.022 }, seccion: 'hasta 1,75 mm², o 1,5 mm² con terminal', falla: '3,6 mA o menos, o 21 mA o más', hilo: 'hasta 11 Ω',
    hoja: { txt: 'TI00088R/ES 16.21, figura 1', url: 'https://bdih-download.endress.com/file/005056A5E3831EED8ECA453F71263662/TI00088RES_1621-00.pdf' },
  },
  {
    id: 'wika', marca: 'WIKA', modelo: 'T32.1S', orden: ['1', '2', '3', '4'], lazo: { mas: '+', menos: '−' },
    con: {
      tc: { mas: '1', menos: '4' }, mv: { mas: '1', menos: '4', rango: '−500 a 1.800 mV' },
      rtd2: { rojo: ['3'], blanco: ['2'] }, rtd3: { rojo: ['3', '4'], blanco: ['2'] }, rtd4: { rojo: ['3', '4'], blanco: ['1', '2'] },
    },
    notas: {},
    V: [10.5, 42], carga: { Vmin: 10.5, I: 0.023, nota: 'sin HART' }, seccion: '0,14 a 2,5 mm² rígido, o hasta 1,5 mm² con terminal', aislacion: 'Sí, 1.200 V CA por 1 s', falla: 'menos de 3,6 mA o más de 21 mA', hilo: 'hasta 50 Ω', fabrica: 'conexión de 3 hilos, 0 a 150 °C',
    hoja: { txt: 'Hoja TE 32.04, 12/2023, página 7', url: 'https://www.ics-schneider.de/wp-content/uploads/2023/08/ds_te3204_en_co.pdf' },
  },
  {
    id: 'pr5333', marca: 'PR electronics', modelo: '5333A', orden: ['3', '4', null, '6'], lazo: { mas: '1', menos: '2' },
    con: { rtd2: { rojo: ['3'], blanco: ['6'], puente: ['3', '4'] }, rtd3: { rojo: ['3', '4'], blanco: ['6'] } },
    notas: {},
    V: [8, 35], carga: { Vmin: 8, I: 0.023 }, seccion: 'hasta 1,5 mm² flexible', apriete: '0,4 Nm', falla: '3,5 mA o 23 mA', hilo: 'hasta 10 Ω',
    hoja: { txt: 'Manual 5333V118-BR, página 7', url: 'https://www.prelectronics.com/filearkiv/pdf-ftp/5300_series/5333/manual/arkiv/5333v118_br.pdf' },
  },
];

export const transmisorPorId = (id) => TRANSMISORES.find((t) => t.id === id);
export const nombreTx = (t) => `${t.marca} ${t.modelo}`;
export const sensoresDe = (t) => Object.keys(SENSORES_TX).filter((s) => t.con[s]);
// Todos aceptan la PT100 de 3 hilos: es la que se muestra si el modelo no acepta el sensor elegido
export const sensorValido = (t, s) => (t.con[s] ? s : 'rtd3');
export const queAcepta = (t) => (t.con.tc ? '' : t.con.rtd4 ? 'solo PT100' : 'solo PT100 de 2 y 3 hilos');
// Resistencia máxima del lazo (entrada, indicadores y cable) con una fuente de V volts
export const cargaMax = (t, V) => (t.carga ? (V - t.carga.Vmin) / t.carga.I : null);

const usados = (c) => [c.mas, c.menos, ...(c.rojo || []), ...(c.blanco || []), ...(c.puente || [])].filter(Boolean);
export const libresTx = (t, s) => t.orden.filter((b) => b && !usados(t.con[s]).includes(b));

const borneLazo = (t, k) => { const signo = k === 'mas' ? '+' : '−'; return t.lazo[k] === signo ? signo : `${t.lazo[k]} (${signo})`; };

// Qué cable va en cada borne: [cable, borne]. Primero el sensor y después el lazo
export function conexionesSensor(t, s) {
  const c = t.con[s];
  if (c.mas) {
    const de = s === 'tc' ? 'de la termocupla' : 'de la señal';
    return [[`Positivo (+) ${de}`, c.mas], [`Negativo (−) ${de}`, c.menos]];
  }
  const cable = (bornes, uno, dos) => [bornes.length > 1 ? dos : uno, bornes.join(' y ')];
  return [cable(c.rojo, 'Rojo', 'Los dos rojos'), cable(c.blanco, 'Blanco', 'Los dos blancos'), ...(c.puente ? [['Puente', c.puente.join(' con ')]] : [])];
}
export const conexionesLazo = (t) => [['Fuente +', borneLazo(t, 'mas')], ['Entrada analógica +', borneLazo(t, 'menos')], ['Entrada analógica −', 'Fuente − (0 V)']];

// Texto de la conexión para lectores de pantalla y para las pruebas
export const descripcionTx = (t, s) => `${nombreTx(t)}, ${SENSORES_TX[s].nombre}. ${[...conexionesSensor(t, s), ...conexionesLazo(t)].map(([a, b]) => `${a}: ${b}`).join('; ')}`;

// ---------- Dibujo ----------
const CX = 160; const CY = 164; const R = 70; const RB = 11; // cuerpo del transmisor y radio de los bornes
const PX = [114, 136.5, 183.5, 206]; const PY = [146, 120, 120, 146]; // bornes del sensor
const LX = [134, 186]; const LY = 206; // bornes + y − del lazo
const YS = 40; // altura del sensor

const camino = (d, clase) => `<path d="${d}" class="${clase}"/>`;
const texto = (x, y, t, clase = '') => `<text x="${x}" y="${y}"${clase ? ` class="${clase}"` : ''}>${esc(t)}</text>`;
const punto = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" class="no"/>`;
// El hilo blanco lleva un borde gris para que se vea sobre fondo claro
const hilo = (d, color) => (color === 'blanco' ? camino(d, 'bb') + camino(d, 'bl') : camino(d, 'ro'));

function dibujoPT100(c, pos) {
  const lado = (bornes, extremo, color, izq) => {
    const orden = [...bornes].sort((a, b) => Math.abs(pos[b][0] - CX) - Math.abs(pos[a][0] - CX)); // primero el más lejano
    const [xo, yo] = pos[orden[0]];
    let g = hilo(`M${extremo} ${YS}H${xo}V${yo - RB}`, color);
    for (const b of orden.slice(1)) g += hilo(`M${pos[b][0]} ${YS}V${pos[b][1] - RB}`, color) + punto(pos[b][0], YS);
    return g + texto(xo + (izq ? -8 : 8), 84, color, izq ? 'fi c' : 'in c');
  };
  const rojoIzq = pos[c.rojo[0]][0] < pos[c.blanco[0]][0];
  const [a, b] = rojoIzq ? ['rojo', 'blanco'] : ['blanco', 'rojo'];
  const n = c.rojo.length + c.blanco.length;
  let g = lado(c[a], CX - 18, a, true) + lado(c[b], CX + 18, b, false);
  g += `<rect x="${CX - 18}" y="${YS - 8}" width="36" height="16" rx="2" class="bo"/>${texto(CX, 20, `PT100 de ${n} hilos`)}`;
  if (c.puente) {
    const [[x1, y1], [x2, y2]] = c.puente.map((p) => pos[p]);
    g += camino(`M${x1} ${y1}Q${x2 + 1} ${y1 + 2} ${x2} ${y2}`, 'pu') + texto(CX + 3, y1 - 1, 'puente', 'c');
  }
  return g;
}

function dibujoPolar(c, pos, s) {
  const [x1, y1] = pos[c.mas]; const [x2, y2] = pos[c.menos];
  const xm = (x1 + x2) / 2; const izq = x1 < x2;
  const signos = texto(x1 + (izq ? -10 : 10), 88, '+', 's') + texto(x2 + (izq ? 10 : -10), 88, '−', 's');
  if (s === 'tc') {
    return `${camino(`M${x1} ${y1 - RB}V68L${xm} 38`, 'po')}${camino(`M${x2} ${y2 - RB}V68L${xm} 38`, 'ne')}${punto(xm, 38, 4.5)}${texto(xm, 22, 'Termocupla')}${signos}`;
  }
  const r = 15; const medio = Math.abs(x2 - x1) / 2;
  const cable = (x, y) => (medio > r ? `M${x} ${y - RB}V${YS}H${xm + Math.sign(x - xm) * r}` : `M${x} ${y - RB}V${Math.round((YS + Math.sqrt(r * r - medio * medio)) * 10) / 10}`);
  return `${camino(cable(x1, y1), 'po')}${camino(cable(x2, y2), 'po')}<circle cx="${xm}" cy="${YS}" r="${r}" class="bo"/>${texto(xm, YS + 4, 'mV')}${texto(xm, 18, c.rango)}${signos}`;
}

export function svgTransmisor(t, s) {
  const c = t.con[s];
  const pos = {};
  t.orden.forEach((b, i) => { if (b) pos[b] = [PX[i], PY[i]]; });
  const libres = libresTx(t, s);
  const flecha = (x, y, der) => `<path d="M${x} ${y - 4.5}l${der ? 8 : -8} 4.5l${der ? -8 : 8} 4.5z" class="fl"/>`;

  let g = `<circle cx="${CX}" cy="${CY}" r="${R}" class="cu"/><circle cx="${CX}" cy="${CY}" r="10" class="bo"/><circle cx="${CX - 58}" cy="${CY + 8}" r="4.5" class="ag"/><circle cx="${CX + 58}" cy="${CY + 8}" r="4.5" class="ag"/>`;
  g += texto(237, 160, t.marca, 'in m') + texto(237, 173, t.modelo, 'in m');
  g += c.mas ? dibujoPolar(c, pos, s) : dibujoPT100(c, pos);
  // Bornes del sensor: los que quedan sin conectar van con línea cortada
  for (const [b, [x, y]] of Object.entries(pos)) {
    const libre = libres.includes(b);
    g += `<circle cx="${x}" cy="${y}" r="${RB}" class="${libre ? 'li' : 'bo'}"/>${texto(x, y + 4.5, b, libre ? 'n lt' : 'n')}`;
  }
  // Lazo: fuente + al borne +, borne − a la entrada, y la entrada vuelve a la fuente
  g += camino(`M66 272V250H${LX[0]}V${LY + RB}`, 'lz') + camino(`M${LX[1]} ${LY + RB}V250H254V272`, 'lz') + camino('M254 312V334H66V312', 'lz');
  g += flecha(98, 250, true) + flecha(218, 250, true) + flecha(164, 334, false);
  ['mas', 'menos'].forEach((k, i) => {
    const signo = k === 'mas' ? '+' : '−'; const n = t.lazo[k];
    g += `<circle cx="${LX[i]}" cy="${LY}" r="${RB}" class="bo"/>${texto(LX[i], LY + (n === signo ? 5.5 : 4.5), n, n === signo ? 's' : 'n')}`;
    if (n !== signo) g += texto(LX[i] + (i ? 19 : -19), LY + 5, signo, 's');
  });
  g += `<rect x="14" y="272" width="104" height="40" rx="6" class="bo"/><rect x="202" y="272" width="104" height="40" rx="6" class="bo"/>`;
  g += texto(66, 289, 'Fuente') + texto(66, 303, '24 V CC', 'd') + texto(254, 289, 'Entrada 4-20 mA') + texto(254, 303, 'PLC o indicador', 'd');
  g += texto(54, 267, '+', 's') + texto(54, 327, '−', 's') + texto(266, 267, '+', 's') + texto(266, 327, '−', 's');
  g += texto(CX, 289, 'Lazo', 'z') + texto(CX, 303, '4-20 mA', 'z');

  return `<svg class="simb tx-svg" viewBox="0 0 320 344" width="320" height="344" role="img" aria-label="${esc(descripcionTx(t, s))}" fill="none" stroke="currentColor" stroke-width="1.6"><style>.tx-svg text{fill:currentColor;stroke:none;font:600 11px system-ui,sans-serif;text-anchor:middle}.tx-svg .fi{text-anchor:end}.tx-svg .in{text-anchor:start}.tx-svg .c,.tx-svg .d{font-weight:500}.tx-svg .m{font-weight:500;font-size:9.5px;opacity:.8}.tx-svg .n{font-weight:700;font-size:13px}.tx-svg .s{font-weight:700;font-size:16px}.tx-svg .z{fill:var(--pri,#0f3d5e)}.tx-svg .lt{opacity:.55}.tx-svg .cu{fill:var(--bg,#f4f6f8)}.tx-svg .bo{fill:var(--card,#fff)}.tx-svg .ag{opacity:.45}.tx-svg .li{stroke-dasharray:3 2.5;opacity:.55}.tx-svg .no{fill:currentColor;stroke:none}.tx-svg .po{stroke-width:2.2}.tx-svg .ne{stroke-width:4.6}.tx-svg .ro{stroke:#d8433b;stroke-width:3}.tx-svg .bb{stroke:#8a96a1;stroke-width:5}.tx-svg .bl{stroke:#fff;stroke-width:3}.tx-svg .pu{stroke:#b8862b;stroke-width:4;stroke-linecap:round}.tx-svg .lz{stroke:var(--pri,#0f3d5e);stroke-width:2.4}.tx-svg .fl{fill:var(--pri,#0f3d5e);stroke:none}</style>${g}</svg>`;
}

// ---------- Tablas ----------
const kv = (filas) => `<table class="kv">${filas.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>`;
const enlaceHoja = (h) => `<a href="${h.url}" target="_blank" rel="noopener">${esc(h.txt)}</a>`;

// Dibujo, bornes y datos del modelo para el sensor elegido
export function htmlConexion(t, s) {
  const libres = libresTx(t, s);
  const notas = [
    libres.length ? `${libres.length > 1 ? 'Los bornes' : 'El borne'} ${libres.join(' y ')} ${libres.length > 1 ? 'quedan' : 'queda'} sin conectar.` : '',
    t.notas[s] || '',
  ].filter(Boolean).join(' ');
  const c24 = cargaMax(t, 24);
  const carga = c24 == null ? ['Carga máxima del lazo', 'La hoja no trae la fórmula']
    : [`Carga máxima del lazo con 24 V<small class="min">(V − ${fmt(t.carga.Vmin)}) / ${fmt(t.carga.I, 3)}${t.carga.nota ? `, ${t.carga.nota}` : ''}</small>`, `${fmt(c24, 0)} Ω`];
  const datos = [
    ['Alimentación<small class="min">En zonas con riesgo de explosión, la de su certificado</small>', `${fmt(t.V[0])} a ${fmt(t.V[1])} V CC`], carga, ['Sección del cable', t.seccion], ['Apriete del borne', t.apriete],
    ['Resistencia por hilo de la PT100', /^rtd[34]$/.test(s) ? t.hilo : null], ['Entrada aislada de la salida', t.aislacion], ['Salida si falla el sensor', t.falla], ['Como viene de fábrica', t.fabrica],
  ].filter(([, v]) => v);
  return `<figure class="tx-fig">${svgTransmisor(t, s)}</figure>
    ${kv([...conexionesSensor(t, s), ...conexionesLazo(t)])}
    ${notas ? `<p>${esc(notas)}</p>` : ''}
    <p class="note">${etiqueta('app')} Los tornillos se dibujan en un orden que evita cruces. En tu equipo pueden estar en otra posición: guíate por el número o el signo.</p>
    <h4>${esc(nombreTx(t))}</h4>${kv(datos)}
    <p class="note">Hoja de datos del fabricante: ${enlaceHoja(t.hoja)} (necesita internet).</p>`;
}

// Comparación de los bornes de todos los modelos
export const htmlModelos = () => `<table class="grid tx-tabla"><tr><th>Transmisor</th><th>Lazo<br>+ | −</th><th>PT100 3 hilos<br>rojos | blanco</th><th>Termo&shy;cupla<br>+ | −</th></tr>
  ${TRANSMISORES.map((t) => `<tr><td>${esc(t.marca).replace('+', '+<wbr>')} <b>${esc(t.modelo)}</b></td><td>${t.lazo.mas} | ${t.lazo.menos}</td><td>${t.con.rtd3.rojo.join('-')} | ${t.con.rtd3.blanco[0]}</td><td>${t.con.tc ? `${t.con.tc.mas} | ${t.con.tc.menos}` : 'no acepta'}</td></tr>`).join('')}</table>`;

// Colores del cable de extensión: [nombre, color]. iec: cubierta y positivo de la IEC 60584-3 (el negativo es blanco).
// cubierta y ansi: cubierta y positivo de la ANSI MC96.1 (el negativo es rojo)
export const COLORES_TC = [
  { tipo: 'J', iec: ['negro', '#1c1c1c'], cubierta: ['negra', '#1c1c1c'], ansi: ['blanco', '#ffffff'] },
  { tipo: 'K', iec: ['verde', '#2e8b57'], cubierta: ['amarilla', '#f4c800'], ansi: ['amarillo', '#f4c800'] },
  { tipo: 'T', iec: ['café', '#7a4a21'], cubierta: ['azul', '#1f5fbf'], ansi: ['azul', '#1f5fbf'] },
  { tipo: 'E', iec: ['violeta', '#7b3fa0'], cubierta: ['violeta', '#7b3fa0'], ansi: ['violeta', '#7b3fa0'] },
  { tipo: 'N', iec: ['rosado', '#f19ab8'], cubierta: ['naranja', '#f08a24'], ansi: ['naranjo', '#f08a24'] },
  { tipo: 'R y S', iec: ['naranjo', '#f08a24'], cubierta: ['verde', '#2e8b57'], ansi: ['negro', '#1c1c1c'] },
];
const muestra = ([nombre, css]) => `<span class="sw" style="background:${css}"></span>${nombre}`;
export const htmlColoresTC = () => `<table class="grid tx-colores"><tr><th>Tipo</th><th>IEC<br>cubierta y +</th><th>ANSI<br>cubierta</th><th>ANSI<br>+</th></tr>
  ${COLORES_TC.map((c) => `<tr><td><b>${c.tipo}</b></td><td>${muestra(c.iec)}</td><td>${muestra(c.cubierta)}</td><td>${muestra(c.ansi)}</td></tr>`).join('')}</table>`;

// ---------- RIC ----------
// El RIC no nombra transmisores, termocuplas ni el lazo de 4-20 mA. Estas son las reglas de la instalación que sí le tocan.
// Sin etiqueta: texto del pliego. Analogía y Criterio van marcados.
export const RIC_TRANSMISOR = [
  { titulo: 'Trabajo y pruebas', reglas: [
    '<b>Antes de tocar los cables:</b> las partes energizadas a las que quedes expuesto se dejan en condición de trabajo eléctricamente segura, con las 5 reglas de oro (RIC N°17, 6.3.1 y 6.3.2).',
    '<b>Prueba de aislamiento:</b> se hace con los aparatos desconectados, así que suelta el transmisor y la entrada del PLC. En tensión extra baja son 250 V CC y 0,25 MΩ como mínimo (RIC N°19, 7.3.2, 7.3.5 y tabla 19.1).',
    '<b>Ensayo funcional:</b> los sistemas de monitoreo o control se prueban para verificar que están bien montados, regulados e instalados (RIC N°19, 7.11.1).',
  ] },
  { titulo: 'Cable y canalización', reglas: [
    '<b>Tubería:</b> en una misma tubería van solo los conductores de un mismo circuito, así que el lazo no comparte tubo con la fuerza (RIC N°04, 5.27).',
    '<b>Conducto, shaft o canal compartido:</b> la canalización de control se separa de la eléctrica para evitar influencias electromagnéticas, y se aplica el punto 7 del RIC N°05 para que no aparezcan tensiones peligrosas. El pliego no da la distancia (RIC N°04, 7.1.6 y 7.1.7).',
    '<b>Moldura o bandeja liviana con divisiones:</b> los conductores de control van en una sección distinta de los de potencia (RIC N°04, 7.7.8).',
    '<b>Bandeja, escalerilla, canastillo o canaleta en el piso, con varios servicios juntos:</b> los conductores se instalan como corresponde a la mayor tensión del conjunto (RIC N°04, 7.10.9, 7.11.11, 7.12.3 y 7.13.5).',
    `${etiqueta('ana')} Para separarlos, el pliego habla de circuitos de comunicaciones: compartimento aparte en la bandeja (RIC N°04, 7.10.24), y blindaje puesto a tierra o separador en todo el largo en la escalerilla y el canastillo (RIC N°04, 7.11.10.3 y 7.12.3).`,
    '<b>Sección en esas canalizaciones:</b> mínimo 2,5 mm² en bandeja y 4 mm² en escalerilla o canastillo. Un cable multiconductor puede tener menos: en bandeja, si lo protegen las protecciones del circuito; en escalerilla o canastillo, si asegura la rigidez mecánica del conjunto. En canaleta van solo cables multiconductores o monoconductores de 10 mm² como mínimo (RIC N°04, 7.10.10, 7.11.12, 7.12.3 y 7.13.4).',
    '<b>Lugares de reunión de personas:</b> la aislación y la cubierta del cable son de material retardante de llama, no propagador de incendio, de baja emisión de humos, libre de halógenos y de baja toxicidad (RIC N°04, 5.5).',
    '<b>Puntas y uniones:</b> los cables llevan terminal, salvo que el diseño del borne lo haga innecesario o inconveniente (RIC N°04, 5.9). No se unen dentro de los tableros ni en los ductos (RIC N°04, 5.34).',
    `<b>Color verde:</b> es solo para el conductor de protección, y no se permiten cables multiconductores con cubierta verde para otros fines (RIC N°04, 5.33). ${etiqueta('cri')} El cable de extensión tipo K con código IEC y el de tipos R y S con código ANSI llevan cubierta verde, y el pliego no los exceptúa: usa el del otro código o consulta antes a la SEC.`,
  ] },
  { titulo: 'Según dónde esté', reglas: [
    '<b>Tablero:</b> los dispositivos de control y los instrumentos montados en él que necesitan energía, como el PLC o un indicador, se alimentan desde circuitos independientes, con protección de 10 A como máximo y capacidad de ruptura adecuada (RIC N°02, 6.2.15).',
    '<b>Domótica e inmótica:</b> si el sistema trabaja en extra baja tensión, la fuente lleva aislación galvánica, el circuito no se pone a tierra ni se conecta con circuitos de tensión más alta, y las carcasas no se conectan a propósito a tierra, a conductores de protección ni a partes conductoras ajenas al circuito (RIC N°11, 22.4.3, que remite al RIC N°05, 8.6.2). Si el cable de señal va en la misma canalización que otro de baja tensión, su nivel de aislamiento es equivalente al de ese cable (RIC N°11, 22.4.4). <a href="#/zonas/inteligente">Ver la ficha</a>.',
    '<b>Motores:</b> si el transmisor vigila un motor, su circuito es de control de motores. Fuera de la caja del partidor o del equipo lleva protección de cortocircuito, con las excepciones del 5.6.4.4, y un interruptor que lo separe de su fuente (RIC N°07, 5.6.4.1, 5.6.4.3 y 5.6.4.7).',
    '<b>Zonas con riesgo de explosión:</b> el modo de protección del equipo se elige según la clasificación de la zona (RIC N°12, 9.2.1.3 en gas y 10.2.1.3 en polvo). El cableado de seguridad intrínseca cumple las UNE-EN 60079-14, 60079-25 y 60079-27 y la UNE-CLC IEC/TS 60079-39 (RIC N°12, 11.1.1); el resto de los cables es de 450/750 V como mínimo (RIC N°12, 11.1.2). <a href="#/zonas/explosivo">Ver la ficha</a>.',
    '<b>Transformadores dentro de edificios de uso general:</b> los secos de más de 100 kVA llevan sondas PT100 o dispositivos equivalentes que actúen sobre la ventilación forzada o las protecciones (RIC N°13, 9.7). Los de aceite de más de 250 kVA llevan detectores de sobretemperatura, relé Buchholz o equivalentes que actúen sobre las protecciones (RIC N°13, 9.8).',
  ] },
];
export const htmlRic = () => RIC_TRANSMISOR.map((g) => `<details><summary><b>${g.titulo}</b></summary><ul>${g.reglas.map((r) => `<li>${r}</li>`).join('')}</ul></details>`).join('');
