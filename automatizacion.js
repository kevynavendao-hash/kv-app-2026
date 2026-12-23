// Automatización e instrumentación: escalamiento de señales analógicas, sensores de temperatura (RTD y
// termocuplas), cilindros neumáticos e hidráulicos, direcciones IP y Modbus. Funciones puras.

// ---------- Señales analógicas ----------
export const SENALES = {
  '4-20': { nombre: '4 a 20 mA', min: 4, max: 20, u: 'mA' },
  '0-20': { nombre: '0 a 20 mA', min: 0, max: 20, u: 'mA' },
  '0-10': { nombre: '0 a 10 V', min: 0, max: 10, u: 'V' },
  '1-5': { nombre: '1 a 5 V', min: 1, max: 5, u: 'V' },
};
// Cuentas del convertidor que corresponden al rango nominal de la señal. desdeCero: la entrada mide desde 0 mA o 0 V, así
// que una señal con cero vivo (4 a 20 mA o 1 a 5 V) parte en el 20 % de las cuentas y no en 0
export const CUENTAS = {
  s7: { nombre: 'Siemens S7-1200/1500 (0 a 27.648)', min: 0, max: 27648 },
  s7200: { nombre: 'Siemens S7-200 (0 a 32.000)', min: 0, max: 32000, desdeCero: true },
  logo: { nombre: 'Siemens LOGO! (0 a 1.000)', min: 0, max: 1000, desdeCero: true },
  b12: { nombre: '12 bits (0 a 4.095)', min: 0, max: 4095 },
  b15: { nombre: '15 bits (0 a 32.767)', min: 0, max: 32767 },
  b16: { nombre: '16 bits (0 a 65.535)', min: 0, max: 65535 },
  arduino: { nombre: 'Arduino 10 bits (0 a 1.023)', min: 0, max: 1023, desdeCero: true },
};
// Cuentas que da el convertidor en el mínimo y en el máximo de la señal
export const rangoCuentas = (senal, cuentas) => { const s = SENALES[senal]; const c = CUENTAS[cuentas]; return { min: c.desdeCero ? (c.max * s.min) / s.max : c.min, max: c.max }; };

const lin = (x, x0, x1, y0, y1) => y0 + ((x - x0) * (y1 - y0)) / (x1 - x0);

// desde: 'senal' (mA o V medido), 'valor' (unidad de ingeniería) o 'cuentas'
export function escalar({ senal = '4-20', desde = 'senal', x, lo, hi, cuentas = 's7' }) {
  const s = SENALES[senal];
  if (!s || !CUENTAS[cuentas] || x == null || lo == null || hi == null || hi === lo) return null;
  const c = rangoCuentas(senal, cuentas);
  let sig;
  if (desde === 'senal') sig = x;
  else if (desde === 'valor') sig = lin(x, lo, hi, s.min, s.max);
  else sig = lin(x, c.min, c.max, s.min, s.max);
  const pct = lin(sig, s.min, s.max, 0, 100);
  const valor = lin(sig, s.min, s.max, lo, hi);
  const cts = Math.round(lin(sig, s.min, s.max, c.min, c.max));
  return { senal: sig, pct, valor, cuentas: cts, u: s.u, diagnostico: diagnostico(senal, sig), pendiente: (hi - lo) / (s.max - s.min) };
}

// NAMUR NE 43 para 4-20 mA: bajo 3,6 mA o sobre 21 mA es falla del lazo
export function diagnostico(senal, sig) {
  if (senal !== '4-20') {
    const s = SENALES[senal];
    if (sig < s.min - 0.02 * (s.max - s.min)) return { nivel: 'falla', txt: 'Bajo el rango: revisa alimentación y cableado.' };
    if (sig > s.max + 0.02 * (s.max - s.min)) return { nivel: 'falla', txt: 'Sobre el rango: sensor saturado o mal configurado.' };
    return { nivel: 'ok', txt: 'Dentro del rango.' };
  }
  if (sig < 3.6) return { nivel: 'falla', txt: 'Falla (NAMUR NE 43): lazo abierto, cable cortado, transmisor sin alimentación o fusible quemado.' };
  if (sig < 3.8) return { nivel: 'aviso', txt: 'Bajo el rango de medición (3,6 a 3,8 mA): proceso bajo el mínimo calibrado.' };
  if (sig <= 20.5) return { nivel: 'ok', txt: 'Dentro del rango de medición.' };
  if (sig <= 21) return { nivel: 'aviso', txt: 'Sobre el rango (20,5 a 21 mA): proceso sobre el máximo calibrado.' };
  return { nivel: 'falla', txt: 'Falla (NAMUR NE 43): cortocircuito en el lazo o transmisor en alarma alta.' };
}

// Lazo de corriente: resistencia máxima que puede alimentar la fuente (carga + cables)
export function lazo({ Vfuente = 24, Vmin = 12, Rcarga = 250, largo = 0, seccion = 0.5 }) {
  const Rmax = (Vfuente - Vmin) / 0.02; // a 20 mA
  const Rcable = seccion > 0 ? (2 * 0.0175 * largo) / seccion : 0;
  return { Rmax, Rcable, Rtotal: Rcarga + Rcable, ok: Rcarga + Rcable <= Rmax, Vcarga20: 0.02 * Rcarga };
}

// ---------- RTD (IEC 60751, Callendar-Van Dusen) ----------
const A = 3.9083e-3; const B = -5.775e-7; const C = -4.183e-12;
export function rtdR(T, R0 = 100) {
  return T >= 0 ? R0 * (1 + A * T + B * T * T) : R0 * (1 + A * T + B * T * T + C * (T - 100) * T ** 3);
}
export function rtdT(R, R0 = 100) {
  if (!(R > 0)) return null;
  if (R >= R0) return (-A + Math.sqrt(A * A - 4 * B * (1 - R / R0))) / (2 * B);
  // bajo 0 °C: Newton desde la aproximación lineal
  let T = (R / R0 - 1) / A;
  for (let i = 0; i < 30; i++) {
    const f = rtdR(T, R0) - R;
    const d = (rtdR(T + 0.001, R0) - rtdR(T - 0.001, R0)) / 0.002;
    T -= f / d;
    if (Math.abs(f) < 1e-9) break;
  }
  return T;
}
// Tolerancia por clase (IEC 60751), °C
export const CLASES_RTD = { AA: [0.1, 0.0017], A: [0.15, 0.002], B: [0.3, 0.005], C: [0.6, 0.01] };
export const toleranciaRTD = (T, clase = 'B') => { const [a, b] = CLASES_RTD[clase]; return a + b * Math.abs(T); };
// Error por conexión a 2 hilos: la resistencia de los dos cables se suma a la del sensor
export function errorDosHilos({ largo, seccion = 0.5, R0 = 100 }) {
  const Rl = (2 * 0.0175 * largo) / seccion;
  return { Rl, errorC: Rl / (R0 * A) };
}

// ---------- Termocuplas (tablas NIST ITS-90, mV con unión de referencia a 0 °C) ----------
// Puntos de la tabla; entre ellos se interpola (error típico menor a 1 °C).
export const TC = {
  K: { nombre: 'Tipo K (cromel-alumel)', rango: '−200 a 1.260 °C', pts: [[-200, -5.891], [-100, -3.554], [0, 0], [25, 1.0], [50, 2.023], [100, 4.096], [150, 6.138], [200, 8.138], [300, 12.209], [400, 16.397], [500, 20.644], [600, 24.905], [700, 29.129], [800, 33.275], [900, 37.326], [1000, 41.276], [1100, 45.119], [1200, 48.838], [1300, 52.41]] },
  J: { nombre: 'Tipo J (hierro-constantán)', rango: '−40 a 750 °C', pts: [[-200, -7.89], [-100, -4.633], [0, 0], [25, 1.277], [50, 2.585], [100, 5.269], [150, 8.01], [200, 10.779], [300, 16.327], [400, 21.848], [500, 27.393], [600, 33.102], [700, 39.132], [760, 42.919]] },
  T: { nombre: 'Tipo T (cobre-constantán)', rango: '−200 a 350 °C', pts: [[-200, -5.603], [-100, -3.379], [0, 0], [25, 0.992], [50, 2.036], [100, 4.279], [150, 6.704], [200, 9.288], [300, 14.862], [400, 20.872]] },
};
const interp = (pts, x, i0, i1) => {
  const xs = pts.map((p) => p[i0]);
  let i = xs.findIndex((v) => v >= x);
  if (i <= 0) i = i === 0 ? 1 : pts.length - 1;
  const a = pts[i - 1]; const b = pts[i];
  return lin(x, a[i0], b[i0], a[i1], b[i1]);
};
export const tcMV = (tipo, T) => interp(TC[tipo].pts, T, 0, 1);
export const tcT = (tipo, mV) => interp(TC[tipo].pts, mV, 1, 0);
// El milivoltímetro mide la diferencia entre la unión caliente y la de los bornes (unión fría):
// E(T) = E medida + E(T bornes)
export function termocupla({ tipo = 'K', mV, Tamb = 25 }) {
  if (!TC[tipo] || mV == null) return null;
  const Efria = tcMV(tipo, Tamb);
  const E = mV + Efria;
  const pts = TC[tipo].pts;
  const fueraRango = E < pts[0][1] || E > pts[pts.length - 1][1];
  return { E, Efria, T: tcT(tipo, E), Tsin: tcT(tipo, mV), fueraRango };
}

// ---------- Neumática e hidráulica ----------
export const DIAMETROS_CIL = [8, 10, 12, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320];
export const VASTAGO_TIPICO = { 8: 4, 10: 4, 12: 6, 16: 6, 20: 8, 25: 10, 32: 12, 40: 16, 50: 20, 63: 20, 80: 25, 100: 25, 125: 32, 160: 40, 200: 40, 250: 50, 320: 63 };
const area = (dmm) => (Math.PI * (dmm / 1000) ** 2) / 4; // m²

// p en bar, D y d en mm. F = p · A · η (1 bar = 10⁵ Pa)
export function cilindro({ D, d, p, eta = 0.9, carrera = 0, ciclos = 0, simple = false }) {
  if (!(D > 0 && p > 0)) return null;
  const vast = d > 0 ? d : VASTAGO_TIPICO[D] ?? D * 0.4;
  if (vast >= D) return { error: 'El vástago tiene que ser más delgado que el émbolo.' };
  const Aa = area(D); const Ar = area(D) - area(vast);
  const Fa = p * 1e5 * Aa * eta;
  const Fr = simple ? null : p * 1e5 * Ar * eta;
  // Aire libre (a presión atmosférica) por ciclo: volumen × (p + 1,013) / 1,013
  const rel = (p + 1.013) / 1.013;
  const Vciclo = ((Aa + (simple ? 0 : Ar)) * (carrera / 1000)) * rel * 1000; // L
  return { vast, Aa, Ar, Fa, Fr, kgA: Fa / 9.81, kgR: Fr != null ? Fr / 9.81 : null, Vciclo, Qmin: Vciclo * ciclos };
}

// Diámetro mínimo de cilindro para una fuerza (N) con carga y factor de seguridad
export function diametroMinimo({ F, p, eta = 0.9, fs = 1.5 }) {
  if (!(F > 0 && p > 0)) return null;
  const Areq = (F * fs) / (p * 1e5 * eta);
  const D = Math.sqrt((4 * Areq) / Math.PI) * 1000;
  return { D, Dnorm: DIAMETROS_CIL.find((x) => x >= D) ?? null };
}

// Hidráulica: v = Q / A, Q = A · v, potencia de la bomba P = p · Q / (600 · η) en kW (p bar, Q L/min)
export function hidraulico({ D, d, p, Q, eta = 0.85, carrera = 0 }) {
  if (!(D > 0)) return null;
  const vast = d > 0 ? d : VASTAGO_TIPICO[D] ?? D * 0.5;
  if (vast >= D) return { error: 'El vástago tiene que ser más delgado que el émbolo.' };
  const Aa = area(D); const Ar = area(D) - area(vast);
  const r = { vast, Aa, Ar, Fa: p > 0 ? p * 1e5 * Aa : null, Fr: p > 0 ? p * 1e5 * Ar : null };
  if (Q > 0) {
    const q = Q / 1000 / 60; // m³/s
    r.va = q / Aa; r.vr = q / Ar;
    if (carrera > 0) { r.ta = (carrera / 1000) / r.va; r.tr = (carrera / 1000) / r.vr; }
    if (p > 0) { r.Phid = (p * Q) / 600; r.Pmotor = r.Phid / eta; }
  }
  return r;
}

// ---------- Redes: IPv4 y Modbus ----------
export function ipv4(txt) {
  const m = String(txt || '').trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const o = m.slice(1).map(Number);
  if (o.some((x) => x > 255)) return null;
  return ((o[0] << 24) >>> 0) + (o[1] << 16) + (o[2] << 8) + o[3];
}
export const ipTxt = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
export function mascaraAPrefijo(txt) {
  const n = ipv4(txt);
  if (n == null) return null;
  const b = n.toString(2).padStart(32, '0');
  return /^1*0*$/.test(b) ? b.indexOf('0') === -1 ? 32 : b.indexOf('0') : null;
}
export function subred({ ip, prefijo }) {
  const n = ipv4(ip);
  if (n == null || !(prefijo >= 0 && prefijo <= 32)) return null;
  const mask = prefijo === 0 ? 0 : (0xffffffff << (32 - prefijo)) >>> 0;
  const red = (n & mask) >>> 0;
  const bc = (red | (~mask >>> 0)) >>> 0;
  const hosts = prefijo >= 31 ? (prefijo === 31 ? 2 : 1) : 2 ** (32 - prefijo) - 2;
  const priv = (n >>> 24) === 10 || ((n >>> 24) === 172 && ((n >>> 16) & 255) >= 16 && ((n >>> 16) & 255) <= 31) || ((n >>> 24) === 192 && ((n >>> 16) & 255) === 168);
  return { mascara: ipTxt(mask), red: ipTxt(red), broadcast: ipTxt(bc), primera: ipTxt(prefijo >= 31 ? red : red + 1), ultima: ipTxt(prefijo >= 31 ? bc : bc - 1), hosts, privada: priv, esRed: n === red && prefijo < 31, esBroadcast: n === bc && prefijo < 31 };
}
export const mismaRed = (a, b, prefijo) => { const x = subred({ ip: a, prefijo }); const y = subred({ ip: b, prefijo }); return x && y ? x.red === y.red : null; };

// Modbus: las direcciones "de manual" (40001, 30001…) son de base 1; en la trama va el desplazamiento de base 0
export const TABLAS_MODBUS = [
  { base: 0, desde: 1, hasta: 9999, nombre: 'Coils (salidas digitales, lectura y escritura)', fc: '01 leer · 05 escribir uno · 15 escribir varios', pref: '0x' },
  { base: 10000, desde: 10001, hasta: 19999, nombre: 'Entradas discretas (solo lectura)', fc: '02 leer', pref: '1x' },
  { base: 30000, desde: 30001, hasta: 39999, nombre: 'Registros de entrada (solo lectura, 16 bits)', fc: '04 leer', pref: '3x' },
  { base: 40000, desde: 40001, hasta: 49999, nombre: 'Registros de retención (holding, lectura y escritura)', fc: '03 leer · 06 escribir uno · 16 escribir varios', pref: '4x' },
];
export function direccionModbus(dir) {
  const d = Number(dir);
  if (!Number.isInteger(d) || d < 1) return null;
  const t = TABLAS_MODBUS.find((x) => d >= x.desde && d <= x.hasta);
  if (!t) return d <= 65536 ? { tabla: null, offset: d - 1 } : null;
  return { tabla: t, offset: d - t.desde, hex: (d - t.desde).toString(16).toUpperCase().padStart(4, '0') };
}
// Tiempo de una trama RTU: 11 bits por carácter (inicio, 8 datos, paridad o 2 de parada) y 3,5 caracteres de silencio
export function tramaRTU({ baudios = 9600, bytes = 8 }) {
  const tc = 11 / baudios; // s por carácter
  return { tCaracter: tc * 1000, tTrama: (bytes + 3.5) * tc * 1000, silencio: (baudios > 19200 ? 1.75 : 3.5 * tc * 1000) };
}

// ---------- ISA 5.1: identificación de instrumentos ----------
// Según ANSI/ISA-5.1-2024, tabla 1 y sus notas (4.1.5).
// [letra, como primera letra (variable medida), como letra siguiente (función), después de la función (estado o límite)]
export const ISA_LETRAS = [
  ['A', 'Análisis (pH, O₂, gases…)', 'Alarma'], ['B', 'Llama o quemador', 'A elección del usuario'],
  ['C', 'A elección del usuario (a menudo conductividad)', 'Controlador', 'Cerrada'], ['D', 'A elección del usuario (a menudo densidad)', '', 'Desviación'],
  ['E', 'Tensión eléctrica', 'Elemento primario (sensor)'], ['F', 'Caudal', ''],
  ['G', 'A elección del usuario', 'Indicador local (manómetro, termómetro, visor o mirilla)'], ['H', 'Manual (mando a mano)', '', 'Alto'],
  ['I', 'Corriente eléctrica', 'Indicador'], ['J', 'Potencia', 'Exploración (scan)'],
  ['K', 'Tiempo', 'Estación de control'], ['L', 'Nivel', 'Luz piloto', 'Bajo'],
  ['M', 'A elección del usuario (a menudo humedad)', '', 'Medio o intermedio'], ['N', 'A elección del usuario', 'A elección del usuario'],
  ['O', 'A elección del usuario', 'Orificio o restricción', 'Abierta'], ['P', 'Presión', 'Punto de conexión de prueba'],
  ['Q', 'Cantidad', 'Totalizador'], ['R', 'Radiación', 'Registrador', 'En marcha'],
  ['S', 'Velocidad o frecuencia', 'Interruptor (switch)', 'Detenido'], ['T', 'Temperatura', 'Transmisor'],
  ['U', 'Multivariable', 'Multifunción'], ['V', 'Vibración', 'Válvula o compuerta'],
  ['W', 'Peso o fuerza', 'Vaina o pozo'], ['X', 'Todo o nada, o sin clasificar', 'Accesorio o sin clasificar'],
  ['Y', 'Evento o estado', 'Relé, convertidor o cómputo'], ['Z', 'Posición o dimensión', 'Actuador o elemento final'],
];
// Letras que modifican a la primera: van justo después de ella
export const ISA_MODIF = { D: 'diferencial', F: 'relación (fracción)', Q: 'totalizada', K: 'tasa de cambio' };
const SIG = Object.fromEntries(ISA_LETRAS.map(([l, , f]) => [l, f]));
const VAR = Object.fromEntries(ISA_LETRAS.map(([l, v]) => [l, v]));
const FIN = Object.fromEntries(ISA_LETRAS.filter((x) => x[3]).map(([l, , , f]) => [l, f]));
// Protección de emergencia que actúa sola: la S va con caudal, presión o temperatura, y solo antes de V o E (nota 12)
const SEGURIDAD = { V: 'Válvula de seguridad o alivio', PE: 'Disco de ruptura', TE: 'Eslabón fusible' };

export function decodificarTag(txt) {
  const m = String(txt || '').toUpperCase().replace(/\s+/g, '').match(/^([A-Z]{1,6})[-_]?(\d+[A-Z]?)?$/);
  if (!m) return null;
  const letras = m[1].split(''); const lazo = m[2] || null; const resto = letras.slice(1).join('');
  const variable = VAR[letras[0]];
  if (/^[FPT]SV$/.test(m[1])) return { variable, modif: [], funciones: [SEGURIDAD.V], lazo };
  if (/^[PT]SE$/.test(m[1])) return { variable, modif: [], funciones: [SEGURIDAD[`${letras[0]}E`]], lazo };
  let i = 1; const modif = [];
  // X, Y o Z con más letras detrás: el eje, en vibración y posición. En las demás variables, Z es de un SIS (nota 28)
  if (resto.length > 1 && /^[VZ][XYZ]/.test(m[1])) { modif.push(`eje ${letras[1]}`); i++; } else if (resto.length > 1 && letras[1] === 'Z') { modif.push('sistema instrumentado de seguridad'); i++; }
  // D, F, Q y K como segunda letra modifican la variable (PDT, FQI)
  while (i < letras.length && ISA_MODIF[letras[i]]) { modif.push(ISA_MODIF[letras[i]]); i++; }
  const funciones = letras.slice(i).map((l, j, arr) => {
    // Después de un interruptor o una alarma, y cuando la letra no tiene otra función, es un estado o un límite: LSL, ZSC, TAH
    const tras = arr.slice(0, j).some((x) => x === 'S' || x === 'A' || x === 'L');
    if (tras && letras[0] === 'Z' && 'HL'.includes(l)) return l === 'H' ? 'Abierta (alto)' : 'Cerrada (bajo)'; // nota 25
    return FIN[l] && (tras || !SIG[l] || (l === 'L' && j > 0)) ? FIN[l] : SIG[l];
  });
  return { variable, modif, funciones, lazo };
}
