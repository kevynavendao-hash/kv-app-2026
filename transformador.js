// Transformadores: datos de placa, ensayos de vacío y de cortocircuito, rendimiento y regulación.
// Funciones puras para poder probarlas. Potencias en kVA y W, tensiones en V.
const SQRT3 = Math.sqrt(3);

// Datos de placa: relación de transformación, corrientes nominales y corriente de cortocircuito en bornes
// del secundario con red de potencia infinita (Ik = I2n · 100 / ucc).
export function placa({ tri = true, S, V1, V2, ucc }) {
  if (!(S > 0 && V1 > 0 && V2 > 0)) return null;
  const k = tri ? SQRT3 : 1;
  const I1 = (S * 1000) / (k * V1);
  const I2 = (S * 1000) / (k * V2);
  const a = V1 / V2;
  const Ik2 = ucc > 0 ? (I2 * 100) / ucc : null;
  return { a, I1, I2, Ik2, Ik1: Ik2 != null ? Ik2 / a : null };
}

// Límites de la protección del transformador de una subestación (primario en media tensión), en amperes.
// Individual en el primario: fusible 1,5 · I1 o automático 3 · I1 (RIC N°13, 13.2). Sin protección individual:
// alimentador primario y secundario de 600 V o menos con los múltiplos de la tabla N°13.3 (13.5).
export function limitesProteccion({ I1, I2, ucc }) {
  const t = ucc > 0 ? (ucc <= 6 ? { auto: 6, fusible: 3 } : { auto: 4, fusible: 2 }) : null;
  return {
    fusible: 1.5 * I1, auto: 3 * I1,
    alimentador: t ? { auto: t.auto * I1, fusible: t.fusible * I1, sec: 2.5 * I2, kAuto: t.auto, kFusible: t.fusible } : null,
  };
}

// Ensayo de vacío (lado de baja, secundario abierto). Por fase en trifásico.
// cos φ0 = P0 / (k · V0 · I0); Rfe = Vf² / Pf; Xm = Vf / Iµ
export function ensayoVacio({ tri = false, V0, I0, P0, In }) {
  if (!(V0 > 0 && I0 > 0 && P0 >= 0)) return null;
  const k = tri ? SQRT3 : 1;
  const fp0 = Math.min(1, P0 / (k * V0 * I0));
  const Vf = tri ? V0 / SQRT3 : V0;
  const Pf = tri ? P0 / 3 : P0;
  const Ife = I0 * fp0;
  const Imu = I0 * Math.sqrt(Math.max(0, 1 - fp0 * fp0));
  return { fp0, Ife, Imu, Rfe: Pf > 0 ? (Vf * Vf) / Pf : null, Xm: Imu > 0 ? Vf / Imu : null, I0pct: In > 0 ? (I0 / In) * 100 : null, Pfe: P0 };
}

// Ensayo de cortocircuito (lado de alta, secundario en corto, corriente nominal).
// ucc = Vcc / Vn; Zeq = Vcc_f / Icc; Req = Pcc_f / Icc²; Xeq = √(Z² − R²)
export function ensayoCortocircuito({ tri = false, Vcc, Icc, Pcc, Vn, In }) {
  if (!(Vcc > 0 && Icc > 0 && Pcc >= 0)) return null;
  const k = tri ? SQRT3 : 1;
  const fpcc = Math.min(1, Pcc / (k * Vcc * Icc));
  const Vf = tri ? Vcc / SQRT3 : Vcc;
  const Pf = tri ? Pcc / 3 : Pcc;
  const Zeq = Vf / Icc;
  const Req = Pf / (Icc * Icc);
  const Xeq = Math.sqrt(Math.max(0, Zeq * Zeq - Req * Req));
  const ucc = Vn > 0 ? (Vcc / Vn) * 100 : null;
  // Si el ensayo no se hizo a corriente nominal, las pérdidas en el cobre se llevan a In
  const PcuN = In > 0 ? Pcc * (In / Icc) ** 2 : Pcc;
  const uccN = ucc != null && In > 0 ? ucc * (In / Icc) : ucc;
  return { fpcc, Zeq, Req, Xeq, ucc: uccN, uR: uccN != null ? uccN * fpcc : null, uX: uccN != null ? uccN * Math.sqrt(Math.max(0, 1 - fpcc * fpcc)) : null, PcuN };
}

// Rendimiento y regulación a un índice de carga c (0 a 1,2) y factor de potencia de la carga.
// η = c·S·fp / (c·S·fp + P0 + c²·Pcu); carga de máximo rendimiento c = √(P0 / Pcu).
// Caída de tensión aproximada (Kapp): ε = c · (uR · cos φ + uX · sen φ).
export function rendimiento({ S, P0, Pcu, carga = 1, fp = 0.9, ucc, inductiva = true }) {
  if (!(S > 0 && P0 >= 0 && Pcu >= 0)) return null;
  const Pu = carga * S * 1000 * fp;
  const perd = P0 + carga * carga * Pcu;
  const eta = Pu + perd > 0 ? (Pu / (Pu + perd)) * 100 : null;
  const cOpt = Pcu > 0 ? Math.sqrt(P0 / Pcu) : null;
  let eps = null;
  if (ucc > 0) {
    const uR = (Pcu / (S * 1000)) * 100;
    const uX = Math.sqrt(Math.max(0, ucc * ucc - uR * uR));
    const sen = Math.sqrt(Math.max(0, 1 - fp * fp)) * (inductiva ? 1 : -1);
    eps = carga * (uR * fp + uX * sen);
  }
  return { Pu, perd, eta, cOpt, eps };
}

// Potencias normalizadas habituales de transformadores de distribución (kVA)
export const POTENCIAS_TRAFO = [15, 30, 45, 75, 100, 150, 225, 300, 500, 630, 750, 1000, 1250, 1500, 2000, 2500];
