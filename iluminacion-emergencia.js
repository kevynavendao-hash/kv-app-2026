// Alumbrado de emergencia (RIC N°08, tabla 8.3, puntos 8.10, 10.7 a 10.20).
// Cantidad de equipos por cálculo punto por punto: cada equipo es una fuente con distribución lambertiana
// (I = Φ · fm / π hacia abajo), que es conservadora frente a la óptica real de los equipos de emergencia.
// Funciones puras, sin interfaz.

// RIC N°08, tabla 8.3. E en lux a nivel de suelo; uni = Emáx / Emín máxima; t50 y t100 en s.
export const TABLA_8_3 = {
  evacuacion: { nombre: 'Evacuación (vía de escape)', corto: 'evacuación', E: 1, uni: 40, t50: 5, t100: 60 },
  antipanico: { nombre: 'Antipánico (local abierto)', corto: 'antipánico', E: 0.5, uni: 40, t50: 5, t100: 60 },
  riesgo: { nombre: 'Zona de trabajo riesgoso', corto: 'trabajo riesgoso', E: null, Emin: 15, frac: 0.1, uni: 10, t100: 0.5 },
};
export const E_PUNTOS = 5; // lux en los puntos 10.7 a) y h)
// Nota (2) de la tabla 8.3: fuera del eje de la vía, 0,5 lux. Criterio: se revisa a 0,5 m del eje (la franja central de
// 1 m de una vía de 2 m, como en la EN 1838, de donde viene la tabla).
export const FRANJA = { y: 0.5, E: 0.5 };

// Tabla 8.4 (10.11): intensidad luminosa máxima (cd) entre 60° y 90° desde la vertical, para no deslumbrar.
// [altura hasta (m), evacuación y antipánico, trabajos riesgosos]
export const TABLA_8_4 = [[2.5, 500, 1000], [3, 900, 1800], [3.5, 1600, 3200], [4, 2500, 5000], [4.5, 3500, 7000], [Infinity, 5000, 10000]];
export const limiteDeslumbramiento = ({ h, zona }) => { const f = TABLA_8_4.find(([hasta]) => h < hasta); return zona === 'riesgo' ? f[2] : f[1]; };

// Recintos y autonomía: tabla 8.3 (2 h en edificios de más de 5 pisos, asistenciales y educacionales)
// y 8.10.2 (luminarias autónomas: 120 min también en cines, teatros, mall y aeropuertos).
export const RECINTOS = {
  general: { nombre: 'Oficina, comercio o local de hasta 5 pisos', h: 1 },
  pisos: { nombre: 'Edificio de más de 5 pisos', h: 2 },
  asistencial: { nombre: 'Recinto asistencial (salud)', h: 2 },
  educacional: { nombre: 'Recinto educacional', h: 2 },
  reunion: { nombre: 'Cine, teatro, mall o aeropuerto', h: 2 },
  hotel: { nombre: 'Hotel de hasta 5 pisos', h: 1 },
  estacionamiento: { nombre: 'Estacionamiento de más de 5 vehículos', h: 1 },
  industria: { nombre: 'Industria o bodega', h: 1 },
};

// Puntos donde el RIC N°08, 10.7, pide un equipo. En a), c) y d), «cerca de» es a no más de 2 m medidos en horizontal
// (10.7 y nota del anexo 8.4); los demás van en el punto mismo. Con `cerca` se marca esa distancia.
export const PUNTOS_10_7 = [
  { id: 'nExt', letra: 'a', cerca: true, texto: 'junto a extintores y pulsadores de alarma (5 lux)' },
  { id: 'nPuertas', letra: 'b', texto: 'sobre cada puerta de salida de emergencia' },
  { id: 'nEsc', letra: 'c', cerca: true, texto: 'en las escaleras, para que cada escalón reciba luz directa' },
  { id: 'nNivel', letra: 'd', cerca: true, texto: 'en cada cambio de nivel del piso' },
  { id: 'nGiro', letra: 'e', texto: 'en cada cambio de dirección de la vía de escape' },
  { id: 'nCruce', letra: 'f', texto: 'en cada cruce con pasillos laterales' },
  { id: 'nSalExt', letra: 'g', texto: 'en el exterior, cerca de las salidas' },
  { id: 'nTab', letra: 'h', texto: 'en el recinto del empalme, tablero general y tablero de transferencia (5 lux)' },
];

// RIC N°08, 9.11: red inerte de bomberos en edificios de 5 o más niveles, letras a) a g)
export const RED_INERTE = [
  '<b>Alimentación:</b> en el primer piso, en la fachada, cerca de la entrada, con señalética «Red inerte de bomberos» y un enchufe macho P17 2P+T de 16 A, 220 V, IP67, según IEC 60309-1 y 60309-2 (letra a).',
  '<b>Salidas:</b> al menos una por piso, en un lugar visible y a no más de 40 m de la salida de emergencia en cualquier dirección; si se pasa esa distancia, puntos adicionales (b). Son enchufes embutidos P17 2P+T de 16 A, 220 V, IP67, en el sector de la caja de escala (f), claramente identificados (g).',
  '<b>Circuito:</b> monofásico, para 5 kW como mínimo, con conductores RZ1-K (AS+) de 4 mm² o más (c, d y tabla 8.1).',
  '<b>Canalización:</b> embutida o preembutida, en ductos metálicos que cumplan la tabla 8.2, en losa con resistencia al fuego RF 90 como mínimo. Si va embutida, el ducto se protege además en toda su extensión con aislante térmico resistente a la llama directa (e).',
];

// Iluminancia horizontal en el suelo en (x, y) de equipos a altura h con intensidad I0 (cd)
export function iluminancia({ x, y, lums, h, I0 }) {
  let E = 0;
  for (const [lx, ly] of lums) {
    const d2 = h * h + (x - lx) ** 2 + (y - ly) ** 2;
    E += (I0 * h * h) / (d2 * d2);
  }
  return E;
}
export const intensidad = ({ phi, fm = 0.8 }) => (phi * fm) / Math.PI;

function evaluar(lums, puntos, h, I0) {
  let min = Infinity; let max = 0;
  for (const [x, y] of puntos) { const E = iluminancia({ x, y, lums, h, I0 }); if (E < min) min = E; if (E > max) max = E; }
  return { Emin: min, Emax: max };
}

// Vía de escape recta de largo L: equipos en ambos extremos (sobre la salida) y repartidos; E en el eje.
export function viaEvacuacion({ L, h = 2.5, phi, fm = 0.8, E = 1, uni = 40 }) {
  if (!(L > 0) || !(phi > 0) || !(h > 0)) return null;
  const I0 = intensidad({ phi, fm });
  const pasos = Math.max(20, Math.min(400, Math.ceil(L / 0.1)));
  const puntos = Array.from({ length: pasos + 1 }, (_, i) => [(i * L) / pasos, 0]);
  for (let n = 2; n <= 400; n++) {
    const s = L / (n - 1);
    const lums = Array.from({ length: n }, (_, i) => [i * s, 0]);
    const r = evaluar(lums, puntos, h, I0);
    const Efranja = evaluar(lums, puntos.map(([x]) => [x, FRANJA.y]), h, I0).Emin;
    if (r.Emin >= E - 1e-9 && r.Emax / r.Emin <= uni + 1e-9 && Efranja >= FRANJA.E - 1e-9) return { n, s, ...r, Efranja, uniformidad: r.Emax / r.Emin, I0 };
  }
  return null;
}

// Local de A × B con equipos en retícula. borde: franja que no se considera (0,5 m en antipánico).
export function areaUniforme({ A, B, h = 2.5, phi, fm = 0.8, E, uni = 40, borde = 0 }) {
  if (!(A > 0) || !(B > 0) || !(phi > 0) || !(h > 0) || !(E > 0)) return null;
  const I0 = intensidad({ phi, fm });
  const a0 = A > 2 * borde ? borde : 0; const b0 = B > 2 * borde ? borde : 0;
  const m = 24;
  const puntos = [];
  for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) puntos.push([a0 + ((A - 2 * a0) * i) / m, b0 + ((B - 2 * b0) * j) / m]);
  const cand = [];
  for (let nx = 1; nx <= 60; nx++) {
    const base = (nx * B) / A;
    for (const ny of new Set([Math.max(1, Math.floor(base)), Math.max(1, Math.ceil(base))])) if (ny <= 60) cand.push([nx, ny]);
  }
  cand.sort((p, q) => p[0] * p[1] - q[0] * q[1]);
  for (const [nx, ny] of cand) {
    const lums = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) lums.push([((i + 0.5) * A) / nx, ((j + 0.5) * B) / ny]);
    const r = evaluar(lums, puntos, h, I0);
    if (r.Emin >= E - 1e-9 && r.Emax / r.Emin <= uni + 1e-9) return { n: nx * ny, nx, ny, sx: A / nx, sy: B / ny, ...r, uniformidad: r.Emax / r.Emin, I0 };
  }
  return null;
}

// Señal de salida: distancia de identificación d = s · p (10.19); s = 200 con luz interna y 100 iluminada desde afuera
export const distanciaSenal = ({ p, interna = true }) => (interna ? 200 : 100) * p;

// Cálculo completo según la zona
export function alumbradoEmergencia(v = {}) {
  const zona = TABLA_8_3[v.zona] ? v.zona : 'evacuacion';
  const T = TABLA_8_3[zona];
  const rec = RECINTOS[v.recinto] || RECINTOS.general;
  const h = Number(v.h) > 0 ? Number(v.h) : 2.5;
  const phi = Number(v.phi) || 0;
  const fm = Number(v.fm) > 0 ? Math.min(1, Number(v.fm)) : 0.8;
  let E = T.E;
  if (zona === 'riesgo') E = Math.max(T.Emin, T.frac * (Number(v.En) || 0));
  let r = null;
  if (zona === 'evacuacion') r = viaEvacuacion({ L: Number(v.L), h, phi, fm, E, uni: T.uni });
  else r = areaUniforme({ A: Number(v.L), B: Number(v.W), h, phi, fm, E, uni: T.uni, borde: zona === 'antipanico' ? 0.5 : 0 });
  const puntos = PUNTOS_10_7.map((p) => ({ ...p, n: Math.max(0, Math.round(Number(v[p.id]) || 0)) })).filter((p) => p.n > 0);
  const nPuntos = puntos.reduce((a, p) => a + p.n, 0);
  // E en el punto bajo un equipo (5 lux en a y h)
  const Ebajo = phi > 0 ? intensidad({ phi, fm }) / (h * h) : null;
  return {
    zona, T, E, rec, autonomia: zona === 'riesgo' ? null : zona === 'antipanico' ? Math.max(1, rec.h) : rec.h, h, bajo2m: h < 2, phi, fm, r,
    puntos, nPuntos, Ebajo, cumplePuntos5: Ebajo == null ? null : Ebajo >= E_PUNTOS - 1e-9,
    // Deslumbramiento (tabla 8.4): el equipo lambertiano nuevo emite su mayor intensidad de la zona a 60°: Φ / π · cos 60°
    Imax: limiteDeslumbramiento({ h, zona }), I60: phi > 0 ? (phi / Math.PI) * 0.5 : null,
    senal: Number(v.pSen) > 0 ? { p: Number(v.pSen), d: distanciaSenal({ p: Number(v.pSen) / 100, interna: v.senal !== 'ext' }) } : null,
  };
}
