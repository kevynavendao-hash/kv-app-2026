// Calidad de energía: compensación de reactivos con el recargo por bajo factor de potencia y dimensionamiento del
// neutro con corrientes armónicas. Funciones puras.
import { SQRT3, seccionPorCorriente, seccionNormalizada, SECCIONES_MM2 } from './calc.js';

// ---------- Factor de potencia y recargo ----------
// En Chile, si el factor de potencia medio mensual es inferior a 0,93, la facturación se recarga en 1 % por cada
// 0,01 en que baje de 0,93 (decretos tarifarios de distribución; SEC, oficio circular 13190).
export const FP_MIN = 0.93;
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
  const fpFinal = Math.cos(Math.atan(Math.max(0, tan1 - Qb / P)));
  const In = (Qb * 1000) / (SQRT3 * V);
  const w = 2 * Math.PI * f;
  return {
    Q: P * tan1, Qc, Q93, banco, fpFinal, In, I135: 1.35 * In,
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

// ---------- Armónicos y neutro ----------
// I: corriente eficaz medida en la fase (A). h3: tercera armónica en % de la fundamental. En un sistema trifásico
// equilibrado las armónicas múltiplos de 3 se suman en el neutro: IN ≈ 3 · I3.
export function neutroArmonicos({ I, h3, filtros = 'sin', tipo = '90', metodo = 'B1', temp = 30, Sfase = null }) {
  if (!(I > 0 && h3 >= 0)) return null;
  const k = h3 / 100;
  const I1 = I / Math.sqrt(1 + k * k);
  const I3 = k * I1;
  const IN = 3 * I3;
  // IEC 60364-5-52, anexo E: factor de reducción y si el cable se elige por la fase o por el neutro
  const iec = h3 <= 15 ? { f: 1, por: 'fase' } : h3 <= 33 ? { f: 0.86, por: 'fase' } : h3 <= 45 ? { f: 0.86, por: 'neutro' } : { f: 1, por: 'neutro' };
  const Ibase = iec.por === 'fase' ? I / iec.f : IN / iec.f;
  const porCorriente = seccionPorCorriente({ I: Ibase, tipo: Number(tipo), metodo, temp, nConductores: 3, lista: SECCIONES_MM2 });
  const SF = Sfase > 0 ? Sfase : porCorriente?.S ?? null;
  const SN_IN = seccionPorCorriente({ I: IN, tipo: Number(tipo), metodo, temp, nConductores: 3, lista: SECCIONES_MM2 })?.S ?? null;
  // RIC N°04, 5.3 (sin filtros: neutro al menos 50 % mayor que la fase); RIC N°03, 6.4.3 a (filtro concentrado: soporta IN y al
  // menos 50 % mayor) y b (filtros distribuidos o en cada carga: soporta IN y al menos igual a la fase)
  const minRIC = SF ? (filtros === 'distribuido' ? SF : seccionNormalizada(1.5 * SF, SECCIONES_MM2)) : null;
  const SN = Math.max(minRIC ?? 0, SN_IN ?? 0) || null; // además debe soportar la corriente del neutro
  return { I1, I3, IN, thd3: h3, iec, Ibase, SF, SFcalc: porCorriente?.S ?? null, SN_IN, minRIC, SN, neutroMayor: IN > I };
}
