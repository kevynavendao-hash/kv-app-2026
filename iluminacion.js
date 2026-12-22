// Iluminación interior por el método de los lúmenes (método del flujo total).
// Niveles mínimos: RIC N°10, 5.3 y anexo 10.1 (tomado de UNE-EN 12464-1). En viviendas el RIC no fija
// lux: esos valores son orientativos. Funciones puras para poder probarlas.

// [id, recinto, Em (lux), UGRL, U0, Ra, grupo, observación del anexo]. Los de vivienda no vienen del anexo 10.1.
export const RECINTOS_LUX = [
  ['ofi-escritura', 'Oficina: escritura, lectura, computador', 500, 19, 0.6, 80, 'Oficinas (anexo 10.1, 3)'],
  ['ofi-archivo', 'Oficina: archivo, copias', 300, 19, 0.4, 80, 'Oficinas (anexo 10.1, 3)'],
  ['ofi-reunion', 'Sala de reuniones o conferencias', 500, 19, 0.6, 80, 'Oficinas (anexo 10.1, 3)', 'La iluminación debería ser controlable.'],
  ['ofi-dibujo', 'Dibujo técnico', 750, 16, 0.7, 80, 'Oficinas (anexo 10.1, 3)'],
  ['ofi-recepcion', 'Mostrador de recepción', 300, 22, 0.6, 80, 'Oficinas (anexo 10.1, 3)'],
  ['com-ventas', 'Local comercial: área de ventas', 300, 22, 0.4, 80, 'Comercio (anexo 10.1, 4.1)'],
  ['com-cajas', 'Local comercial: cajas', 500, 19, 0.6, 80, 'Comercio (anexo 10.1, 4.1)'],
  ['res-cocina', 'Cocina de restaurante', 500, 22, 0.6, 80, 'Restaurantes (anexo 10.1, 5.2)', 'Debería haber una zona de transición entre la cocina y el restaurante.'],
  ['res-autoserv', 'Restaurante autoservicio', 200, 22, 0.4, 80, 'Restaurantes (anexo 10.1, 5.2)'],
  ['comun-hall', 'Hall de entrada', 100, 22, 0.4, 80, 'Áreas comunes (anexo 10.1, 5.1)'],
  ['circ-pasillo', 'Pasillos y áreas de circulación', 100, 28, 0.4, 40, 'Circulación (anexo 10.1, 1.1)', '150 lux si hay vehículos en el recorrido. Se mide a nivel del suelo, con Ra y UGR parecidos a los de las áreas vecinas.'],
  ['san-banos', 'Baños, vestuarios, salas de lavado', 200, 25, 0.4, 80, 'Descanso y sanitarios (anexo 10.1, 1.2)'],
  ['san-descanso', 'Sala de descanso', 100, 22, 0.4, 80, 'Descanso y sanitarios (anexo 10.1, 1.2)'],
  ['san-casino', 'Casino, despensa', 200, 22, 0.4, 80, 'Descanso y sanitarios (anexo 10.1, 1.2)'],
  ['ctl-tableros', 'Sala de tableros o mecanismos', 200, 25, 0.4, 60, 'Salas de control (anexo 10.1, 1.3)'],
  ['bod-almacen', 'Bodega o almacén', 100, 25, 0.4, 60, 'Almacenamiento (anexo 10.1, 1.4)', '200 lux si está ocupado en continuo.'],
  ['bod-despacho', 'Zona de embalaje y despacho', 300, 25, 0.6, 60, 'Almacenamiento (anexo 10.1, 1.4)'],
  ['edu-aula', 'Sala de clases', 300, 19, 0.6, 80, 'Educación (anexo 10.1, 6.2)', 'La iluminación debe ser controlable.'],
  ['edu-adultos', 'Sala de clases nocturna o de adultos', 500, 19, 0.6, 80, 'Educación (anexo 10.1, 6.2)', 'La iluminación debe ser controlable.'],
  ['edu-taller', 'Taller o laboratorio de enseñanza', 500, 19, 0.6, 80, 'Educación (anexo 10.1, 6.2)'],
  ['edu-parvulo', 'Jardín infantil: sala de juegos', 300, 22, 0.4, 80, 'Educación (anexo 10.1, 6.1)', 'Evita luminancias altas mirando desde abajo: usa coberturas difusas.'],
  ['ind-soldadura', 'Taller metalmecánico: soldadura', 300, 25, 0.6, 80, 'Industria (anexo 10.1, 2.13)'],
  ['ind-mecanizado', 'Mecanizado basto y medio (tolerancia ≥ 0,1 mm)', 300, 22, 0.6, 80, 'Industria (anexo 10.1, 2.13)'],
  ['ind-precision', 'Mecanizado de precisión (tolerancia < 0,1 mm)', 500, 19, 0.7, 80, 'Industria (anexo 10.1, 2.13)'],
  ['ind-electrico', 'Ensamblaje eléctrico medio (tableros)', 500, 22, 0.6, 80, 'Industria (anexo 10.1, 2.6)'],
  ['ind-panaderia', 'Panadería: preparación y hornos', 300, 22, 0.6, 80, 'Industria (anexo 10.1, 2.2)'],
  ['otros-peluqueria', 'Peluquería', 500, 19, 0.6, 90, 'Otros (anexo 10.1, 2.9)'],
  ['otros-biblioteca', 'Biblioteca: área de lectura', 500, 19, 0.6, 80, 'Otros (anexo 10.1, 5.6)'],
  ['otros-estac', 'Estacionamiento interior: área de estacionar', 75, 0, 0.4, 40, 'Otros (anexo 10.1, 5.7)', 'Se mide a nivel del suelo y se deben reconocer los colores de seguridad.'],
  ['viv-living', 'Vivienda: living o comedor', 200, 0, 0, 80, 'Vivienda (orientativo)'],
  ['viv-dormitorio', 'Vivienda: dormitorio', 150, 0, 0, 80, 'Vivienda (orientativo)'],
  ['viv-cocina', 'Vivienda: cocina', 300, 0, 0, 80, 'Vivienda (orientativo)'],
  ['viv-bano', 'Vivienda: baño', 200, 0, 0, 80, 'Vivienda (orientativo)'],
  ['viv-pasillo', 'Vivienda: pasillo o escalera', 100, 0, 0, 80, 'Vivienda (orientativo)'],
];
export const recinto = (id) => {
  const r = RECINTOS_LUX.find((x) => x[0] === id);
  return r ? { id: r[0], nombre: r[1], Em: r[2], UGR: r[3], U0: r[4], Ra: r[5], grupo: r[6], obs: r[7] ?? null, orientativo: r[6].startsWith('Vivienda') } : null;
};

// Factor de mantenimiento según la limpieza del recinto y la frecuencia de limpieza de las luminarias
export const FACTOR_MANT = { limpio: 0.8, normal: 0.7, sucio: 0.6 };

// Reflectancias típicas (techo / paredes / piso)
export const REFLEXION = {
  claro: { nombre: 'Techo y paredes claros (70 / 50 / 20 %)', k: 1 },
  medio: { nombre: 'Techo claro, paredes medias (50 / 30 / 20 %)', k: 0.88 },
  oscuro: { nombre: 'Techo y paredes oscuros (30 / 10 / 10 %)', k: 0.78 },
};
// Factor de utilización típico de una luminaria LED de distribución directa (panel o campana) con
// reflectancias claras, según el índice del local k. Se interpola; para otras reflectancias se escala.
const CU_TIPICO = [[0.6, 0.4], [0.8, 0.47], [1, 0.52], [1.25, 0.57], [1.5, 0.61], [2, 0.66], [2.5, 0.69], [3, 0.72], [4, 0.75], [5, 0.77]];

// Índice del local k = a · b / (h · (a + b)), con h la altura de la luminaria sobre el plano de trabajo
export function indiceLocal({ a, b, h }) {
  if (!(a > 0 && b > 0 && h > 0)) return null;
  return (a * b) / (h * (a + b));
}

export function factorUtilizacion(k, reflexion = 'claro') {
  if (!(k > 0)) return null;
  const f = REFLEXION[reflexion]?.k ?? 1;
  const t = CU_TIPICO;
  let cu;
  if (k <= t[0][0]) cu = t[0][1] * (k / t[0][0]) ** 0.5;
  else if (k >= t[t.length - 1][0]) cu = t[t.length - 1][1];
  else {
    const i = t.findIndex(([x]) => x >= k);
    const [x0, y0] = t[i - 1]; const [x1, y1] = t[i];
    cu = y0 + ((y1 - y0) * (k - x0)) / (x1 - x0);
  }
  return cu * f;
}

// Reparte N luminarias en filas y columnas lo más parecido a la forma del recinto
// Busca la grilla con menos luminarias (≥ N) cuyas separaciones en largo y ancho no difieran más de 1,5 veces;
// si ninguna cumple, la de separaciones más parejas.
export function distribucion(N, a, b) {
  if (!(N > 0 && a > 0 && b > 0)) return null;
  const opciones = [];
  for (let nA = 1; nA <= N; nA++) {
    const nB = Math.ceil(N / nA);
    const dA = a / nA; const dB = b / nB;
    opciones.push({ nA, nB, total: nA * nB, dA, dB, rel: Math.max(dA, dB) / Math.min(dA, dB) });
  }
  const parejas = opciones.filter((o) => o.rel <= 1.5 + 1e-9);
  const orden = (x, y) => x.total - y.total || x.rel - y.rel;
  const o = parejas.length ? parejas.sort(orden)[0] : opciones.sort((x, y) => x.rel - y.rel || x.total - y.total)[0];
  return { nA: o.nA, nB: o.nB, total: o.total, dA: o.dA, dB: o.dB };
}

// Método de los lúmenes: Φtotal = Em · S / (CU · FM); N = Φtotal / Φluminaria
export function lumenes({ a, b, hTecho, hTrabajo = 0.85, hSuspension = 0, Em, flujo, potencia, cu, reflexion = 'claro', fm = 0.8 }) {
  const h = hTecho - hTrabajo - hSuspension;
  const k = indiceLocal({ a, b, h });
  if (k == null || !(Em > 0) || !(flujo > 0)) return null;
  const S = a * b;
  const CU = cu > 0 ? cu : factorUtilizacion(k, reflexion);
  const flujoTotal = (Em * S) / (CU * fm);
  const Nmin = Math.max(1, Math.ceil(flujoTotal / flujo - 1e-9));
  const dist = distribucion(Nmin, a, b);
  const N = dist.total;
  const EmReal = (N * flujo * CU * fm) / S;
  const P = potencia > 0 ? N * potencia : null;
  const wm2 = P != null ? P / S : null;
  const veei = P != null ? (P * 100) / (S * EmReal) : null;
  const eficacia = potencia > 0 ? flujo / potencia : null;
  // Separación máxima orientativa entre luminarias: 1,5 · h (directa extensiva)
  const sepMax = 1.5 * h;
  return { S, h, k, CU, fm, flujoTotal, Nmin, N, dist, EmReal, P, wm2, veei, eficacia, sepMax, separacionOk: Math.max(dist.dA, dist.dB) <= sepMax + 1e-9 };
}
