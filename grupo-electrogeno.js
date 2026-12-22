// Grupo electrógeno: potencia, partida del motor mayor, combustible, ruido y cumplimiento.
// ISO 8528-1 (regímenes y condiciones de referencia) e ISO 8528-5 (clases de desempeño G1 a G3);
// RIC N°07, N°08 y N°09 (SEC); RGR N°05/2020; DS 38/2020 (emisiones) y DS 38/2011 (ruido) del MMA;
// DS 160/2008 (combustibles líquidos) y OGUC. Funciones puras, sin interfaz.

const SQRT3 = Math.sqrt(3);

// ISO 8528-1: regímenes de potencia. horasMax por año; mediaMax: carga media en 24 h sobre la potencia del régimen.
export const REGIMENES = {
  esp: { nombre: 'ESP, emergencia (standby)', corto: 'ESP', horasMax: 200, mediaMax: 0.7, variable: true,
    texto: 'Solo cuando falla la red: hasta 200 h al año, carga variable con media de 24 h hasta el 70 % del ESP y sin sobrecarga.' },
  ltp: { nombre: 'LTP, tiempo limitado', corto: 'LTP', horasMax: 500, mediaMax: 1, variable: false,
    texto: 'Hasta 500 h al año con carga constante hasta el 100 % del LTP, sin sobrecarga.' },
  prp: { nombre: 'PRP, principal (prime)', corto: 'PRP', horasMax: Infinity, mediaMax: 0.7, variable: true,
    texto: 'Horas ilimitadas con carga variable; la media de 24 h no pasa del 70 % del PRP.' },
  cop: { nombre: 'COP, continua', corto: 'COP', horasMax: Infinity, mediaMax: 1, variable: false,
    texto: 'Horas ilimitadas con carga constante hasta el 100 % del COP.' },
};

// ISO 8528-5: límites al tomar carga, motor diésel. dU caída transitoria de tensión, df de frecuencia,
// tU y tf tiempos de recuperación (s).
export const CLASES = {
  G1: { dU: 0.25, df: 0.15, tU: 10, tf: 10, uso: 'cargas simples, como alumbrado y calefacción' },
  G2: { dU: 0.20, df: 0.10, tU: 6, tf: 5, uso: 'cargas parecidas a las de la red pública: alumbrado, bombas, ventiladores y motores' },
  G3: { dU: 0.15, df: 0.07, tU: 4, tf: 3, uso: 'cargas exigentes: telecomunicaciones, computación y equipos con tiristores' },
};

// Condiciones de referencia de ISO 8528-1 (las de ISO 3046-1): 100 kPa, 25 °C y 30 % de humedad relativa
export const REF_ISO = { kPa: 100, T: 25, HR: 30 };

// Potencias comerciales habituales (kVA a cos φ 0,8)
export const TAMANOS_KVA = [10, 15, 20, 25, 30, 40, 50, 60, 75, 80, 100, 125, 150, 175, 200, 250, 275, 300, 350, 400, 450, 500,
  550, 600, 650, 750, 800, 900, 1000, 1100, 1250, 1500, 1750, 2000, 2250, 2500, 3000];
export const FP_GRUPO = 0.8;

// Consumo específico típico de un grupo diésel a plena carga (L/kWh). Solo si no hay dato de la ficha.
export const CONSUMO_L_KWH = 0.27;

// RIC N°08, 7.1: grupos de consumos según la interrupción que toleran (s)
export const GRUPOS_RIC08 = {
  0: { nombre: 'Grupo 0', max: 15 * 60, texto: 'hasta 15 minutos sin energía' },
  1: { nombre: 'Grupo 1', max: 15, texto: 'hasta 15 segundos sin energía' },
  2: { nombre: 'Grupo 2', max: 0, texto: 'sin interrupción' },
};

// DS 160/2008, art. 300: bajo 1.100 L de almacenamiento total no se inscribe ante la SEC (igual cumple la seguridad)
export const LITROS_INSCRIPCION = 1100;

// DS 38/2011 MMA: niveles máximos en el receptor, dB(A) [día 7 a 21 h, noche 21 a 7 h].
// El DS 14/2024 MMA lo reemplaza desde el 27-08-2028 (30 meses desde su publicación, art. 31) y mantiene estos valores urbanos.
export const RUIDO_ZONAS = { I: [55, 45], II: [60, 45], III: [65, 50], IV: [70, 70] };

// Pérdida de potencia por altura y temperatura. Sin tabla del fabricante se estima 1 % por cada 100 m sobre la
// altura base y 3 % por cada 5 °C sobre la temperatura base (criterio habitual de alternadores; RIC N°07, 5.4.7).
export function factorSitio({ h = 0, T = 25, hBase = 1000, TBase = 40, manual = null } = {}) {
  if (manual != null && Number.isFinite(manual) && manual >= 0) return { f: Math.max(0.05, 1 - manual / 100), dAlt: null, dTemp: null, manual: true };
  const dAlt = (Math.max(0, h - hBase) / 100) * 0.01;
  const dTemp = (Math.max(0, T - TBase) / 5) * 0.03;
  return { f: Math.max(0.05, (1 - dAlt) * (1 - dTemp)), dAlt, dTemp, manual: false };
}

// Partida del motor mayor. Corriente de partida respecto de la directa: estrella-triángulo 1/3,
// autotransformador 65 % → 0,65², partidor suave el límite ajustado, variador unas 1,5 × In.
export const PARTIDAS_GE = {
  directa: { nombre: 'Directa', f: () => 1, fpPartida: 0.35 },
  yd: { nombre: 'Estrella-triángulo', f: () => 1 / 3, fpPartida: 0.35 },
  auto: { nombre: 'Autotransformador 65 %', f: () => 0.65 ** 2, fpPartida: 0.35 },
  suave: { nombre: 'Partidor suave', f: (k, lim) => Math.min(1, lim / k), fpPartida: 0.35 },
  vdf: { nombre: 'Variador de frecuencia', f: (k) => Math.min(1, 1.5 / k), fpPartida: 0.9 },
};
export function kvaPartida({ PkW, eta = 0.9, fp = 0.85, kIa = 7, partida = 'directa', limiteSuave = 3.5 }) {
  if (!(PkW > 0)) return null;
  const pt = PARTIDAS_GE[partida] || PARTIDAS_GE.directa;
  const Sn = PkW / (Math.min(1, eta) * Math.min(1, fp)); // kVA en marcha
  const Sst = Sn * kIa * pt.f(kIa, limiteSuave);
  return { Sn, Sst, fpPartida: pt.fpPartida, partida: pt.nombre };
}

// Caída transitoria de tensión al partir el motor, con la reactancia transitoria X'd del alternador (pu):
// ΔU = X'd · s / (1 + X'd · s), con s = kVA de partida / kVA del alternador.
export function caidaPartida({ Sst, Sgen, Xd = 0.2 }) {
  if (!(Sst > 0) || !(Sgen > 0)) return 0;
  const x = Xd * (Sst / Sgen);
  return x / (1 + x);
}
// kVA del alternador para que la caída no pase de dMax
export function kvaParaCaida({ Sst, Xd = 0.2, dMax = 0.2 }) {
  return Sst > 0 && dMax > 0 && dMax < 1 ? (Sst * Xd * (1 - dMax)) / dMax : 0;
}

// Nivel de ruido a otra distancia (campo libre, fuente puntual): L2 = L1 − 20·log10(d2/d1)
export const ruidoA = ({ L, d1 = 7, d2 }) => L - 20 * Math.log10(d2 / d1);
// Distancia a la que el ruido baja al límite
export const distanciaParaRuido = ({ L, d1 = 7, limite }) => d1 * 10 ** ((L - limite) / 20);

// Cálculo completo. P en kW (carga máxima simultánea), margen en %, media en % de P, consumo en L/h.
export function grupoElectrogeno(p = {}) {
  const P = Number(p.P) || 0;
  if (!(P > 0)) return null;
  const fp = Math.min(1, Math.max(0.3, Number(p.fp) || 0.85));
  const R = REGIMENES[p.regimen] || REGIMENES.esp;
  const clase = CLASES[p.clase] || CLASES.G2;
  const V = Number(p.V) || 380;
  const margen = Math.max(0, Number(p.margen) || 0);
  const sitio = factorSitio({ h: Number(p.h) || 0, T: p.T ?? 25, hBase: p.hBase ?? 1000, TBase: p.TBase ?? 40, manual: p.derrateo === '' || p.derrateo == null ? null : Number(p.derrateo) });

  // Potencia del régimen (en las condiciones de la ficha) para cubrir la carga en el sitio
  const Pd = P * (1 + margen / 100);
  const kWcarga = Pd / sitio.f;
  const media = Number(p.media) || 0;
  const kWmedia = R.variable && media > 0 ? (P * media) / 100 / (R.mediaMax * sitio.f) : 0;
  const kW = Math.max(kWcarga, kWmedia);
  const kVAcarga = Math.max(kW / FP_GRUPO, Pd / fp / sitio.f);

  // Motor mayor: la caída al partir no debe pasar la de la clase ISO 8528-5 elegida (o la indicada)
  const Xd = Number(p.Xd) > 0 ? Number(p.Xd) : 0.2;
  const dMax = Number(p.dMax) > 0 ? Number(p.dMax) / 100 : clase.dU;
  const mot = p.motor ? kvaPartida(p.motor) : null;
  const kVAmotor = mot ? kvaParaCaida({ Sst: mot.Sst, Xd, dMax }) : 0;
  const kVA = Math.max(kVAcarga, kVAmotor);
  const manda = kVAmotor > kVAcarga ? 'motor' : kWmedia > kWcarga ? 'media' : Pd / fp / sitio.f > (kW / FP_GRUPO) * 1.000001 ? 'fp' : 'carga';
  const Sgen = TAMANOS_KVA.find((x) => x >= kVA - 1e-9) ?? null;
  const kWgen = Sgen ? Sgen * FP_GRUPO : null;
  const dU = mot && Sgen ? caidaPartida({ Sst: mot.Sst, Sgen, Xd }) : null;
  const In = Sgen ? (Sgen * 1000) / (SQRT3 * V) : null;
  // Carga en el sitio respecto de la potencia disponible
  const carga = kWgen ? P / (kWgen * sitio.f) : null;

  // Horas y régimen
  const horas = Number(p.horas) || 0;
  const excedeHoras = horas > R.horasMax;

  // Combustible: consumo a plena carga (ficha) o estimado
  const consumo = Number(p.consumo) > 0 ? Number(p.consumo) : kWgen ? CONSUMO_L_KWH * kWgen : null;
  const emergencia = p.grupoRIC != null && p.grupoRIC !== 'no' && GRUPOS_RIC08[p.grupoRIC] != null;
  const autonomia = Math.max(Number(p.autonomia) || 0, emergencia ? 2 : 0);
  const litrosRIC = consumo ? consumo * 2 : null; // RIC N°08, 8.8.2: 120 min a plena carga
  const litros = consumo ? consumo * autonomia : null;

  // RIC N°08
  const g = emergencia ? GRUPOS_RIC08[p.grupoRIC] : null;
  const tToma = Number(p.tToma) >= 0 && p.tToma !== '' && p.tToma != null ? Number(p.tToma) : null;
  const ric08 = g ? {
    grupo: Number(p.grupoRIC), ...g,
    automatica: Number(p.grupoRIC) >= 1, // 8.8.1
    ups: Number(p.grupoRIC) === 2, // un grupo no toma la carga sin corte: UPS (8.11)
    cumpleTiempo: Number(p.grupoRIC) === 2 ? null : tToma == null ? null : tToma <= g.max,
  } : null;

  // Ruido en el receptor (DS 38/2011)
  let ruido = null;
  const Lr = Number(p.ruido);
  if (Lr > 0 && Number(p.dRec) > 0) {
    const d1 = Number(p.dRef) > 0 ? Number(p.dRef) : 7;
    const lim = RUIDO_ZONAS[p.zona] || RUIDO_ZONAS.II;
    const Lrec = ruidoA({ L: Lr, d1, d2: Number(p.dRec) });
    ruido = { Lrec, d1, dRec: Number(p.dRec), zona: p.zona || 'II', dia: lim[0], noche: lim[1],
      cumpleDia: Lrec <= lim[0] + 1e-9, cumpleNoche: Lrec <= lim[1] + 1e-9,
      dDia: distanciaParaRuido({ L: Lr, d1, limite: lim[0] }), dNoche: distanciaParaRuido({ L: Lr, d1, limite: lim[1] }) };
  }

  const noLineal = Math.max(0, Math.min(100, Number(p.noLineal) || 0));
  return {
    P, fp, Pd, margen, regimen: R, clase, sitio, kWcarga, kWmedia, kW, kVAcarga, kVAmotor, kVA, manda, Sgen, kWgen, In, V,
    mot, Xd, dMax, dU, cumpleCaida: dU == null ? null : dU <= dMax + 1e-9, carga, cargaBaja: carga != null && carga < 0.3,
    horas, excedeHoras, consumo, consumoEstimado: !(Number(p.consumo) > 0), autonomia, litros, litrosRIC, tanque: litros != null && litros > 227, inscribe: litros != null && litros >= LITROS_INSCRIPCION,
    ric08, ruido, noLineal, avisoNoLineal: noLineal > 25,
    ds38_2020: kWgen != null && kWgen >= 19, // potencia del motor ≥ 19 kW (la del motor es mayor que la eléctrica)
    paralelo: p.paralelo === 'si', interior: p.ubicacion !== 'exterior',
  };
}
