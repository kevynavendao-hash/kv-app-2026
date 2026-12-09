// Tensiones de paso y de contacto de una malla de puesta a tierra según IEEE Std 80-2013, como exige el
// anexo 6.1 del RIC N°06 en toda instalación con transformador de media tensión. Funciones puras.
//
//  Tolerables (cuerpo de 50 o 70 kg):  Vpaso = (1000 + 6 · Cs · ρs) · k / √ts
//                                       Vcontacto = (1000 + 1,5 · Cs · ρs) · k / √ts,  k = 0,116 o 0,157
//                                       Cs = 1 − 0,09 · (1 − ρ / ρs) / (2 · hs + 0,09)
//  De la malla (cap. 16):  Em = ρ · Km · Ki · IG / LM  (contacto en el centro de la retícula de la esquina)
//                          Es = ρ · Ks · Ki · IG / LS  (paso a 1 m fuera de la esquina)

export const K_PESO = { 50: 0.116, 70: 0.157 };

export function cs({ rho, rhoS, hs }) {
  if (!(rhoS > 0) || !(hs > 0) || !(rho > 0)) return 1;
  return 1 - (0.09 * (1 - rho / rhoS)) / (2 * hs + 0.09);
}

// Tensiones tolerables. Sin capa superficial (rhoS vacío): Cs = 1 y ρs = ρ.
// rhoCs: resistividad del suelo justo bajo la capa superficial (capa 1 del SEV), que es la que pide Cs
// (IEEE 80, ec. 27); en blanco se usa ρ.
export function tolerables({ rho, rhoS, hs, ts, peso = 50, rhoCs = null }) {
  if (!(rho > 0) || !(ts > 0)) return null;
  const conCapa = rhoS > 0 && hs > 0;
  const Cs = conCapa ? cs({ rho: rhoCs > 0 ? rhoCs : rho, rhoS, hs }) : 1;
  const rs = conCapa ? rhoS : rho;
  const k = K_PESO[peso] ?? K_PESO[50];
  return { Cs, rhoS: rs, k, Vpaso: ((1000 + 6 * Cs * rs) * k) / Math.sqrt(ts), Vcontacto: ((1000 + 1.5 * Cs * rs) * k) / Math.sqrt(ts) };
}

// Diámetro (m) de un conductor de sección S (mm²)
export const diametro = (S) => Math.sqrt((4 * S) / Math.PI) / 1000;

// Largo de conductor horizontal de una malla rectangular Lx × Ly con retícula D
export function largoConductor({ Lx, Ly, D }) {
  const nx = Math.floor(Ly / D + 1e-9) + 1; const ny = Math.floor(Lx / D + 1e-9) + 1;
  return { LC: nx * Lx + ny * Ly, nx, ny };
}

// Resistencia de la malla por Sverak (IEEE 80, ec. 52), para comparar con Schwarz
export function sverak({ rho, LT, A, h }) {
  return rho * (1 / LT + (1 / Math.sqrt(20 * A)) * (1 + 1 / (1 + h * Math.sqrt(20 / A))));
}

// Malla rectangular Lx × Ly con retícula D, profundidad h, conductor de diámetro d (m),
// nBarras barras de largo Lr (en el perímetro o esquinas si perimetro = true) y corriente máxima de malla IG (A).
export function tensionesMalla({ rho, Lx, Ly, D, h, d, nBarras = 0, Lr = 0, perimetro = true, IG }) {
  if (!(rho > 0 && Lx > 0 && Ly > 0 && D > 0 && h > 0 && d > 0 && IG > 0)) return null;
  const { LC } = largoConductor({ Lx, Ly, D });
  const A = Lx * Ly; const Lp = 2 * (Lx + Ly);
  const LR = nBarras > 0 && Lr > 0 ? nBarras * Lr : 0;
  const na = (2 * LC) / Lp; const nb = Math.sqrt(Lp / (4 * Math.sqrt(A)));
  const n = na * nb; // nc = nd = 1 en mallas rectangulares
  const conBarras = LR > 0 && perimetro;
  const Kii = conBarras ? 1 : 1 / (2 * n) ** (2 / n);
  const Kh = Math.sqrt(1 + h / 1);
  const Km = (1 / (2 * Math.PI)) * (Math.log((D * D) / (16 * h * d) + ((D + 2 * h) ** 2) / (8 * D * d) - h / (4 * d)) + (Kii / Kh) * Math.log(8 / (Math.PI * (2 * n - 1))));
  const Ki = 0.644 + 0.148 * n;
  const LM = conBarras ? LC + (1.55 + 1.22 * (Lr / Math.sqrt(Lx * Lx + Ly * Ly))) * LR : LC + LR;
  const Em = (rho * Km * Ki * IG) / LM;
  const Ks = (1 / Math.PI) * (1 / (2 * h) + 1 / (D + h) + (1 / D) * (1 - 0.5 ** (n - 2)));
  const LS = 0.75 * LC + 0.85 * LR;
  const Es = (rho * Ks * Ki * IG) / LS;
  const avisos = [];
  if (n > 25) avisos.push('La malla tiene más de 25 conductores equivalentes por lado (n > 25): las fórmulas de IEEE 80 pierden precisión.');
  if (h < 0.25 || h > 2.5) avisos.push('La profundidad está fuera de 0,25 a 2,5 m, el rango de las fórmulas de IEEE 80.');
  if (D < 2.5) avisos.push('Con retícula menor que 2,5 m las fórmulas de IEEE 80 pierden precisión.');
  if (d >= 0.25 * h) avisos.push('El diámetro del conductor debe ser menor que un cuarto de la profundidad.');
  return { LC, LR, LT: LC + LR, A, Lp, na, nb, n, Kii, Kh, Km, Ki, LM, Em, Ks, LS, Es, avisos };
}

// Verificación completa. Rg: resistencia de la malla (Ω), si se conoce; si no, se calcula por Sverak.
export function pasoContacto({ rho, rhoS, hs, ts, peso = 50, rhoCs = null, Lx, Ly, D, h, S, nBarras = 0, Lr = 0, perimetro = true, IG, Rg }) {
  const tol = tolerables({ rho, rhoS, hs, ts, peso, rhoCs });
  const d = S > 0 ? diametro(S) : null;
  const m = tol && d ? tensionesMalla({ rho, Lx, Ly, D, h, d, nBarras, Lr, perimetro, IG }) : null;
  if (!tol || !m) return null;
  const RgUsada = Rg > 0 ? Rg : sverak({ rho, LT: m.LT, A: m.A, h });
  const GPR = IG * RgUsada;
  return {
    tol, malla: m, d, Rg: RgUsada, RgSverak: !(Rg > 0), GPR,
    gprBajo: GPR <= tol.Vcontacto, // si el GPR no pasa la tensión de contacto tolerable, no hace falta más (IEEE 80, fig. 33)
    cumpleContacto: m.Em <= tol.Vcontacto, cumplePaso: m.Es <= tol.Vpaso,
  };
}

// Retícula más chica (pasos de 0,5 m) con la que la tensión de contacto cumple, manteniendo lo demás
export function reticulaQueCumple(p) {
  for (let D = Math.floor(p.D * 2) / 2 - 0.5; D >= 1; D -= 0.5) {
    const r = pasoContacto({ ...p, D });
    if (r && r.cumpleContacto && r.cumplePaso) return { D, r };
  }
  return null;
}
