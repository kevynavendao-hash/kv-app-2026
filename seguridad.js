// Seguridad eléctrica en el trabajo según NFPA 70E (edición 2021), como referencia técnica.
// En Chile la NFPA 70E no es obligatoria: lo exigible es el RIC N°17 (programa de seguridad eléctrica y
// las 5 reglas de oro, 6.3.2), la Ley 16.744 y el DS 44 de 2024. La NFPA 70E sirve para estimar el riesgo de
// arco eléctrico y elegir el equipo de protección personal, algo que el RIC no detalla.
// Funciones puras: sin DOM ni estado.

const CAL = 4.184; // J/cm² por cal/cm²
const MM_POR_PULGADA = 25.4;

// ---------- Límites de aproximación por choque eléctrico (tablas 130.4(E)(a) ca y 130.4(E)(b) cc) ----------
// [tensión máxima del rango (V), etiqueta, límite limitado con conductor móvil (m), con parte fija (m), restringido (m)]
// null = no especificado; 0 = "evitar contacto".
export const LIMITES_CA = [
  [49, 'Menos de 50 V', null, null, null],
  [150, '50 V a 150 V', 3.0, 1.0, 0],
  [750, '151 V a 750 V', 3.0, 1.0, 0.3],
  [15000, '751 V a 15 kV', 3.0, 1.5, 0.7],
  [36000, '15,1 kV a 36 kV', 3.0, 1.8, 0.8],
  [46000, '36,1 kV a 46 kV', 3.0, 2.5, 0.8],
  [72500, '46,1 kV a 72,5 kV', 3.0, 2.5, 1.0],
  [121000, '72,6 kV a 121 kV', 3.3, 2.5, 1.0],
  [145000, '138 kV a 145 kV', 3.4, 3.0, 1.2],
  [169000, '161 kV a 169 kV', 3.6, 3.6, 1.3],
  [242000, '230 kV a 242 kV', 4.0, 4.0, 1.7],
  [362000, '345 kV a 362 kV', 4.7, 4.7, 2.8],
  [550000, '500 kV a 550 kV', 5.8, 5.8, 3.6],
  [800000, '765 kV a 800 kV', 7.2, 7.2, 4.9],
];
export const LIMITES_CC = [
  [49, 'Menos de 50 V', null, null, null],
  [300, '50 V a 300 V', 3.0, 1.0, 0],
  [1000, '301 V a 1 kV', 3.0, 1.0, 0.3],
  [5000, '1,1 kV a 5 kV', 3.0, 1.5, 0.5],
  [15000, '5 kV a 15 kV', 3.0, 1.5, 0.7],
  [45000, '15,1 kV a 45 kV', 3.0, 2.5, 0.8],
  [75000, '45,1 kV a 75 kV', 3.0, 2.5, 1.0],
  [150000, '75,1 kV a 150 kV', 3.3, 3.0, 1.2],
  [250000, '150,1 kV a 250 kV', 3.6, 3.6, 1.6],
  [500000, '250,1 kV a 500 kV', 6.0, 6.0, 3.5],
  [800000, '500,1 kV a 800 kV', 8.0, 8.0, 5.0],
];

// V: tensión nominal entre fases (ca) o diferencia de potencial (cc). En monofásico sobre 250 V la
// norma usa la tensión fase-tierra × 1,732 (nota a de la tabla 130.4(E)(a)).
export function limitesAproximacion({ V, cc = false, monoFaseTierra = false }) {
  if (!(V > 0)) return null;
  const Ve = !cc && monoFaseTierra && V > 250 ? V * Math.sqrt(3) : V;
  const tabla = cc ? LIMITES_CC : LIMITES_CA;
  const fila = tabla.find(([max]) => Ve <= max + 1e-9);
  if (!fila) return { fuera: true, Ve };
  const [, rango, movil, fijo, restringido] = fila;
  return { rango, movil, fijo, restringido, Ve, noEspecificado: movil == null, evitarContacto: restringido === 0 };
}

// ---------- Energía incidente por arco eléctrico (anexo informativo D) ----------
// Doughty-Neal (D.3): arco trifásico en sistemas de 600 V o menos, válido entre 16 kA y 50 kA, a 18" o más.
// F en kA, t en s, D en mm. Devuelve cal/cm².
export function doughtyNeal({ F, t, D, caja = true }) {
  if (!(F > 0 && t > 0 && D > 0)) return null;
  const Dp = D / MM_POR_PULGADA;
  return caja
    ? 1038.7 * Dp ** -1.4738 * t * (0.0093 * F * F - 0.3453 * F + 5.9675)
    : 5271 * Dp ** -1.9593 * t * (0.0016 * F * F - 0.0076 * F + 0.8938);
}

// Distancia (mm) a la que la energía de Doughty-Neal baja a E (cal/cm²)
export function distanciaDoughtyNeal({ F, t, caja = true, E = 1.2 }) {
  if (!(F > 0 && t > 0 && E > 0)) return null;
  const [k, n, p] = caja ? [1038.7, 1.4738, 0.0093 * F * F - 0.3453 * F + 5.9675] : [5271, 1.9593, 0.0016 * F * F - 0.0076 * F + 0.8938];
  const kt = k * t * p;
  if (!(kt > 0)) return null;
  return (kt / E) ** (1 / n) * MM_POR_PULGADA;
}

// Ralph Lee (D.2, arco al aire, máxima potencia del arco): E = 2,142·10⁶ · V · Ibf · t / D² (J/cm², V en kV,
// Ibf en kA, D en mm). Es conservador sobre 600 V y más aún a mayor tensión. Devuelve cal/cm².
export function lee({ V, F, t, D }) {
  if (!(V > 0 && F > 0 && t > 0 && D > 0)) return null;
  return (2.142e6 * (V / 1000) * F * t) / (D * D) / CAL;
}

// Límite de arco por Lee: distancia (mm) donde E = 1,2 cal/cm². Equivale a Dc = √(2,65 · MVAbf · t) pies (D.2.1d).
export function distanciaLee({ V, F, t, E = 1.2 }) {
  if (!(V > 0 && F > 0 && t > 0)) return null;
  return Math.sqrt((2.142e6 * (V / 1000) * F * t) / (E * CAL));
}

// Distancias de trabajo típicas (D.3.1): tableros y CCM de BT 455 mm, switchgear de BT 610 mm, MT 910 mm.
export const DISTANCIAS_TRABAJO = [
  ['455', '455 mm · tablero de distribución o CCM de baja tensión'],
  ['610', '610 mm · switchgear (celdas) de baja tensión'],
  ['910', '910 mm · equipos de media tensión'],
];

// Tiempos de despeje típicos (nota informativa 1 a la tabla 130.7(C)(15)(a)). La norma los da en ciclos de
// 60 Hz; en Chile (50 Hz) un ciclo dura 20 ms, así que aquí van en segundos a 50 Hz.
export const TIEMPOS_DESPEJE = [
  ['0.01', 'Fusible limitador o automático limitador en su rango (½ ciclo · 0,01 s)'],
  ['0.03', 'Automático de caja moldeada con disparo instantáneo (1,5 ciclos · 0,03 s)'],
  ['0.06', 'Automático de caja aislada o con relé, instantáneo (3 ciclos · 0,06 s)'],
  ['0.1', 'Interruptor de MT con relé instantáneo (5 ciclos · 0,1 s)'],
  ['0.4', 'Automático de BT con retardo corto para partida de motores (20 ciclos · 0,4 s)'],
  ['0.6', 'Automático de BT con retardo corto y sin instantáneo (30 ciclos · 0,6 s)'],
  ['2', 'No sé: 2 s (tiempo máximo que alguien tarda en alejarse del arco)'],
  ['otro', 'Escribo el tiempo de la curva de la protección'],
];

// Ropa con clasificación de arco (arc rating) disponible en el comercio, cal/cm²
export const ARC_RATINGS = [4, 8, 12, 25, 40];

// Qué ropa y EPP corresponden a una energía incidente (tabla 130.5(G)). Ojo: la norma no permite convertir la
// energía calculada en una categoría de la tabla 130.7(C)(15)(c) (130.5(F)): se pide arc rating ≥ energía.
export function eppPorEnergia(E) {
  if (!(E >= 0)) return null;
  if (E < 1.2) return { nivel: 0, ratingMin: null, titulo: 'Menos de 1,2 cal/cm²: no se exige ropa con clasificación de arco', items: EPP_BAJO };
  if (E > 40) return { nivel: 3, ratingMin: null, titulo: 'Más de 40 cal/cm²: no hay equipo comercial que proteja de forma confiable. No trabajes con tensión: desenergiza.', items: [] };
  const ratingMin = ARC_RATINGS.find((r) => r >= E - 1e-9);
  return E <= 12
    ? { nivel: 1, ratingMin, titulo: '1,2 a 12 cal/cm²', items: EPP_HASTA_12 }
    : { nivel: 2, ratingMin, titulo: 'Más de 12 cal/cm²', items: EPP_SOBRE_12 };
}

const EPP_BAJO = [
  'Ropa de fibra natural (algodón, lana) o ignífuga, sin telas sintéticas que se derritan',
  'Lentes de seguridad y casco',
  'Guantes aislantes de la clase adecuada si hay riesgo de choque (dentro del límite restringido)',
];
const EPP_HASTA_12 = [
  'Camisa manga larga y pantalón, u overol, con arc rating igual o mayor que la energía calculada',
  'Careta con arc rating que cubra cara, frente, orejas y cuello, más balaclava; o capucha de traje de arco',
  'Guantes de cuero grueso, guantes con arc rating, o guantes aislantes de goma con protector de cuero',
  'Casco, lentes de seguridad y protección auditiva (tapones)',
  'Calzado de cuero',
  'Chaqueta, parka o ropa de lluvia con arc rating si se usa encima (según se necesite)',
];
const EPP_SOBRE_12 = [
  'Traje de arco completo (chaqueta y pantalón) u overol con arc rating igual o mayor que la energía calculada',
  'Capucha de traje de arco (la careta sola ya no basta)',
  'Guantes con arc rating o guantes aislantes de goma con protector de cuero',
  'Casco, lentes de seguridad y protección auditiva bajo la capucha',
  'Calzado de cuero',
];

// Calcula la energía incidente con el método que corresponde a la tensión y la corriente.
// V (V entre fases), Ibf (kA, corriente de cortocircuito franco trifásica en el punto), t (s), D (mm), caja.
export function energiaArco({ V, Ibf, t, D = 455, caja = true }) {
  if (!(V > 0 && Ibf > 0 && t > 0 && D > 0)) return null;
  const avisos = [];
  let metodo; let E; let AFB;
  const eLee = lee({ V, F: Ibf, t, D });
  const afbLee = distanciaLee({ V, F: Ibf, t });
  if (V <= 600) {
    const eDN = doughtyNeal({ F: Ibf, t, D, caja });
    const afbDN = distanciaDoughtyNeal({ F: Ibf, t, caja });
    const enRango = Ibf >= 16 && Ibf <= 50;
    if (D < 455) avisos.push('Doughty-Neal vale desde 455 mm (18"): más cerca la energía real puede ser mayor.');
    if (enRango) { metodo = 'dn'; E = eDN; AFB = afbDN; } else {
      avisos.push(`Doughty-Neal se validó entre 16 y 50 kA y tu corriente es ${Ibf < 16 ? 'menor' : 'mayor'}: se usa el mayor valor entre Doughty-Neal y Lee para quedar del lado seguro.`);
      metodo = eDN >= eLee ? 'dn' : 'lee';
      E = Math.max(eDN, eLee); AFB = Math.max(afbDN, afbLee);
    }
    return { metodo, E, EJ: E * CAL, AFB, eDN, eLee, afbDN, afbLee, avisos, bt: true };
  }
  if (V > 15000) avisos.push('Sobre 15 kV el método de Lee es muy conservador: pide un estudio de arco formal.');
  return { metodo: 'lee', E: eLee, EJ: eLee * CAL, AFB: afbLee, eLee, afbLee, avisos, bt: false };
}

// ---------- Método de categorías (tabla 130.7(C)(15)(a), ca) ----------
// Solo vale si la corriente de falla y el tiempo de despeje no superan los parámetros de la fila.
// [id, equipo, Ik máx (kA), t máx (s), distancia de trabajo (mm), categoría, límite de arco (mm), tensión máx (V)]
export const CATEGORIAS_CA = [
  ['tab240', 'Tablero de distribución u otro equipo de 240 V o menos', 25, 0.03, 455, 1, 485, 240],
  ['tab600', 'Tablero de distribución u otro equipo de más de 240 V y hasta 600 V', 25, 0.03, 455, 2, 900, 600],
  ['ccm-rap', 'Centro de control de motores (CCM) clase 600 V, despeje rápido', 65, 0.03, 455, 2, 1500, 600],
  ['ccm-lento', 'Centro de control de motores (CCM) clase 600 V, despeje lento', 42, 0.33, 455, 4, 4300, 600],
  ['swgr-bt', 'Switchgear o tablero general autosoportado clase 600 V (interruptores de poder o con fusibles)', 35, 0.5, 455, 4, 6000, 600],
  ['otro-bt', 'Otro equipo clase 600 V (277 a 600 V)', 65, 0.03, 455, 2, 1500, 600],
  ['e2', 'Partidor de motor NEMA E2 (contactor con fusibles), 2,3 a 7,2 kV', 35, 0.24, 910, 4, 12000, 7200],
  ['mt-metal', 'Celdas de MT metal-clad, 1 a 15 kV', 35, 0.24, 910, 4, 12000, 15000],
  ['mt-otro', 'Celdas de MT con desconectador u otro equipo de 1 a 15 kV', 35, 0.24, 910, 4, 12000, 15000],
];

export const EPP_CATEGORIA = {
  1: { rating: 4, ropa: ['Camisa manga larga y pantalón, u overol, con arc rating mínimo 4 cal/cm²', 'Careta con arc rating o capucha de traje de arco', 'Chaqueta, parka o ropa de lluvia con arc rating (según se necesite)'], equipo: ['Casco', 'Lentes de seguridad', 'Protección auditiva (tapones)', 'Guantes de cuero grueso, con arc rating, o aislantes de goma con protector de cuero', 'Calzado de cuero (según se necesite)'] },
  2: { rating: 8, ropa: ['Camisa manga larga y pantalón, u overol, con arc rating mínimo 8 cal/cm²', 'Capucha de traje de arco, o careta con arc rating más balaclava', 'Chaqueta, parka o ropa de lluvia con arc rating (según se necesite)'], equipo: ['Casco', 'Lentes de seguridad', 'Protección auditiva (tapones)', 'Guantes de cuero grueso, con arc rating, o aislantes de goma con protector de cuero', 'Calzado de cuero'] },
  3: { rating: 25, ropa: ['Sistema de ropa con arc rating mínimo 25 cal/cm²: camisa, pantalón u overol, más chaqueta y pantalón de traje de arco según se requiera', 'Capucha de traje de arco', 'Guantes con arc rating o aislantes de goma con protector de cuero'], equipo: ['Casco', 'Lentes de seguridad', 'Protección auditiva (tapones)', 'Calzado de cuero'] },
  4: { rating: 40, ropa: ['Sistema de ropa con arc rating mínimo 40 cal/cm²: camisa, pantalón u overol, más chaqueta y pantalón de traje de arco según se requiera', 'Capucha de traje de arco', 'Guantes con arc rating o aislantes de goma con protector de cuero'], equipo: ['Casco', 'Lentes de seguridad', 'Protección auditiva (tapones)', 'Calzado de cuero'] },
};

// limitador: aguas arriba hay fusibles limitadores o automáticos limitadores de 200 A o menos (nota de la tabla):
// en equipos de 600 V o menos la categoría baja en uno, sin bajar de 1.
export function categoriaPorTabla({ equipo, Ik, t, limitador = false }) {
  const fila = CATEGORIAS_CA.find((x) => x[0] === equipo);
  if (!fila || !(Ik > 0 && t > 0)) return null;
  const [, nombre, IkMax, tMax, D, cat, afb, Vmax] = fila;
  const fueraIk = Ik > IkMax + 1e-9;
  const fueraT = t > tMax + 1e-9;
  if (fueraIk || fueraT) return { aplica: false, nombre, IkMax, tMax, D, fueraIk, fueraT };
  const reduce = limitador && Vmax <= 600 && cat > 1;
  const categoria = reduce ? cat - 1 : cat;
  return { aplica: true, nombre, IkMax, tMax, D, categoria, categoriaTabla: cat, reducida: reduce, afb, epp: EPP_CATEGORIA[categoria] };
}

// ---------- Guantes aislantes (tabla 130.7(C)(7)(a), ASTM D120 / IEC 60903) ----------
// [clase, tensión máxima de uso ca (V), cc (V), color de la etiqueta]
export const GUANTES = [
  ['00', 500, 750, 'Beige'],
  ['0', 1000, 1500, 'Rojo'],
  ['1', 7500, 11250, 'Blanco'],
  ['2', 17000, 25500, 'Amarillo'],
  ['3', 26500, 39750, 'Verde'],
  ['4', 36000, 54000, 'Naranjo'],
];
export function claseGuante({ V, cc = false }) {
  if (!(V > 0)) return null;
  return GUANTES.find((g) => V <= (cc ? g[2] : g[1])) || null;
}

// ---------- Trabajo seguro: checklist antes de intervenir ----------
// Los pasos del 120.5 de la NFPA 70E coinciden con las 5 reglas de oro del RIC N°17, 6.3.2.
export const CHECKLIST_SEGURO = [
  { titulo: 'Planificar (antes de llegar al tablero)', items: [
    ['Tengo la orden de trabajo y sé exactamente qué equipo voy a intervenir', ''],
    ['Revisé planos, diagrama unilineal y rótulos: identifiqué TODAS las fuentes (red, generador, FV, UPS, baterías, condensadores)', 'NFPA 70E 120.5(1) · RIC N°17, 6.3.2.1'],
    ['Evalué el riesgo de choque (límites de aproximación) y de arco eléctrico (energía o categoría de EPP)', 'NFPA 70E 130.4 y 130.5 · RIC N°17, 6.2'],
    ['Si se trabajará con tensión, existe una justificación y un permiso de trabajo energizado firmado', 'NFPA 70E 130.2'],
    ['Detector de tensión con la tensión nominal y categoría de medición (CAT III / IV) adecuadas, y probado', 'RIC N°17, 6.3.2.3'],
    ['EPP y herramientas aisladas revisados: guantes aislantes inflados y sin daños, dentro de su fecha de ensayo (6 meses)', 'NFPA 70E 130.7(C)(7)'],
    ['Charla previa con el equipo: riesgos, tareas, quién hace qué y qué hacer en una emergencia', 'NFPA 70E, anexo I (charla previa)'],
  ] },
  { titulo: 'Las 5 reglas de oro (condición de trabajo eléctricamente segura)', items: [
    ['1. Cortar la carga y abrir los desconectadores de cada fuente; verificar visualmente que los contactos quedaron abiertos o el interruptor extraído', 'RIC N°17, 6.3.2.1 · NFPA 70E 120.5(2) y (3)'],
    ['Liberar la energía acumulada (condensadores, cables largos) y bloquear energía no eléctrica (resortes, presión, partes que giran)', 'NFPA 70E 120.5(4) y (5)'],
    ['2. Bloquear con candado personal y etiqueta con nombre, fecha y motivo en cada punto de corte', 'RIC N°17, 6.3.2.2 · NFPA 70E 120.5(6)'],
    ['3. Probar el detector en una fuente conocida, verificar ausencia de tensión fase-fase y fase-tierra en cada conductor, y volver a probar el detector', 'RIC N°17, 6.3.2.3 · NFPA 70E 120.5(7)'],
    ['4. Poner a tierra las fases o partes del circuito antes de tocarlas, siempre: el RIC no lo deja condicionado (la NFPA 70E lo pide solo si puede haber tensión inducida o contacto con partes energizadas)', 'RIC N°17, 6.3.1 y 6.3.2.4 · NFPA 70E 120.5(8)'],
    ['Si las partes desenergizadas pueden tocar otras energizadas: tierra temporal para la corriente de falla prevista, de equipo aprobado (ASTM F855) y sin alteraciones', 'RIC N°17, 6.3.2.4 y 6.4'],
    ['5. Delimitar y señalizar la zona de trabajo y las partes energizadas que queden cerca', 'RIC N°17, 6.3.2.5'],
  ] },
  { titulo: 'Al terminar y reenergizar', items: [
    ['Retiré herramientas, puentes, tierras temporales y materiales; tapas y cubiertas en su lugar', 'NFPA 70E 120.4(B)(13)'],
    ['Todo el personal está fuera de la zona y avisado de que se energiza', 'NFPA 70E 120.4(B)(13)'],
    ['Cada persona retiró su propio candado y etiqueta', 'NFPA 70E 120.4(B)(12)'],
    ['Energicé, verifiqué el funcionamiento y registré la intervención', 'RIC N°17, 6.1.3'],
  ] },
];

// Tareas en que la norma considera probable un arco (tabla 130.5(C), resumen). Con el equipo en condición
// normal (bien instalado y mantenido, puertas cerradas, sin indicios de falla) operar un interruptor no lo es.
export const TAREAS_ARCO = {
  si: [
    'Medir tensión, corriente o hacer pruebas en partes energizadas expuestas',
    'Sacar o poner tapas, cubiertas o puertas de un tablero energizado',
    'Trabajar en conductores o partes energizadas (reapriete, conexiones, cambio de protecciones con tensión)',
    'Insertar o retirar interruptores o partidores extraíbles (racking), o retirar fusibles con tensión',
    'Termografía o inspección con las tapas sacadas dentro del límite de arco',
    'Operar un equipo que no está en condición normal (sin mantenimiento, dañado, con olor a quemado o indicios de falla)',
  ],
  no: [
    'Operar interruptores, desconectadores o partidores con el equipo en condición normal y puertas cerradas',
    'Leer instrumentos del panel o inspeccionar sin abrir',
    'Trabajar en circuitos de control de 120 V o menos sin partes de potencia expuestas',
  ],
};
