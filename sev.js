// Sondeo eléctrico vertical (SEV): modelo directo de un terreno de capas horizontales, curvas patrón
// tipo Orellana-Mooney, inversión por mínimos cuadrados y resistividad equivalente para mallas.
//
// Modelo directo (filtro lineal, método de Ghosh): la transformada de resistividad T(λ) se calcula con
// la recurrencia de Pekeris y la resistividad aparente sale de una suma ponderada de T en abscisas
// logarítmicas. Los coeficientes de los dos filtros (Schlumberger ideal, núcleo J1, y potencial, núcleo
// J0) se diseñaron para esta app por mínimos cuadrados sobre pares de transformadas exactas
// (8 puntos por década, 63 coeficientes) y se validan en tests/sev.test.mjs contra la serie de imágenes
// exacta de dos capas (error < 0,01 %) y contra las láminas de Orellana-Mooney.
import { burgsdorfYakobs } from './memoria.js';

const X0 = -12;
const DX = Math.log(10) / 8;
const W_SCHL = [6.63809416384e-08, -5.6726221723e-07, 2.45392131006e-06, -7.26267943084e-06, 1.67429473027e-05, -3.23887546955e-05, 5.51900763102e-05, -8.5683723904e-05, 0.000124186193442, -0.000171058190348, 0.00022691382493, -0.000292755808499, 0.00037005500278, -0.000460801837266, 0.000567552750722, -0.000693486902168, 0.000842482699156, -0.00101921855021, 0.00122930356224, -0.00147943596231, 0.00177760481699, -0.00213330923168, 0.00255786863693, -0.00306466298343, 0.00366969845679, -0.00439157199619, 0.0052530383, -0.00627894930205, 0.00750294620859, -0.00895349543646, 0.010688908436, -0.0127160424598, 0.0151843733704, -0.0179262954299, 0.0215458057874, -0.0248347716589, 0.0308862396884, -0.0326110108351, 0.0469504041999, -0.0341828760302, 0.0872674532129, 0.00902595431583, 0.233507181925, 0.255461494162, 0.72076593288, 0.813923165894, 0.650096453844, -1.71982902805, -2.43342611514, 4.28670680656, -2.7637191675, 1.18070833629, -0.431077488487, 0.150552148931, -0.0486542340544, 0.0113532834939, 0.00114698253039, -0.00384063997011, 0.00307528712563, -0.00165335116648, 0.000631001311834, -0.000156795993109, 1.91476662942e-05];
const W_J0 = [0.000849248181545, -0.00496070146371, 0.0150019483096, -0.0313438332654, 0.0514232559688, -0.0711548952455, 0.0871141529689, -0.0973827861174, 0.101821392746, -0.101126343192, 0.0967440312224, -0.0897582047909, 0.0815853276692, -0.0726759020024, 0.0641541944252, -0.0556862235366, 0.0484338908915, -0.0412333029038, 0.0357932427281, -0.0298429096093, 0.0263282237243, -0.0211893425112, 0.0196870700076, -0.0146489449477, 0.0154893811004, -0.00951708448283, 0.0135355314996, -0.00503468612538, 0.0139474247601, -0.000293497227497, 0.0173361896371, 0.00597274653889, 0.0250791382313, 0.0157511209495, 0.0397954905223, 0.0323257028894, 0.0660718682247, 0.0609688314778, 0.11102144145, 0.108405587991, 0.18127841394, 0.172745750275, 0.258135153635, 0.186671958334, 0.191132220312, -0.129383868456, -0.29285817426, -0.496424299252, 0.484954149676, 0.0612537949679, -0.242736955414, 0.191312464384, -0.121303021353, 0.0757244940417, -0.0477553046457, 0.0297519934338, -0.0177564624736, 0.0098162092894, -0.00483057426536, 0.00200813488594, -0.000653131030906, 0.000145797723014, -1.65204454076e-05];
const B = W_SCHL.map((_, i) => Math.exp(X0 + DX * i));

// Capas: [{ rho, h }] de arriba hacia abajo; la última sin h (semiespacio). rho puede ser Infinity o 0.
// T(λ) con la recurrencia de Pekeris: Ti = ρi · (Ti+1 + ρi · tanh(λhi)) / (ρi + Ti+1 · tanh(λhi))
export function transformada(lam, capas) {
  const n = capas.length;
  let T = capas[n - 1].rho;
  for (let i = n - 2; i >= 0; i--) {
    const r = capas[i].rho; const t = Math.tanh(lam * capas[i].h);
    if (T === Infinity) T = t > 0 ? r / t : Infinity;
    else T = (r * (T + r * t)) / (r + T * t);
  }
  return T;
}

// Schlumberger ideal (MN → 0), s = AB/2. Es la configuración de las láminas de Orellana-Mooney.
export function rhoaSchlumberger(s, capas) {
  let suma = 0;
  for (let i = 0; i < B.length; i++) suma += transformada(B[i] / s, capas) * W_SCHL[i];
  return suma;
}

// Potencial reducido G(r) = ∫ T(λ) J0(λr) dλ (para homogéneo vale ρ / r)
export function potencial(r, capas) {
  let suma = 0;
  for (let i = 0; i < B.length; i++) suma += transformada(B[i] / r, capas) * W_J0[i];
  return suma / r;
}

// Arreglo simétrico A M N B con AB/2 = L y MN/2 = l (Schlumberger con MN finito y Wenner: L = 1,5a, l = a/2).
// ρa = (L² − l²) / (2l) · [G(L − l) − G(L + l)]; con l muy chico se usa el Schlumberger ideal.
// Si hay una capa de resistividad infinita (o con un contraste enorme) G no converge: se usa la forma
// equivalente ρa = (L² − l²) / (2l) · ∫ ρs(r) / r² dr entre L − l y L + l, con Gauss-Legendre.
const GL_X = [-0.9324695142, -0.6612093865, -0.2386191861, 0.2386191861, 0.6612093865, 0.9324695142];
const GL_W = [0.1713244924, 0.3607615730, 0.4679139346, 0.4679139346, 0.3607615730, 0.1713244924];
export function rhoaArreglo({ L, l = 0 }, capas) {
  if (!(l > 0) || l / L < 0.02) return rhoaSchlumberger(L, capas);
  const k = (L * L - l * l) / (2 * l);
  const extremo = capas.some((c) => !Number.isFinite(c.rho) || c.rho > 1e4 * capas[0].rho);
  if (!extremo) return k * (potencial(L - l, capas) - potencial(L + l, capas));
  // ∫ ρs(r)/r² dr = ∫ ρs(r)/r d(ln r)
  const a = Math.log(L - l); const b = Math.log(L + l);
  let suma = 0;
  for (let i = 0; i < GL_X.length; i++) {
    const r = Math.exp((a + b) / 2 + ((b - a) / 2) * GL_X[i]);
    suma += GL_W[i] * rhoaSchlumberger(r, capas) / r;
  }
  return k * suma * (b - a) / 2;
}

// Factor geométrico K para pasar la lectura del telurómetro R (Ω) a resistividad aparente: ρa = K · R
export function factorK({ L, l }) {
  if (!(L > 0 && l > 0 && L > l)) return null;
  return (Math.PI * (L * L - l * l)) / (2 * l);
}
// Wenner con separación a: L = 1,5a, l = 0,5a → K = 2πa
export const geometriaWenner = (a) => ({ L: 1.5 * a, l: 0.5 * a });
// Schlumberger del RIC (n, a): electrodos de potencial separados a, de corriente a n·a de ellos
export const geometriaNA = (n, a) => ({ L: n * a + a / 2, l: a / 2 });

// ---------- Curvas patrón (Orellana-Mooney) ----------
// Valores de las láminas: ρa/ρ1 contra AB/2 / E1 en bilogarítmico, con ρ1 = 1 y E1 = 1.
export const RAZONES_2 = [0, 0.025, 0.05, 0.07, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.65, 0.8, 1.25, 1.5, 2, 2.5, 3.5, 5, 7, 10, 15, 20, 40, Infinity];
export const RAZONES_3 = [0, 0.025, 0.05, 0.1, 0.2, 0.4, 0.65, 1, 1.5, 2.5, 5, 10, 20, 40, Infinity];
export const ESPESORES_E2 = [0.1, 0.2, 0.3, 0.5, 0.7, 1, 2, 3, 5, 10, 15, 25];

// Familia de curvas patrón ya trasladada a la cruz (ρ1, E1). Devuelve [{ etiqueta, capas, puntos: [[s, ρa]] }]
// arreglo 'wenner' dibuja la misma familia para Wenner (s = a); las láminas del libro son Schlumberger.
export function familiaPatron({ tipo = '2', k2, k3, rho1 = 1, E1 = 1, sMin, sMax, nPuntos = 60, arreglo = 'schl' }) {
  const lo = Math.log(sMin ?? E1 * 0.1); const hi = Math.log(sMax ?? E1 * 1000);
  const ss = Array.from({ length: nPuntos }, (_, i) => Math.exp(lo + ((hi - lo) * i) / (nPuntos - 1)));
  const curva = (capas) => ss.map((s) => [s, arreglo === 'wenner' ? rhoaArreglo(geometriaWenner(s), capas) : rhoaSchlumberger(s, capas)]);
  if (tipo === '2') {
    return RAZONES_2.map((k) => {
      const capas = [{ rho: rho1, h: E1 }, { rho: k * rho1 }];
      return { etiqueta: `ρ2/ρ1 = ${k === Infinity ? '∞' : k}`, k, capas, puntos: curva(capas) };
    });
  }
  return ESPESORES_E2.map((e) => {
    const capas = [{ rho: rho1, h: E1 }, { rho: k2 * rho1, h: e * E1 }, { rho: k3 * rho1 }];
    return { etiqueta: `E2/E1 = ${e}`, e, capas, puntos: curva(capas) };
  });
}

// Valor de la lista más cercano en escala logarítmica (para proponer la familia de láminas)
export function razonCercana(x, lista = RAZONES_3) {
  if (!(x > 0)) return lista[0];
  if (!Number.isFinite(x)) return lista[lista.length - 1];
  return lista.filter((v) => v > 0 && Number.isFinite(v)).reduce((a, v) => (Math.abs(Math.log(v / x)) < Math.abs(Math.log(a / x)) ? v : a));
}

// Tipo de curva según la sucesión de resistividades: H (mínimo), K (máximo), A (sube), Q (baja)
export function tipoCurva(capas) {
  if (capas.length < 3) return capas.length === 2 ? (capas[1].rho > capas[0].rho ? 'ascendente' : 'descendente') : '';
  let t = '';
  for (let i = 0; i + 2 < capas.length; i++) {
    const [a, b, c] = [capas[i].rho, capas[i + 1].rho, capas[i + 2].rho];
    t += b < a && b < c ? 'H' : b > a && b > c ? 'K' : b >= a ? 'A' : 'Q';
  }
  return t;
}

export const DESCRIPCION_TIPO = {
  H: 'mínimo: una capa más conductora entre dos más resistivas (ρ1 > ρ2 < ρ3)',
  K: 'máximo: una capa más resistiva entre dos más conductoras (ρ1 < ρ2 > ρ3)',
  A: 'ascendente: la resistividad aumenta con la profundidad (ρ1 < ρ2 < ρ3)',
  Q: 'descendente: la resistividad disminuye con la profundidad (ρ1 > ρ2 > ρ3)',
};
const cercano = (x, lista) => lista.reduce((a, v) => (Math.abs(Math.log(v / x)) < Math.abs(Math.log(a / x)) ? v : a));

// Curva patrón de Orellana-Mooney que corresponde a un modelo: tipo, razones de resistividad redondeadas a
// las de las láminas y espesor relativo E2/E1 más cercano. Para 2 capas es la lámina 1.
export function curvaPatronDe(capas) {
  if (!capas || capas.length < 2) return null;
  const r1 = capas[0].rho;
  if (capas.length === 2) {
    const k = capas[1].rho / r1;
    return { capas: 2, tipo: k > 1 ? 'ascendente' : 'descendente', razones: [1, S2(k)], texto: `Lámina 1 (dos capas), curva ρ2/ρ1 ≈ ${fmtK(S2(k))}`, E1: capas[0].h };
  }
  const razones = [1, ...capas.slice(1).map((c) => S3(c.rho / r1))];
  const E = capas.slice(1, -1).map((c) => cercano(c.h / capas[0].h, ESPESORES_E2));
  const tipo = tipoCurva(capas);
  const texto = `Familia ${tipo} ${razones.map(fmtK).join(' : ')}${E.length ? `, ${E.map((e, i) => `E${i + 2}/E1 ≈ ${fmtK(e)}`).join(', ')}` : ''}`;
  return { capas: capas.length, tipo, razones, E, texto, E1: capas[0].h, descripcion: tipo.split('').map((t) => DESCRIPCION_TIPO[t]) };
}
// Capas de la curva patrón que corresponde (2 o 3 capas), trasladada a la cruz ρ1, E1 del modelo
export function capasPatron(capas) {
  const pat = curvaPatronDe(capas);
  if (!pat || pat.capas > 3) return null;
  const r1 = capas[0].rho; const E1 = capas[0].h;
  if (pat.capas === 2) return [{ rho: r1, h: E1 }, { rho: r1 * pat.razones[1] }];
  return [{ rho: r1, h: E1 }, { rho: r1 * pat.razones[1], h: E1 * pat.E[0] }, { rho: r1 * pat.razones[2] }];
}
// Datos y capas de la memoria de cálculo (mediciones n, a, R y capas E, ρ como texto) en el formato del SEV
const numTxt = (x) => { const t = String(x ?? '').trim(); if (t === '∞' || /^inf/i.test(t)) return Infinity; const v = parseFloat(t.replace(',', '.')); return Number.isFinite(v) ? v : null; };
export function sevDesdeMemoria(tierra = {}) {
  const datos = (tierra.med || []).map((f) => {
    const n = numTxt(f.n); const a = numTxt(f.a) ?? 1; const R = numTxt(f.R);
    if (!(n > 0 && a > 0 && R > 0)) return null;
    const g = geometriaNA(n, a);
    return { ...g, R, rho: factorK(g) * R };
  }).filter(Boolean).sort((x, y) => x.L - y.L);
  const lista = (tierra.capas || []).map((c, i, arr) => ({ rho: numTxt(c.rho), h: i < arr.length - 1 ? numTxt(c.E) : undefined }));
  const valida = lista.length >= 1 && lista.every((c, i) => c.rho != null && c.rho >= 0 && (i === lista.length - 1 || c.h > 0));
  const capas = valida ? lista.map((c, i) => (i < lista.length - 1 ? { rho: c.rho, h: c.h } : { rho: c.rho })) : null;
  if (datos.length < 2) return { datos, capas, rms: null };
  return { datos, capas, rms: capas ? errorRMS(datos, capas) : null, patron: capas ? curvaPatronDe(capas) : null, patronCapas: capas ? capasPatron(capas) : null };
}
const S2 = (k) => (k > 0 && Number.isFinite(k) ? cercano(k, RAZONES_2.filter((v) => v > 0 && Number.isFinite(v))) : k);
const S3 = (k) => (k > 0 && Number.isFinite(k) ? cercano(k, RAZONES_3.filter((v) => v > 0 && Number.isFinite(v))) : k);
const fmtK = (k) => (k === Infinity ? '∞' : String(k).replace('.', ','));

// ---------- Datos ----------
// filas: [{ L, l, rho }] ya convertidas. Quita las vacías, negativas o repetidas y las ordena por L.
export function limpiarDatos(filas) {
  return filas.filter((f) => f.L > 0 && f.rho > 0 && Number.isFinite(f.rho) && !(f.l > 0 && f.l >= f.L))
    .sort((a, b) => a.L - b.L);
}

// ---------- Inversión (Levenberg-Marquardt en logaritmos) ----------
const LIM = { rhoMin: 0.05, rhoMax: 1e5 };
function aCapas(p, n) {
  const capas = [];
  for (let i = 0; i < n; i++) capas.push(i < n - 1 ? { rho: Math.exp(p[i]), h: Math.exp(p[n + i]) } : { rho: Math.exp(p[i]) });
  return capas;
}
function aParams(capas) {
  const n = capas.length;
  return [...capas.map((c) => Math.log(c.rho)), ...capas.slice(0, n - 1).map((c) => Math.log(c.h))];
}
function resolver(A, b) {
  const n = b.length; const M = A.map((f, i) => [...f, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-300) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}
function inversa(A) {
  const n = A.length;
  return Array.from({ length: n }, (_, j) => resolver(A, A.map((_, i) => (i === j ? 1 : 0))))
    .reduce((acc, col, j) => { if (!col || !acc) return null; col.forEach((v, i) => { acc[i][j] = v; }); return acc; }, A.map(() => new Array(n).fill(0)));
}

// Calcula la curva del modelo en los puntos medidos
export function curvaModelo(datos, capas) {
  return datos.map((d) => rhoaArreglo(d, capas));
}
// Error RMS en porcentaje (sobre el logaritmo, como se hace en bilogarítmico)
export function errorRMS(datos, capas) {
  const c = curvaModelo(datos, capas);
  const s = datos.reduce((a, d, i) => a + Math.log(d.rho / c[i]) ** 2, 0);
  return (Math.exp(Math.sqrt(s / datos.length)) - 1) * 100;
}

// Modelos de partida: espesores repartidos en escala logarítmica dentro del rango medido y resistividades
// leídas de la propia curva; variantes para no quedar en un mínimo local.
export function modelosIniciales(datos, n) {
  const Ls = datos.map((d) => d.L); const rs = datos.map((d) => d.rho);
  const lmin = Math.log(Ls[0]); const lmax = Math.log(Ls[Ls.length - 1]);
  const rhoEn = (L) => {
    const x = Math.log(L);
    let i = 0; while (i < Ls.length - 2 && Math.log(Ls[i + 1]) < x) i++;
    const x0 = Math.log(Ls[i]); const x1 = Math.log(Ls[i + 1] ?? Ls[i]);
    const t = x1 > x0 ? Math.min(1, Math.max(0, (x - x0) / (x1 - x0))) : 0;
    return Math.exp(Math.log(rs[i]) + t * (Math.log(rs[i + 1] ?? rs[i]) - Math.log(rs[i])));
  };
  const base = () => {
    const z = Array.from({ length: n - 1 }, (_, k) => Math.exp(lmin + ((lmax - lmin) * (k + 1)) / n) / 2.5);
    return Array.from({ length: n }, (_, i) => {
      const techo = i ? z[i - 1] : 0; const piso = i < n - 1 ? z[i] : z[n - 2] * 3 || Ls[Ls.length - 1];
      const Lc = i === 0 ? Ls[0] : i === n - 1 ? Ls[Ls.length - 1] : 2.5 * Math.sqrt(techo * piso);
      return i < n - 1 ? { rho: rhoEn(Lc), h: piso - techo } : { rho: rhoEn(Lc) };
    });
  };
  const m0 = base();
  const out = [m0];
  // Contraste exagerado de las capas intermedias, hacia arriba y hacia abajo
  for (const f of [3, 1 / 3]) out.push(m0.map((c, i) => (i > 0 && i < n - 1 ? { ...c, rho: c.rho * (i % 2 ? f : 1 / f) } : { ...c })));
  // Primera capa delgada
  out.push(m0.map((c, i) => (i === 0 ? { ...c, h: c.h / 3 } : { ...c })));
  return out;
}

// Ajusta un modelo de n capas a los datos. inicial: capas de partida opcionales (por ejemplo, las leídas en
// las curvas patrón). Devuelve { capas, rms, iter, desv } con desv = desviación relativa aproximada de cada
// parámetro (ρ1..ρn, E1..En−1) a partir de la matriz de covarianza.
export function invertir(datos, n, { inicial, maxIter = 80 } = {}) {
  datos = limpiarDatos(datos);
  if (datos.length < 2 * n) return null;
  const Lmin = datos[0].L; const Lmax = datos[datos.length - 1].L;
  // Límites con sentido físico: resistividades hasta 50 veces fuera del rango medido y espesores que el sondeo
  // pueda ver (la primera capa no más delgada que AB/2 mínimo / 4; las demás, que AB/2 mínimo / 10).
  const rMin = Math.min(...datos.map((d) => d.rho)); const rMax = Math.max(...datos.map((d) => d.rho));
  const lims = [
    ...Array(n).fill([Math.log(Math.max(LIM.rhoMin, rMin / 50)), Math.log(Math.min(LIM.rhoMax, rMax * 50))]),
    ...Array.from({ length: n - 1 }, (_, i) => [Math.log(Lmin / (i ? 10 : 4)), Math.log(Lmax * 3)]),
  ];
  const acotar = (p) => p.map((v, i) => Math.min(lims[i][1], Math.max(lims[i][0], v)));
  const obs = datos.map((d) => Math.log(d.rho));
  const f = (p) => curvaModelo(datos, aCapas(p, n)).map(Math.log);
  const sse = (pred) => pred.reduce((a, v, i) => a + (obs[i] - v) ** 2, 0);
  const uno = (p0) => {
    let p = acotar(p0); let pred = f(p); let S = sse(pred); let mu = 0.01; let it = 0;
    for (; it < maxIter; it++) {
      const J = p.map((_, k) => { const q = [...p]; q[k] += 1e-4; const pk = f(q); return pk.map((v, i) => (v - pred[i]) / 1e-4); });
      const r = obs.map((v, i) => v - pred[i]);
      const m = p.length;
      const JtJ = Array.from({ length: m }, (_, a) => Array.from({ length: m }, (_, b) => J[a].reduce((s, v, i) => s + v * J[b][i], 0)));
      const Jtr = J.map((col) => col.reduce((s, v, i) => s + v * r[i], 0));
      let mejoro = false;
      for (let t = 0; t < 12; t++) {
        const A = JtJ.map((fila, a) => fila.map((v, b) => (a === b ? v * (1 + mu) + 1e-12 : v)));
        const dp = resolver(A, Jtr);
        if (!dp) { mu *= 10; continue; }
        const q = acotar(p.map((v, k) => v + Math.max(-1.5, Math.min(1.5, dp[k]))));
        const pq = f(q); const Sq = sse(pq);
        if (Sq < S) { const dS = S - Sq; p = q; pred = pq; S = Sq; mu = Math.max(1e-6, mu / 3); mejoro = dS > 1e-10 * (1 + S); break; }
        mu *= 4;
      }
      if (!mejoro) break;
    }
    return { p, S, it };
  };
  const inicios = inicial ? [aParams(inicial)] : modelosIniciales(datos, n).map(aParams);
  let mejor = null;
  for (const p0 of inicios) { const r = uno(p0); if (!mejor || r.S < mejor.S) mejor = r; }
  const capas = aCapas(mejor.p, n);
  // Covarianza aproximada: σ² · (JᵀJ)⁻¹, con σ² = SSE / (N − M)
  let desv = null;
  const gl = datos.length - mejor.p.length;
  if (gl > 0) {
    const pred = f(mejor.p);
    const J = mejor.p.map((_, k) => { const q = [...mejor.p]; q[k] += 1e-4; return f(q).map((v, i) => (v - pred[i]) / 1e-4); });
    const JtJ = J.map((a) => J.map((b) => a.reduce((s, v, i) => s + v * b[i], 0)));
    const inv = inversa(JtJ.map((fila, a) => fila.map((v, b) => (a === b ? v + 1e-12 : v))));
    const s2 = mejor.S / gl;
    if (inv) desv = inv.map((fila, k) => Math.exp(Math.sqrt(Math.max(0, fila[k] * s2))) - 1);
  }
  return { capas, rms: errorRMS(datos, capas), iter: mejor.it, desv };
}

// Ajusta de 1 a nMax capas para comparar el error (más capas siempre ajustan igual o mejor: elige la menor
// cantidad que baje el error a lo que permite la medición, típicamente 2 a 5 %).
export function compararCapas(datos, nMax = 5) {
  const out = [];
  for (let n = 1; n <= nMax; n++) {
    if (n === 1) {
      const d = limpiarDatos(datos); if (!d.length) break;
      const rho = Math.exp(d.reduce((a, x) => a + Math.log(x.rho), 0) / d.length);
      out.push({ n, capas: [{ rho }], rms: errorRMS(d, [{ rho }]) });
      continue;
    }
    const r = invertir(datos, n);
    if (!r) break;
    out.push({ n, ...r });
  }
  return out;
}

// ---------- Parámetros de Dar Zarrouk (uso hidrogeológico y equivalencia) ----------
// S = h / ρ (conductancia longitudinal, siemens) y T = h · ρ (resistencia transversal, Ω·m²)
export function darZarrouk(capas) {
  const filas = capas.slice(0, -1).map((c) => ({ S: c.h / c.rho, T: c.h * c.rho }));
  const H = capas.slice(0, -1).reduce((a, c) => a + c.h, 0);
  const S = filas.reduce((a, f) => a + f.S, 0); const T = filas.reduce((a, f) => a + f.T, 0);
  return { filas, H, S, T, rhoL: S > 0 ? H / S : null, rhoT: H > 0 ? T / H : null };
}

// Rangos típicos de resistividad (Ω·m) para orientar la interpretación hidrogeológica (Orellana, 1982;
// Custodio y Llamas, 1983). Se solapan: la interpretación necesita sondajes o pozos cercanos.
export const RANGOS_HIDRO = [
  { min: 0, max: 5, txt: 'Agua salada o salobre, arcilla con agua salina o relleno contaminado' },
  { min: 5, max: 20, txt: 'Arcilla o limo saturado (acuitardo); poco permeable' },
  { min: 20, max: 60, txt: 'Arena o grava arcillosa saturada; arena fina con agua dulce' },
  { min: 60, max: 300, txt: 'Grava o arena limpia con agua dulce (posible acuífero); en superficie, suelo arenoso seco' },
  { min: 300, max: 1000, txt: 'Grava o arena seca, roca muy fracturada o meteorizada' },
  { min: 1000, max: Infinity, txt: 'Roca sana o grava muy seca' },
];
export const rangoHidro = (rho) => RANGOS_HIDRO.find((r) => rho >= r.min && rho < r.max) || RANGOS_HIDRO[RANGOS_HIDRO.length - 1];

// ---------- Estado de la pantalla SEV ----------
// Convierte las filas escritas (texto) en datos { L, l, rho, R }, ordenados por L
const numF = (x) => { if (x == null || x === '') return null; const t = String(x).trim().replace(/\s/g, ''); if (t === '∞' || /^inf/i.test(t)) return Infinity; const v = parseFloat(t.replace(',', '.')); return Number.isFinite(v) ? v : null; };
export function leerFilasSEV(st) {
  return (st?.filas || []).map((f) => {
    const v = numF(f.v);
    if (st.arreglo === 'wenner') {
      const a = numF(f.L); if (!(a > 0) || !(v > 0)) return null;
      const g = geometriaWenner(a);
      return { ...g, a, R: st.entrada === 'R' ? v : null, rho: st.entrada === 'R' ? factorK(g) * v : v };
    }
    const L = numF(f.L); const l = numF(f.l);
    if (!(L > 0) || !(v > 0)) return null;
    if (st.entrada === 'R') { if (!(l > 0 && l < L)) return null; return { L, l, R: v, rho: factorK({ L, l }) * v }; }
    return { L, l: l > 0 && l < L ? l : 0, rho: v };
  }).filter(Boolean).sort((a, b) => a.L - b.L);
}
// Capas que el usuario dejó elegidas en el SEV: su modelo a mano o el ajuste automático con el número de capas elegido.
// cmp: comparación ya calculada (opcional, para no repetir la inversión).
export function capasElegidas(st, cmp = null) {
  if (!st) return null;
  if (st.manual?.length) return st.manual;
  const datos = leerFilasSEV(st);
  if (datos.length < 4) return null;
  const lista = cmp || compararCapas(datos, 5);
  return lista.find((r) => r.n === Number(st.n))?.capas || null;
}

// ---------- Resistividad equivalente para la malla ----------
// Usa Burgsdorf-Yakobs (el mismo cálculo de la memoria). capas: [{ rho, h }] con la última sin h.
export function rhoEquivalente({ A, B, S, he, capas }) {
  const sup = S > 0 ? S : A > 0 && B > 0 ? A * B : null;
  if (!sup || !(he >= 0) || !capas?.length) return null;
  const r = burgsdorfYakobs({ S: sup, he, capas: capas.map((c, i) => ({ E: i < capas.length - 1 ? String(c.h) : '', rho: c.rho === Infinity ? '∞' : String(c.rho) })) });
  return { ...r, S: sup };
}

// Ejemplo sintético para practicar: terreno tipo H (suelo seco, grava saturada, roca), Schlumberger
export const EJEMPLO_SEV = {
  capas: [{ rho: 300, h: 2 }, { rho: 60, h: 10 }, { rho: 1200 }],
  L: [1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 65, 80, 100],
};
