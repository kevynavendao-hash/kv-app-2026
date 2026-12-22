// Cortocircuito en un punto de la instalación (método de impedancias, simplificado).
// Máxima en el tablero (para el poder de ruptura del automático) y mínima de una falla a tierra al final del
// circuito (para comprobar que el disparo magnético actúa). Funciones puras.
import { CURVAS } from './data.js';
import { seccionProteccion } from './calc.js';

const SQRT3 = Math.sqrt(3);
export const PODER_RUPTURA = [3, 4.5, 6, 10, 15, 20, 25, 36, 50];
export const X_CABLE = 0.08; // mΩ/m, reactancia típica de cables en BT
// Resistividad para la corriente máxima (conductor frío) y mínima (conductor caliente), Ω·mm²/m
export const RHO = { cu: { max: 0.018, min: 0.0225 }, al: { max: 0.029, min: 0.036 } };

// Tensión típica cuando no se escribe: transformador 400 V en vacío, trifásico 380 V, monofásico 220 V
export const tensionTipica = ({ origen = 'empalme', tri = true } = {}) => (origen === 'trafo' ? 400 : tri ? 380 : 220);

// Impedancia de la fuente vista desde el empalme o desde los bornes del transformador (mΩ, por fase)
export function fuente({ modo = 'empalme', tri = true, Ik, U = 380, S, ucc = 4, Pcu = 0, c = 1.05 }) {
  if (modo === 'trafo') {
    if (!(S > 0 && ucc > 0)) return null;
    const U2 = U;
    const Z = (ucc / 100) * ((U2 * U2) / (S * 1000)) * 1000;
    const I2 = (S * 1000) / (SQRT3 * U2);
    const R = Pcu > 0 ? (Pcu / (3 * I2 * I2)) * 1000 : 0.25 * Z; // sin pérdidas: R ≈ 25 % de Z (orientativo)
    return { R: Math.min(R, Z), X: Math.sqrt(Math.max(0, Z * Z - R * R)), tri: true, U: U2, U0: U2 / SQRT3 };
  }
  if (!(Ik > 0)) return null;
  // Con la Ik del empalme (kA): Z = c · U / (√3 · Ik) en trifásico, c · U0 / Ik (bucle) en monofásico
  const U0 = tri ? U / SQRT3 : U;
  const Z = tri ? (c * U) / (SQRT3 * Ik * 1000) * 1000 : (c * U0) / (Ik * 1000) * 1000;
  return { R: 0, X: Z, tri, U, U0, bucle: !tri };
}

const cable = ({ L, S, material = 'cu' }, cual, ida) => {
  if (!(L > 0 && S > 0)) return { R: 0, X: 0 };
  return { R: ida * ((RHO[material]?.[cual] ?? 0.018) * L / S) * 1000, X: ida * X_CABLE * L };
};
// Cuántas veces cuenta la resistencia de la fase en la falla a tierra del circuito: la vuelta es por la tierra de
// protección mínima, que en cobre sobre 25 mm² es más chica que la fase (RIC N°06, anexo 6.7)
const idaVuelta = (S, material = 'cu') => (S > 0 && material === 'cu' ? 1 + S / seccionProteccion(S) : 2);

// tramos: [alimentador hasta el tablero, circuito hasta el punto final]
// srcMin (opcional): impedancia del bucle de falla en el origen ya calculada con el conductor caliente (la de la
// barra de un tablero del proyecto); si no se da, el bucle de la fuente es su impedancia por fase.
export function cortocircuitoPunto({ src, srcMin = null, alim = {}, circ = {}, curva = 'C', In, Icu, c = 1.05, cmin = 0.95 }) {
  if (!src) return null;
  const tri = src.tri;
  // Máxima en el tablero: trifásica (o monofásica de bucle si el sistema es monofásico)
  const a1 = cable(alim, 'max', tri ? 1 : 2);
  const Rt = src.R + a1.R; const Xt = src.X + a1.X;
  const Zt = Math.hypot(Rt, Xt);
  const IkTab = tri ? (c * src.U) / (SQRT3 * Zt) : (c * src.U0) / Zt; // kA (Z en mΩ)
  // Mínima al final, falla a tierra (RIC N°05, 8.7.6.2): la fuente aporta su impedancia de bucle (≈ Z por fase en un
  // Dyn) y los cables de ida y vuelta con el conductor caliente. El alimentador vuelve por el neutro (se supone la
  // neutralización en el tablero) y el circuito por su tierra de protección.
  const a2 = cable(alim, 'min', 2);
  const c2 = { R: cable(circ, 'min', idaVuelta(circ.S, circ.material)).R, X: cable(circ, 'min', 2).X };
  const b0 = srcMin || src;
  const Rm = b0.R + a2.R + c2.R; const Xm = b0.X + a2.X + c2.X;
  const Zm = Math.hypot(Rm, Xm);
  const IkMin = (cmin * src.U0) / Zm; // kA
  const disparo = In > 0 && CURVAS[curva] ? CURVAS[curva].max * In : null; // A que aseguran el disparo magnético
  return {
    IkTab, Zt, IkMin, Zm, disparo,
    rupturaOk: Icu > 0 ? Icu >= IkTab : null,
    magneticoOk: disparo != null ? IkMin * 1000 >= disparo : null,
    LmaxCirc: disparo != null && circ.S > 0 ? largoMaximo({ src: { ...src, R: b0.R, X: b0.X }, alim, circ, disparo, cmin }) : null,
  };
}

// Largo máximo del circuito para que la corriente mínima aún haga disparar el magnético
function largoMaximo({ src, alim, circ, disparo, cmin }) {
  const a2 = cable(alim, 'min', 2);
  const Zmax = (cmin * src.U0) / (disparo / 1000); // mΩ
  const R0 = src.R + a2.R; const X0 = src.X + a2.X;
  const rpm = idaVuelta(circ.S, circ.material) * ((RHO[circ.material || 'cu'].min) / circ.S) * 1000; const xpm = 2 * X_CABLE;
  // |(R0 + r·L) + j(X0 + x·L)| = Zmax → ecuación cuadrática en L
  const A = rpm * rpm + xpm * xpm; const B = 2 * (R0 * rpm + X0 * xpm); const C = R0 * R0 + X0 * X0 - Zmax * Zmax;
  const disc = B * B - 4 * A * C;
  if (C >= 0 || disc < 0) return 0;
  return (-B + Math.sqrt(disc)) / (2 * A);
}
