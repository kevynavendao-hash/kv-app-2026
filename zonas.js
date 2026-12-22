// Zonas de seguridad por tipo de instalación: volúmenes y zonas que fija el RIC y lo que se permite en cada una.
// Las secciones 3 a 22 del RIC N°11 tienen ficha (recintos asistenciales y educacionales, locales húmedos y
// mojados, piscinas y fuentes, baños, grúas, ascensores, centros de datos, construcciones prefabricadas,
// agrícolas y flotantes, cercos eléctricos, faenas mineras, muelles, faenas provisionales, ferias y recintos
// móviles, teatros, lugares públicos, letreros, recintos deportivos e instalaciones inteligentes). Además:
// ambientes explosivos e islas de combustible (RIC N°12), tableros y salas eléctricas (RIC N°02),
// subestaciones (RIC N°13), carga de vehículos (RIC N°15), alcance de la mano (RIC N°05) y líneas (RIC N°04).
// Solo datos y cálculos: la pantalla está en zonas-ui.js.
// Regla de los textos: cada ítem de «permite» y «reglas» resume el RIC y termina con su punto entre paréntesis,
// verificado contra el PDF del pliego. Lo que no es texto literal empieza con «Analogía:» (regla de otra
// sección aplicada por similitud), «Criterio:» (interpretación o aproximación de la app) o «En la app:».
// tests/zonas.test.mjs lo revisa.

// ---------- Baños y duchas (RIC N°11, sección 6) ----------
export const TIPOS_BANO = [
  ['banera', 'Bañera o ducha con receptáculo'],
  ['ducha-movil', 'Ducha sin receptáculo, difusor móvil'],
  ['ducha-fija', 'Ducha sin receptáculo, difusor fijo'],
  ['lavamanos', 'Lavamanos o lavaplatos'],
];

const r2 = (x) => Math.round(x * 100) / 100;

// Volumen (0 a 3) en que queda un punto del baño. d: distancia horizontal en m desde el borde de la bañera o
// receptáculo (0 = sobre o dentro de ella), o desde la toma de agua o el difusor en duchas sin receptáculo, o
// desde el borde del lavamanos. h: altura del punto sobre el piso. techo: altura del cielo. hR: altura del
// borde superior del recipiente (bañera o lavamanos). Devuelve vol = null fuera de los volúmenes.
export function volumenBano({ tipo = 'banera', d, h, techo = 2.4, hR } = {}) {
  d = Number(d); h = Number(h); techo = Number(techo) || 2.4;
  if (!(d >= 0) || !(h >= 0)) return null;
  const tope = Math.min(techo, 3); // 6.4.1.3 b y 6.4.1.4 b: sobre 2,25 m se cuenta hasta el cielo o 3 m
  if (tipo === 'lavamanos') {
    const borde = Number(hR) > 0 ? Number(hR) : 0.85;
    const dentro = d <= 0.3 + 1e-9 && h <= borde + 0.3 + 1e-9;
    return { vol: dentro ? 2 : null, limite: dentro ? `hasta 0,3 m del lavamanos y 0,3 m sobre su borde (${String(r2(borde + 0.3)).replace('.', ',')} m del piso)` : 'fuera de los 0,3 m alrededor y sobre el lavamanos', ref: 'RIC N°11, 6.4.1.3 c) y figura 11.6.8' };
  }
  // Radio del volumen 0 y 1 en duchas sin receptáculo (6.4.1.1 b y 6.4.1.2 a.1, a.2)
  const r0 = tipo === 'ducha-movil' ? 1.2 : tipo === 'ducha-fija' ? 0.6 : 0;
  const sinRec = r0 > 0;
  const borde0 = sinRec ? 0.05 : (Number(hR) > 0 ? Number(hR) : 0.5);
  const fuera = d - r0; // distancia medida desde el límite exterior del volumen 1
  let vol = null; let limite = '';
  if (fuera <= 1e-9) {
    if (h <= borde0 + 1e-9) { vol = 0; limite = sinRec ? 'hasta 0,05 m sobre el piso dentro del radio de la ducha' : 'interior de la bañera o receptáculo'; }
    else if (h <= 2.25 + 1e-9) { vol = 1; limite = 'sobre el volumen 0 hasta 2,25 m del piso'; }
    else if (h <= tope + 1e-9) { vol = 2; limite = 'entre 2,25 m y el cielo (máx. 3 m) sobre el volumen 1'; }
  } else if (fuera <= 0.6 + 1e-9) {
    if (h <= 2.25 + 1e-9) { vol = 2; limite = 'franja de 0,6 m alrededor del volumen 1, hasta 2,25 m'; }
    else if (h <= tope + 1e-9) { vol = 3; limite = 'entre 2,25 m y el cielo (máx. 3 m) sobre el volumen 2'; }
  } else if (fuera <= 3.0 + 1e-9) {
    if (h <= 2.25 + 1e-9) { vol = 3; limite = 'franja de 2,4 m alrededor del volumen 2, hasta 2,25 m'; }
  }
  return { vol, limite: vol == null ? 'fuera de los volúmenes del baño' : limite, ref: 'RIC N°11, 6.4.1' };
}

// Lo que se permite en cada volumen (tabla del punto 6.4.3)
export const VOLUMENES_BANO = [
  { vol: 0, color: '#1f5fbf', ip: 'IPX7', cableado: 'Solo el necesario para los aparatos fijos de este volumen.', mecanismos: 'No se permiten interruptores ni enchufes.', aparatos: 'Solo aparatos hechos para instalarse en el volumen 0 y aptos para sus condiciones.' },
  { vol: 1, color: '#3d8de0', ip: 'IPX4 (IPX2 sobre el difusor fijo más alto; IPX5 en hidromasaje y baños comunes que se limpian con chorro)', cableado: 'Solo el necesario para los aparatos fijos de los volúmenes 0 y 1.', mecanismos: 'No, salvo interruptores de circuitos a 12 V ca o 30 V cc con la fuente fuera de los volúmenes 0, 1 y 2.', aparatos: 'Aparatos a 12 V ca o 30 V cc. Calentadores de agua, bombas de ducha y equipos de hidromasaje que cumplan su norma, con diferencial adicional de 10 mA como máximo.' },
  { vol: 2, color: '#7fb8ee', ip: 'IPX4 (IPX2 sobre el difusor fijo más alto; IPX5 en baños comunes que se limpian con chorro)', cableado: 'Solo el necesario para los aparatos fijos de los volúmenes 0, 1 y 2 y la parte del volumen 3 bajo la bañera o ducha.', mecanismos: 'No, salvo interruptores o enchufes de tensión extra baja con la fuente fuera de los volúmenes 0, 1 y 2, y bloques de alimentación para afeitadoras (UNE-EN 61558-2-5).', aparatos: 'Los del volumen 1, más luminarias, ventiladores, calefactores y unidades móviles de hidromasaje que cumplan su norma, con diferencial adicional de 30 mA como máximo.' },
  { vol: 3, color: '#c3dcf5', ip: 'IPX5 solo en baños comunes que se limpian con chorro', cableado: 'Solo el necesario para los aparatos fijos de los volúmenes 0 a 3.', mecanismos: 'Interruptores o aparatos solo protegidos por transformador de aislamiento, por tensión extra baja o por un interruptor automático bipolar con diferencial de 30 mA como máximo.', aparatos: 'Centros como luces y enchufes solo protegidos por transformador de aislamiento, por tensión extra baja o con diferencial adicional de 30 mA como máximo.' },
];

// ---------- Piscinas y fuentes (RIC N°11, 5.7 y 5.8) ----------
// d: distancia horizontal en m desde el borde del recipiente (0 = dentro del agua), h: altura sobre el piso.
export function zonaPiscina({ d, h, fuente = false, dentro = false } = {}) {
  d = Number(d); h = Number(h);
  if (dentro) return { zona: 0, limite: fuente ? 'interior del recipiente, chorros y cascadas' : 'interior del recipiente, canales e inyectores' };
  if (!(d >= 0) || !(h >= 0)) return null;
  if (d <= 2 + 1e-9 && h <= 2.5 + 1e-9) return { zona: 1, limite: 'hasta 2 m del borde y 2,5 m de altura' };
  if (!fuente && d <= 3.5 + 1e-9 && h <= 2.5 + 1e-9) return { zona: 2, limite: 'franja de 1,5 m después de la zona 1, hasta 2,5 m de altura' };
  return { zona: null, limite: fuente ? 'fuera de los volúmenes de la fuente (solo hay 0 y 1)' : 'fuera de las zonas de la piscina' };
}

// IP mínimo en la piscina según la zona y el lugar (5.7.3.4)
export function ipPiscina(zona, { exterior = false, chorros = false, fuente = false } = {}) {
  if (zona === 0) return 'IPX8';
  if (zona === 1) return fuente ? 'IPX5' : (!exterior && !chorros ? 'IPX4' : 'IPX5');
  if (zona === 2) return chorros ? 'IPX5' : exterior ? 'IPX4' : 'IPX2';
  return null;
}

// ---------- Islas de combustible (RIC N°12, 12.2.2.4.7) ----------
// r: distancia en m al punto superior de la tapa de registro, boca de carga o extremo del venteo.
export function zonaIsla(r) {
  r = Number(r);
  if (!(r >= 0)) return null;
  if (r <= 1 + 1e-9) return { zona: 1, texto: 'esfera de 1 m de radio' };
  if (r <= 2 + 1e-9) return { zona: 2, texto: 'esfera de 2 m de radio, alrededor de la zona 1' };
  return { zona: null, texto: 'fuera de las esferas de la tapa o venteo (revisa las demás fuentes de escape)' };
}

// ---------- Tableros y salas eléctricas (RIC N°02, 5.4) ----------
export const CONDICIONES_TRABAJO = [
  ['1', 'Partes energizadas a un lado y lado opuesto no conductor (o ambos lados con cubiertas aislantes)', 0.9],
  ['2', 'Partes energizadas a un lado y muro o metal puesto a tierra al frente (hormigón, ladrillo, cerámica)', 1.2],
  ['3', 'Partes energizadas descubiertas a ambos lados, con el operario entre ellas', 1.5],
];
export function espacioTrabajo({ cond = '1', frenteDescubierto = false } = {}) {
  const c = CONDICIONES_TRABAJO.find((x) => x[0] === String(cond)) || CONDICIONES_TRABAJO[0];
  const m = frenteDescubierto ? Math.max(c[2], 1.5) : c[2];
  return { espacio: m, cond: c[0], texto: c[1], acceso: { ancho: 0.8, alto: 2.2 }, lux: 500, ref: frenteDescubierto ? 'RIC N°02, 5.4.2 tabla 2.1 y 5.4.3' : 'RIC N°02, 5.4.2 tabla 2.1' };
}

// Zona alcanzable de la mano en subestaciones: 2,5 m arriba, 1,0 m al lado y 1,0 m abajo, más 1 cm por kV (RIC N°13, 6.4.4)
export function alcanceSubestacion(kV) {
  const e = (Number(kV) || 0) / 100;
  return { arriba: r2(2.5 + e), lado: r2(1 + e), abajo: r2(1 + e) };
}
// Tabla 13.2: distancia de la barrera o caja a las partes energizadas (mm)
export const TABLA_13_2 = [
  [2.4, 80, 500, 600, 160, 250], [3.3, 80, 500, 600, 160, 250], [4.16, 100, 500, 600, 200, 280],
  [6.6, 120, 500, 600, 250, 300], [13.2, 150, 500, 600, 250, 300], [23, 200, 500, 600, 300, 400],
];
export function barreraSubestacion(kV) {
  const f = TABLA_13_2.find((x) => Number(kV) <= x[0] + 1e-9);
  if (!f) return null;
  return { kV: f[0], caja: f[1], bajaInt: f[2], bajaExt: f[3], altaInt: f[4], altaExt: f[5] };
}

// ---------- Volumen de accesibilidad (RIC N°05, 7.7.4 y anexo 5.1) ----------
// h: altura de la parte activa respecto de la superficie donde se para la persona (negativa si está más abajo).
// l: distancia horizontal desde el borde de esa superficie hacia afuera (0 o menos = sobre la superficie).
// Criterio de la app (aproximación conservadora de la figura del anexo 5.1): sobre la superficie, 2,5 m de alto
// y 1,25 m hacia el lado sin redondear las esquinas; bajo ella, un radio de 1,25 m desde el borde.
export function alAlcance({ h, l } = {}) {
  h = Number(h); l = Math.max(0, Number(l) || 0);
  if (!Number.isFinite(h)) return null;
  const alcance = h >= 0 ? h < 2.5 && l < 1.25 : Math.hypot(l, h) < 1.25;
  return { alcance, faltaArriba: h >= 0 && l < 1.25 ? r2(Math.max(0, 2.5 - h)) : 0, faltaLado: h >= 0 && h < 2.5 ? r2(Math.max(0, 1.25 - l)) : 0 };
}

// ---------- Ascensores (RIC N°11, 8.5.2.4, 8.6.1 y tabla 11.1) ----------
// Factor de demanda del alimentador con 1, 2, 3… ascensores; el último vale para 10 o más.
export const FACTORES_ASCENSOR = [1, 0.95, 0.9, 0.85, 0.82, 0.79, 0.77, 0.75, 0.73, 0.72];
// grupos: [[cantidad, corriente de placa (A)], …], del motor o del controlador. otras: las demás cargas (A).
// Criterio de la app: el factor se aplica solo a los ascensores; las demás cargas se suman completas.
export function alimentadorAscensores({ grupos = [], otras = 0 } = {}) {
  const gs = grupos.map(([n, I]) => [Math.round(Number(n) || 0), Number(I) || 0]).filter(([n, I]) => n > 0 && I > 0);
  const n = gs.reduce((a, g) => a + g[0], 0);
  if (!n) return null;
  const suma = gs.reduce((a, [c, I]) => a + c * I, 0);
  const factor = FACTORES_ASCENSOR[Math.min(n, FACTORES_ASCENSOR.length) - 1];
  const mas = Math.max(0, Number(otras) || 0);
  return { n, suma, factor, otras: mas, sinFactor: suma + mas, I: suma * factor + mas };
}

// ---------- Cercos eléctricos cerca de una línea aérea (RIC N°11, 12.4.6 a 12.4.9, 12.5.7 y tabla 11.2) ----------
// kV: tensión nominal de la línea. d: distancia horizontal del cerco a la vertical del conductor exterior, en m
// (0 = pasa por debajo). h: altura del alambre más alto. H: altura del conductor más bajo de la línea (opcional).
// La tabla 11.2 no da valor para 1.000 V ni 33.000 V exactos: se usa la fila más exigente (criterio de la app).
// distancia: null si falta H para saberla. cumple: null si no se puede asegurar con los datos dados.
export function cercoLinea({ kV, d, h, H } = {}) {
  kV = Number(kV); d = Number(d); h = Number(h);
  if (!(kV > 0) || !(d >= 0) || !(h > 0)) return null;
  const min = kV < 1 ? 3 : kV < 33 ? 4 : 8;
  const franja = kV <= 1 ? 2 : 15; // 12.4.9.1 y 12.4.9.2
  const enFranja = d <= franja + 1e-9;
  const alturaOk = !enFranja || h <= 3 + 1e-9;
  const cruce = d === 0;
  const conH = Number(H) > 0;
  const dist = conH ? Math.hypot(d, Number(H) - h) : null;
  // Sin la altura de la línea, la distancia es al menos la horizontal
  const distOk = conH ? dist >= min - 1e-9 : d >= min - 1e-9 ? true : null;
  const porArriba = cruce && conH && h >= Number(H); // 12.4.6: nunca cruza por arriba
  const cumple = !alturaOk || porArriba || distOk === false ? false : distOk;
  return { min, franja, enFranja, alturaMax: enFranja ? 3 : null, alturaOk, cruce, porArriba, distancia: conH ? r2(dist) : null, distOk, cumple };
}
// Letreros de advertencia (12.5.9): uno cada 10 m como máximo y uno por puerta, portón o punto de acceso.
// largo: perímetro cerrado en m (criterio de la app; un tramo abierto lleva uno más).
export function letrerosCerco({ largo, accesos = 0 } = {}) {
  const L = Number(largo);
  if (!(L > 0)) return null;
  const a = Math.max(0, Math.round(Number(accesos) || 0));
  return { tramos: Math.ceil(L / 10 - 1e-9), accesos: a, total: Math.ceil(L / 10 - 1e-9) + a };
}

// ---------- Fichas por tipo de instalación ----------
// zonas: nombre, color (para la franja), dónde está, qué se permite y qué se prohíbe.
// herramienta: calculadora o dibujo que se muestra en la ficha.
// calcs: [[pantalla, texto], …] calculadoras de la app que sirven para ese recinto.
export const GRUPOS_ZONAS = [
  { id: 'casa', titulo: 'Viviendas, locales y oficinas' },
  { id: 'agua', titulo: 'Agua: húmedos, mojados, piscinas y fuentes' },
  { id: 'industria', titulo: 'Industria, salas eléctricas y combustibles' },
  { id: 'edificio', titulo: 'Edificios, espectáculos y publicidad' },
  { id: 'especial', titulo: 'Recintos especiales y temporales' },
  { id: 'general', titulo: 'Para cualquier instalación' },
];

export const ZONAS = [
  {
    id: 'bano', grupo: 'casa', icon: '🛁', titulo: 'Baños y duchas', sub: 'Volúmenes 0, 1, 2 y 3 · RIC N°11 sección 6',
    aplica: 'Viviendas, locales, oficinas, hoteles, colegios, gimnasios y todo recinto con bañera, ducha, ducha prefabricada o hidromasaje. Las duchas de emergencia industriales siguen las reglas generales (6.1.3).',
    herramienta: 'bano',
    zonas: VOLUMENES_BANO.map((v) => ({ nombre: `Volumen ${v.vol}`, color: v.color, donde: ['Interior de la bañera o ducha. Sin receptáculo: hasta 0,05 m del piso en un radio de 1,2 m de la toma (difusor móvil) o 0,6 m del difusor (fijo).', 'Sobre el volumen 0 hasta 2,25 m del piso, en la proyección de la bañera o ducha (con el espacio bajo ella si se abre sin herramienta). Sin receptáculo: radio de 1,2 m o 0,6 m.', 'Franja de 0,6 m alrededor del volumen 1 hasta 2,25 m, y de 2,25 m al cielo (máx. 3 m) sobre el volumen 1. Lavamanos: 0,3 m alrededor y 0,3 m sobre su borde.', 'Franja de 2,4 m alrededor del volumen 2 hasta 2,25 m, de 2,25 m al cielo (máx. 3 m) sobre el volumen 2, y bajo la bañera si se abre solo con herramienta y es IPX4.'][v.vol], permite: [`IP mínimo: ${v.ip} (tabla del punto 6.4.3).`, `Cableado: ${v.cableado} (tabla del punto 6.4.3)`, `Interruptores y enchufes: ${v.mecanismos} (tabla del punto 6.4.3)`, `Otros aparatos y centros: ${v.aparatos} (tabla del punto 6.4.3)`] })),
    reglas: [
      'Los falsos techos y las mamparas no separan volúmenes; una pared fija sí los corta (figuras 11.6.2, 11.6.4 y 11.6.6) (6.4.1).',
      'Conexión equipotencial suplementaria: une la tierra de los equipos clase I de los volúmenes 1, 2 y 3 (con los enchufes) con las cañerías metálicas de calefacción y clima y las partes metálicas de la estructura (6.4.2.2).',
      'Bañera o ducha metálica: es parte conductora y va a la equipotencial, salvo que esté aislada del edificio con 100 kΩ o más (6.4.2.4).',
      'Con tensión extra baja: barreras IP2X o aislamiento que resista 500 V por 1 minuto (6.4.2.1).',
      'Hidromasaje y cabinas con circuitos: cable H05VV-F o tubo con conductores 450/750 V, cajas IPX5 que se abren con herramienta y sin empalmes fuera de esas cajas (6.5).',
      'No se permiten tableros en baños (RIC N°10, 5.1.3.2). Todo circuito de alumbrado y enchufes con diferencial de 30 mA (RIC N°10, 5.1.3.5).',
      'Unidades que juntan interruptor y enchufe: solo en baños de viviendas de menos de 30 m², kioscos, casetas, porterías de un ambiente y lugares de tamaño similar, en un circuito con diferencial y montadas como un interruptor (RIC N°10, 5.1.2.10). Igual quedan fuera de los volúmenes 0, 1 y 2.',
      'Los cordones de interruptores de tirador se permiten en los volúmenes 1 y 2 (nota 2 de la tabla del punto 6.4.3). Los calefactores bajo el piso pueden ir bajo cualquier volumen con malla o cubierta metálica a la equipotencial (nota 3).',
    ],
    ref: 'RIC N°11, 6.1 a 6.6 y tabla del punto 6.4.3; RIC N°10, 5.1.2.10, 5.1.3.2 y 5.1.3.5.',
  },
  {
    id: 'cocina', grupo: 'casa', icon: '🍳', titulo: 'Cocina, lavadero y gas', sub: 'Lavaplatos, gas, calefacción y tableros · RIC N°04, N°10 y N°11',
    aplica: 'Cocinas y lavaderos de viviendas, locales de comida, cocinerías y casinos. No tienen volúmenes propios como el baño, pero sí distancias y protecciones.',
    herramienta: 'lavamanos',
    zonas: [
      { nombre: 'Lavaplatos y lavamanos (volumen 2)', color: '#7fb8ee', donde: 'Desde el borde del lavamanos, 0,3 m hacia los lados y desde el piso hasta 0,3 m sobre su borde, esté o no en un baño (RIC N°11, 6.4.1.3 c y figura 11.6.8).', permite: ['Analogía: el RIC habla de «lavamanos o similares»; la app trata el lavaplatos como similar. Confírmalo con el inspector si el proyecto depende de eso.', 'Dentro del volumen 2: IPX4 y sin interruptores ni enchufes de 220 V; solo de tensión extra baja con la fuente fuera de los volúmenes 0, 1 y 2 (RIC N°11, tabla del punto 6.4.3).', 'Criterio: deja los enchufes del mesón fuera de esa franja.'] },
      { nombre: 'Tuberías de gas', color: '#f0a33a', donde: 'Conductos, shafts o espacios cerrados con tuberías de gas o combustible, y 0,6 m alrededor de ellas en ambientes abiertos.', permite: ['Ninguna canalización eléctrica, enchufe, interruptor ni caja de derivación dentro del shaft común ni a menos de 0,6 m de la tubería en ambiente abierto (RIC N°04, 5.47).'] },
      { nombre: 'Ductos calientes', color: '#e07a5f', donde: 'Ductos de calefacción, escape de gases (campana, calefón) o aire caliente.', permite: ['Canalizaciones a 0,15 m como mínimo; si no se puede, aislarlas térmicamente en todo el tramo (RIC N°04, 5.46).'] },
    ],
    reglas: [
      'Vivienda: un circuito exclusivo de 16 A como mínimo para enchufes de cocina y/o lavadero, y otro independiente para horno o cocina eléctrica (RIC N°10, 5.2, condiciones d y e); en la cocina al menos 3 enchufes y en el lavadero 1, dobles o triples 10/16 A (RIC N°10, 5.2, enchufes c y d).',
      'Tableros: prohibidos en dormitorios, baños, lavaderos, closets no destinados a uso eléctrico y lugares de difícil acceso (RIC N°10, 5.1.3.2).',
      'Lavaderos públicos, lavanderías y tintorerías son locales mojados: ver la ficha Locales húmedos y mojados (RIC N°11, 5.6.2).',
      'Interruptores entre 0,80 m y 1,40 m sobre el piso; todos los enchufes de alvéolos protegidos (RIC N°10, 5.1.2.4 y 5.1.2.8).',
    ],
    ref: 'RIC N°11, 6.4.1.3 c) y tabla del punto 6.4.3; RIC N°04, 5.46 y 5.47; RIC N°10, 5.1.2.4, 5.1.2.8, 5.1.3.2 y 5.2.',
  },
  {
    id: 'educacional', grupo: 'casa', icon: '🏫', titulo: 'Jardines infantiles y colegios', sub: 'Enchufes a 1,5 m y diferenciales · RIC N°11 sección 4',
    aplica: 'Salas cuna, jardines infantiles, colegios, institutos y recintos de capacitación.',
    zonas: [
      { nombre: 'Salas de párvulos y salas cuna', color: '#f6c445', donde: 'Desde el piso hasta 1,5 m de altura.', permite: ['Sin enchufes bajo 1,5 m del piso terminado (4.3.4).', 'Enchufes de alvéolos protegidos, cada circuito de enchufes con su diferencial dedicado; la iluminación también con diferencial (4.3.5).'] },
      { nombre: 'Salas de clases', color: '#9ccf6a', donde: 'Toda la sala.', permite: ['Mínimo 3 enchufes triples (2 en párvulos), uno a 1 m como máximo del fondo de la sala (4.3.3).', 'Tablero dentro de la sala solo si alimenta únicamente esa sala, en gabinete con llave para personal calificado (4.3.9).'] },
      { nombre: 'Los demás recintos', color: '#9fd3e0', donde: 'Todo lo que no es sala de clases ni sala de párvulos, por ejemplo la biblioteca o las oficinas.', permite: ['Un enchufe triple como mínimo por cada 5 m² o fracción (4.3.6).'] },
    ],
    reglas: ['Cumplen además lo de locales de reunión de personas (4.3.8).', 'Baños y duchas del colegio son «baños comunes»: IPX5 donde se limpian con chorro (nota 1 de la tabla del punto 6.4.3).'],
    ref: 'RIC N°11, 4.3.3 a 4.3.9.',
  },
  {
    id: 'prefabricada', grupo: 'casa', icon: '🏠', titulo: 'Construcciones prefabricadas', sub: 'Módulos y paneles precableados · RIC N°11 sección 10',
    aplica: 'Edificaciones construidas o ensambladas en fábrica, dentro o fuera de la obra, para instalarse en su sitio, y que no son viviendas móviles (10.2.1). La instalación queda dentro de los módulos o paneles y después no se puede inspeccionar sin desarmar, dañar o destruir la construcción (10.3.1).',
    zonas: [
      { nombre: 'En la fábrica', color: '#c8a46a', donde: 'Módulos y paneles que llegan con la instalación hecha.', permite: [
        'Cualquiera de las canalizaciones de la sección 7 del RIC N°04, si el método es compatible con la prefabricación y no se daña durante el proceso (10.3.3).',
        'Los paneles precableados traen los puentes de unión y la puesta a tierra de todas las piezas metálicas descubiertas que puedan quedar en contacto con partes activas (10.3.5).',
        'Equipos y cables descubiertos protegidos durante la fabricación, el embalaje, el transporte y el ensamblaje en la obra (10.3.4).',
        'Criterio: mide continuidad y aislamiento antes de cerrar cada panel, y guarda fotos y protocolos, porque después no se puede revisar sin desarmar.'] },
      { nombre: 'En el terreno', color: '#9ccf6a', donde: 'La unión de los módulos y la conexión del inmueble.', permite: [
        'Los conectores que quedan ocultos tras el ensamblaje se permiten si están ensayados, identificados y aprobados por normas aplicables, igualan al cableado en aislamiento, aumento de temperatura y resistencia a corrientes de falla, y soportan las vibraciones y los movimientos menores (10.3.6).',
        'La ruta de la acometida, el alimentador y los medios de desconexión del inmueble se deja prevista (10.3.2).'] },
    ],
    reglas: [
      'Las casas rodantes no son «prefabricadas», pero cumplen el reglamento si se van a conectar a una instalación de consumo (10.3.7).',
      'Criterio: la sección 10 solo trata la prefabricación. Los circuitos, enchufes, diferenciales y baños siguen las reglas de cualquier vivienda o local (RIC N°10 y las demás fichas).',
    ],
    ref: 'RIC N°11, sección 10; RIC N°04, sección 7.',
  },
  {
    id: 'inteligente', grupo: 'casa', icon: '📱', titulo: 'Instalaciones inteligentes', sub: 'Domótica e inmótica · RIC N°11 sección 22',
    aplica: 'Sistemas que reciben información de sensores o mandos, la procesan y dan órdenes a actuadores para lograr confort, gestión y ahorro de energía o seguridad: domótica o inmótica, según el inmueble (22.2.1).',
    zonas: [
      { nombre: 'Señal por cable propio', color: '#9ccf6a', donde: 'Pares trenzados, cable paralelo, coaxial o fibra óptica (22.3.2).', permite: [
        'Si va en la misma canalización que un circuito de baja tensión, el cable de señal lleva un nivel de aislamiento equivalente al de los cables de ese circuito (22.4.4).'] },
      { nombre: 'Señal por la red eléctrica o por el aire', color: '#f6c445', donde: 'Corrientes portadoras por la instalación de baja tensión (22.3.1), o infrarrojo, radiofrecuencia, ultrasonidos y equipos conectados a la red de telecomunicaciones (22.3.3).', permite: [
        'Se siguen las instrucciones que trae cada elemento para la seguridad y la compatibilidad electromagnética: tipo de cable, aislamiento mínimo, apantallamiento y filtros (22.4.1).'] },
      { nombre: 'Extra baja tensión', color: '#4fa3c7', donde: 'Sistemas alimentados en extra baja tensión, o con nodos y sensores unidos en extra baja tensión (22.4.3).', permite: [
        '50 V en corriente alterna o 120 V en continua, desde una fuente con aislación galvánica, sin poner el circuito a tierra ni unirlo a circuitos de más tensión, tampoco con conductores de protección (RIC N°11, 22.4.3 y RIC N°05, 8.6.2 a) y b)).',
        'Sobre 24 V ca o 60 V cc se agrega una protección contra contactos directos (RIC N°05, 8.6.2 e)).',
        'En los demás casos rigen los requisitos de instalación de las tensiones normales (22.4.3).'] },
    ],
    reglas: [
      'Todo elemento trae instrucciones con sus condiciones de instalación y uso (22.4.1); si no necesita condiciones especiales, las instrucciones lo dicen expresamente (22.4.2).',
      'Un sistema que combina varios tipos de señal cumple los requisitos de cada parte (22.3.4).',
      'El tablero domótico es un tablero de uso especial (RIC N°02, 4.25.2.6).',
      'Criterio: el módulo o relé inteligente no reemplaza al automático ni al diferencial del circuito. Va aguas abajo de ellos, con una corriente nominal que cubra la carga, y casi siempre necesita neutro en la caja del interruptor.',
    ],
    ref: 'RIC N°11, sección 22; RIC N°05, 8.6.2; RIC N°02, 4.25.2.6.',
  },
  {
    id: 'humedo', grupo: 'agua', icon: '💧', titulo: 'Locales húmedos y mojados', sub: 'IPX1, IPX4 y diferencial 30 mA · RIC N°11 5.5 y 5.6',
    aplica: 'El RIC nombra lavanderías, camarines, piscinas y fuentes (5.1), y como locales mojados los lavaderos públicos, lavanderías, tintorerías y toda instalación a la intemperie (5.6.2). Otros recintos (lavado de autos, salas de bombas, bodegas con condensación) se clasifican por su condición real según las definiciones de 5.3.',
    zonas: [
      { nombre: 'Local húmedo', color: '#9fd3e0', donde: 'Hay condensación en techo y paredes, manchas salinas o moho, aunque no caigan gotas (5.3.1).', permite: ['Cajas, interruptores, enchufes y equipos IPX1 como mínimo, con tapas y mandos no metálicos (5.5.1).', 'Canalizaciones sobrepuestas separadas de muros y tabiques (5.4.2).'] },
      { nombre: 'Local mojado e intemperie', color: '#4fa3c7', donde: 'Suelos, techos o paredes impregnados de humedad, lodo o gotas gruesas, o cubiertos de vaho por mucho rato; también toda instalación a la intemperie (5.3.2 y 5.6.2).', permite: ['Todos los circuitos con diferencial de 30 mA; los que alimentan equipos móviles o portátiles, 10 mA o tensión extra baja (5.6.1).', 'Canalizaciones estancas y uniones IPX4 como mínimo (5.6.3). Artefactos IPX4 (5.6.5).', 'Mando, protecciones y enchufes fuera del local; si no se puede, IPX4 o dentro de cajas que lo den (5.6.4).'] },
    ],
    reglas: ['Se prohíbe toda canalización o equipo sin el IP adecuado al lugar (5.4.1).', 'Para elegir el IP, usa la referencia Grado IP (RIC N°04, anexo 4.1).'],
    ref: 'RIC N°11, 5.3 a 5.6.',
  },
  {
    id: 'piscina', grupo: 'agua', icon: '🏊', titulo: 'Piscinas, spas y tinas', sub: 'Zonas 0, 1 y 2 · RIC N°11 5.7',
    aplica: 'Piscinas de natación, recreativas, terapéuticas y decorativas, bañeras térmicas y de hidromasaje (fijas o móviles), y sus bombas y filtros.',
    herramienta: 'piscina',
    zonas: [
      { nombre: 'Zona 0', color: '#1f5fbf', donde: 'Interior del recipiente, canales en paredes y suelo, inyectores y cascadas.', permite: ['IPX8 (5.7.3.4).', 'Sin cajas de conexión, interruptores, programadores ni enchufes (5.7.4.2 y 5.7.4.4).', 'Ninguna canalización al alcance de los bañistas (5.7.4.7).', 'Iluminación subacuática solo a 24 V ca o 60 V cc como máximo, nunca a 220 V (5.7.7.1).'] },
      { nombre: 'Zona 1', color: '#3d8de0', donde: 'Hasta 2 m del borde y 2,5 m sobre el suelo. Alrededor de trampolines, partidores y toboganes: 1,5 m y 2,5 m sobre la superficie más alta ocupada.', permite: ['IPX5; IPX4 en piscinas interiores que no se limpian con chorro (5.7.3.4).', 'Sin interruptores, programadores ni enchufes (5.7.4.4). Solo cajas de tensión extra baja IPX5, aislantes y que se abren con herramienta (5.7.4.2).', 'Piscinas pequeñas: enchufes a 1,25 m del borde de la zona 0 y 0,3 m del suelo, con 25 V ca o 60 V cc, diferencial de 10 mA o transformador de aislación con pantalla (5.7.4.5).'] },
      { nombre: 'Zona 2', color: '#7fb8ee', donde: 'Franja de 1,5 m después de la zona 1, hasta 2,5 m de altura.', permite: ['IPX2 interior, IPX4 exterior, IPX5 donde llegan chorros de limpieza (5.7.3.4).', 'Enchufes e interruptores con tensión extra baja (fuente fuera de las zonas 0, 1 y 2) o con diferencial de 30 mA ubicado fuera de esas zonas (5.7.4.6).'] },
    ],
    reglas: [
      'Todos los equipos con diferencial de 30 mA como máximo (5.7.6.1).',
      'Canalizaciones sin cubiertas metálicas accesibles en las zonas 0, 1 y 2; las metálicas no accesibles, a la equipotencial (5.7.4.1).',
      'Sin líneas aéreas sobre las zonas 0, 1 y 2 (5.7.4.7).',
      'Equipotencial suplementaria local con todos los elementos conductores de las zonas 0, 1 y 2, incluido el suelo no aislado (5.7.5.2). No se aceptan obstáculos ni alejamiento como protección (5.7.5.1).',
      'Sala de máquinas: sin acceso a personas no autorizadas, con drenaje, y como local húmedo o mojado según corresponda (5.7.3.1 a 5.7.3.3).',
    ],
    ref: 'RIC N°11, 5.7 y figuras 11.5.1 y 11.5.2.',
  },
  {
    id: 'fuente', grupo: 'agua', icon: '⛲', titulo: 'Fuentes de agua', sub: 'Volúmenes 0 y 1 · RIC N°11 5.8',
    aplica: 'Fuentes ornamentales, cascadas y piletas.',
    herramienta: 'fuente',
    zonas: [
      { nombre: 'Volumen 0', color: '#1f5fbf', donde: 'Recipiente, cascadas y el espacio bajo los chorros de agua.', permite: ['IPX8 (5.8.4.1).', 'Cables lo más lejos posible del borde (5.8.5.2).'] },
      { nombre: 'Volumen 1', color: '#3d8de0', donde: 'Hasta 2 m del borde del recipiente y 2,5 m de alto. Las medidas salen de la figura 11.5.3: el texto no las escribe. No hay volumen 2 (5.7.2.1 y 5.8.1).', permite: ['IPX5 (5.8.4.2).'] },
    ],
    reglas: [
      'En los volúmenes 0 y 1: tensión extra baja hasta 12 V ca o 30 V cc con fuente afuera y diferencial de 30 mA, o tensión extra baja con diferencial de 10 mA (5.8.2.1).',
      'Equipos inaccesibles (rejillas que se sacan con herramienta), clase I o III o hechos para fuentes, sin enchufes, luminarias IEC 60598-2-18 y bombas IEC 60335-2-41 (5.8.2.2 y 5.8.6).',
      'Solo los cables de los equipos fijos de esos volúmenes, en canalización con resistencia al impacto código 5 (5.8.5.1 y 5.8.5.3).',
      'Equipotencial suplementaria con surtidores, metales y tuberías metálicas (5.8.3).',
    ],
    ref: 'RIC N°11, 5.8 y figura 11.5.3.',
  },
  {
    id: 'tablero', grupo: 'industria', icon: '🗄️', titulo: 'Tableros y salas eléctricas', sub: 'Espacio de trabajo 0,9 a 1,5 m · RIC N°02 5.4',
    aplica: 'Frente a todo tablero o centro de control con partes que se inspeccionan, ajustan o mantienen con tensión, y salas eléctricas de cualquier instalación.',
    herramienta: 'tablero',
    zonas: [
      { nombre: 'Espacio de trabajo', color: '#f6c445', donde: 'Frente al tablero, del ancho del equipo. Hasta 1000 V: 0,90 m (condición 1), 1,20 m (condición 2) o 1,50 m (condición 3); 1,50 m si hay partes descubiertas al frente (tabla 2.1 y 5.4.3).', permite: ['Libre siempre: no se usa como bodega ni lugar de estadía (5.4.7).', 'Iluminación de 500 lux (5.4.6).', 'Sin tuberías ni medidores de agua o gas (5.4.8).'] },
      { nombre: 'Zona alcanzable', color: '#e07a5f', donde: 'Desde donde se para la persona: 2,50 m hacia arriba, 1,0 m al lado y 1,0 m hacia abajo (5.4.1 y anexo 2.1).', permite: ['Se usa para fijar los espacios de trabajo y las distancias mínimas de seguridad (5.4.1). Las partes energizadas a su alcance se protegen con aislamiento, barreras o envolventes (RIC N°05, 7.3 a 7.5).'] },
    ],
    reglas: [
      'Acceso de 0,80 m de ancho y 2,20 m de alto como mínimo, puertas que abren hacia afuera y se abren desde adentro sin llave (5.4.4).',
      'Detrás del tablero no se exige espacio si todo se opera y conecta por el frente o los costados (excepción de la tabla 2.1).',
      'Mandos del tablero entre 0,45 m y 2,0 m sobre el piso (RIC N°02, 6.1.22).',
      'Sala eléctrica: exclusiva para equipos eléctricos, RF 120, piso antideslizante, alumbrado de emergencia de 2 h y 5 lux en el acceso a tableros, y letrero que prohíbe el acceso a personal no calificado (5.4.9 a 5.4.11).',
      'En la app: para el riesgo de arco y las distancias de aproximación al trabajar con tensión, usa las calculadoras de Seguridad eléctrica (NFPA 70E, referencia técnica no obligatoria en Chile).',
    ],
    ref: 'RIC N°02, 5.4 y tabla 2.1; RIC N°02, 6.1.22.',
  },
  {
    id: 'subestacion', grupo: 'industria', icon: '🏭', titulo: 'Subestaciones (MT)', sub: 'Alcance de la mano, barreras y cierre · RIC N°13',
    aplica: 'Subestaciones a la intemperie, interiores, en bóveda y compactas.',
    herramienta: 'subestacion',
    zonas: [
      { nombre: 'Zona alcanzable de la mano', color: '#e07a5f', donde: '2,5 m hacia arriba, 1,0 m al lado y 1,0 m hacia abajo, más 1 cm por cada kV de tensión nominal (6.4.4).', permite: ['Toda parte energizada en esta zona se protege con cajas, celdas, barreras o barandas (6.4.3 y 6.4.5), a la distancia de la tabla 13.2 (6.4.6).'] },
      { nombre: 'Pasillos de operación', color: '#f6c445', donde: 'Frente y alrededor de los equipos.', permite: ['1,0 m de ancho y 3,0 m de alto con equipos a un lado; 1,2 m de ancho y 2,0 m de alto con equipos a ambos lados (6.4.8).'] },
      { nombre: 'Recinto cercado (a nivel de suelo)', color: '#9ccf6a', donde: 'Cierre a 1,5 m como mínimo de la proyección de los equipos.', permite: ['Cierre de 2,0 m de alto (2,5 m con protección antiescalamiento si colinda con sitio público) (7.2.6).', 'Reja de malla de 50 mm máximo, a 0,05 m del suelo como máximo, puesta a tierra cada 15 m con mínimo 2 conexiones (7.2.5, 7.2.9 y 7.2.10).', 'Gravilla de 0,05 m hasta 1 m fuera del cierre (7.2.15).'] },
    ],
    reglas: ['La baja tensión dentro de la sala sigue el RIC N°02, 5.4 (6.4.9).'],
    ref: 'RIC N°13, 6.4 y 7.2; tabla 13.2.',
  },
  {
    id: 'explosivo', grupo: 'industria', icon: '💥', titulo: 'Ambientes explosivos', sub: 'Zonas 0, 1, 2 y 20, 21, 22 · RIC N°12',
    aplica: 'Lugares con gases, vapores o nieblas inflamables (grupo II) o polvo combustible (grupo III): pinturas, solventes, gas, molinos, silos, aserraderos y similares.',
    zonas: [
      { nombre: 'Zona 0 (gas) · Zona 20 (polvo)', color: '#c0392b', donde: 'Atmósfera explosiva presente en forma permanente, prolongada o frecuente (7.5.2.1 y 7.5.3.1). Ej.: interior de estanques de combustible (12.2.2.4.7 a).', permite: ['Protección muy alta: seguridad intrínseca «ia», encapsulado «ma», envolvente «ta», doble modo (UNE-EN 60079-26) o «sa» (5.1).'] },
      { nombre: 'Zona 1 (gas) · Zona 21 (polvo)', color: '#e67e22', donde: 'Se forma ocasionalmente en funcionamiento normal (7.5.2.2 y 7.5.3.2). Ej.: interior del surtidor (12.2.2.4.3) y, en polvo, junto a lugares de vaciado o llenado (7.5.3.2).', permite: ['Lo de zona 0, más antideflagrante «d», sobrepresión «pb/pv/pD», relleno «q», aceite «o», seguridad aumentada «e», encapsulado «m/mb», «ib», «tb» o «sb» (5.2).'] },
      { nombre: 'Zona 2 (gas) · Zona 22 (polvo)', color: '#f4d03f', donde: 'No se espera en funcionamiento normal y si aparece dura poco (7.5.2.3 y 7.5.3.3).', permite: ['Lo de zona 1, más «nA», «nL», «nC», «ic», «pc», «tc» o «sc» (5.3).'] },
    ],
    reglas: [
      'La extensión de cada zona se calcula con UNE-EN 60079-10-1 (gas) o 60079-10-2 (polvo) y va en un plano de áreas con vistas y cortes, con la lista de sustancias y fuentes de escape (7.4).',
      'Donde se solapan zonas de sustancias distintas, mandan el subgrupo y la clase de temperatura más exigentes (7.5.2.5).',
      'Los equipos van, en lo posible, en áreas no peligrosas (8.3.1).',
      'Todo circuito que alimente equipos en áreas peligrosas lleva detector de falla de arco (AFDD, IEC 62606) (8.3.3).',
      'El proyecto incluye clasificación de áreas, modo de protección por zona e instrucciones de instalación; mantenimiento según UNE-EN 60079-17 (8.4 y 8.5).',
      'Cables fijos de 450/750 V como mínimo, en tubería metálica rígida o flexible, o con protección mecánica propia: aislación mineral con cubierta metálica, o armadura de alambre de acero galvanizado (11.1.2 y 11.2.1).',
      'La capacidad de corriente de los conductores se baja un 15 % respecto de una instalación convencional, y todo cable de 5 m o más va protegido contra sobrecargas y cortocircuitos (11.1.5).',
      'Equipos portátiles o móviles: cable flexible con cubierta de policloropreno, de 450/750 V y 1,5 mm² como mínimo, y de 30 m como máximo (11.2.2).',
      'Al pasar de una zona a otra, o a un lugar no peligroso, la canalización impide el paso de gases, vapores o líquidos inflamables (11.1.6).',
      'Tubería de compresión y de impacto «fuerte» (tabla 12.1). La metálica va conectada a tierra y, si es flexible, con 10 m como máximo entre dos puestas a tierra (11.3.4).',
    ],
    ref: 'RIC N°12, secciones 5, 7, 8 y 11.',
  },
  {
    id: 'isla', grupo: 'industria', icon: '⛽', titulo: 'Islas y estaciones de combustible', sub: 'Esferas de 1 m y 2 m · RIC N°12 sección 12',
    aplica: 'Expendio de combustible a vehículos: surtidores, estanques, tapas de registro, bocas de carga y venteos.',
    herramienta: 'isla',
    zonas: [
      { nombre: 'Zona 0', color: '#c0392b', donde: 'Interior de los estanques y de las tapas de seguridad de registro (bajo el nivel del suelo).', permite: ['En lo posible ningún equipo eléctrico dentro de las tapas de registro (12.2.2.4.7 c).'] },
      { nombre: 'Zona 1', color: '#e67e22', donde: 'Interior de la envolvente del surtidor. Esfera de 1 m de radio sobre tapas de registro, bocas de carga y el extremo del venteo.', permite: ['Equipos aptos para zona 1 (RIC N°12, 5.2).'] },
      { nombre: 'Zona 2', color: '#f4d03f', donde: 'Envolventes exteriores del surtidor y esfera de 2 m alrededor de la zona 1 de tapas, bocas y venteos.', permite: ['Equipos aptos para zona 2 (RIC N°12, 5.3).'] },
    ],
    reglas: [
      'Barreras de vapor tipo 1 (cabezal adosado): continua, prensaestopas EExd, IP66 y sin fuga a 1,5 bar por 60 s. Tipo 2 (cabezal a 15 mm o más): dos barreras IP54 con prensaestopas IP54 o EExe (12.2.2.4.6).',
      'Al aire libre la ventilación es alta y puede reducir la zona; la extensión final sale de UNE-EN 60079-10-1 (12.2.2.3).',
      'Circuitos de equipos en zonas clasificadas con detector de falla de arco (RIC N°12, 8.3.3).',
      'Para elegir la sección, la capacidad de los conductores se baja un 15 %, además de los factores de corrección (12.3.3).',
      'Diferencial de 30 mA como máximo en todos los circuitos de fuerza (12.7.3), y protección contra sobrecargas y cortocircuitos en todo receptor alimentado con más de 5 m de cable (12.3.4).',
      'Tablero general en el edificio de servicio y en un lugar no peligroso, siempre que sea posible (12.5.5).',
      'Alumbrado con circuitos separados por servicio (marquesina, báculos, edificio, tomas), monofásicos y con automático bipolar de 16 A como máximo (12.6.4).',
      'Descarga de camiones cisterna: puesta a tierra con cable extraflexible aislado de 16 mm² o más y pinza; el interruptor se cierra después de conectar la pinza (12.8.2).',
    ],
    ref: 'RIC N°12, sección 12 y anexo 12.1.',
  },
  {
    id: 'agricola', grupo: 'industria', icon: '🐄', titulo: 'Construcciones agrícolas', sub: 'Polvo, humedad y corrosión · RIC N°11 sección 11',
    aplica: 'Galpones, establos, criaderos de aves y peces, bodegas de granos o alimento, y lugares con lavado frecuente o vapores corrosivos.',
    zonas: [
      { nombre: 'Áreas con polvo', color: '#c8a46a', donde: 'Donde se acumula polvo de alimento, basura o mineral.', permite: ['Carcasas, cajas y accesorios que no dejan entrar polvo (11.4.2).', 'Motores totalmente cerrados (11.4.6).'] },
      { nombre: 'Áreas mojadas o corrosivas', color: '#4fa3c7', donde: 'Zonas que se lavan con agua o agentes de limpieza, o con excrementos que emiten vapores corrosivos.', permite: ['Cajas y accesorios para lugares mojados, carcasas para intemperie (11.4.3, con 5.5 y 5.6).', 'Canalizaciones herméticas a polvo y líquidos y resistentes a la corrosión; bandejas solo con conexiones en cajas estancas (11.4.1).'] },
    ],
    reglas: ['Todo circuito o equipo con diferencial de sensibilidad adecuada al equipo o la zona (11.4.5).', 'Sobre 100 kVA se diseña con UNE-HD 60364-7-705 (11.4.7).'],
    ref: 'RIC N°11, 11.4.',
  },
  {
    id: 'grua', grupo: 'industria', icon: '🏗️', titulo: 'Grúas, puentes-grúa y polipastos', sub: 'Desconexión, sobrecarga y tierra · RIC N°11 sección 7',
    aplica: 'Equipos eléctricos y canalizaciones de las grúas (7.1.1): las máquinas con un aguilón sobre un eje vertical giratorio y una o más poleas para levantar pesos y llevarlos de un punto a otro (7.2.1). La sección también da reglas para puentes-grúa, monorrieles y polipastos.',
    calcs: [['motor-grupo', 'Alimentador de un grupo de motores'], ['motor', 'Motor: cable y protecciones']],
    zonas: [
      { nombre: 'Conductores de contacto del carril', color: '#e07a5f', donde: 'A lo largo de carriles, puentes-grúa y monorrieles, entre la fuente de alimentación y la grúa.', permite: [
        'Pueden ir desnudos, de cobre y en una forma rígida: alambre duro, en T, en ángulo o dentro de rieles en T (7.3.8). No alimentan equipos distintos de la grúa o el elevador para el que están diseñados (7.3.9).',
        'Entre ellos y la fuente va una desconexión: interruptor del circuito del motor, termomagnético o caja moldeada (7.4.1). Es accesible y operable desde el piso, se puede enclavar en abierto, abre a la vez todos los conductores activos y el neutro, y queda a la vista de los conductores (7.4.1.1 a 7.4.1.4).'] },
      { nombre: 'La grúa y su puesto de mando', color: '#f6c445', donde: 'El equipo, sus motores y el lugar desde donde se maneja.', permite: [
        'Termomagnético o interruptor del circuito del motor en la alimentación de cada grúa y polipasto monorriel, bloqueable en abierto (7.4.2). En un polipasto monorriel o una grúa propulsada manual se puede omitir solo si se controla desde el piso, la desconexión de la fuente está a la vista y no hay plataforma fija de inspección y mantenimiento (7.4.2.1 a 7.4.2.3).',
        'Si esa desconexión no es fácil de alcanzar desde el puesto de mando, en el puesto va un medio que abra los circuitos de todos los motores (7.4.3).',
        'La corriente nominal de la desconexión que pide el 7.4.2 es al menos el 50 % de la suma de las corrientes de todos los motores de corta duración, y al menos el 75 % de la suma de los que se necesitan para cualquier movimiento (7.4.4).'] },
      { nombre: 'Cables flexibles y botonera colgante', color: '#9ccf6a', donde: 'Los tramos que se mueven con la grúa y el mando suspendido.', permite: [
        'Conductores en canalización, o cable armado con cubierta metálica flexible y conductor de tierra aislado (7.3.1).',
        'Conexión flexible a los motores: conductores flexibles trenzados dentro de tubo metálico flexible (común o hermético a líquidos) o de tubo no metálico flexible hermético a líquidos, cable multiconductor, o una canalización no metálica aprobada (7.3.2).',
        'Botonera suspendida con un soporte que proteja a los conductores de la tracción (7.3.3). El cordón de las partes móviles no sufre tensión mecánica y está protegido; donde pueda dañarse, es de un tipo aprobado para eso (7.3.4).',
        'Cables o cordones flexibles, con carretes o enrolladores si hace falta (7.3.10). Los expuestos al calor o conectados a resistores llevan cubierta exterior o cinta aislante resistente al fuego (7.3.7).'] },
    ],
    reglas: [
      'La protección del alimentador del carril no pasa de la corriente nominal o el ajuste de cualquier protección del circuito de alimentación, más la suma de las corrientes de placa de las demás cargas con los factores de demanda que correspondan (7.5.1).',
      'Dos o más motores pueden compartir el alimentador si la derivación a cada uno tiene al menos un tercio de la capacidad del alimentador y cada motor lleva su protección de sobrecarga (7.5.2).',
      'Sobrecarga de cada motor: relés en cada conductor activo, protegidos de cortocircuito por la protección del alimentador, o sensores térmicos en contacto con los devanados (7.6.1.1). Se puede omitir en polipastos y monorrieles que no sean parte de una grúa viajera elevada, si el motor mayor no supera 7,5 HP y todos se controlan manualmente (7.6.4.1).',
      'Partes metálicas expuestas, también las botoneras colgantes, unidas mecánicamente y puestas a tierra (7.7.1, que remite a la sección 7 del RIC N°06). El trole y el puente no quedan a tierra a través de las ruedas y los rieles: llevan un conductor de unión separado (7.7.3).',
      'Al pasar de una tubería o cable a cableado a la vista, caja o terminal con un agujero con boquilla o pasacables para cada conductor, sin empalmes adentro (7.3.5).',
    ],
    ref: 'RIC N°11, sección 7; RIC N°06, sección 7.',
  },
  {
    id: 'datacenter', grupo: 'industria', icon: '🖥️', titulo: 'Centros de datos', sub: 'Diferencial o RCM, arco y sobretensiones · RIC N°11 sección 9',
    aplica: 'Data center o centro de procesamiento de datos: el espacio donde se concentran los recursos para procesar la información de una organización (9.3.1). El RIC no fija un tamaño mínimo.',
    zonas: [
      { nombre: 'Sala de equipos', color: '#4fa3c7', donde: 'Los racks, los servidores y los circuitos que los alimentan.', permite: [
        'Diferencial tipo A, tipo B o monitor de corriente residual (RCM): uno de ellos es obligatorio (9.5.3.1).',
        'Todos los circuitos con detector de falla de arco IEC 62606 (9.5.3.5).',
        'Si es crucial que no se corte el suministro: un equipo que vigile el aislamiento o, en su defecto, un RCM que detecte fallas en CA y CC (9.5.3.2).',
        'Los equipos de conexión permanente usan los enchufes que indica o sugiere su fabricante; si no existen en el mercado nacional, el similar técnico disponible (9.5.1).',
        'Cable multipolar para una carga puntual: la suma de las secciones de todos sus conductores no baja de 4,5 mm² en monofásico ni de 7,5 mm² en trifásico (9.5.2.1).',
        'Criterio: esos valores equivalen a 3 × 1,5 mm² y 5 × 1,5 mm².',
        'Conductores libres de halógenos, no propagantes de la llama y autoextinguibles (9.5.2.3, que remite al RIC N°04, 5.5).'] },
      { nombre: 'Alimentación y puesta a tierra', color: '#f6c445', donde: 'Tableros, alimentadores y sistema de tierra del centro de datos.', permite: [
        'Protección contra sobretensiones transitorias (IEC 61643-11) y permanentes (UNE-EN 50550) (9.5.3.3).',
        'Puesta a tierra diseñada con ANSI/TIA/EIA-J-STD-607 o UNE-EN 50310 (9.5.3.4). Si la tierra va en un conductor independiente, su sección mínima se calcula con la J-STD-607 (9.5.2.2).',
        'Neutro de alimentadores y circuitos trifásicos con cargas no lineales, como los sistemas informáticos: al menos 50 % mayor que la fase, salvo que haya filtros de armónicos instalados en la carga (RIC N°04, 5.3). Con filtros concentrados se mantiene el 50 %; con filtros distribuidos o en cada carga, al menos igual a la fase. Siempre soporta la corriente armónica de la carga (RIC N°03, 6.4.3).'] },
    ],
    reglas: [
      'El diseño y la instalación cumplen además la norma ANSI/TIA-942 (9.4.1).',
      'En salas de computación, donde la corriente diferencial puede no ser senoidal, el RIC N°05 pide diferencial clase A, y clase B si la carga puede no tener paso por cero (RIC N°05, 7.8.3).',
    ],
    calcs: [['armonicos', 'Armónicos y neutro'], ['dps', 'Protección contra sobretensiones']],
    ref: 'RIC N°11, sección 9; RIC N°03, 6.4.3; RIC N°04, 5.3 y 5.5; RIC N°05, 7.8.3.',
  },
  {
    id: 'mineria', grupo: 'industria', icon: '⛏️', titulo: 'Faenas mineras', sub: 'Cables portátiles, desconexión y tierra · RIC N°11 sección 13',
    aplica: 'Edificaciones o predios destinados a explotar o extraer los minerales del suelo y del subsuelo (13.3.1).',
    zonas: [
      { nombre: 'Interior de mina y vías de escape', color: '#7f8fa6', donde: 'Labores subterráneas, correas transportadoras y rutas de evacuación.', permite: [
        'Todos los cables no propagadores de llama, de baja emisión de humos y libres de halógenos (13.5.8).',
        'Alumbrado de emergencia y señalética de evacuación autoenergizada con 120 minutos de autonomía como mínimo, cuando una falla de la iluminación pueda poner en peligro al personal (13.5.14).',
        'Correas transportadoras: cordón de parada a lo largo de toda sección accesible, con interruptor de reposición manual. En mina subterránea, o con más de 15 m dentro de un edificio, también un detector que pare el motor si la banda se obstruye o se desvía (13.5.15).'] },
      { nombre: 'Equipos portátiles y móviles', color: '#f6c445', donde: 'Equipos alimentados con cable portátil de potencia y tableros portátiles.', permite: [
        'Cables portátiles de hasta 750 V: certificados para minería, tipo SHD-GC o similares, y aislados para 1.000 V como mínimo (13.5.7). Sobre 750 V: conductores apantallados individualmente, tipo SHD, SHD-GC o similares, a prueba de llama y con esa condición en el rótulo (13.5.9).',
        'Equipo portátil de baja tensión sobre 300 V: cable tipo SHD-GC o similar (13.7.1.1), con protección de falla a tierra y monitoreo del conductor de tierra en el lado de la fuente, o con un conductor adicional a la red equipotencial (13.7.1.2).',
        'Equipos móviles: cables SHD, SHD-GC o similares certificados para minería, con conectores de entrada que impidan el paso de agua y polvo a las cajas (13.7.2).',
        'Parada de emergencia en la puerta delantera, que desconecte todo el tablero a la vez (13.7.3).',
        'Acopladores de cables sobre 300 V con sujeción mecánica más resistente a la tracción que el cable, liberadores de esfuerzo y protección contra la humedad (13.5.17). Empalmes permanentes probados por profesionales competentes antes de usarlos (13.5.16).'] },
      { nombre: 'Superficie y subestaciones móviles', color: '#c8a46a', donde: 'Redes aéreas, polvorines y subestaciones montadas sobre una estructura móvil.', permite: [
        'Redes aéreas con las distancias de seguridad del reglamento y del DS 109/2017, aumentadas según la altura máxima que alcanzan los equipos de transporte y extracción (13.5.5).',
        'Polvorines en superficie a 60 m o más de redes aéreas y a 100 m o más de subestaciones (13.5.12). El RIC N°12 rige donde se almacenan explosivos o hay gases o vapores explosivos (13.5.11).',
        'Subestación móvil dentro de una cubierta cerrada, una malla o una barrera de 2 m como mínimo (13.7.4.2). El transformador que alimenta un equipo móvil de más de 300 V tiene al menos el 125 % de la potencia de ese equipo (13.7.4.3). En cada cambio de lugar se mide la puesta a tierra y se prueba la protección de falla a tierra (13.7.4.5).'] },
    ],
    reglas: [
      'Diseño según las IEC 61439-1 a 61439-5 o la NFPA 70, sin combinaciones que hagan peligrosa la instalación (13.4.1).',
      'Áreas clasificadas según ubicación, ambiente, equipos y químicos presentes (13.5.1), planos y diagramas actualizados y siempre disponibles (13.5.2) y trabajos solo de profesionales competentes (13.5.3).',
      'Sobre 380 V, desconexión de apertura visible, u otra que indique que los contactos están abiertos, lo más cerca posible del suministro. Se acepta un automático de caja moldeada sin apertura visible si se asegura que todas las fases quedan abiertas (13.5.13).',
      'Mientras se trabaja en una máquina, su desconexión queda bloqueada con un sello o mecanismo inviolable y etiquetada en abierto (13.5.6).',
      'Puesta a tierra: cualquier esquema del RIC N°06. El IT va con impedancia limitadora y vigilancia del aislamiento que desconecte en 1,5 s como máximo o active una alarma; otro esquema va con un monitor de corriente residual con alarmas (13.6.1). Un sistema no puesto a tierra lleva un indicador de falla a tierra acoplado con la protección del circuito (13.6.4).',
      'Redes de hasta 1.000 V: una luz intermitente, donde permanecen personas, se enciende si el aislamiento baja de 50 Ω por cada volt fase-tierra (13.6.3).',
      'Criterio: con 220 V fase-tierra, esos 50 Ω por volt son 11 kΩ.',
      'Se iluminan las zonas de descarga, tensado y retorno de los transportadores, y toda parte donde puedan trabajar varias personas (13.7.5.1). Los circuitos de alumbrado son de 240 V ca como máximo (13.7.5.3), con tableros dedicados a la iluminación (13.7.5.2).',
      'Instalaciones temporales (mantenimiento, traslado de equipos y hotelería del personal): protecciones y comandos en el punto de suministro (13.5.4).',
      'La operación y la mantención cumplen además la NFPA 70E (RIC N°17, 5.2).',
    ],
    ref: 'RIC N°11, sección 13; RIC N°17, 5.2.',
  },
  {
    id: 'ascensor', grupo: 'edificio', icon: '🛗', titulo: 'Ascensores y escaleras mecánicas', sub: 'Caja, cabina, máquinas y factor de demanda · RIC N°11 sección 8',
    aplica: 'Ascensores, montacargas, minicargas, escaleras y rampas móviles, plataformas elevadoras y escaleras de emergencia (8.1.1).',
    herramienta: 'ascensor',
    zonas: [
      { nombre: 'Caja y pozo', color: '#7f8fa6', donde: 'El recinto por donde se desplazan la cabina y el contrapeso, limitado por el fondo del pozo, las paredes y el cielo (8.2.2).', permite: [
        'Solo canalizaciones y cables relacionados con el ascensor: señales, comunicación, luz, clima y ventilación de la cabina, detección de incendios, bombas de desagüe, y calefacción, luz y ventilación del hueco y de la sala de máquinas (8.13.7).',
        'Conductores en tubo rígido metálico o no metálico, bandeja con tapa metálica o no metálica, o cable con envoltura metálica o no metálica de doble aislación (8.3.11). Pero el RIC N°04 no permite bandejas portaconductores no metálicas en la caja (RIC N°04, 7.10.4.1), ni escalerillas en escotillas y pozos (RIC N°04, 7.11.10.1).',
        'Criterio: los dos pliegos no dicen lo mismo sobre la bandeja no metálica. Usa la metálica con tapa, que cumple ambos.',
        'Los alimentadores de potencia van fuera del hueco. Se aceptan adentro con autorización especial en un hueco existente y sin empalmes, o si los motores están dentro del hueco, sobre la cabina (8.13.8).',
        'Circuito independiente para el alumbrado y el enchufe del pozo (8.12.1), interruptor accesible desde la puerta de entrada al pozo (8.12.2) y al menos un enchufe doble de 220 V y 16 A (8.12.3).',
        'Enclavamiento de las puertas de piso con conductores retardantes a la llama, para 200 °C como mínimo, tipo SF, AS+ o equivalente (8.4.1).'] },
      { nombre: 'Cabina', color: '#9ccf6a', donde: 'La cabina, los equipos que lleva encima y el cable viajero.', permite: [
        'Un circuito independiente alimenta la luz, los enchufes, la fuente auxiliar de alumbrado y la ventilación de cada cabina (8.10.1), y otro dedicado el aire acondicionado y la calefacción (8.10.2). Los dos tienen su termomagnético en el espacio de máquinas.',
        'Cable viajero certificado para ese uso (8.4.2): 1,5 mm² o 14 AWG como mínimo en iluminación (8.5.1.1), 16 AWG en control (8.5.1.2) y 24 AWG en los demás, o menos si el cable está aprobado para eso (8.5.1.3).',
        'Canalizaciones metálicas y cables unidos equipotencialmente a las partes metálicas de la cabina, que va a tierra (8.18.1).'] },
      { nombre: 'Espacio de máquinas y de control', color: '#f6c445', donde: 'Sala o recinto construido para motores, controladores y desconexiones, resguardado de personas no autorizadas (8.17.1).', permite: [
        'Circuito independiente para la luz y el enchufe, con diferencial (8.11.1), interruptor de luz a la entrada (8.11.2) y al menos un enchufe doble de 220 V y 16 A (8.11.3).',
        'Un único dispositivo desconecta todos los conductores activos de cada unidad, sin polos que se operen por separado (8.15.1). Es un seccionador fusible con motor incluido, operable desde el exterior y accesible al personal calificado (8.15.2).',
        'La desconexión no se abre ni se cierra desde otro lugar y la potencia se repone solo a mano. Donde hay rociadores, se permite que abra sola antes de que salga el agua (8.15.3).',
        'Ascensores: desconexión a la vista del controlador del motor (8.15.4). Escaleras mecánicas y pasillos móviles: al lado del controlador (8.15.8). Elevadores para sillas de ruedas: a la vista del controlador (8.15.9).'] },
    ],
    reglas: [
      'Tensión de suministro de 400 V entre conductores como máximo (8.3.1). Los equipos con una tensión interna mayor llevan un cartel visible «PELIGRO - ALTA TENSIÓN» (8.3.3).',
      'Los enchufes de 220 V y 16 A de pozos, sobre cabinas, escaleras mecánicas, pasillos móviles y salas o espacios de máquinas llevan protección contra cortocircuito y sobrecarga y diferencial de 30 mA tipo A (8.18.4 y 8.18.5).',
      'Protección contra sobretensiones transitorias (IEC 61643-11) y permanentes (UNE-EN 50550) (8.3.12 y 9.5.3.3).',
      'Conductores y canalizaciones no metálicas retardantes de llama, no propagadores de incendio, de baja emisión de humos, libres de halógenos y de baja toxicidad (8.7.1, que remite al RIC N°04, 5.5).',
      'Alimentador de varios motores o controladores: la suma de sus corrientes de placa más las otras cargas (8.5.2.4), que se puede reducir con el factor de demanda de la tabla 11.1 según la cantidad de ascensores (8.6.1).',
      'Los motores de ascensores y montacargas son de ciclo intermitente, y los de escaleras mecánicas y pasillos móviles, de servicio continuo. Llevan protección contra sobrecarga (8.16.2, que remite al RIC N°07, 5.6.1).',
      'Cuando varios motores comparten un alimentador, las protecciones quedan coordinadas selectivamente (8.16.3).',
      'Al desconectar se instala un bloqueo con llave o candado y una etiqueta con el nombre y el teléfono del operador; el pliego fija el texto «PELIGRO NO SE DESCONECTE ESTE INTERRUPTOR» (8.15.6).',
      'La luz y ventilación de cada cabina (8.15.14) y su clima (8.15.17) tienen cada uno su propia desconexión, bloqueable en abierto (8.15.15).',
      'Tramos verticales de canalización con soportes cada 4,5 m como máximo (8.13.1). Bandejas y molduras plásticas con 40 % de ocupación como máximo (8.13.2).',
      'Se pueden conectar a un sistema de respaldo o de emergencia (8.19.1), y la desconexión corta las dos fuentes (8.19.4). Los ascensores de servicio de rescate de incendios se alimentan del sistema de emergencia (RIC N°08, 6.3 d)).',
    ],
    ref: 'RIC N°11, sección 8; RIC N°04, 5.5, 7.10.4.1 y 7.11.10.1; RIC N°08, 6.3.',
  },
  {
    id: 'teatro', grupo: 'edificio', icon: '🎭', titulo: 'Teatros, cines y estudios de TV', sub: 'Escenario, camerinos y público · RIC N°11 sección 18',
    aplica: 'Teatros, áreas de audiencia de estudios cinematográficos (cines), estudios de televisión y lugares similares (18.1.1). Los cines y teatros son lugares de reunión de personas (DS N°8, artículo 3° h)).',
    calcs: [['iluminacion-emergencia', 'Alumbrado de emergencia'], ['iluminacion', 'Iluminación']],
    zonas: [
      { nombre: 'Escenario', color: '#e07a5f', donde: 'Luces, efectos y tableros del escenario, fijos o portátiles.', permite: [
        'Tableros portátiles, luces de escenario, efectos especiales y todo cableado no fijo con cordones flexibles certificados para ese uso; el cableado cumple además lo de los locales de reunión de personas (18.4.2).',
        'Cada tablero portátil con una parada de emergencia en la puerta exterior que lo desconecte completo (18.4.5).',
        'La protección de sobrecorriente de los subalimentadores de luces y enchufes del escenario va en el tablero de iluminación del escenario (18.4.6).',
        'Luces de escenario, colgantes, de proscenio y portátiles con conductores aislados para la temperatura a la que van a funcionar (18.4.8).',
        'El equipo portátil se puede usar en exteriores de manera temporal, separado del público y supervisado por personal calificado mientras está energizado (18.4.4).'] },
      { nombre: 'Camerinos', color: '#f6c445', donde: 'Espejos, mesas de tocador y enchufes de los artistas.', permite: [
        'Sin portalámparas colgantes. Las luces y los enchufes junto a los espejos y la mesa del tocador se controlan con interruptores instalados en la misma mesa (18.4.9).'] },
      { nombre: 'Sala y vías de evacuación', color: '#9ccf6a', donde: 'Butacas, pasillos, escaleras y salidas.', permite: [
        'Sistema de emergencia que suministre iluminación, fuerza o ambos (RIC N°08, 6.1).',
        'Iluminación de seguridad junto a los equipos contra incendio, sobre las salidas de emergencia y afuera cerca de ellas, en escaleras y cambios de nivel, en cambios de dirección e intersecciones de la vía de escape, y donde están el empalme, el tablero general y el de transferencia (RIC N°08, 10.7).',
        'Las unidades autoenergizadas de cines y teatros duran 120 minutos a plena carga como mínimo (RIC N°08, 8.10.2).'] },
    ],
    reglas: [
      'Toda la instalación con protectores diferenciales y con un detector de falla de arco IEC 62606 (18.4.11).',
      'Diseño según esta sección y las normas IEC 60364-7-711 e IEC 60364-7-718, o NFPA 70 (18.4.1).',
      'Conductores en bandeja o en trinchera con tapa: 40 % de ocupación como máximo (18.4.3).',
      'A tierra las canalizaciones metálicas y las estructuras y cubiertas metálicas de todos los equipos, también las luces colgantes y las portátiles (18.4.10).',
      'Conductores, canalizaciones y cajas no metálicas retardantes de llama, no propagadores de incendio, de baja emisión de humos, libres de halógenos y de baja toxicidad (RIC N°04, 5.5 y 5.12.1). Sin conductores aislados sobre aisladores (RIC N°04, 7.3.4).',
      'Tableros en recintos, nichos o cajas con llave, con acceso al interior solo para personal calificado (RIC N°02, 5.2.1).',
      'Locales de espectáculos para más de 1.000 espectadores: cada tablero de distribución con un general omnipolar y diferencial general de 300 mA, sin quitar el de cada circuito, o con detector de arco en todos sus circuitos (RIC N°02, 6.6.4).',
      'Criterio: el 18.4.11 ya pide detector de arco en toda la instalación, así que un teatro que lo cumple cubre también esa opción del RIC N°02, 6.6.4.2.',
      'Tableros móviles: IP56 e IK07 como mínimo (RIC N°02, 6.7.3), pulsador exterior de emergencia con enclavamiento en la tapa (6.7.1) y cordón H07RN-F o equivalente de 3 o 5 conductores (6.7.2).',
      'La memoria explicativa es obligatoria cualquiera sea la potencia (RIC N°18, 6.2.1.3).',
    ],
    ref: 'RIC N°11, sección 18; RIC N°02, 5.2.1, 6.6.4 y 6.7; RIC N°04, 5.5, 5.12.1 y 7.3.4; RIC N°08, 6.1, 8.10.2 y 10.7; RIC N°18, 6.2.1.3; DS N°8, artículo 3°.',
  },
  {
    id: 'deportivo', grupo: 'edificio', icon: '🏟️', titulo: 'Recintos deportivos', sub: 'Iluminación de seguridad y espectáculos · RIC N°11 sección 21',
    aplica: 'Construcciones para aprender, practicar o competir en uno o más deportes, con o sin público, incluidos sus espacios complementarios y servicios auxiliares (21.3.1).',
    zonas: [
      { nombre: 'Canchas, gimnasios y graderías', color: '#9ccf6a', donde: 'Las áreas donde se realizan las actividades deportivas, con o sin público.', permite: [
        'Todo recinto deportivo se considera lugar de reunión de personas (21.4.2): conductores, canalizaciones y cajas no metálicas retardantes de llama, no propagadores de incendio, de baja emisión de humos, libres de halógenos y de baja toxicidad (RIC N°04, 5.5 y 5.12.1).',
        'Iluminación de seguridad (21.4.3, que remite a la sección 10 del RIC N°08): junto a los equipos contra incendio, sobre las salidas de emergencia y afuera cerca de ellas, en escaleras y cambios de nivel, en cambios de dirección e intersecciones de la vía de escape, y donde están el empalme, el tablero general y el de transferencia (RIC N°08, 10.7).',
        'Sistema de emergencia que suministre iluminación, fuerza o ambos (RIC N°08, 6.1).'] },
      { nombre: 'Camarines, duchas y piscina', color: '#4fa3c7', donde: 'Los espacios complementarios con agua.', permite: [
        'Las duchas siguen los volúmenes de la ficha Baños y duchas (6.4.1), con IPX5 donde se limpian con chorro de agua (nota 1 de la tabla del punto 6.4.3).',
        'Las piscinas siguen las zonas de la ficha Piscinas, spas y tinas (5.7).'] },
      { nombre: 'Uso para espectáculos', color: '#e07a5f', donde: 'Conciertos, teatro, cine, reuniones de culto y otros.', permite: [
        'Grupos electrógenos que aseguren el funcionamiento completo de la iluminación, además de la iluminación de seguridad (21.4.4).',
        'Si es un local de espectáculos para más de 1.000 espectadores, cada tablero de distribución lleva un general omnipolar y diferencial general de 300 mA, sin quitar el de cada circuito, o detector de arco en todos sus circuitos (RIC N°02, 6.6.4).'] },
    ],
    reglas: [
      'Cumple todos los pliegos técnicos del reglamento (21.4.1) y las normas IEC 60364-5-56, IEC 60364-7-711 e IEC 60364-7-718, según corresponda, o NFPA 70 (21.4.5).',
      'Tableros en recintos, nichos o cajas con llave, con acceso al interior solo para personal calificado (RIC N°02, 5.2.1).',
      'La memoria explicativa es obligatoria cualquiera sea la potencia (RIC N°18, 6.2.1.3).',
    ],
    calcs: [['iluminacion-emergencia', 'Alumbrado de emergencia'], ['grupo-electrogeno', 'Grupo electrógeno'], ['iluminacion', 'Iluminación']],
    ref: 'RIC N°11, sección 21; RIC N°02, 5.2.1 y 6.6.4; RIC N°04, 5.5 y 5.12.1; RIC N°08, 6.1 y 10.7; RIC N°18, 6.2.1.3.',
  },
  {
    id: 'letrero', grupo: 'edificio', icon: '🪧', titulo: 'Letreros y paletas publicitarias', sub: 'Corte omnipolar, 30 mA y tierra · RIC N°11 sección 20',
    aplica: 'Alumbrado de paletas y letreros publicitarios digitales (20.1.1), con LED, tubos de neón, lámparas fluorescentes o de descarga (20.2.1).',
    zonas: [
      { nombre: 'El letrero', color: '#c39bd3', donde: 'El anuncio, su carcasa, sus lámparas y sus fuentes.', permite: [
        'Marca indeleble con el fabricante o la marca, la tensión y la potencia (20.3.1). Con lámparas incandescentes, también la potencia máxima por lámpara (20.3.2).',
        'Datos del propietario impresos en forma visible, permanente e indeleble: teléfono, correo electrónico y responsable (20.3.6).',
        'Consumo monofásico de 20 A como máximo con equipos incandescentes, fluorescentes o de descarga de alta intensidad (20.3.3), y de 30 A si es solo de tubos de neón (20.3.4).',
        'Transformadores y fuentes electrónicas lo más cerca posible de las lámparas o los tubos (20.3.5).',
        'Las carcasas de los anuncios y de los transformadores pueden servir de cajas de paso o de empalme para anuncios adyacentes (20.4.2).'] },
      { nombre: 'Desconexión y poste', color: '#f6c445', donde: 'El interruptor que lo controla y su soporte.', permite: [
        'Cada sistema con un dispositivo de maniobra o termomagnético externo que desconecte todos los conductores activos (corte omnipolar) (20.5.1).',
        'Dentro de la vista del letrero que controla; si queda fuera de la vista, tiene que poder enclavarse en abierto (20.5.2).',
        'La maniobra de transformadores y fuentes soporta cargas inductivas, o tiene al menos dos veces la corriente del transformador (20.5.3).',
        'Un poste metálico puede sostener el letrero y va conectado a la tierra de protección (20.4.3).'] },
    ],
    reglas: [
      'Todo anuncio luminoso se conecta a través de diferencial (20.3.7), de 30 mA como máximo en el alumbrado de paletas publicitarias (20.5.4).',
      'Anuncios y equipos metálicos a la tierra de protección (20.6.1). Las partes metálicas del edificio no se usan como retorno ni como conductor de puesta a tierra (20.6.2).',
      'En un lugar público rige además la sección 19: equipos y cajas IP54 e IK44 como mínimo (19.3.3). Ver la ficha Lugares públicos.',
    ],
    ref: 'RIC N°11, sección 20 y 19.3.3.',
  },
  {
    id: 'medico', grupo: 'especial', icon: '🏥', titulo: 'Recintos asistenciales', sub: 'Grupos 0, 1 y 2 y área del paciente · RIC N°11 sección 3',
    aplica: 'Hospitales, clínicas, consultas médicas y dentales, enfermerías y centros de atención primaria.',
    zonas: [
      { nombre: 'Grupo 0', color: '#9ccf6a', donde: 'Servicios cuya interrupción no afecta al paciente: oficinas, casinos, iluminación exterior, ascensores, refrigeradores de banco de sangre (3.4.4.1).', permite: ['Circuitos finales con diferencial tipo A de hasta 30 mA (3.8.1.1), de alta inmunización contra disparos intempestivos donde se conectan a la vez cargas de distinto tipo; en su lugar se acepta un monitor de corriente residual con prealarma y alarma (3.8.1.2).'] },
      { nombre: 'Grupo 1', color: '#f6c445', donde: 'No toleran cortes de más de 15 s y hay tratamientos invasivos sin riesgo vital: servicio de urgencia, cámaras de cultivo de laboratorio, luces de emergencia, llamado de enfermería (3.4.4.2).', permite: ['Diferencial tipo A de hasta 30 mA en los circuitos finales, como en el grupo 0 (3.8.1.1 y 3.8.1.2).', 'Equipotencial suplementaria en el área del paciente (3.8.4.1).'] },
      { nombre: 'Grupo 2 · Área del paciente', color: '#e07a5f', donde: 'Tratamiento invasivo con riesgo vital: salas de operaciones, tratamiento intensivo, unidades coronarias y renales, salas de parto (3.4.4.3 y 3.6.4.1). Área del paciente: el volumen donde el paciente puede tocar el sistema o a quien lo toca (3.3.6 y anexo 11.3.1).', permite: ['Sistema IT médico con vigilante de aislamiento (alarma bajo 50 kΩ, luz verde y amarilla y alarma acústica) para equipos electromédicos y de soporte vital (3.8.3).', 'Equipotencial con 0,2 Ω como máximo y conductor de 4 mm² o más (3.8.4.2).', 'Transformador de aislación de 0,5 a 10 kVA, con 250 V ca como máximo en el secundario y a 25 m como máximo de los equipos, y uno por cada sala de operaciones y sus recintos anexos (3.9.1.1, 3.9.1.4, 3.9.1.6 y 3.9.1.7).', 'Canalización exclusiva, no flexible e IK08 como mínimo; los circuitos aislados de tierra nunca comparten canalización con los comunes (3.9.4.1 a 3.9.4.3).'] },
    ],
    reglas: [
      'Contra contacto directo solo se permite obstrucción con pantallas y etiquetas de peligro (3.7.1).',
      'Con esquema TT, diferencial tipo A en todos los circuitos de los grupos 0 y 1 (3.8.2.1).',
      'Enchufes para el paciente: 4 como mínimo en áreas generales y 6 en áreas críticas (3.9.5.1); en pediatría, de alvéolos protegidos o con tapa (3.9.5.3). Sin extensiones en cirugía ni en cuidados críticos (3.9.5.5).',
      'Aparatos eléctricos a 20 cm o más de cualquier conector de gases médicos, medidos de centro a centro (3.9.2.1).',
      'Circuitos exclusivos de enchufes y circuitos exclusivos de iluminación (3.5.3). Las luces no se encienden ni se apagan desde los automáticos (3.9.5.6).',
      'Iluminación de emergencia y señalética autónoma siempre (3.6.5).',
      'Preparación, yeso y parto: todos los circuitos con protección diferencial adecuada a la carga y conexiones equipotenciales (3.6.3).',
      'Fuera del sistema IT van las mesas de operaciones, los rayos X, los equipos de 5 kVA o más y los no críticos (anexo 11.3.1). Los rayos X y los equipos de más de 5 kVA se conectan sin transformador de aislación si cumplen una de las condiciones del 3.9.6.1.',
      'Criterio: el texto pone las salas de parto y las unidades renales en el grupo 2 (3.4.4.3), pero la tabla guía del anexo 11.3.2 pone la sala de partos y la de hemodiálisis en el grupo 1. La app usa el grupo 2, el más exigente: confírmalo con el centro asistencial.',
    ],
    calcs: [['it-medico', 'Dimensionar el sistema IT médico: transformadores, vigilante y equipotencial']],
    ref: 'RIC N°11, 3.3, 3.4.4, 3.5.3, 3.6 a 3.9 y anexos 11.3.1 y 11.3.2.',
  },
  {
    id: 'feria', grupo: 'especial', icon: '🎪', herramienta: 'diferencial', titulo: 'Ferias, eventos y recintos móviles', sub: 'Carros de comida, carpas y juegos · RIC N°11 secciones 16 y 17',
    aplica: 'Carnavales, circos, ferias, eventos masivos y parques de entretenciones, con máquinas y estructuras que se montan de forma temporal o repetida (17.1.1). Los pliegos RIC no tienen una sección para carros de comida (food truck) ni recintos móviles: lo marcado como analogía son reglas de otras secciones que la app aplica por similitud.',
    zonas: [
      { nombre: 'Juegos y atracciones', color: '#e07a5f', donde: '4 m en cualquier dirección de los cables aéreos de 600 V o menos (salvo los que los alimentan) (17.3.4).', permite: ['Alimentación subterránea a 20 cm de profundidad como mínimo (17.3.4).'] },
      { nombre: 'Cables por el suelo', color: '#f6c445', donde: 'Pasillos, zonas de público y de vehículos.', permite: ['Prohibido tender cables directo sobre el suelo: van en pasacables o canalización apropiada (17.4.5.9).', 'Cables enterrados protegidos y señalizados a intervalos (17.4.5.7).'] },
      { nombre: 'Intemperie', color: '#4fa3c7', donde: 'Equipos, enchufes y cables expuestos a lluvia o sol.', permite: ['Aparatos móviles o portátiles a la intemperie: diferencial tipo A o tipo B de 10 mA como máximo, o tensión extra baja (RIC N°11, 5.6.1, 5.6.2 y 17.4.2.5). Con 10 mA se cumple también el «no superior a 30 mA» del 17.4.2.5.', 'Tableros a prueba de lluvia (17.4.1.5). Cordones flexibles para uso extrapesado y, en exteriores, aprobados para lugares mojados y resistentes a la luz solar (17.3.6).', 'Analogía: en faenas provisionales todo equipo a la intemperie es IP45 como mínimo (16.3.5); en ferias el RIC pide IP45 a las cajas de uniones (17.4.5.8), estén o no a la intemperie.'] },
    ],
    reglas: [
      'Todo circuito con diferencial de cabecera de 30 mA como máximo (17.3.1). Iluminación, enchufes de hasta 32 A y equipos portátiles de 32 A o menos llevan además diferencial tipo A o tipo B de 30 mA como máximo, según la componente continua del circuito (17.4.2.5); los de aparatos móviles o portátiles a la intemperie, de 10 mA (5.6.1).',
      'Puesta a tierra de protección de resistencia medida no superior a 20 Ω (17.4.2.3), según los RIC N°05 y N°06 (17.3.15). Con suministro TN, solo TN-S (17.4.2.6.1).',
      'Los dispositivos de desconexión cortan todas las fases y el neutro, y cada stand, cabina o juego tiene su propia desconexión, protección de sobrecorriente y diferencial (17.4.1.7). Las termomagnéticas cortan a la vez sus polos activos y la tierra de servicio (17.4.2.4).',
      'Tableros en cajas metálicas a prueba de lluvia, accesibles solo a personal calificado y con parada de emergencia en la tapa (17.4.1.3 a 17.4.1.5). Conexiones con enchufes tipo toma industrial (17.3.16).',
      'Prohibidos los conductores desnudos y los monopolares bajo 10 mm²; se permiten cordones (17.3.2). Cables temporales multipolares, salvo circuitos sobre 125 A (17.4.5.6).',
      'Toda unión o derivación en cables o cordones, solo dentro de cajas IP45 o más, estén o no a la intemperie (17.4.5.8).',
      'Cables aéreos a la altura del RIC N°04, 7.3.5 (4 m sobre el suelo, más en paso de camiones) (17.3.3).',
      'Luminarias y guirnaldas sujetas a la estructura, no colgando del cable (17.4.6.1).',
      'Analogía: en carros de comida, canalizaciones a 0,6 m de las tuberías de gas y nunca en un espacio cerrado común con ellas (RIC N°04, 5.47), a 0,15 m de ductos calientes (RIC N°04, 5.46), y el lavaplatos como volumen 2 (ficha Cocina).',
      'Lo que queda a la intemperie es local mojado (RIC N°11, 5.1 y 5.6.2): diferencial de 30 mA en todo circuito y de 10 mA, o tensión extra baja, en los que alimentan aparatos móviles o portátiles (5.6.1); canalizaciones estancas, uniones y artefactos IPX4 como mínimo (5.6.3 y 5.6.5).',
      'Tuberías a la vista: el RIC no pide «EMT» ni «galvanizada» por nombre, sino un código mínimo impreso en la tubería (RIC N°04, 7.16.1.9 y 7.16.4.1). Metálica rígida sobrepuesta: 432211542010; en el exterior en ambientes húmedos o mojados con agentes químicos activos, o en zonas costeras, 432211544010 (RIC N°04, anexo 4.12). El 9.º dígito es la corrosión: 2 es protección media (el pliego da como ejemplo la placa electrozincada) y 4 es alta (galvanizado en caliente o acero inoxidable) (anexo 4.11).',
      'Tubería metálica: todos los conductores del circuito, neutro incluido, en el mismo tubo (RIC N°04, 7.16.2.1); conectada a tierra con continuidad asegurada y sin usarla como conductor de protección ni de neutro (7.16.2.4 y 7.16.2.5); con salida para el agua de condensación (7.16.2.3) y soportes a 1,5 m como máximo (7.16.4.4).',
      'Criterio: en carros de comida, tubería galvanizada en caliente afuera del carro y bajo el chasis; adentro sirve EMT si su código impreso cumple y se arma con uniones de compresión estancas, porque las de tornillo no llegan a la protección contra salpicaduras que pide el 8.º dígito (4). En la costa, galvanizada también adentro. Por dentro del tubo va cable multiconductor (17.3.2). El RIC no trata la vibración en tuberías: la conexión final a cada equipo, con tubería metálica flexible estanca conectada a tierra (RIC N°04, 7.16.2.4 y 7.16.2.6).',
    ],
    ref: 'RIC N°11, 16.3.5 y sección 17 (17.3 y 17.4); RIC N°04, 5.46, 5.47, 7.3.5, 7.16 y anexos 4.11 y 4.12.',
  },
  {
    id: 'provisional', grupo: 'especial', icon: '🚧', titulo: 'Faenas provisionales', sub: 'Obras de construcción · RIC N°11 sección 16',
    aplica: 'Instalaciones de obras de construcción, remodelación o demolición y montajes (16.1), por un período no superior a 18 meses (16.2.1); el empalme provisional se puede renovar una vez por el mismo plazo (16.3.2).',
    zonas: [
      { nombre: 'Intemperie', color: '#4fa3c7', donde: 'Todo equipo, aparato o artefacto expuesto.', permite: ['IP45 como mínimo (16.3.5).'] },
    ],
    reglas: ['Proyecto técnicamente concebido (16.3.3) e iluminación de emergencia para evacuar según la obra (16.3.4).', 'Todos los circuitos con diferencial; los de enchufes y equipos portátiles de 32 A o menos, de 30 mA (16.4.3.4 y 16.4.3.5); enchufes sobre 32 A, hasta 300 mA (16.4.3.6).', 'En la alimentación de cada sector, seccionamiento y corte omnipolar en carga (16.4.3.7), con el seccionador bloqueable en abierto (16.4.3.8).', 'Tableros móviles con parada de emergencia en la tapa que corte todo el tablero y sus enchufes (16.4.2.4).', 'En esquema TT, tensión límite convencional de 24 V ca o 60 V cc (16.4.3.3).'],
    ref: 'RIC N°11, 16.2, 16.3, 16.4.2 y 16.4.3.',
  },
  {
    id: 'muelle', grupo: 'especial', icon: '⚓', titulo: 'Muelles y marinas', sub: 'Conexiones sobre la plataforma · RIC N°11 sección 15',
    aplica: 'Muelles, desembarcaderos, diques, marinas, clubes de yates y astilleros.',
    zonas: [
      { nombre: 'Plataforma de atraque', color: '#4fa3c7', donde: 'Desde la plataforma hasta 300 mm sobre ella (y hasta 600 mm sobre la marea más alta en muelles fijos).', permite: ['Sin conexiones eléctricas bajo esa altura (15.3.1).', 'Canalizaciones para lugares mojados (15.3.4).'] },
    ],
    reglas: ['Enchufes para embarcaciones con diferencial de 30 mA (hasta 100 mA en alimentadores no sumergidos con fugas sobre 22 mA) (15.3.5 y 15.3.6).', 'Carcasas que no estorben las líneas de amarre (15.3.3).'],
    ref: 'RIC N°11, 15.3.',
  },
  {
    id: 'flotante', grupo: 'especial', icon: '🛶', titulo: 'Construcciones flotantes', sub: 'Casas y recintos sobre el agua · RIC N°11 sección 14',
    aplica: 'Edificaciones que flotan sobre el agua, sujetas a una construcción en tierra firme y con conexión eléctrica permanente (14.1.1 y 14.2.1). También los lugares de dique privados y no comerciales de una vivienda unifamiliar (15.1.1).',
    zonas: [
      { nombre: 'En tierra firme', color: '#c8a46a', donde: 'Junto al punto donde se sujeta la construcción.', permite: [
        'El medidor va en tierra firme, adyacente al punto de sujeción, nunca dentro ni sobre la construcción (14.3.1).',
        'El empalme lleva un diferencial de cabecera de 30 mA como máximo (14.3.2.1).',
        'El terminal de tierra del equipo de medida se une, con un conductor aislado, a un electrodo en tierra firme (14.3.3.1, que remite a la sección 7 del RIC N°06).'] },
      { nombre: 'Paso entre la orilla y la construcción', color: '#f6c445', donde: 'Desde el tablero general, que está en tierra, hasta la construcción.', permite: [
        'Canalización flexible, instalada de modo que ni el movimiento ni los cambios de nivel del agua creen una condición insegura (14.3.2.2).',
        'Tubo metálico o no metálico flexible, hermético a líquidos y con accesorios aprobados, o cable portátil para trabajo extrapesado aprobado para esas condiciones. Todo resiste la entrada de líquidos, la luz solar y, si corresponde, el ambiente salino (14.3.2.3).',
        'Donde no se necesite flexibilidad sirven otras canalizaciones adecuadas al lugar, con el IP correspondiente (14.3.2.4).'] },
      { nombre: 'La construcción flotante', color: '#4fa3c7', donde: 'El tablero de distribución y los circuitos sobre el agua.', permite: [
        'Cada circuito con su propio diferencial, independiente del de cabecera (14.3.2.5).',
        'El tablero tiene una barra de tierra de protección, unida al terminal de tierra de la caja de empalme con un conductor tendido junto a los de alimentación (14.3.3.2).',
        'Partes metálicas en contacto con el agua, tuberías de metal y demás partes metálicas que se puedan energizar, unidas equipotencialmente a la tierra del tablero (14.3.3.3).'] },
    ],
    reglas: [
      'Criterio: con 30 mA en la cabecera, una falla a tierra en un circuito puede cortar toda la construcción, porque los diferenciales selectivos (tipo S) se fabrican para sensibilidades mayores que 30 mA. Deja a mano la reposición del de cabecera.',
    ],
    ref: 'RIC N°11, sección 14 y 15.1.1; RIC N°06, sección 7.',
  },
  {
    id: 'cerco', grupo: 'especial', icon: '⚡', titulo: 'Cercos eléctricos', sub: 'Alturas, letreros y distancia a líneas · RIC N°11 sección 12',
    aplica: 'Barreras con conductores aislados de tierra que reciben pulsos de un energizador (12.3.1). El cerco eléctrico de seguridad comprende además una barrera física aislada eléctricamente del cerco (12.3.2).',
    herramienta: 'cerco',
    zonas: [
      { nombre: 'Cerco de seguridad', color: '#f0a33a', donde: 'Los alambres electrificados y la reja, muralla o barrera física que evita el contacto accidental.', permite: [
        'Sobre rejas, murallas u otras protecciones, altura igual o superior a 2,0 m. Si es menor, una barrera física de 1,8 m de alto como mínimo, a menos de 0,2 m o a más de 1,0 m de distancia (12.5.4).',
        'Todos los alambres lisos y galvanizados: no se permite electrificar alambre de púas ni concertina (12.4.3).',
        'Sin formas que puedan atrapar personas (12.5.2), y con entradas que se abren sin recibir un choque eléctrico (12.5.3).',
        'Partes conductivas expuestas de la barrera física puestas a tierra (12.5.6).',
        'Dos cercos con energizadores distintos: 2,5 m entre sus alambres como mínimo. Si hay que cerrar ese espacio, con material no conductivo o con una barrera metálica aislada (12.4.2).'] },
      { nombre: 'Letreros', color: '#f4d03f', donde: 'En lugares visualmente destacados, legibles desde el área segura y desde el área de acceso público (12.5.8).', permite: [
        'En cada puerta o portón, en cada punto de acceso, a intervalos de 10 m como máximo y junto a cada cartel que indique peligros a los servicios de emergencia (12.5.9).',
        'De 100 mm por 200 mm como mínimo, inscrito por ambos lados en forma indeleble, con letras de 25 mm o más y el texto «PRECAUCIÓN CERCO ELÉCTRICO DE SEGURIDAD» (12.5.10).'] },
      { nombre: 'Cerca de líneas aéreas', color: '#e07a5f', donde: 'A cada lado de los conductores exteriores de la línea: 2 m si es de hasta 1.000 V y 15 m si es de más tensión (12.4.9.1 y 12.4.9.2).', permite: [
        'En esa franja, los alambres y cables conectores de un cerco de seguridad quedan a 3 m del suelo como máximo (12.4.9).',
        'Distancia mínima a la línea: 3 m bajo 1.000 V, 4 m entre 1.000 V y 33.000 V, y 8 m sobre 33.000 V (tabla 11.2).',
        'No cruzan por arriba de líneas eléctricas ni de comunicación (12.4.6). El cruce se evita; si no se puede, va por debajo y lo más cerca posible del ángulo recto (12.4.7).',
        'Bajo conductores desnudos, el elemento metálico más alto va a tierra en 5 m como mínimo a cada lado del cruce (12.5.7).'] },
    ],
    reglas: [
      'Energizador con certificado de un organismo de certificación aprobado por la SEC, conforme a la IEC 60335-2-76 y sus anexos BB y CC (12.4.1).',
      'Cables conectores subterráneos en ductos aislantes, o cable de alta tensión aislado, a salvo de las ruedas de los vehículos (12.4.4). Nunca en el mismo ducto que la alimentación, las comunicaciones o los datos (12.4.5).',
      'Electrodo de tierra del cerco a 2 m como mínimo de los demás sistemas de tierra, salvo si está asociado a una malla, y según el fabricante del energizador (12.5.5).',
      'Lo que el pliego no indica se consulta en la IEC 60335-2-76, anexos BB y CC (12.5.11).',
    ],
    ref: 'RIC N°11, sección 12 y tabla 11.2.',
  },
  {
    id: 'publico', grupo: 'especial', icon: '🏞️', titulo: 'Lugares públicos', sub: 'Plazas, veredas y fachadas · RIC N°11 sección 19',
    aplica: 'Parques, plazas, veredas, pasarelas, áreas exteriores de comercios y edificios públicos, estacionamientos junto a vías, portones automáticos e iluminación de fachadas.',
    zonas: [
      { nombre: 'Espacio público', color: '#9ccf6a', donde: 'Todo equipo sobre 24 V instalado en el lugar público.', permite: ['Artefactos, cajas y equipos IP54 e IK44 como mínimo (19.3.3).', 'Postes, cajas y tuberías metálicas a tierra de protección (19.3.4).', 'Canalizaciones de alumbrado de 25 mm de diámetro como mínimo (19.3.5).', 'Tuberías a la vista: metálicas y de grado fuerte a la compresión y al impacto; en la vía pública, las cajas de derivación también metálicas (19.3.6).', 'Cajas que solo se abren con herramienta (19.3.7).'] },
      { nombre: 'Portones, puertas y chapas eléctricas', color: '#f6c445', donde: 'Los que dan a vías de acceso público peatonal.', permite: ['Diferencial de 30 mA como máximo, sin la excepción de 300 mA (19.6.1).', 'Motor en un lugar sin riesgo de inundación (19.6.2) y con las exigencias de los equipos de fuerza del RIC N°07, sección 5 (RIC N°11, 19.6.3).', 'Partes metálicas del portón y carcasa del motor a tierra (19.6.4).', 'Ductos a la vista del motor o de la chapa por la cara interna de la reja o del muro (19.6.5).'] },
    ],
    reglas: ['Criterio: el pliego escribe IK44, pero la escala IK de la norma IEC 62262 termina en IK10, o en IK11 desde su enmienda de 2021: no hay equipos con esa marca. Usa IK10 como mínimo y confírmalo con la SEC.', 'Diferencial de 30 mA como máximo; hasta 300 mA si se demuestra que las fugas normales pasan de 22 mA por el largo de los circuitos (19.3.1 y 19.3.2).', 'Alumbrado público: el diferencial no se exige si todas las luminarias del circuito están en postes de distribución no metálicos y fuera del alcance de las personas (19.4.1).', 'Alumbrado público subterráneo: cámaras tipo A, B o C, y hasta 40 m sin cámara si el ducto forma una U y cada poste tiene su caja de verificación entre 0,3 y 1,0 m del piso, o una tapa para llegar a los conductores (19.5.2 a 19.5.4).'],
    ref: 'RIC N°11, 19.3 a 19.6.',
  },
  {
    id: 'ev', grupo: 'especial', icon: '🔌', titulo: 'Carga de vehículos eléctricos', sub: 'Altura, IP e IK del cargador · RIC N°15',
    aplica: 'Cargadores (SAVE) en viviendas, edificios, estacionamientos y vía pública.',
    zonas: [
      { nombre: 'Punto de carga', color: '#9ccf6a', donde: 'Equipo a 10 cm o más sobre el suelo (15.2), a 5 m como máximo de la entrada de carga del vehículo (15.3).', permite: ['Conectores en muro entre 1,0 m y 1,3 m; en tótem entre 0,6 m y 1,3 m (15.4).', 'Exterior IP54 (IP44 en viviendas, edificios y conjuntos habitacionales), interior IP44; IK08, e IK10 en bien nacional de uso público (16.3.5, 16.3.6 y 16.4.3).', 'Modo 3: cada conector con diferencial de 30 mA que también detecte fugas pulsantes con componente continua de 6 mA o más (16.3.8). Modo 4 (carga en CC): diferencial tipo A de 30 mA (16.4.6). Sobre 100 kW se permite hasta 300 mA.'] },
    ],
    reglas: [
      'Iluminación suficiente en la zona de carga (15.1).',
      'Cargador que inyecta a la red (V2G): cumple la norma IEC 62909-2, la UL 9741 o una equivalente (16.4.10) y sigue el proceso de conexión del reglamento de generación distribuida (17.1).',
      'V2G: protección RI externa al cargador e interruptor de acoplamiento (17.3), y protección anti-isla que desconecta en 2 segundos como máximo (17.5).',
      'V2G: la protección RI va en un gabinete especial o en el tablero de punto de conexión, lo más cerca posible del equipo de medida (17.6), con botón de prueba (17.7).',
    ],
    calcs: [['ev-cargador', 'Circuito, protección y diferencial del cargador'], ['v2g', 'Cargador que inyecta a la red (V2G): plazo, equipos y ajustes']],
    ref: 'RIC N°15, secciones 15, 16 y 17.',
  },
  {
    id: 'alcance', grupo: 'general', icon: '✋', titulo: 'Alcance de la mano', sub: 'Volumen de accesibilidad · RIC N°05 y N°02',
    aplica: 'Toda instalación: define cuándo una parte energizada queda «al alcance» y necesita aislamiento, barrera o envolvente.',
    herramienta: 'alcance',
    zonas: [
      { nombre: 'Volumen de accesibilidad', color: '#e07a5f', donde: 'Alrededor de donde pueden estar o circular personas, hasta donde llega la mano sin medios auxiliares, con 2,5 m de altura (RIC N°05, 7.7.4). La figura del anexo 5.1 muestra 1,25 m alrededor del borde de la superficie y, por debajo de ella, 0,75 m hacia adentro. Si hay una baranda o reja bajo IP2X, se mide desde ella (7.7.5).', permite: ['Dentro no puede haber partes a tensiones distintas que se toquen a la vez (7.7.3).', 'Si se manipulan objetos conductores largos, las distancias se aumentan (7.7.6).'] },
      { nombre: 'Zona alcanzable en tableros y salas', color: '#f6c445', donde: '2,5 m arriba, 1,0 m al lado y 1,0 m abajo (RIC N°02, 5.4.1). En subestaciones se suma 1 cm por kV (RIC N°13, 6.4.4).', permite: ['Con ella se fijan los espacios de trabajo y las distancias mínimas de seguridad (RIC N°02, 5.4.1).'] },
    ],
    reglas: [
      'Protección por alejamiento u obstáculos: solo en recintos eléctricos accesibles a personal autorizado, con luces de emergencia y señalización (RIC N°05, 7.6.1, 7.7.1 y 7.7.7). No se aceptan en piscinas (RIC N°11, 5.7.5.1).',
      'Envolventes IP2X; sus tapas horizontales accesibles IP4X (RIC N°05, 7.5.1 y 7.5.2).',
      'El diferencial de 30 mA es solo protección complementaria: siempre va con otra medida (RIC N°05, 7.8).',
    ],
    ref: 'RIC N°05, 7.3 a 7.8 y anexo 5.1; RIC N°02, 5.4.1; RIC N°13, 6.4.4.',
  },
  {
    id: 'lineas', grupo: 'general', icon: '🪢', titulo: 'Líneas aéreas y canalizaciones', sub: 'Alturas y separaciones · RIC N°04',
    aplica: 'Líneas aéreas interiores y a la intemperie, y canalizaciones cerca de otros servicios.',
    zonas: [
      { nombre: 'Línea aérea a la intemperie', color: '#9ccf6a', donde: 'Conductor más bajo a 4,0 m del suelo; más en paso de camiones; 3,0 m junto a un muro sin ventanas ni accesos (7.3.5).', permite: ['15 cm entre conductores (7.3.7).'] },
      { nombre: 'Línea bajo techo', color: '#f6c445', donde: 'Conductor más bajo a 2,5 m del piso, más si hay tránsito o proceso que lo exija (7.3.9).', permite: ['1,5 cm del apoyo en recintos secos, 3 cm en húmedos, mojados o con polvo (7.3.11).'] },
      { nombre: 'Gas y calor', color: '#f0a33a', donde: '0,6 m de tuberías de gas en ambientes abiertos (nunca en shaft común) y 0,15 m de ductos calientes (5.46 y 5.47).', permite: ['Enchufes, interruptores y cajas de derivación cuentan como canalización (5.47).'] },
    ],
    reglas: ['Ductos subterráneos a 0,45 m (peatones) u 0,80 m (vehículos) (7.9.7.2). Cruces con otros servicios a 0,50 m, o 0,20 m con capa de hormigón (7.9.9.1).'],
    ref: 'RIC N°04, 5.46, 5.47, 7.3.5 a 7.3.11, 7.9.7.2 y 7.9.9.1.',
  },
];

export const zonaPorId = (id) => ZONAS.find((z) => z.id === id) || null;

// ---------- Diferencial en ferias, eventos y carros de comida ----------
// Qué sensibilidad y qué tipo pide el RIC N°11 para un circuito, y para qué sirve el que elige el usuario.
export const USOS_DIF_FERIA = [
  ['ilum', 'Iluminación'], ['enchufe', 'Enchufes'], ['portatil', 'Aparato portátil o móvil'], ['fijo', 'Equipo fijo'], ['juego', 'Juego electromecánico'],
];
// Para qué conviene cada sensibilidad. Lo que no es texto del pliego va con «Criterio:».
export const IDEAL_DIF_FERIA = {
  30: [
    'Iluminación, enchufes y equipos fijos, bajo techo o a la intemperie (17.3.1, 17.4.2.5 y 5.6.1).',
    'Aparatos portátiles bajo techo, sin lluvia ni salpicaduras (17.4.2.5).',
  ],
  10: [
    'Aparatos móviles o portátiles a la intemperie: es lo que exige el RIC N°11, 5.6.1 (o tensión extra baja).',
    'Criterio: también como protección extra donde se manipulan equipos con las manos o el piso mojados (lavaplatos, hervidores, máquinas de jugo o de lavado), aunque estén bajo techo.',
    'Criterio: con varios equipos o cables largos, las fugas normales pueden hacerlo disparar sin falla. Conviene un diferencial de 10 mA por equipo o por pocos equipos.',
  ],
};
export function diferencialFeria({ uso = 'enchufe', lugar = 'ext', hasta32 = 'si', cc = 'no', mA = '30' } = {}) {
  const exige = ['Diferencial de cabecera de 30 mA como máximo en todo circuito (RIC N°11, 17.3.1).'];
  let max = 30;
  const finalAdicional = uso === 'ilum' || ((uso === 'enchufe' || uso === 'portatil') && hasta32 === 'si');
  if (finalAdicional) exige.push('Además, diferencial tipo A o tipo B de 30 mA como máximo, según la componente continua del circuito (17.4.2.5).');
  if (uso === 'juego') exige.push('El juego lleva un diferencial de cabecera en su propio tablero de control, comando y protección (17.4.2.5).');
  const ext = lugar === 'ext';
  if (ext) {
    exige.push('A la intemperie es local mojado (5.1 y 5.6.2): 30 mA como máximo en todo circuito (5.6.1).');
    if (uso === 'portatil') { max = 10; exige.push('Los circuitos de aparatos móviles o portátiles van con 10 mA como máximo, o con tensión extra baja (5.6.1).'); }
  }
  // Enchufes a la intemperie: si alimentan aparatos portátiles, rige el 10 mA del 5.6.1
  const condicion = ext && uso === 'enchufe' ? 'Si en esos enchufes se conectan aparatos portátiles (hervidores, máquinas, extensiones), el circuito los alimenta y va con 10 mA como máximo, o con tensión extra baja (5.6.1).' : null;
  const tipo = cc === 'si' ? 'B' : cc === 'nose' ? 'A o B' : 'A';
  const tipoTxt = cc === 'si' ? 'Tipo B: el circuito tiene componente continua (17.4.2.5).'
    : cc === 'nose' ? 'Tipo A si no hay componente continua y tipo B si la hay (17.4.2.5).'
    : 'Tipo A: sin componente continua (17.4.2.5).';
  const n = Number(mA) === 10 ? 10 : 30;
  const cumple = n <= max;
  const motivo = cumple
    ? (condicion && n === 30 ? 'Cumple solo si en esos enchufes no se conectan aparatos portátiles.' : `Cumple: el máximo para este circuito es ${max} mA.`)
    : `No cumple: este circuito pide ${max} mA como máximo, o tensión extra baja (RIC N°11, 5.6.1).`;
  return { max, exige, condicion, tipo, tipoTxt, elegido: { mA: n, cumple, aviso: !!(condicion && n === 30), motivo, ideal: IDEAL_DIF_FERIA[n] } };
}

const sinTildes = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// Búsqueda simple por palabras en título, aplicación, zonas y reglas
export function buscarZonas(q) {
  const ps = sinTildes(q).split(/\s+/).filter(Boolean);
  if (!ps.length) return ZONAS;
  return ZONAS.filter((z) => {
    const txt = sinTildes([z.titulo, z.sub, z.aplica, ...z.zonas.flatMap((x) => [x.nombre, x.donde, ...x.permite]), ...(z.reglas || [])].join(' '));
    return ps.every((p) => txt.includes(p));
  });
}
