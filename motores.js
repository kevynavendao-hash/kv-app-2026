// Motores eléctricos: eficiencia, partida, condensadores, desbalance, aislamiento y elementos de mando.
// Funciones puras, sin interfaz, para poder probarlas.
const SQRT3 = Math.sqrt(3);

// ---------- Velocidad, deslizamiento y torque ----------
export const velocidadSincronica = ({ f = 50, polos }) => (120 * f) / polos;
// Polos más probables a partir de la velocidad de placa (la sincrónica es algo mayor que la de placa)
export function polosDesdeVelocidad({ n, f = 50 }) {
  for (const p of [2, 4, 6, 8, 10, 12]) if ((120 * f) / p > n) { if ((120 * f) / (p + 2) <= n) return p; }
  return null;
}
export function velocidadTorque({ f = 50, polos, n, PkW }) {
  const ns = velocidadSincronica({ f, polos });
  const s = n != null ? (ns - n) / ns : null;
  const T = PkW && n ? (9550 * PkW) / n : null; // N·m
  return { ns, s, T, Tkgm: T != null ? T / 9.81 : null };
}

// ---------- Eficiencia: clases IE (IEC 60034-30-1, 50 Hz) ----------
// [kW, IE1 2p 4p 6p, IE2 2p 4p 6p, IE3 2p 4p 6p, IE4 2p 4p 6p]
export const TABLA_IE = [
  [0.75, 72.1, 72.1, 70.0, 77.4, 79.6, 75.9, 80.7, 82.5, 78.9, 83.5, 85.7, 82.7],
  [1.1, 75.0, 75.0, 72.9, 79.6, 81.4, 78.1, 82.7, 84.1, 81.0, 85.2, 87.2, 84.5],
  [1.5, 77.2, 77.2, 75.2, 81.3, 82.8, 79.8, 84.2, 85.3, 82.5, 86.5, 88.2, 85.9],
  [2.2, 79.7, 79.7, 77.7, 83.2, 84.3, 81.8, 85.9, 86.7, 84.3, 88.0, 89.5, 87.4],
  [3, 81.5, 81.5, 79.7, 84.6, 85.5, 83.3, 87.1, 87.7, 85.6, 89.1, 90.4, 88.6],
  [4, 83.1, 83.1, 81.4, 85.8, 86.6, 84.6, 88.1, 88.6, 86.8, 90.0, 91.1, 89.5],
  [5.5, 84.7, 84.7, 83.1, 87.0, 87.7, 86.0, 89.2, 89.6, 88.0, 90.9, 91.9, 90.5],
  [7.5, 86.0, 86.0, 84.7, 88.1, 88.7, 87.2, 90.1, 90.4, 89.1, 91.7, 92.6, 91.3],
  [11, 87.6, 87.6, 86.4, 89.4, 89.8, 88.7, 91.2, 91.4, 90.3, 92.6, 93.3, 92.3],
  [15, 88.7, 88.7, 87.7, 90.3, 90.6, 89.7, 91.9, 92.1, 91.2, 93.3, 93.9, 92.9],
  [18.5, 89.3, 89.3, 88.6, 90.9, 91.2, 90.4, 92.4, 92.6, 91.7, 93.7, 94.2, 93.4],
  [22, 89.9, 89.9, 89.2, 91.3, 91.6, 90.9, 92.7, 93.0, 92.2, 94.0, 94.5, 93.7],
  [30, 90.7, 90.7, 90.2, 92.0, 92.3, 91.7, 93.3, 93.6, 92.9, 94.5, 94.9, 94.2],
  [37, 91.2, 91.2, 90.8, 92.5, 92.7, 92.2, 93.7, 93.9, 93.3, 94.8, 95.2, 94.5],
  [45, 91.7, 91.7, 91.4, 92.9, 93.1, 92.7, 94.0, 94.2, 93.7, 95.0, 95.4, 94.8],
  [55, 92.1, 92.1, 91.9, 93.2, 93.5, 93.1, 94.3, 94.6, 94.1, 95.3, 95.7, 95.1],
  [75, 92.7, 92.7, 92.6, 93.8, 94.0, 93.7, 94.7, 95.0, 94.6, 95.6, 96.0, 95.4],
  [90, 93.0, 93.0, 92.9, 94.1, 94.2, 94.0, 95.0, 95.2, 94.9, 95.8, 96.1, 95.6],
  [110, 93.3, 93.3, 93.3, 94.3, 94.5, 94.3, 95.2, 95.4, 95.1, 96.0, 96.3, 95.8],
  [132, 93.5, 93.5, 93.5, 94.6, 94.7, 94.6, 95.4, 95.6, 95.4, 96.2, 96.4, 96.0],
  [160, 93.8, 93.8, 93.8, 94.8, 94.9, 94.8, 95.6, 95.8, 95.6, 96.3, 96.6, 96.2],
  [200, 94.0, 94.0, 94.0, 95.0, 95.1, 95.0, 95.8, 96.0, 95.8, 96.5, 96.7, 96.3],
  [250, 94.0, 94.0, 94.0, 95.0, 95.1, 95.0, 95.8, 96.0, 95.8, 96.5, 96.7, 96.5],
  [315, 94.0, 94.0, 94.0, 95.0, 95.1, 95.0, 95.8, 96.0, 95.8, 96.5, 96.7, 96.6],
  [1000, 94.0, 94.0, 94.0, 95.0, 95.1, 95.0, 95.8, 96.0, 95.8, 96.5, 96.7, 96.6],
];
// Rendimiento mínimo de cada clase para una potencia (interpola entre potencias de la tabla)
export function minimosIE({ PkW, polos }) {
  const col = { 2: 0, 4: 1, 6: 2 }[polos];
  if (col == null || PkW < 0.75 || PkW > 1000) return null;
  const P = PkW;
  let i = TABLA_IE.findIndex((r) => r[0] >= P - 1e-9);
  const fila = (r) => [1, 2, 3, 4].map((k) => r[1 + (k - 1) * 3 + col]);
  if (TABLA_IE[i][0] === P || i === 0) return fila(TABLA_IE[i]);
  const a = TABLA_IE[i - 1]; const b = TABLA_IE[i];
  const t = (P - a[0]) / (b[0] - a[0]);
  return fila(a).map((x, k) => x + (fila(b)[k] - x) * t);
}
// Clase IE que alcanza un rendimiento (0 = bajo IE1)
export function claseIE({ PkW, polos, eta }) {
  const m = minimosIE({ PkW, polos });
  if (!m) return null;
  let clase = 0;
  m.forEach((x, k) => { if (eta >= x - 0.05) clase = k + 1; });
  return { clase, minimos: m };
}
// Pérdidas y costo anual de operar el motor (eta en %, carga en 0..1)
export function perdidasMotor({ PkW, eta, carga = 1, horas = 0, precio = 0 }) {
  const Peje = PkW * carga;
  const Pin = Peje / (eta / 100);
  const perd = Pin - Peje;
  return { Peje, Pin, perd, kWhAno: Pin * horas, costoAno: Pin * horas * precio, costoPerd: perd * horas * precio };
}
// Ahorro al cambiar a un motor de otro rendimiento con la misma carga en el eje
export function ahorroCambio({ PkW, etaActual, etaNuevo, carga = 1, horas, precio }) {
  const Peje = PkW * carga;
  const dP = Peje / (etaActual / 100) - Peje / (etaNuevo / 100);
  return { kW: dP, kWhAno: dP * horas, ahorroAno: dP * horas * precio };
}
// Eficiencia en terreno: potencia de entrada medida y carga estimada por el deslizamiento
export function eficienciaTerreno({ sistema = 'tri', V, I, fp, Pin, PkW, polos, f = 50, nPlaca, nMedida }) {
  const PinkW = Pin ?? (sistema === 'tri' ? SQRT3 * V * I * fp : V * I * fp) / 1000;
  const ns = velocidadSincronica({ f, polos });
  let carga = null;
  if (nPlaca && nMedida && nPlaca < ns) carga = Math.max(0, (ns - nMedida) / (ns - nPlaca));
  const Peje = carga != null ? carga * PkW : null;
  const eta = Peje != null && PinkW > 0 ? (Peje / PinkW) * 100 : null;
  return { PinkW, ns, carga, Peje, eta, perd: Peje != null ? PinkW - Peje : null };
}

// ---------- Partida ----------
// fI: corriente de partida respecto a la directa; fT: torque de partida respecto al directo
export const PARTIDAS = {
  directa: { nombre: 'Directa', fI: 1, fT: 1, nota: 'La más simple. Golpe de corriente y de torque completo.' },
  yd: { nombre: 'Estrella-triángulo', fI: 1 / 3, fT: 1 / 3, nota: 'Solo motores con 6 bornes que trabajen en triángulo a la tensión de la red (en 380 V: placa 380/660 V). Parte en vacío o con poca carga.' },
  auto: { nombre: 'Autotransformador 65 %', fI: 0.65 ** 2, fT: 0.65 ** 2, nota: 'Tomas típicas de 50, 65 y 80 %. Corriente y torque bajan con el cuadrado de la toma.' },
  suave: { nombre: 'Partidor suave', fI: null, fT: null, nota: 'Limita la corriente al valor que se ajuste, normalmente 3 a 4 × In. El torque baja con el cuadrado de la tensión.' },
  vdf: { nombre: 'Variador de frecuencia', fI: null, fT: null, nota: 'Parte con 1 a 1,5 × In y torque nominal o mayor. También regula velocidad y ahorra energía en bombas y ventiladores.' },
};
export function partidaMotor({ In, kIa = 7, limiteSuave = 3.5 }) {
  const Idir = In * kIa;
  const filas = Object.entries(PARTIDAS).map(([id, p]) => {
    if (id === 'suave') return { id, ...p, Ia: In * limiteSuave, T: (limiteSuave / kIa) ** 2 };
    if (id === 'vdf') return { id, ...p, Ia: In * 1.5, T: 1 };
    return { id, ...p, Ia: Idir * p.fI, T: p.fT };
  });
  return { Idir, filas };
}
// En estrella-triángulo los elementos van en el triángulo: In/√3 (RIC N°07, 5.6.1.3)
export function elementosEstrellaTriangulo({ In }) {
  return { linea: In / SQRT3, triangulo: In / SQRT3, estrella: In / 3, termico: In / SQRT3 };
}

// ---------- Elementos del partidor ----------
// Corrientes AC-3 comerciales de contactores (A, a 400 V)
export const CONTACTORES_AC3 = [9, 12, 18, 25, 32, 38, 40, 50, 65, 80, 95, 115, 150, 185, 225, 265, 330, 400, 500, 630];
// Rangos de ajuste típicos de guardamotores y relés térmicos (A)
export const RANGOS_TERMICO = [
  [0.1, 0.16], [0.16, 0.25], [0.25, 0.4], [0.4, 0.63], [0.63, 1], [1, 1.6], [1.6, 2.5], [2.5, 4], [4, 6.3], [6, 10], [9, 14],
  [13, 18], [17, 23], [20, 25], [24, 32], [30, 40], [37, 50], [48, 65], [55, 80], [70, 90], [80, 100], [90, 110],
  [110, 150], [140, 200], [180, 250], [220, 320], [300, 400], [380, 500], [480, 630],
];
export function contactorAC3(Ie) {
  return CONTACTORES_AC3.find((x) => x >= Ie - 1e-9) ?? null;
}
// Rango donde la corriente de ajuste queda lo más al centro posible
export function rangoTermico(Iaj) {
  const r = RANGOS_TERMICO.filter(([a, b]) => Iaj >= a - 1e-9 && Iaj <= b + 1e-9);
  if (!r.length) return null;
  const d = ([a, b]) => Math.abs((a + b) / 2 - Iaj) / (b - a);
  return r.sort((x, y) => d(x) - d(y))[0];
}

// ---------- Condensador para corregir el factor de potencia del motor ----------
export function condensadorMotor({ sistema = 'tri', PkW, eta = 100, fp1, fp2 = 0.95, V, f = 50, I0 }) {
  const P = PkW / (eta / 100); // kW absorbidos
  const tan = (fp) => Math.tan(Math.acos(fp));
  const Q1 = P * tan(fp1);
  const Qc = Math.max(0, P * (tan(fp1) - tan(fp2)));
  // Para no autoexcitar el motor al desconectarlo: Qc ≤ 0,9 · Q en vacío ≈ 0,9 · √3 · V · I0
  const Qmax = I0 ? (0.9 * (sistema === 'tri' ? SQRT3 : 1) * V * I0) / 1000 : null;
  const Quso = Qmax != null ? Math.min(Qc, Qmax) : Qc;
  const w = 2 * Math.PI * f;
  const Ic = sistema === 'tri' ? (Quso * 1000) / (SQRT3 * V) : (Quso * 1000) / V;
  const fpFinal = Math.cos(Math.atan((Q1 - Quso) / P));
  const Iantes = sistema === 'tri' ? (P * 1000) / (SQRT3 * V * fp1) : (P * 1000) / (V * fp1);
  const Idespues = sistema === 'tri' ? (P * 1000) / (SQRT3 * V * fpFinal) : (P * 1000) / (V * fpFinal);
  return {
    P, Q1, Qc, Qmax, Quso, Ic, fpFinal, Iantes, Idespues,
    // capacidad por fase (µF)
    Cdelta: sistema === 'tri' ? (Quso * 1000) / (3 * V * V * w) * 1e6 : null,
    Cestrella: sistema === 'tri' ? (Quso * 1000) / (V * V * w) * 1e6 : (Quso * 1000) / (V * V * w) * 1e6,
    IcCond: Ic * 1.35, // RIC N°07, 6.2.4
  };
}
// Capacidad medida de un condensador a partir de la tensión y la corriente (µF)
export function capacidadMedida({ V, I, f = 50 }) {
  return (I / (2 * Math.PI * f * V)) * 1e6;
}

// ---------- Desbalance ----------
// % = desviación máxima respecto al promedio / promedio (NEMA MG 1)
export function desbalance(valores) {
  const xs = valores.filter((x) => x != null && x > 0);
  if (xs.length < 3) return null;
  const prom = xs.reduce((a, b) => a + b, 0) / xs.length;
  const dev = Math.max(...xs.map((x) => Math.abs(x - prom)));
  return { prom, dev, pct: (dev / prom) * 100 };
}
// Factor para reducir la potencia del motor con tensiones desbalanceadas (NEMA MG 1, figura 14-1)
const DERRATEO = [[0, 1], [1, 1], [2, 0.95], [3, 0.88], [4, 0.82], [5, 0.75]];
export function derrateoDesbalance(pct) {
  if (pct > 5) return null;
  for (let i = 1; i < DERRATEO.length; i++) {
    const [x1, y1] = DERRATEO[i];
    const [x0, y0] = DERRATEO[i - 1];
    if (pct <= x1) return y0 + ((y1 - y0) * (pct - x0)) / (x1 - x0);
  }
  return 0.75;
}

// ---------- Aislamiento de bobinados (IEEE 43-2013) ----------
// Mínimo a 1 minuto y 40 °C: 5 MΩ en bobinados bajo 1 kV; 100 MΩ en bobinas preformadas de 1 kV o más (desde
// 1970 aproximadamente) y kV + 1 en los anteriores.
export const minimoAislamientoMotor = (Vn) => (Vn >= 1000 ? 100 : 5);
export function tensionEnsayoMotor(Vn) {
  if (Vn < 1000) return '500 V CC';
  if (Vn <= 2500) return '500 a 1.000 V CC';
  if (Vn <= 5000) return '1.000 a 2.500 V CC';
  if (Vn <= 12000) return '2.500 a 5.000 V CC';
  return '5.000 a 10.000 V CC';
}
// Corrección a 40 °C: R40 = R · 0,5^((40 − T)/10)
export const corregir40 = ({ R, T }) => R * 0.5 ** ((40 - T) / 10);
export function evaluarAislamientoMotor({ Vn, R1, R30, R10, T = 40 }) {
  const R40 = R1 != null ? corregir40({ R: R1, T }) : null;
  const minimo = minimoAislamientoMotor(Vn);
  const IP = R1 && R10 ? R10 / R1 : null;
  const DAR = R1 && R30 ? R1 / R30 : null;
  const nivelIP = IP == null ? null : IP < 1 ? 'malo' : IP < 2 ? 'dudoso' : IP <= 4 ? 'bueno' : 'muy bueno';
  const nivelDAR = DAR == null ? null : DAR < 1 ? 'malo' : DAR < 1.25 ? 'dudoso' : DAR <= 1.6 ? 'bueno' : 'muy bueno';
  return { ensayo: tensionEnsayoMotor(Vn), R40, minimo, cumple: R40 == null ? null : R40 >= minimo, IP, DAR, nivelIP, nivelDAR, ipNoAplica: R40 != null && R40 > 5000 };
}

// ---------- Mantenimiento ----------
// Cada sección: título y puntos [texto, referencia opcional]
export const CHECKLIST_MOTOR = [
  { titulo: '🔒 Antes de intervenir (5 reglas de oro)', items: [
    ['Abrir todas las fuentes: revisa el plano y los rótulos del tablero', 'RIC N°17, 6.3.2.1'],
    ['Bloquear con candado y tarjeta el interruptor del motor', 'RIC N°17, 6.3.2.2'],
    ['Verificar ausencia de tensión fase-fase y fase-tierra, probando el detector antes y después', 'RIC N°17, 6.3.2.3'],
    ['Poner a tierra las fases antes de tocarlas, siempre; si pueden tocar partes energizadas, con tierra temporal para la corriente de falla prevista', 'RIC N°17, 6.3.2.4 y 6.4'],
    ['Delimitar y señalizar la zona de trabajo', 'RIC N°17, 6.3.2.5'],
    ['Descargar condensadores de corrección y de variadores (esperar el tiempo de la placa)', 'RIC N°07, 6.2.2'],
  ] },
  { titulo: '👀 Inspección visual (mensual)', items: [
    ['Carcasa limpia y aletas sin polvo ni grasa: el motor debe ventilar bien', 'RIC N°07, 5.4.1 y 5.4.3'],
    ['Ventilador y tapa del ventilador completos y firmes'],
    ['Placa de características legible', 'RIC N°07, 5.2'],
    ['Caja de bornes cerrada, con empaquetadura y prensaestopas apretados'],
    ['Conexión a tierra de la carcasa firme y sin óxido', 'RIC N°07, 5.4.5'],
    ['Protección del acoplamiento o correas instalada (se saca solo con herramienta)', 'RIC N°07, 5.4.10'],
    ['Parada de emergencia a la vista del operador y funcionando', 'RIC N°07, 5.4.9'],
    ['Pernos de anclaje apretados, base sin grietas'],
  ] },
  { titulo: '⚡ Mediciones eléctricas (trimestral)', items: [
    ['Tensión entre fases y desbalance (hasta 1 %)', 'Calculadora de desbalance'],
    ['Corriente de cada fase con carga: no supera la de placa y desbalance bajo 10 %'],
    ['Factor de potencia y potencia (analizador) para seguir la eficiencia', 'Calculadora de eficiencia'],
    ['Temperatura de carcasa y rodamientos con termómetro infrarrojo (anotar y comparar)'],
    ['Termografía de bornes, contactor, térmico y automático: puntos calientes = reapriete'],
    ['Velocidad con tacómetro para estimar la carga'],
  ] },
  { titulo: '🧪 Pruebas con el motor detenido (semestral o anual)', items: [
    ['Aislamiento con megóhmetro a 1 minuto, corregido a 40 °C (mín. 5 MΩ en baja tensión)', 'Calculadora de aislamiento del motor'],
    ['Índice de polarización (10 min / 1 min) de 2 o más en motores grandes o críticos'],
    ['Resistencia de las tres bobinas: desbalance bajo 2 %'],
    ['Continuidad y resistencia de la tierra de protección'],
    ['Reapriete de bornes del motor con el torque del fabricante'],
  ] },
  { titulo: '🔩 Parte mecánica', items: [
    ['Rodamientos: sin ruido, golpeteo ni calor anormal'],
    ['Lubricar con la grasa y cantidad de la placa o el manual (no en exceso)', 'RIC N°07, 5.4.4'],
    ['Vibración: comparar con la medición anterior'],
    ['Alineación del acoplamiento y tensión de correas'],
    ['Eje sin juego axial ni radial excesivo'],
  ] },
  { titulo: '🗄️ Tablero y partidor', items: [
    ['Reapriete de todas las conexiones de fuerza y control'],
    ['Contactos del contactor sin picaduras; bobina sin zumbido'],
    ['Relé térmico o guardamotor ajustado a la corriente de placa (máx. 1,25 × In con FS ≥ 1,15)', 'RIC N°07, 5.6.1.2'],
    ['Probar el botón de test del diferencial', 'RIC N°07, 5.6.2.9'],
    ['Relé de asimetría o falta de fase funcionando (obligatorio desde 5 HP)', 'RIC N°07, 5.6.2.8'],
    ['Interruptor de desconexión a la vista del partidor y fácil de alcanzar', 'RIC N°07, 5.6.3.10'],
    ['Temporizador estrella-triángulo y enclavamientos funcionando'],
    ['Diagrama del tablero actualizado y circuitos rotulados', 'RIC N°02'],
  ] },
  { titulo: '🌀 Motores monofásicos', items: [
    ['Condensador de marcha dentro de ± 5 % de su capacidad, sin hinchazón ni fugas', 'Calculadora de condensador monofásico'],
    ['Condensador de partida y su interruptor centrífugo o relé de partida desconectando bien'],
    ['Escobillas y colector (motores universales): desgaste y chisporroteo'],
  ] },
  { titulo: '📋 Al terminar', items: [
    ['Retirar tierras temporales, herramientas y bloqueos, y avisar antes de energizar'],
    ['Verificar sentido de giro y corriente en vacío y con carga'],
    ['Registrar mediciones, fallas y trabajos en la ficha del motor', 'RIC N°17, 6.1.3'],
  ] },
];
