// Bandejas portaconductores, escalerillas y canastillos (RIC N°04, 7.7.9, 7.10, 7.11 y 7.12). Funciones puras.
// Bandeja: los conductores (con su aislación) ocupan hasta el 40 % de la sección (7.10.19).
// Escalerilla y canastillo: hasta dos capas de conductores (7.11.16 y 7.12.3).
import { DUCTOS } from './data.js';

export const ANCHOS_BANDEJA = [50, 100, 150, 200, 300, 400, 500, 600];
export const ALTOS_BANDEJA = [50, 75, 100];
export const ANCHOS_ESCALERILLA = [100, 150, 200, 300, 400, 500, 600, 750, 900];
const AREA_MAX = 0.4;

// «3x50; 4x10; 2 Ø24» → [{ n, S, D }]. "n x S" toma el diámetro de la tabla del RIC (4.17 o 4.19) según la
// familia; "n Ø D" o "n d D" usa el diámetro escrito (cables multiconductores o de otra marca).
export function leerCables(txt, familia = 'fuerza') {
  const tabla = DUCTOS[familia]?.filas ?? DUCTOS.fuerza.filas;
  const out = [];
  const errores = [];
  for (const parte of String(txt ?? '').split(/[;\n]+/).map((p) => p.trim()).filter(Boolean)) {
    const p = parte.replace(/,/g, '.').toLowerCase();
    let m = p.match(/^(\d+)\s*(?:ø|o|d|diam\.?|⌀)\s*(\d+(?:\.\d+)?)/);
    if (m) { out.push({ n: Number(m[1]), S: null, D: Number(m[2]), txt: parte }); continue; }
    m = p.match(/^(\d+)\s*[x×*]\s*(\d+(?:\.\d+)?)/);
    if (m) {
      const S = Number(m[2]);
      const f = tabla[S];
      if (f) out.push({ n: Number(m[1]), S, D: f[0], txt: parte });
      else errores.push(parte);
      continue;
    }
    errores.push(parte);
  }
  return { cables: out, errores };
}

// Peso aproximado del cable (kg/m): cobre más ~30 % de aislación y cubierta. Con diámetro escrito se estima por su área.
export function pesoCable({ S, D }) {
  if (S) return (S * 8.9 * 1.3) / 1000;
  return ((Math.PI * (D / 2) ** 2) * 0.0035); // ≈ 3,5 kg/m por cada 1000 mm² de sección total del cable
}

export function canalizacion({ tipo = 'bandeja', ancho, alto, cables }) {
  const n = cables.reduce((a, c) => a + c.n, 0);
  const area = cables.reduce((a, c) => a + c.n * Math.PI * (c.D / 2) ** 2, 0);
  const sumaD = cables.reduce((a, c) => a + c.n * c.D, 0);
  const peso = cables.reduce((a, c) => a + c.n * pesoCable(c), 0);
  const dMax = Math.max(0, ...cables.map((c) => c.D));
  const sMin = Math.min(Infinity, ...cables.filter((c) => c.S).map((c) => c.S));
  const minSeccion = tipo === 'bandeja' ? 2.5 : 4; // 7.10.10 y 7.11.12 (salvo multiconductores)
  const r = { tipo, n, area, sumaD, peso, dMax, sMin: Number.isFinite(sMin) ? sMin : null, minSeccion };
  if (tipo === 'bandeja') {
    const util = ancho > 0 && alto > 0 ? ancho * alto : null;
    r.util = util;
    r.pct = util ? (area / util) * 100 : null;
    r.cumple = r.pct != null && r.pct <= AREA_MAX * 100 + 1e-9;
    // Menor bandeja estándar que cumple (por área), prefiriendo la de menor ancho
    r.sugerida = null;
    for (const w of ANCHOS_BANDEJA) {
      const h = ALTOS_BANDEJA.find((x) => x >= dMax && w * x * AREA_MAX >= area);
      if (h) { r.sugerida = { ancho: w, alto: h }; break; }
    }
    return r;
  }
  // Escalerilla o canastillo: ancho que ocupan los cables lado a lado, en una o dos capas
  r.ancho1 = sumaD;
  r.ancho2 = sumaD / 2;
  if (ancho > 0) {
    r.capas = sumaD <= ancho + 1e-9 ? 1 : sumaD / 2 <= ancho + 1e-9 ? 2 : Math.ceil(sumaD / ancho);
    r.cumple = r.capas <= 2;
    r.libre = Math.max(0, ancho - (r.capas === 1 ? sumaD : sumaD / 2));
  }
  r.sugerida1 = ANCHOS_ESCALERILLA.find((w) => w >= sumaD) ?? null;
  r.sugerida2 = ANCHOS_ESCALERILLA.find((w) => w >= sumaD / 2) ?? null;
  return r;
}
