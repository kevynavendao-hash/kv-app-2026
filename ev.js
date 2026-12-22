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

// Servicio que presta la instalación (RIC N°15, sección 14): cambia los modos permitidos, los conectores y el grado IP
export const SERVICIOS_IRVE = {
  vivienda: 'Vivienda',
  edificio: 'Edificio o conjunto habitacional',
  privado: 'Otra privada: oficina, taller, empresa',
  publico: 'Recarga pública',
};

// null si el modo se puede usar; si no, el motivo con su punto
export function modoNoPermitido({ modo = 3, servicio = 'vivienda', In = 0 }) {
  const m = Number(modo);
  if (m === 2 && servicio === 'publico') return 'El modo 2 está prohibido en la recarga pública: los cargadores van en modo 3 o 4 (6.1.2 y 14.3.3).';
  if (m === 1 && servicio === 'publico') return 'La recarga pública de vehículos va en modo 3 o 4 (14.3.3). El modo 1, para ciclos, motos y cuatriciclos, se contempla solo en instalaciones individuales y en edificios (14.1.2 y 14.2.2).';
  if (m === 1 && In > 10) return `El modo 1 llega hasta 10 A, y el equipo es de ${String(In).replace('.', ',')} A (6.1.1).`;
  return null;
}

/**
 * Exigencias de montaje y de servicio que dependen del caso (RIC N°15, secciones 13 a 18).
 * Ptotal: kW de los cargadores. Pexist: kW de la instalación donde se conecta, o null si no se sabe.
 */
export function exigenciasIRVE({ modo = 3, ubicacion = 'interior', servicio = 'vivienda', Ptotal = 0, Pexist = null }) {
  const m = Number(modo);
  const exterior = ubicacion === 'exterior';
  const publico = servicio === 'publico';
  const edificio = servicio === 'edificio';
  const conector = m === 3
    ? (publico ? 'al menos un cargador con conector Tipo 2 sin cable; en un bien nacional de uso público, con protección antivandálica (14.3.4)'
      : `al menos uno Tipo 1, Tipo 2, Tipo 2 sin cable o GB/T AC (${edificio ? '14.2.5.1' : '14.1.5.1'})`)
    : m === 4
      ? (publico ? 'al menos un cargador con conector FF (CCS tipo 2) de 900 V o más (14.3.5); en bienes nacionales de uso público y áreas de servicio de carreteras, la mitad de los conectores o más (14.3.6)'
        : `al menos uno de configuración AA (CHAdeMO), BB (GB/T de CC), EE (CCS tipo 1) o FF (CCS tipo 2)${edificio ? ' (14.2.5.2)' : ', con cable (14.1.5.2)'}`)
      : null;
  const extra = publico && m >= 3 ? [
    'En un bien nacional de uso público o en un área de servicio de carretera, cada conector entrega 11 kW o más en trifásico o 7 kW o más en monofásico (14.3.1).',
    'Comunicación OCPP 1.6 o superior compatible (14.3.2) y aviso a la SEC de cada cambio de estado de los cargadores y conectores, según el Instructivo de Interoperabilidad (14.3.10).',
    'Señalética que identifique la recarga (14.3.7), y un número correlativo, visible e indeleble en cada cargador y en cada conector (14.3.9).',
    'Al menos un medio para activar la carga: directo en el cargador, o con código QR o similar (14.3.11).',
    'En el cargador: instrucciones de recarga paso a paso en español, datos de contacto del servicio técnico y procedimiento abreviado de apagado de emergencia (18.3).',
  ] : edificio ? [
    m >= 3 && 'La potencia de los cargadores se debe poder gestionar a distancia con un sistema de gestión de carga (SGC) y uno de protección de la acometida general (SPA) (14.2.7).',
    'En edificios preparados o semipreparados para electromovilidad, el consumo de cada cargador o enchufe de recarga se obtiene por separado (14.2.1.3).',
    'Si se alimenta del empalme de servicios comunes: autorización del administrador antes de energizar y, si se supera la capacidad del empalme sin cambiarlo, un SGC que lo impida (7.3).',
  ].filter(Boolean) : servicio === 'privado' ? [
    'Si el lugar tiene acceso público (hotel, centro comercial, oficina), señalética que indique que la recarga es privada (14.1.7).',
  ] : [];
  return {
    // 16.3.5, 16.3.6, 16.4.3 y 16.4.4; en modo 2, la caja del cable de carga (16.2.3)
    ip: m <= 2 ? (m === 2 ? 'IP55' : null) : exterior && !['vivienda', 'edificio'].includes(servicio) ? 'IP54' : 'IP44',
    ik: m === 1 ? null : m >= 3 && publico && exterior ? 'IK10 en bien nacional de uso público, IK08 en otros' : 'IK08',
    refIp: m === 2 ? '16.2.3' : m === 3 ? (exterior ? '16.3.5' : '16.3.6') : m === 4 ? (exterior ? '16.4.3' : '16.4.4') : null,
    lux: exterior ? 20 : 50,
    // 13.2.3 habla de la instalación donde se conecta. Criterio: se suma lo existente y los cargadores. null = depende
    termografia: Ptotal + (Pexist ?? 0) > 10 ? true : Pexist == null ? null : false,
    dps: publico,
    parada: publico && m >= 3 ? (m === 4 ? '16.4.11' : '16.3.9') : null,
    sgcRemoto: m >= 3 && Ptotal > 100 ? (m === 4 ? '16.4.7' : '16.3.10') : null,
    instalador: m === 4 ? 'clase A o B' : 'clase A, B, C o D, según la potencia y la tensión',
    conector, extra,
  };
}
