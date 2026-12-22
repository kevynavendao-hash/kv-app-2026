// Sistema IT médico: transformador de aislación, vigilante de aislamiento y equipotencial (RIC N°11, sección 3).
// El pliego fija los límites (0,5 a 10 kVA, 250 V, 25 m, 0,2 Ω) y qué equipos van en el IT, pero no da un método para
// la potencia: la simultaneidad, la reserva y los tamaños comerciales son criterio. Funciones puras; la pantalla está
// en calcs-medico.js.
import { seccionPorCorriente, SECCIONES_MM2 } from './calc.js';

// Tipo de sala. g: grupo (3.4.4); ref: de dónde sale; propio: un transformador por sala como mínimo (3.9.1.7);
// dif: todos los circuitos con protección diferencial (3.6.3); guia: grupo que da la tabla B.1 del anexo 11.3.2
// cuando no coincide con el texto del punto 3.4.4.3.
export const SALAS_IT = {
  operaciones: { n: 'Sala de operaciones (pabellón, quirófano)', g: 2, ref: '3.4.4.3 y 3.6.4.1', propio: true },
  intensivo: { n: 'Tratamiento o cuidados intensivos (UTI, UCI)', g: 2, ref: '3.4.4.3' },
  coronaria: { n: 'Unidad coronaria', g: 2, ref: '3.4.4.3' },
  recuperacion: { n: 'Recuperación o posoperatorio', g: 2, ref: '3.4.4.3' },
  preparacion: { n: 'Preparación para operación (antequirófano)', g: 2, ref: '3.4.4.3', dif: true },
  anestesia: { n: 'Sala de anestesia', g: 2, ref: '3.4.4.3' },
  yeso: { n: 'Sala de yeso', g: 2, ref: '3.4.4.3', dif: true },
  cateterismo: { n: 'Cateterismo cardíaco', g: 2, ref: '3.4.4.3' },
  angiografia: { n: 'Angiografía', g: 2, ref: '3.4.4.3' },
  neonatos: { n: 'Prematuros o neonatos', g: 2, ref: '3.4.4.3' },
  parto: { n: 'Sala de parto', g: 2, ref: '3.4.4.3', dif: true, guia: 1 },
  renal: { n: 'Unidad renal (hemodiálisis)', g: 2, ref: '3.4.4.3', guia: 1 },
  resonancia: { n: 'Resonancia magnética', g: null, ref: 'anexo 11.3.2' },
  grupo1: { n: 'Grupo 1: hospitalización, exámenes, endoscopía, urgencia', g: 1, ref: '3.4.4.2 y anexo 11.3.2' },
};

// Qué es cada equipo. Los que no son 'it' quedan fuera del sistema IT (anexo 11.3.1)
export const TIPOS_EQUIPO = {
  it: 'Electromédico, soporte vital o quirúrgico',
  mesa: 'Mesa de operaciones',
  rx: 'Rayos X',
  nocritico: 'No crítico',
};

export const LIMITES_IT = { kVAmin: 0.5, kVAmax: 10, Vmax: 250, Lmax: 25, Req: 0.2, Seq: 4, VAgrande: 5000, circuitos: 2 };

// Tamaños de un fabricante de transformadores IEC 61558-2-15 (Bender ES710) y el fusible gG previo de su ficha
export const TRAFOS_IT = [[3.15, 25], [4, 35], [5, 50], [6.3, 50], [8, 63], [10, 80]];

const num = (x, d) => (x > 0 ? x : d);

/**
 * Dimensiona el sistema IT. d: { sala, salas, puestos, equipos: [{ nombre, tipo, VA, n }], simult, reserva, V }.
 * Un puesto es el lugar de un paciente (mesa, cama o sillón) y la lista de equipos es la de un puesto. Sobre el paciente
 * solo puede actuar un transformador a la vez (3.9.1.6): cada puesto queda entero en uno.
 */
export function sistemaIT(d) {
  const sala = SALAS_IT[d.sala] ?? SALAS_IT.operaciones;
  const equipos = (d.equipos || []).map((e, i) => ({ nombre: e.nombre || `Equipo ${i + 1}`, tipo: TIPOS_EQUIPO[e.tipo] ? e.tipo : 'it', VA: num(e.VA, 0), n: Math.max(0, Math.round(e.n ?? 1)) })).filter((e) => e.VA > 0 && e.n > 0);
  if (!equipos.length) return null;
  const grande = (e) => e.tipo === 'it' && e.VA >= LIMITES_IT.VAgrande;
  const dentro = equipos.filter((e) => e.tipo === 'it' && !grande(e));
  const fuera = equipos.filter((e) => e.tipo !== 'it' || grande(e)).map((e) => ({ ...e, motivo: grande(e) ? 'grande' : e.tipo }));
  const VA = dentro.reduce((a, e) => a + e.VA * e.n, 0);
  const salas = Math.max(1, Math.round(num(d.salas, 1)));
  const puestos = Math.max(1, Math.round(num(d.puestos, 1)));
  const V = num(d.V, 220);
  const base = { sala, dentro, fuera, VA, salas, puestos, total: salas * puestos, V };
  if (!VA) return { ...base, sinCarga: true };
  const kVA = (VA / 1000) * (num(d.simult, 100) / 100) * (1 + (d.reserva >= 0 ? d.reserva : 20) / 100);
  const caben = Math.floor(LIMITES_IT.kVAmax / kVA + 1e-9); // puestos que alcanza a llevar el transformador más grande
  if (caben < 1) return { ...base, kVA, imposible: true };
  const porSala = sala.propio ? Math.ceil(puestos / caben) : null;
  const n = sala.propio ? salas * porSala : Math.ceil(base.total / caben);
  const pt = sala.propio ? Math.ceil(puestos / porSala) : Math.ceil(base.total / n); // puestos del transformador más cargado
  const carga = pt * kVA;
  const [S, gG] = TRAFOS_IT.find(([s]) => s >= carga - 1e-9);
  return { ...base, kVA, porSala, n, pt, carga, S, gG, I: (S * 1000) / V, I1: (S * 1000) / 220, enchufes: (sala.g === 1 ? 4 : 6) * base.total, circuitos: LIMITES_IT.circuitos * base.total };
}

// Conductores del transformador: el primario lleva completo el calibre de su fusible y el secundario, la corriente nominal
export function conductoresIT({ gG, I, tipo = 90, metodo = 'B1', temp = 30 }) {
  const s = (A) => { const c = seccionPorCorriente({ I: A, tipo, metodo, temp, nConductores: 2, lista: SECCIONES_MM2.filter((x) => x >= 2.5) }); return c ? { S: c.S, Iz: c.Ic } : null; };
  return { primario: s(gG), secundario: s(I) };
}

// Conductor equipotencial del grupo 2 (3.8.4.2): 0,2 Ω como máximo, con las conexiones, y 4 mm² como mínimo.
// rho: cobre cerca de 20 °C. La resistencia de las conexiones no se puede calcular: se mide.
export function equipotencialIT({ L, S = 4, rho = 0.018 }) {
  const R = (rho * L) / S;
  return { R, Lmax: (LIMITES_IT.Req * S) / rho, cumple: R <= LIMITES_IT.Req + 1e-9 && S >= LIMITES_IT.Seq };
}
