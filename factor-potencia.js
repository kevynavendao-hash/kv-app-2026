// Factor de potencia: recargo por bajo factor de potencia y compensación de reactivos con banco de condensadores.
// Funciones puras.
import { SQRT3 } from './calc.js';

// ---------- Factor de potencia y recargo ----------
// Norma técnica de calidad de servicio para sistemas de distribución (CNE, abril de 2024), art. 3-10: en el punto de
// conexión del cliente, el factor de potencia del mes va de 0,93 inductivo a 0,95 capacitivo. El art. 3-11 deja fuera
// a los clientes residenciales y obliga a avisar con la boleta antes de cobrar. El cargo es el del punto 5.2 del
// decreto de precio de nudo vigente (DS 4T/2026, D.O. 24-04-2026): 1 % por cada 0,01 en que baje de 0,93, y 0 % en
// las tarifas residenciales de baja tensión.
export const FP_MIN = 0.93; // inductivo
export const FP_MIN_CAP = 0.95; // capacitivo
export const REF_FP = 'Norma técnica de calidad de servicio para sistemas de distribución (CNE, 2024), art. 3-10 y 3-11';
export const BANCOS_KVAR = [2.5, 5, 7.5, 10, 12.5, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 175, 200, 250, 300, 350, 400, 500, 600];

export const fpMedio = ({ kWh, kvarh }) => (kWh > 0 && kvarh >= 0 ? kWh / Math.hypot(kWh, kvarh) : null);

export function recargoFP(fp) {
  if (!(fp > 0)) return null;
  return fp >= FP_MIN ? 0 : Math.round((FP_MIN - fp) * 100 * 100) / 100; // %
}

// P en kW, fp actual y objetivo. Devuelve kvar necesarios, el banco normalizado y su circuito (RIC N°07, 6.2.4).
export function compensacion({ P, fp, fpObj = 0.95, V = 380, f = 50 }) {
  if (!(P > 0 && fp > 0 && fp <= 1)) return null;
  const tan1 = Math.tan(Math.acos(fp));
  const tan2 = Math.tan(Math.acos(Math.min(fpObj, 0.999)));
  const Qc = Math.max(0, P * (tan1 - tan2));
  const Q93 = Math.max(0, P * (tan1 - Math.tan(Math.acos(FP_MIN))));
  const banco = Qc > 0 ? BANCOS_KVAR.find((x) => x >= Qc - 1e-9) ?? null : 0;
  const Qb = banco ?? Qc;
  const tanF = tan1 - Qb / P; // negativa si el banco entrega más reactiva que la que pide la carga
  const capacitivo = tanF < -1e-9;
  const fpFinal = Math.cos(Math.atan(tanF));
  const In = (Qb * 1000) / (SQRT3 * V);
  const w = 2 * Math.PI * f;
  return {
    Q: P * tan1, Qc, Q93, banco, fpFinal, capacitivo, In, I135: 1.35 * In,
    finalCumple: fpFinal >= (capacitivo ? FP_MIN_CAP : FP_MIN) - 1e-9,
    Qmax: P * (tan1 + Math.tan(Math.acos(FP_MIN_CAP))), // con más kvar el factor de potencia baja de 0,95 capacitivo
    Ctri: ((Qb * 1000) / (3 * V * V * w)) * 1e6, // µF por fase, banco en triángulo
    automatico: Qb > 15, // sobre unos 15 kvar o con carga variable conviene banco automático por escalones
    escalones: escalones(Qb),
  };
}

// Propuesta de escalones para un banco automático: 1-1-2-2… del escalón base (cerca de 1/6 del total)
export function escalones(Q) {
  if (!(Q > 15)) return null;
  let mejor = null;
  for (const base of BANCOS_KVAR.filter((x) => x <= Q / 3 + 1e-9)) {
    const pasos = [base, base];
    while (pasos.reduce((a, b) => a + b, 0) < Q - 1e-9) pasos.push(2 * base);
    const total = pasos.reduce((a, b) => a + b, 0);
    if (pasos.length < 4 || pasos.length > 8) continue;
    if (!mejor || total < mejor.total - 1e-9 || (Math.abs(total - mejor.total) < 1e-9 && pasos.length < mejor.pasos.length)) mejor = { base, pasos, total };
  }
  return mejor;
}

// Circuito que alimenta un banco trifásico de kvar a V entre fases (RIC N°07, cap. 6): corriente nominal,
// conductores y medio de desconexión de 135 % de In como mínimo (6.2.4 y 6.2.6), protección de sobrecorriente en
// cada conductor activo tan baja como sea posible (6.2.5): el calibre normalizado siguiente a 1,35 · In, curva D
// por la corriente de conexión. La sección es la primera (2,5 mm² o más) cuya capacidad iz(S) cubre la protección.
export function circuitoBanco({ kvar, V = 380, protecciones, secciones = [], iz = () => null }) {
  if (!(kvar > 0) || !(V > 0)) return null;
  const In = (kvar * 1000) / (SQRT3 * V);
  const I135 = 1.35 * In;
  const prot = (protecciones || []).find((x) => x >= I135 - 1e-9) ?? null;
  const S = prot ? secciones.find((x) => x >= 2.5 - 1e-9 && (iz(x) ?? 0) >= prot - 1e-9) ?? null : null;
  return { kvar, V, In, I135, prot, curva: 'D', S, Iz: S ? iz(S) : null };
}
