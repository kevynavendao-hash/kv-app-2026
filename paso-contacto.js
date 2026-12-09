// Tensiones de paso y de contacto de una malla de puesta a tierra según IEEE Std 80-2013, como exige el
// anexo 6.1 del RIC N°06 en toda instalación con transformador de media tensión. Funciones puras.
//
//  Tolerables (cuerpo de 50 o 70 kg):  Vpaso = (1000 + 6 · Cs · ρs) · k / √ts
//                                       Vcontacto = (1000 + 1,5 · Cs · ρs) · k / √ts,  k = 0,116 o 0,157
//                                       Cs = 1 − 0,09 · (1 − ρ / ρs) / (2 · hs + 0,09)
//  De la malla (cap. 16):  Em = ρ · Km · Ki · IG / LM  (contacto en el centro de la retícula de la esquina)
//                          Es = ρ · Ks · Ki · IG / LS  (paso a 1 m fuera de la esquina)
//  Corriente por la malla (cap. 15):  IG = Df · Sf · 3I0  (ec. 63 y 64)
//                          Df = √(1 + Ta / tf · (1 − e^(−2·tf / Ta))),  Ta = X / (ω · R)  (ec. 79)

export const K_PESO = { 50: 0.116, 70: 0.157 };

export function cs({ rho, rhoS, hs }) {
  if (!(rhoS > 0) || !(hs > 0) || !(rho > 0)) return 1;
  return 1 - (0.09 * (1 - rho / rhoS)) / (2 * hs + 0.09);
}

// Tensiones tolerables. Sin capa superficial (rhoS vacío): Cs = 1 y ρs = ρ del suelo de la superficie.
// rhoCs: resistividad del suelo de la superficie (capa 1 del SEV). Con capa es la que pide Cs (IEEE 80, ec. 27);
// sin capa es la ρs sobre la que se para la persona. En blanco se usa ρ.
export function tolerables({ rho, rhoS, hs, ts, peso = 50, rhoCs = null }) {
  if (!(rho > 0) || !(ts > 0)) return null;
  const conCapa = rhoS > 0 && hs > 0;
  const Cs = conCapa ? cs({ rho: rhoCs > 0 ? rhoCs : rho, rhoS, hs }) : 1;
  const rs = conCapa ? rhoS : (rhoCs > 0 ? rhoCs : rho);
  const k = K_PESO[peso] ?? K_PESO[50];
  return { Cs, rhoS: rs, k, Vpaso: ((1000 + 6 * Cs * rs) * k) / Math.sqrt(ts), Vcontacto: ((1000 + 1.5 * Cs * rs) * k) / Math.sqrt(ts) };
}

// Factor de decremento (IEEE 80, ec. 79). XR: relación X/R en el punto de falla; f: frecuencia (Hz).
export function decremento({ tf, XR, f = 50 }) {
  if (!(tf > 0) || !(XR > 0)) return 1;
  const Ta = XR / (2 * Math.PI * f);
  return Math.sqrt(1 + (Ta / tf) * (1 - Math.exp((-2 * tf) / Ta)));
}

// Corriente que de verdad se va por la malla: IG = Df · Sf · If (IEEE 80, ec. 63 y 64)
export function corrienteMalla({ If, Sf, Df }) {
  if (!(If > 0)) return null;
  const sf = Sf > 0 && Sf <= 1 ? Sf : 1; const df = Df >= 1 ? Df : 1;
  return { If, Sf: sf, Df: df, IG: If * sf * df, sinSf: !(Sf > 0 && Sf <= 1) };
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
  if (D < 2.5) avisos.push('La retícula es menor que 2,5 m, fuera del rango de las fórmulas de IEEE 80 (16.5.1): el resultado es solo orientativo y conviene confirmarlo con un programa de mallas.');
  if (d >= 0.25 * h) avisos.push('El diámetro del conductor debe ser menor que un cuarto de la profundidad.');
  return { LC, LR, LT: LC + LR, A, Lp, na, nb, n, Kii, Kh, Km, Ki, LM, Em, Ks, LS, Es, avisos };
}

// Verificación completa. Rg: resistencia de la malla (Ω), si se conoce; si no, se calcula por Sverak.
export function pasoContacto({ rho, rhoS, hs, ts, peso = 50, rhoCs = null, Lx, Ly, D, h, S, nBarras = 0, Lr = 0, perimetro = true, IG, Rg }) {
  // IG: corriente que entra a la malla, ya con Sf y Df (ver corrienteMalla)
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

// Retícula más chica (pasos de 0,5 m) con la que la tensión de contacto cumple, manteniendo lo demás.
// fueraRango: bajo 2,5 m las fórmulas de IEEE 80 salen de su rango (16.5.1).
export function reticulaQueCumple(p) {
  for (let D = Math.floor(p.D * 2) / 2 - 0.5; D >= 1; D -= 0.5) {
    const r = pasoContacto({ ...p, D });
    if (r && r.cumpleContacto && r.cumplePaso) return { D, r, fueraRango: D < 2.5 };
  }
  return null;
}

// Menos barras en el perímetro (de a 4, primero las esquinas) con las que cumple, con barras de Lr m.
// Como máximo una barra por cada nudo del perímetro.
export function barrasQueCumplen(p, Lr = 3) {
  const max = Math.max(4, Math.floor((2 * (p.Lx + p.Ly)) / p.D));
  for (let nB = 4; nB <= max; nB += 4) {
    const r = pasoContacto({ ...p, nBarras: nB, Lr, perimetro: true });
    if (r && r.cumpleContacto && r.cumplePaso) return { nB, Lr, r };
  }
  return null;
}

// Hasta dónde puede llegar la corriente por la malla o el tiempo de falla para que cumpla (Em y Es son
// proporcionales a IG; las tolerables, a 1 / √ts).
export function margenes(r, ts) {
  const fI = Math.min(r.tol.Vcontacto / r.malla.Em, r.tol.Vpaso / r.malla.Es);
  return { factorIG: fI, tsMax: ts * fI * fI };
}

// Advertencias de criterio: lo que puede hacer que un resultado que cumple deje de cumplir en la revisión.
// p: datos de pasoContacto. ex: { sinSf, contraste (ρ mayor / ρ menor entre capas), capasTxt }
export function avisosCriterio(p, r, ex = {}) {
  const out = [];
  const conCapa = p.rhoS > 0 && p.hs > 0;
  if (Number(p.peso) === 70) {
    const t50 = tolerables({ ...p, peso: 50 });
    out.push({ id: 'peso', txt: `Se usó un cuerpo de 70 kg. IEEE 80 toma 50 kg como el caso conservador y el RIC N°06 (anexo 6.1) da las dos fórmulas sin elegir: salvo que el mandante o el revisor acepten 70 kg (recinto con acceso solo de personal adulto), verifica con 50 kg. Con 50 kg el contacto tolerable baja de ${Math.round(r.tol.Vcontacto)} V a ${Math.round(t50.Vcontacto)} V${r.malla.Em > t50.Vcontacto ? ' y esta malla no cumpliría' : ''}.` });
  }
  if (conCapa) {
    const sin = tolerables({ ...p, rhoS: null, hs: null });
    out.push({ id: 'capa', txt: `La capa de ${Math.round(p.rhoS).toLocaleString('es-CL')} Ω·m solo cuenta si se construye y se mantiene: gravilla limpia y drenada, sin barro, pasto ni tierra encima. Sin ella el contacto tolerable sería ${Math.round(sin.Vcontacto)} V. Déjalo escrito en la memoria y en el plan de mantenimiento (RIC N°17).` });
  }
  if (ex.sinSf) out.push({ id: 'sf', txt: 'La corriente por la malla se tomó sin factor de división Sf: es lo seguro si no conoces la red, pero si el neutro, las pantallas de los cables o las líneas de la distribuidora se llevan parte de la falla, la malla queda sobredimensionada. Pide a la distribuidora la falla fase-tierra (3I0), su X/R y el tiempo de despeje: no uses una corriente de un ejemplo.' });
  if (ex.contraste >= 2) out.push({ id: 'multicapa', txt: `El terreno tiene capas muy distintas (${ex.capasTxt || `contraste ${ex.contraste.toFixed(1).replace('.', ',')} : 1`}). Las fórmulas de IEEE 80 suponen suelo uniforme y aquí se usa la ρ equivalente: sirve para dimensionar, pero el diseño final conviene contrastarlo en un programa de mallas multicapa (por ejemplo ETAP, CYMGrd o CDEGS). En suelo de dos capas, las barras que llegan a la capa más conductora rinden más de lo que muestra este cálculo; en suelo uniforme, mucho menos.` });
  return out;
}

// Orden de acciones para que cumpla, de lo que más mueve el resultado a lo que menos: primero confirmar los
// datos de entrada, después el criterio y recién al final la geometría. Devuelve pasos en HTML simple.
export function planCumplimiento(p, r, ex = {}) {
  const f0 = (x, d = 0) => (Number.isFinite(x) ? x.toLocaleString('es-CL', { minimumFractionDigits: d, maximumFractionDigits: d }) : '–');
  const pasos = [];
  const mg = margenes(r, p.ts);
  pasos.push(`<b>Confirma IG y ts con la distribuidora</b> (falla fase-tierra, X/R, factor de división Sf y tiempo de la protección de respaldo): es lo que más mueve el resultado. Con estos datos cumpliría si la corriente por la malla baja a ${f0(mg.factorIG * 100)} % de la usada (${f0(mg.factorIG * p.IG)} A) o si la falla se despeja en ${f0(mg.tsMax, 2)} s o menos.`);
  const conCapa = p.rhoS > 0 && p.hs > 0;
  const peso = Number(p.peso) || 50;
  const crit = [];
  if (peso === 70) crit.push('si el revisor acepta 70 kg o hay que usar 50 kg');
  crit.push(conCapa ? 'si la gravilla de verdad se construye y se mantiene' : 'si puedes poner una capa de gravilla chancada de 10 a 15 cm (3.000 Ω·m o más), que sube mucho las tensiones tolerables');
  pasos.push(`<b>Fija el criterio antes de tocar la malla:</b> ${crit.join(' y ')}.`);
  // Geometría: se calcula con el criterio más exigente que corresponda (50 kg si se usó 70)
  const geo = (q, nota) => {
    const g = [];
    const red = reticulaQueCumple(q);
    if (red) g[red.fueraRango ? 'push' : 'unshift'](`achicar la retícula a ${f0(red.D, 1)} m (hoy ${f0(p.D, 1)} m) baja el contacto a ${f0(red.r.malla.Em)} V${red.fueraRango ? ', aunque bajo 2,5 m las fórmulas de IEEE 80 salen de su rango' : ''}`);
    if (!(p.nBarras > 0) || p.perimetro === false) {
      const b = barrasQueCumplen(q, p.Lr > 0 ? p.Lr : 3);
      if (b) g[red?.fueraRango ? 'unshift' : 'push'](`${b.nB} barras de ${f0(b.Lr, 1)} m en el perímetro bajan el contacto a ${f0(b.r.malla.Em)} V`);
    }
    return g.length ? `${nota}${g.join('; ')}` : `${nota}con esta corriente y este terreno no alcanza solo con la retícula o las barras: agranda la malla o revisa los datos de entrada`;
  };
  let txt = `<b>Recién ahí ajusta la malla:</b> ${geo(p, '')}`;
  if (peso === 70) txt += `. Con 50 kg: ${geo({ ...p, peso: 50 }, '')}`;
  pasos.push(`${txt}.`);
  if (ex.contraste >= 2) pasos.push('<b>Respalda el diseño final</b> en un programa de mallas multicapa: con capas tan distintas, IEEE 80 simplificado (suelo uniforme) no muestra todo lo que aportan las barras ni dónde se concentra la tensión.');
  pasos.push('Agranda la malla más allá de los equipos (1 m fuera del cierre) y une a ella el cierre metálico, para que nadie toque desde afuera.');
  return pasos;
}
