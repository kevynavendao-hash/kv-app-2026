// Electromovilidad: circuitos de recarga de vehículos eléctricos (IRVE) según el pliego técnico RIC N°15 (2024)
// y la guía de buenas y malas prácticas del trámite TE6 de la SEC. Funciones puras: la interfaz está en app.js.
import { seccionPorCorriente, seccionPorCaida, caidaTension, capacidadCorregida, seccionProteccion, RHO_CAIDA_CU, X_CAIDA, SECCIONES_MM2 } from './calc.js';
import { PROTECCIONES } from './data.js';

// Potencias habituales de cargadores (SAVE) de modo 3: [kW, sistema, corriente nominal por fase]
export const SAVE_TIPICOS = [
  { id: '3.7', nombre: '3,7 kW monofásico (16 A)', kW: 3.7, sistema: 'mono', In: 16 },
  { id: '7.4', nombre: '7,4 kW monofásico (32 A)', kW: 7.4, sistema: 'mono', In: 32 },
  { id: '11', nombre: '11 kW trifásico (16 A)', kW: 11, sistema: 'tri', In: 16 },
  { id: '22', nombre: '22 kW trifásico (32 A)', kW: 22, sistema: 'tri', In: 32 },
];

export const MODOS = {
  1: 'Modo 1: enchufe común, solo bicicletas, motos y cuatriciclos bajo 10 A',
  2: 'Modo 2: cable de carga con caja de control (IC-CPD) en un enchufe (PCS)',
  3: 'Modo 3: cargador de pared o poste (SAVE) en CA',
  4: 'Modo 4: cargador rápido en CC',
};

// RIC N°15, 12.5 y 12.6: protección diferencial y termomagnética del circuito de recarga
export function diferencialRecarga({ modo, protDCIntegrada = false, Ptotal = 0 }) {
  const m = Number(modo);
  if (m === 1 || m === 2) return { tipo: 'A', mA: 30, txt: 'Diferencial al menos tipo A (o de tipo superior, como el B) de 30 mA como máximo', ref: m === 1 ? '12.5.2' : '12.5.3' };
  if (m === 4) return { tipo: 'A', mA: Ptotal > 100 ? 300 : 30, txt: Ptotal > 100 ? 'Diferencial al menos tipo A (o de tipo superior, como el B); sobre 100 kW se permite hasta 300 mA' : 'Diferencial al menos tipo A (o de tipo superior, como el B) de 30 mA', ref: '12.5.6' };
  const mA = Ptotal > 100 ? 300 : 30;
  if (protDCIntegrada) return { tipo: 'A', mA, txt: `Diferencial tipo A de hasta ${mA} mA (el cargador ya detecta fugas de CC de 6 mA)`, ref: '12.5.5' };
  return { tipo: 'B', mA: 30, txt: 'Diferencial tipo B de 30 mA, o tipo A de 30 mA más un dispositivo que corte ante fugas de CC sobre 6 mA (RDC-DD)', ref: '12.5.4' };
}

/**
 * Circuito exclusivo de un cargador (RIC N°15, 10.4, 12.1 a 12.6).
 * In: corriente nominal del SAVE (A por fase). Si falta se calcula desde kW.
 * La protección se ajusta a 1,10 · In (12.6.2); en modo 2, al menos 16 A (12.6.7); en modo 1, 10 A (12.6.6).
 */
export function circuitoRecarga({ modo = 3, kW, In, sistema = 'mono', V, L = 0, metodo = 'B1', temp = 30, pctMax = 3, protDCIntegrada = false, Ptotal = 0, tipoCable = 90 }) {
  const tri = sistema === 'tri';
  const Vn = V || (tri ? 380 : 220);
  const m = Number(modo);
  const I = In || (kW ? (kW * 1000) / (tri ? Math.sqrt(3) * Vn : Vn) : null);
  if (!I) return null;
  const Iajuste = m === 3 || m === 4 ? 1.1 * I : I;
  let Iprot = PROTECCIONES.find((x) => x >= Iajuste - 1e-9) ?? null;
  if (m === 1) Iprot = 10;
  if (m === 2) Iprot = Math.max(16, Iprot ?? 16);
  const nConductores = tri ? 3 : 2;
  // El conductor queda protegido por la protección del circuito (12.3), mínimo 2,5 mm² (12.4)
  const pc = Iprot ? seccionPorCorriente({ I: Iprot, tipo: tipoCable, metodo, temp, nConductores, lista: SECCIONES_MM2 }) : null;
  const pca = L ? seccionPorCaida({ sistema, V: Vn, I, L, rho: RHO_CAIDA_CU, X: X_CAIDA, pctMax, lista: SECCIONES_MM2 }) : null;
  const necesaria = Math.max(pc?.S ?? Infinity, pca?.Snorm ?? 0, 2.5);
  const S = SECCIONES_MM2.find((x) => x >= necesaria - 1e-9) ?? null;
  const Iz = S ? capacidadCorregida({ S, tipo: tipoCable, metodo, temp, nConductores })?.Ic ?? null : null;
  const caida = S && L ? caidaTension({ sistema, V: Vn, I, L, S, rho: RHO_CAIDA_CU, X: X_CAIDA }) : null;
  return {
    tri, V: Vn, I, Iajuste, Iprot, polos: tri ? 4 : 2, S, Iz, caida, cumpleCaida: caida ? caida.pct <= pctMax : null, pctMax,
    Spe: S ? seccionProteccion(S) : null, limita: pc && pca && (pca.Snorm ?? 0) > pc.S ? 'caida' : 'corriente',
    aislacion: tri ? '0,6/1 kV' : '450/750 V',
    dif: diferencialRecarga({ modo: m, protDCIntegrada, Ptotal }),
    curva: 'C',
  };
}

// RIC N°15, tabla N°15.1: factores de demanda mínimos con sistema de gestión de carga (SGC). Sin SGC, factor 1 (9.4.1).
export const DEMANDA_IRVE = {
  privado: { nombre: 'Servicio de recarga privado (casas, edificios, empresas)', tramos: [[10, 1], [120, 0.5], [Infinity, 0.3]] },
  publico: { nombre: 'Servicio de recarga público', tramos: [[20, 1], [150, 0.6], [Infinity, 0.5]] },
  terminal: { nombre: 'Electroterminales y centros de carga de transporte público', tramos: [[20, 1], [150, 1], [Infinity, 0.5]] },
};

/**
 * Potencia instalada y demanda del alimentador de una IRVE (RIC N°15, 7.5 y 9.4).
 * kWSave: suma de potencias configuradas de los SAVE; kWPcs: suma de enchufes de modo 1 y 2.
 * fGestion: factor de gestión mínimo que impone el SGC (0 a 1); con SGC se aplican los factores de la tabla 15.1.
 */
export function demandaIRVE({ tipo = 'privado', kWSave = 0, kWPcs = 0, sgc = false, fGestion = 1 }) {
  const instalada = kWPcs + (sgc ? fGestion : 1) * kWSave;
  if (!sgc) return { instalada, demanda: kWPcs + kWSave, tramos: [{ hasta: null, kW: kWSave, f: 1 }] };
  const t = DEMANDA_IRVE[tipo] ?? DEMANDA_IRVE.privado;
  let resto = kWSave; let previo = 0; let total = 0; const tramos = [];
  for (const [hasta, f] of t.tramos) {
    if (resto <= 0) break;
    const ancho = Math.min(resto, hasta - previo);
    total += ancho * f; tramos.push({ hasta, kW: ancho, f }); resto -= ancho; previo = hasta;
  }
  return { instalada, demanda: kWPcs + total, tramos };
}

// Alimentador de la IRVE: cobre, mínimo 4 mm² (9.2)
export function alimentadorIRVE({ kW, sistema = 'tri', V, L = 0, metodo = 'B1', temp = 30, pctMax = 3 }) {
  const tri = sistema === 'tri';
  const Vn = V || (tri ? 380 : 220);
  const I = (kW * 1000) / (tri ? Math.sqrt(3) * Vn : Vn);
  const In = PROTECCIONES.find((x) => x >= I - 1e-9) ?? null;
  const nConductores = tri ? 3 : 2;
  const pc = In ? seccionPorCorriente({ I: In, tipo: 90, metodo, temp, nConductores, lista: SECCIONES_MM2 }) : null;
  const pca = L ? seccionPorCaida({ sistema, V: Vn, I, L, rho: RHO_CAIDA_CU, X: X_CAIDA, pctMax, lista: SECCIONES_MM2 }) : null;
  const S = SECCIONES_MM2.find((x) => x >= Math.max(pc?.S ?? Infinity, pca?.Snorm ?? 0, 4) - 1e-9) ?? null;
  const caida = S && L ? caidaTension({ sistema, V: Vn, I, L, S, rho: RHO_CAIDA_CU, X: X_CAIDA }) : null;
  return { I, In, S, caida, polos: tri ? 4 : 2 };
}

// Exigencias de montaje y del trámite TE6 que dependen del caso
export function exigenciasIRVE({ modo = 3, ubicacion = 'interior', vivienda = true, publico = false, Ptotal = 0, tableroExistente = true }) {
  const m = Number(modo);
  const ip = ubicacion === 'exterior' ? (vivienda ? 'IP44' : 'IP54') : 'IP44';
  const ik = publico && ubicacion === 'exterior' ? 'IK10 en bien nacional de uso público, IK08 en otros' : 'IK08';
  return {
    ip, ik,
    lux: ubicacion === 'exterior' ? 20 : 50,
    termografia: tableroExistente && Ptotal > 10,
    dps: publico,
    paradaEmergencia: publico && m >= 3,
    sgcRemoto: Ptotal > 100,
    conector: m === 3 ? 'Tipo 1, Tipo 2, Tipo 2 sin cable o GB/T AC' : m === 4 ? 'Configuración AA, BB, EE o FF, con cable' : null,
  };
}
