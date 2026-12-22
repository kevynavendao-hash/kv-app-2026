// Tablas extraídas de los Pliegos Técnicos Normativos RIC (SEC, Chile).
// Cada tabla indica su fuente. Verificar siempre contra el pliego vigente.

export const SECCIONES = [1.5, 2.08, 2.5, 3.31, 4, 5.26, 6, 8.37, 10, 13.3, 16, 21.1, 25, 26.7, 33.6, 35, 42.4, 50, 53.5, 67.4, 70, 85, 95, 107.2, 120, 126.7, 150, 152, 177.3, 185, 202.7, 240, 253.3, 300];

export const AWG = { 2.08: '14', 3.31: '12', 5.26: '10', 8.37: '8', 13.3: '6', 21.1: '4', 26.7: '3', 33.6: '2', 42.4: '1', 53.5: '1/0', 67.4: '2/0', 85: '3/0', 107.2: '4/0', 126.7: '250', 152: '300', 177.3: '350', 202.7: '400', 253.3: '500' };

// RIC N°04, Tabla N°4.4 (capacidad de transporte, A). null = no aplica.
const T70 = {
  A1: [14,16,18,21,24,28,31,38,42,50,56,66,73,76,87,89,100,108,116,133,136,153,164,176,188,195,216,217,239,245,259,286,296,328],
  B1: [16,19,21,25,28,34,36,45,50,60,68,80,89,93,108,110,125,134,144,167,171,193,207,223,239,248,262,264,289,296,315,346,356,394],
  E:  [19,22,24,30,31,38,43,53,60,71,80,91,101,106,122,126,142,153,165,191,196,222,238,257,276,286,319,321,355,364,386,430,446,497],
};
const T90 = {
  A1: [17,21,23,28,31,37,40,49,54,65,73,86,95,99,114,117,132,141,152,175,179,201,216,232,249,257,285,287,316,324,342,380,392,435],
  A2: [17,20,22,26,30,35,38,46,51,61,68,80,89,92,106,109,122,130,140,161,164,185,197,212,227,234,259,261,287,295,312,346,357,396],
  B1: [18,24,24,31,37,39,48,59,66,79,88,105,117,122,141,144,163,175,188,217,222,251,269,290,312,322,342,344,374,384,405,450,464,514],
  B2: [19,24,24,31,35,38,44,54,60,72,80,95,105,109,125,128,144,154,165,190,194,218,233,251,268,277,300,302,331,340,358,398,410,455],
  D1: [19,30,33,38,42,48,52,63,68,80,89,103,113,117,132,136,150,159,170,192,197,218,232,248,263,270,296,299,325,332,349,382,393,431],
  D2: [23,31,38,39,59,69,74,89,98,114,126,147,161,167,189,194,216,230,245,278,282,315,339,362,386,396,431,437,474,486,510,563,576,629],
  E:  [19,28,32,38,42,50,54,67,75,89,100,114,127,133,154,158,178,192,207,240,246,278,298,322,346,358,399,402,444,456,483,538,557,621],
  F:  [null,null,null,null,42,50,55,68,77,93,105,126,141,147,172,176,200,216,234,273,279,318,342,371,400,415,464,468,518,533,567,634,657,736],
};
// RIC N°04, Tabla N°4.5: cordones, cables planos y otros de uso móvil (H03VV, H05VV, H05RR, H05RN, H07RN y SPT). Solo
// da el método E (al aire). Clave 60: el H07RN-F, el más usado en obra, trabaja a 60 °C (tabla 4.2).
const MOVIL = {
  E: [18.5,22,25,30,34,40,43,53,60,71,80,91,101,106,122,126,142,153,165,191,196,222,238,257,276,286,319,321,355,364,386,430,446,497],
};
export const AMPACIDAD = { 60: MOVIL, 70: T70, 90: T90 };
// Método que tiene columna para ese tipo de cable: el pedido, B1 o el primero que haya
export const metodoValido = (tipo, metodo) => {
  const cols = AMPACIDAD[tipo] || T90;
  return metodo in cols ? metodo : 'B1' in cols ? 'B1' : Object.keys(cols)[0];
};
export const tablaIz = (tipo) => (Number(tipo) === 60 ? '4.5' : '4.4');

export const METODOS = {
  A1: 'A1: hasta 3 monopolares en ducto embutido en pared',
  A2: 'A2: multiconductor en ducto embutido en pared',
  B1: 'B1: hasta 3 monopolares en ducto o bandeja adosada a pared',
  B2: 'B2: multiconductor en ducto o bandeja adosada a pared',
  D1: 'D1: en ductos enterrados (suelo 20 °C)',
  D2: 'D2: directamente enterrados (suelo 20 °C)',
  E: 'E: multiconductor al aire, escalerilla o bandeja perforada',
  F: 'F: monoconductores en contacto, disposición plana, al aire',
};

export const TIPOS_CABLE = {
  70: 'Servicio 70 °C (H07V, H07Z1, THWN, NYIFY, acometida)',
  90: 'Servicio 90 °C (THHN, RV, RV-K, RZ1, RZ1-K)',
};
// Los mismos más los cordones de la tabla 4.5, para las calculadoras de un solo conductor
export const TIPOS_CABLE_CORDON = [...Object.entries(TIPOS_CABLE), ['60', 'Cordón o cable de uso móvil (H07RN-F, H05VV-F, SPT)']];

// RIC N°04, Tabla N°4.6: fn por cantidad de conductores activos en ducto
export function factorFn(n) {
  if (n <= 3) return 1;
  if (n <= 6) return 0.8;
  if (n <= 24) return 0.7;
  if (n <= 42) return 0.6;
  return 0.5;
}

// RIC N°04, Tabla N°4.7: ft por temperatura ambiente (o del suelo en D1/D2). La columna de 70 °C nombra también los cordones
// de la tabla 4.5. Las de aire nombran A1, A2, B1, B2 y E; el método F no aparece: por criterio usa la misma columna,
// porque también va al aire.
const FT_RANGOS = [[5,10],[11,15],[16,20],[21,25],[26,30],[31,35],[36,40],[41,45],[46,50],[51,55],[56,60]];
const FT = {
  t70: [1.22,1.17,1.12,1.06,1.00,0.94,0.87,0.79,0.71,0.61,0.50],
  t90: [1.15,1.12,1.08,1.04,1.00,0.96,0.91,0.87,0.82,0.76,0.71],
  t90D:[1.07,1.04,1.00,0.96,0.93,0.89,0.85,0.80,0.76,0.71,0.65],
};
export function factorFt(temp, tipo, metodo) {
  const col = tipo == 90 ? ((metodo === 'D1' || metodo === 'D2') ? FT.t90D : FT.t90) : FT.t70;
  const t = Math.round(temp);
  if (t < 5 || t > 60) return null;
  const i = FT_RANGOS.findIndex(([a, b]) => t >= a && t <= b);
  return col[i];
}

// RIC N°03, Tabla N°3.1: factores de demanda para alimentadores de alumbrado
// Cada tramo: [hasta kW acumulado, factor]
export const DEMANDA = {
  casa: { nombre: 'Casa habitación', tramos: [[3, 1], [120, 0.35], [Infinity, 0.25]] },
  hospital: { nombre: 'Hospitales', tramos: [[50, 0.4], [Infinity, 0.2]] },
  hotel: { nombre: 'Hoteles y moteles', tramos: [[20, 0.5], [100, 0.4], [Infinity, 0.3]] },
  bodega: { nombre: 'Bodegas', tramos: [[12.5, 1], [Infinity, 0.5]] },
  comunes: { nombre: 'Servicios comunes', tramos: [[Infinity, 1]] },
  comercio: { nombre: 'Locales comerciales y oficinas', tramos: [[50, 1], [Infinity, 0.8]] },
  otro: { nombre: 'Todo otro tipo', tramos: [[Infinity, 1]] },
};

// RIC N°03, Tabla N°3.2: factor de simultaneidad para conjuntos de viviendas
const FS = [1, 1, 1, 0.95, 0.92, 0.90, 0.89, 0.88, 0.87, 0.85, 0.84, 0.83, 0.82, 0.81, 0.79, 0.78, 0.77, 0.76, 0.75, 0.74, 0.73];
export function factorSimultaneidad(n) {
  if (n < 1) return null;
  if (n <= 21) return FS[n - 1];
  return (15.3 + (n - 21) * 0.5) / n;
}

// Corrientes nominales comerciales de interruptores automáticos (A)
export const PROTECCIONES = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];

// Curvas de disparo magnético (IEC 60898-1), en múltiplos de In.
// RIC N°10, 5.1.4.2: referencia B iluminación, C enchufes, D/K generales, Z electrónica, MA motores.
export const CURVAS = {
  B: { min: 3, max: 5, uso: 'Circuitos de iluminación' },
  C: { min: 5, max: 10, uso: 'Circuitos de enchufes' },
  D: { min: 10, max: 20, uso: 'Protecciones generales, cargas con alta corriente de partida' },
  K: { min: 8, max: 14, uso: 'Protecciones generales, motores y transformadores' },
  Z: { min: 2, max: 3, uso: 'Circuitos electrónicos' },
  MA: { min: 12, max: 14, uso: 'Guardamotores (solo protección magnética)' },
};

// RIC N°05, Tabla 5.1: tiempos máximos de interrupción (s)
export const TIEMPOS_DESCONEXION = [
  { u0: '220 V', ca: 0.4, cc: 5 },
  { u0: '380 V', ca: 0.2, cc: 0.4 },
  { u0: '> 380 V', ca: 0.1, cc: 0.1 },
];

// RIC N°06, Tabla N°6.2 (orientativa) y N°6.3 (valores medios), en Ohm·m
export const RESISTIVIDAD_SUELOS = [
  ['Terrenos pantanosos', 'algunas unidades a 30'],
  ['Limo', '20 a 100'],
  ['Humus', '10 a 150'],
  ['Turba húmeda', '5 a 100'],
  ['Arcilla plástica', '50'],
  ['Margas y arcillas compactas', '100 a 200'],
  ['Margas del Jurásico', '30 a 40'],
  ['Arenas arcillosas', '50 a 500'],
  ['Arena silícea', '200 a 3.000'],
  ['Suelo pedregoso cubierto de césped', '300 a 500'],
  ['Suelo pedregoso desnudo', '1.500 a 3.000'],
  ['Calizas blandas', '100 a 300'],
  ['Calizas compactas', '1.000 a 5.000'],
  ['Calizas agrietadas', '500 a 1.000'],
  ['Pizarras', '50 a 300'],
  ['Roca de mica y cuarzo', '800'],
  ['Granitos y gres procedente de alteración', '1.500 a 10.000'],
  ['Granito y gres muy alterado', '100 a 600'],
];
export const RESISTIVIDAD_MEDIA = [
  { nombre: 'Terrenos cultivables y fértiles, terraplenes compactos y húmedos', rho: 50 },
  { nombre: 'Terraplenes cultivables poco fértiles y otros terraplenes', rho: 500 },
  { nombre: 'Suelos pedregosos desnudos, arenas secas permeables', rho: 3000 },
];

// RIC N°07, Tabla N°7.1: factores para motores de régimen no permanente
// Columnas: 5 min, 15 min, 30-60 min, más de 60 min (null = no definido)
export const FACTORES_MOTOR = {
  breve: { nombre: 'Breve duración (válvulas, descenso de rodillos)', f: [1.1, 1.2, 1.5, null] },
  intermitente: { nombre: 'Intermitente (bombas, ascensores, montacargas, máquinas herramientas)', f: [0.85, 0.85, 0.9, 1.4] },
  periodico: { nombre: 'Periódico (rodillos, laminadores)', f: [0.85, 0.9, 0.95, 1.4] },
  variable: { nombre: 'Variable', f: [1.1, 1.2, 1.5, 2] },
};
export const PERIODOS_MOTOR = ['5 minutos', '15 minutos', '30 a 60 minutos', 'Más de 60 minutos'];

// RIC N°19, Tabla N°19.1: resistencia de aislamiento mínima
export const AISLAMIENTO = [
  { id: 'mbt', nombre: 'Muy baja tensión de seguridad (MBTS, MBTP)', ensayo: 250, min: 0.25 },
  { id: 'bt', nombre: 'Hasta 500 V (excepto MBTS/MBTP)', ensayo: 500, min: 0.5 },
  { id: 'mas500', nombre: 'Sobre 500 V', ensayo: 1000, min: 1.0 },
];

// RIC N°04, Tablas N°4.17 y N°4.19: diámetro nominal mínimo de ducto (mm) según sección y N° de conductores (1 a 5)
// dom: cables H07V-U/R/K, H07Z1-U/R/K. fuerza: RV, RV-K, RZ1, RZ1-K, PV1-F, ZZ-F.
export const DUCTOS = {
  dom: {
    tabla: '4.17', cables: 'H07V-U, H07V-R, H07V-K, H07Z1-U, H07Z1-R, H07Z1-K',
    filas: {
      1.5: [3, 7, [16, 16, 16, 20, 20]], 2.5: [3.7, 11, [16, 16, 20, 20, 20]], 4: [4.2, 14, [16, 16, 20, 20, 25]],
      6: [4.7, 18, [16, 16, 20, 25, 25]], 10: [6.2, 30, [16, 20, 25, 32, 32]], 16: [7.3, 41, [20, 25, 32, 40, 40]],
      25: [9, 64, [20, 32, 40, 40, 50]], 35: [10.1, 80, [25, 32, 40, 50, 50]], 50: [11.9, 112, [32, 40, 50, 63, 63]],
      70: [13.9, 151, [32, 50, 63, 63, 75]], 95: [15.9, 198, [40, 50, 63, 75, 100]], 120: [17.6, 243, [40, 63, 75, 100, 100]],
      150: [19.6, 301, [50, 63, 75, 100, 100]], 185: [22, 380, [50, 75, 100, 100, 125]], 240: [24.7, 478, [63, 100, 100, 125, 125]],
    },
  },
  fuerza: {
    tabla: '4.19', cables: 'RV, RV-K, RZ1, RZ1-K, PV1-F, ZZ-F',
    filas: {
      1.5: [5.7, 26, [16, 16, 16, 20, 25]], 2.5: [6.2, 30, [16, 20, 20, 32, 32]], 4: [6.6, 35, [16, 25, 25, 32, 40]],
      6: [7.2, 41, [16, 25, 32, 32, 40]], 10: [8.2, 53, [20, 32, 32, 40, 50]], 16: [9.3, 67, [25, 32, 40, 50, 50]],
      25: [10.9, 94, [25, 40, 50, 50, 63]], 35: [12, 113, [32, 40, 50, 63, 63]], 50: [13.6, 145, [32, 50, 63, 63, 75]],
      70: [15.7, 192, [40, 50, 63, 75, 75]], 95: [17.4, 238, [40, 63, 75, 100, 100]], 120: [19.3, 292, [50, 63, 75, 100, 100]],
      150: [21.4, 360, [50, 75, 100, 100, 125]], 185: [23.8, 443, [63, 75, 100, 125, 125]], 240: [26.4, 545, [63, 100, 125, 125, 150]],
    },
  },
};
export const DUCTOS_NOMINALES = [16, 20, 25, 32, 40, 50, 63, 75, 100, 125, 150];

// RIC N°04, Tabla N°4.29: ducto nominal (mm) para canalizaciones subterráneas, cables RV-K / RZ1-K (1 a 5 conductores)
export const DUCTOS_SUB = {
  1.5: [25, 25, 25, 32, 32], 2.5: [25, 25, 32, 32, 40], 4: [25, 32, 40, 40, 40], 6: [32, 32, 50, 50, 50],
  10: [40, 50, 63, 63, 63], 16: [50, 50, 63, 63, 63], 25: [63, 63, 75, 75, 75], 35: [63, 75, 75, 90, 90],
  50: [75, 75, 90, 90, 110], 70: [90, 90, 110, 110, 110], 95: [110, 110, 110, 140, 140], 120: [140, 140, 160, 160, 160],
  150: [160, 160, 180, 180, 180], 185: [180, 180, 180, 180, 200], 240: [225, 225, 225, 225, 250],
};
export const DUCTOS_SUB_NOMINALES = [25, 32, 40, 50, 63, 75, 90, 110, 140, 160, 180, 200, 225, 250];

// Tipo de ducto exigido según la condición de instalación (RIC N°04)
export const TIPO_DUCTO = {
  embutido: {
    nombre: 'Embutido u oculto en muros, tabiques o cielos',
    ducto: 'Tubería rígida o curvable, metálica o no metálica (PVC conduit), de compresión media (código 3), impacto medio, -5 °C a +90 °C, IP 54 y no propagadora de la llama.',
    items: [
      'Recubierta por una capa de 1 cm de espesor como mínimo (7.16.5.3).',
      'Tramos verticales u horizontales, a 0,30 m del cielo y 0,20 m del piso (7.16.3.3).',
      'Cambios de dirección con curvas o con codos y "T" con tapa de registro (7.16.5.5).',
    ],
    ref: 'RIC N°04, tabla 4.25 y puntos 7.16.3 y 7.16.5',
  },
  preembutido: {
    nombre: 'Preembutido o embebido en hormigón (losas, pilares)',
    ducto: 'Tubería rígida o curvable de compresión fuerte (código 4), impacto medio, -5 °C a +90 °C, IP 54 y no propagadora de la llama.',
    items: [
      'Debe resistir el vaciado y vibrado del hormigón sin aplastarse.',
      'Entre losa y revestimiento, recubierta por al menos 1 cm de hormigón o mortero (7.16.5.4).',
    ],
    ref: 'RIC N°04, tabla 4.26 y punto 7.16.5',
  },
  vista: {
    nombre: 'A la vista o sobrepuesto en interior',
    ducto: 'Preferentemente tubería rígida (PVC conduit o metálica tipo EMT o galvanizada) de compresión fuerte (código 4), impacto medio, IP 54 y no propagadora de la llama. Flexible solo en casos especiales.',
    items: [
      'Fijada con abrazaderas protegidas contra la corrosión (7.16.4.3).',
      'Soportes: metálica cada 1,5 m como máximo (7.16.4.4); PVC de 16 a 25 mm cada 1,2 m, de 32 a 63 mm cada 1,5 m y de 75 a 90 mm cada 1,8 m (tabla 4.24), con abrazaderas a 0,4 m de cajas, tableros y extremos (7.16.4.5).',
      'La tubería metálica va conectada a tierra y no sirve como conductor de protección ni neutro (7.16.2.4 y 7.16.2.5).',
      'Molduras o bandejas livianas solo en recintos secos, a 0,20 m o más del piso (7.7.5).',
    ],
    ref: 'RIC N°04, tablas 4.23 y 4.24 y punto 7.16.4',
  },
  intemperie: {
    nombre: 'A la vista en exterior (intemperie)',
    ducto: 'Tubería metálica galvanizada con protección a la corrosión, o tubería no metálica marcada en forma indeleble como resistente a la radiación solar. El PVC común no puede quedar expuesto al sol.',
    items: [
      'En ambientes húmedos, con agentes químicos o en zona costera, la tubería metálica debe tener protección alta interior y exterior (código 4) (notas de las tablas 4.23 y 4.27).',
      'Conductores: dentro de ducto con humedad, THWN-2, RV-K o RZ1-K; al aire libre, RV, RV-K, RZ1 o RZ1-K (tabla 4.2), resistentes al sol si quedan expuestos (7.1.3.3 y 7.7.2).',
      'La capacidad de la tabla 4.4 vale para ductos y cables sin sol directo (nota c). Criterio: con sol directo, corrige por la temperatura que alcanza el ducto o dale sombra.',
      'Cajas, enchufes, interruptores y luminarias IP44 bajo alero e IP54 expuestos a la lluvia (RIC N°10, 5.2.4, sección de viviendas; en otros recintos es analogía).',
      'Tubería flexible al aire solo para alimentar máquinas: máximo 4 m, desde 2 m de altura y hasta 16 mm² (7.16.6.3).',
    ],
    ref: 'RIC N°04, puntos 7.16.3.2 c), 7.16.6 y tablas 4.23 y 4.27',
  },
  subterraneo: {
    nombre: 'Enterrado (canalización subterránea)',
    ducto: 'Tubería para uso subterráneo (PVC, HDPE o metálica) con resistencia a la compresión de 750 N, IP 54 y no propagadora de la llama. Diámetro mínimo 25 mm.',
    items: [
      'Profundidad mínima hasta la parte superior del ducto: 0,45 m en veredas y jardines, y 0,80 m con tránsito vehicular, con protección mecánica (7.9.7.2).',
      'Cama de arena y pendiente mínima de 0,25% hacia las cámaras (7.9.7.3).',
      'Solo conductores aptos para subterráneo (RV-K, RZ1-K). No se usan H07V ni THHN (tabla 4.2).',
      'No se permite enterrar cables directamente, salvo en industrias con personal calificado permanente (7.9.3).',
    ],
    ref: 'RIC N°04, tablas 4.28 y 4.29 y puntos 7.9 y 7.16.7',
  },
};
