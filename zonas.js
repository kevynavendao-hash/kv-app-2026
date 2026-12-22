// Zonas de seguridad por tipo de instalación: volúmenes y zonas que fija el RIC (baños, piscinas, fuentes,
// locales húmedos y mojados, ambientes explosivos, islas de combustible, tableros, salas eléctricas y
// subestaciones, recintos asistenciales, educacionales, ferias y recintos móviles, muelles, faenas
// provisionales, lugares públicos, carga de vehículos y líneas aéreas), con lo que se permite en cada una.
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

// ---------- Fichas por tipo de instalación ----------
// zonas: nombre, color (para la franja), dónde está, qué se permite y qué se prohíbe.
// herramienta: calculadora o dibujo que se muestra en la ficha.
export const GRUPOS_ZONAS = [
  { id: 'casa', titulo: 'Viviendas, locales y oficinas' },
  { id: 'agua', titulo: 'Agua: húmedos, mojados, piscinas y fuentes' },
  { id: 'industria', titulo: 'Industria, salas eléctricas y combustibles' },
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
    ],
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
    id: 'publico', grupo: 'especial', icon: '🏞️', titulo: 'Lugares públicos', sub: 'Plazas, veredas y fachadas · RIC N°11 sección 19',
    aplica: 'Parques, plazas, veredas, pasarelas, áreas exteriores de comercios y edificios públicos, estacionamientos junto a vías, portones automáticos e iluminación de fachadas.',
    zonas: [
      { nombre: 'Espacio público', color: '#9ccf6a', donde: 'Todo equipo sobre 24 V instalado en el lugar público.', permite: ['Artefactos, cajas y equipos IP54 e IK44 como mínimo (19.3.3).', 'Postes, cajas y tuberías metálicas a tierra de protección (19.3.4).', 'Canalizaciones de alumbrado de 25 mm de diámetro como mínimo (19.3.5).', 'Tuberías a la vista: metálicas y de grado fuerte a la compresión y al impacto; en la vía pública, las cajas de derivación también metálicas (19.3.6).', 'Cajas que solo se abren con herramienta (19.3.7).'] },
      { nombre: 'Portones, puertas y chapas eléctricas', color: '#f6c445', donde: 'Los que dan a vías de acceso público peatonal.', permite: ['Diferencial de 30 mA como máximo, sin la excepción de 300 mA (19.6.1).', 'Motor en un lugar sin riesgo de inundación (19.6.2) y con las exigencias de los equipos de fuerza del RIC N°07, sección 5 (RIC N°11, 19.6.3).', 'Partes metálicas del portón y carcasa del motor a tierra (19.6.4).', 'Ductos a la vista del motor o de la chapa por la cara interna de la reja o del muro (19.6.5).'] },
    ],
    reglas: ['Diferencial de 30 mA como máximo; hasta 300 mA si se demuestra que las fugas normales pasan de 22 mA por el largo de los circuitos (19.3.1 y 19.3.2).', 'Alumbrado público: el diferencial no se exige si todas las luminarias del circuito están en postes de distribución no metálicos y fuera del alcance de las personas (19.4.1).', 'Alumbrado público subterráneo: cámaras tipo A, B o C, y hasta 40 m sin cámara si el ducto forma una U y cada poste tiene su caja de verificación entre 0,3 y 1,0 m del piso, o una tapa para llegar a los conductores (19.5.2 a 19.5.4).'],
    ref: 'RIC N°11, 19.3 a 19.6.',
  },
  {
    id: 'ev', grupo: 'especial', icon: '🔌', titulo: 'Carga de vehículos eléctricos', sub: 'Altura, IP e IK del cargador · RIC N°15',
    aplica: 'Cargadores (SAVE) en viviendas, edificios, estacionamientos y vía pública.',
    zonas: [
      { nombre: 'Punto de carga', color: '#9ccf6a', donde: 'Equipo a 10 cm o más sobre el suelo (15.2), a 5 m como máximo de la entrada de carga del vehículo (15.3).', permite: ['Conectores en muro entre 1,0 m y 1,3 m; en tótem entre 0,6 m y 1,3 m (15.4).', 'Exterior IP54 (IP44 en viviendas, edificios y conjuntos habitacionales), interior IP44; IK08, e IK10 en bien nacional de uso público (16.3.5, 16.3.6 y 16.4.3).', 'Modo 3: cada conector con diferencial de 30 mA que también detecte fugas pulsantes con componente continua de 6 mA o más (16.3.8). Modo 4 (carga en CC): diferencial tipo A de 30 mA (16.4.6). Sobre 100 kW se permite hasta 300 mA.'] },
    ],
    reglas: ['Iluminación suficiente en la zona de carga (15.1).', 'En la app: para el circuito, usa la calculadora Cargador de vehículo eléctrico.'],
    ref: 'RIC N°15, secciones 15 y 16.',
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
