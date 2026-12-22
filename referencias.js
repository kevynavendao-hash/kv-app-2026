// Referencias rápidas: grados IP, colores de conductores, AWG vs mm² y diámetros de tuberías.
// Datos de los pliegos RIC (texto vigente publicado por la SEC) y de normas de fabricación.

// ---------- Grado IP (RIC N°04, anexo 4.1, tablas A4.1.1 a A4.1.5) ----------
export const IP_SOLIDOS = {
  0: 'Sin protección.',
  1: 'Objetos de 50 mm o más. Protege del contacto con el dorso de la mano.',
  2: 'Objetos de 12,5 mm o más. Protege del contacto con los dedos.',
  3: 'Objetos de 2,5 mm o más. Protege del contacto con herramientas.',
  4: 'Objetos de 1 mm o más. Protege del contacto con alambres.',
  5: 'Protegido contra el polvo: entra algo, pero no afecta el funcionamiento ni la seguridad.',
  6: 'Estanco al polvo: no entra polvo.',
};
export const IP_AGUA = {
  0: 'Sin protección.',
  1: 'Gotas de agua que caen verticalmente.',
  2: 'Gotas de agua con el equipo inclinado hasta 15°.',
  3: 'Lluvia que cae con un ángulo de hasta 60° de la vertical.',
  4: 'Salpicaduras de agua en cualquier dirección.',
  5: 'Chorros de agua en cualquier dirección (boquilla de 6,3 mm, 12,5 l/min).',
  6: 'Chorros fuertes de agua (100 l/min).',
  7: 'Inmersión temporal en agua.',
  8: 'Inmersión prolongada, en las condiciones que indique el fabricante.',
  9: 'Chorros de agua a alta presión y temperatura (9K). No está en la tabla del RIC: es de IEC 60529 e ISO 20653.',
};
export const IP_LETRAS = 'Letra adicional (A, B, C o D): protección de personas contra el acceso con la mano, los dedos, una herramienta o un alambre. Letra suplementaria: H alta tensión; M y S agua con partes móviles en movimiento o detenidas; W condiciones atmosféricas especificadas.';

// Dónde exigen un grado IP los pliegos
export const IP_EXIGENCIAS = [
  { donde: 'Tablero en interior', ip: 'IP41', ref: 'RIC N°02, 6.1.21.2' },
  { donde: 'Tablero en exterior bajo techo', ip: 'IP44', ref: 'RIC N°02, 6.1.21.3' },
  { donde: 'Tablero a la intemperie', ip: 'IP54', ref: 'RIC N°02, 6.1.21.3' },
  { donde: 'Tablero en lugar mojado', ip: 'IPX4', ref: 'RIC N°02, 6.1.21.5' },
  { donde: 'Tablero móvil (además IK07)', ip: 'IP56', ref: 'RIC N°02, 6.7.3' },
  { donde: 'Equipos al exterior bajo alero (enchufes, interruptores, luminarias)', ip: 'IP44', ref: 'RIC N°10, 5.2.4 (viviendas; en otros recintos, analogía)' },
  { donde: 'Equipos al exterior expuestos a la lluvia', ip: 'IP54', ref: 'RIC N°10, 5.2.4 (viviendas; en otros recintos, analogía)' },
  { donde: 'Barreras y envolventes contra contacto directo', ip: 'IP2X', ref: 'RIC N°05, 7.5.1' },
  { donde: 'Cara superior horizontal y accesible de una envolvente', ip: 'IP4X', ref: 'RIC N°05, 7.5.2' },
  { donde: 'Baño, volumen 0', ip: 'IPX7', ref: 'RIC N°11, 6.4.3' },
  { donde: 'Baño, volumen 1 (IPX5 si se limpia con chorros de agua)', ip: 'IPX4', ref: 'RIC N°11, 6.4.3' },
  { donde: 'Locales mojados: artefactos y aparatos de mando', ip: 'IPX4', ref: 'RIC N°11, 5.6.4 y 5.6.5' },
  { donde: 'Piscina, zona 0', ip: 'IPX8', ref: 'RIC N°11, 5.7.3.4' },
  { donde: 'Piscina, zona 1 (IPX4 si es interior y no se limpia con chorros)', ip: 'IPX5', ref: 'RIC N°11, 5.7.3.4' },
  { donde: 'Cargador de vehículo eléctrico al exterior (IP44 en viviendas)', ip: 'IP54', ref: 'RIC N°15, 16.3.5' },
  { donde: 'Cargador de vehículo eléctrico en interior (además IK08)', ip: 'IP44', ref: 'RIC N°15, 16.3.6' },
  { donde: 'Inversor fotovoltaico a la intemperie', ip: 'IP55', ref: 'RGR N°02, 12.8' },
  { donde: 'Sistema de baterías (BESS) a la intemperie', ip: 'IP55', ref: 'RGR N°06, 8.2.4' },
];

// Cumple un grado IP con lo exigido. Las cifras de agua 7 y 8 no incluyen por sí solas las 5 y 6.
export function cumpleIP(tiene, exige) {
  const p = (s) => String(s).toUpperCase().replace(/^IP\s*/, '').slice(0, 2).split('');
  const [t1, t2] = p(tiene); const [e1, e2] = p(exige);
  const dig = (t, e) => (e === 'X' ? true : t === 'X' ? false : Number(t) >= Number(e));
  const solidos = dig(t1, e1);
  let agua = dig(t2, e2);
  let revisar = false;
  if (agua && e2 !== 'X' && Number(e2) <= 6 && Number(t2) >= 7) { agua = false; revisar = true; }
  return { cumple: solidos && agua, revisar: solidos && revisar };
}

// ---------- Colores de conductores (RIC N°04, 5.30 a 5.33) ----------
export const COLORES_RIC = [
  { cond: 'Fase 1 (L1)', color: 'Azul', css: ['#1f5fbf'] },
  { cond: 'Fase 2 (L2)', color: 'Negro', css: ['#1b1b1b'] },
  { cond: 'Fase 3 (L3)', color: 'Rojo', css: ['#c62828'] },
  { cond: 'Neutro y tierra de servicio', color: 'Blanco', css: ['#ffffff'] },
  { cond: 'Protección (tierra)', color: 'Verde o verde/amarillo', css: ['#2e7d32', '#f9d71c'] },
];
// Código IEC 60445 que traen cables y equipos importados. No es el código chileno.
export const COLORES_IEC = [
  { cond: 'L1', color: 'Café', css: ['#6d4c41'] },
  { cond: 'L2', color: 'Negro', css: ['#1b1b1b'] },
  { cond: 'L3', color: 'Gris', css: ['#9e9e9e'] },
  { cond: 'Neutro', color: 'Azul claro', css: ['#4fa3e0'] },
  { cond: 'Protección', color: 'Verde/amarillo', css: ['#2e7d32', '#f9d71c'] },
];

// ---------- AWG / kcmil vs mm² (RIC N°04, tabla 4.1) ----------
// [AWG o kcmil, mm², resistencia máx. en CC a 20 °C de conductor cableado (Ω/km)]
export const AWG_MM2 = [
  ['16', 1.31, 13.7], ['14', 2.08, 8.62], ['12', 3.31, 5.43], ['10', 5.26, 3.41], ['8', 8.37, 2.14],
  ['6', 13.3, 1.35], ['4', 21.1, 0.85], ['3', 26.7, 0.67], ['2', 33.6, 0.53], ['1', 42.4, 0.42],
  ['1/0', 53.5, 0.34], ['2/0', 67.4, 0.27], ['3/0', 85, 0.21], ['4/0', 107, 0.17],
  ['250', 127, 0.14], ['300', 152, 0.11], ['350', 177, 0.1], ['400', 203, 0.09], ['500', 253, 0.07],
  ['600', 304, 0.06], ['750', 380, 0.05], ['1000', 507, 0.04],
];
// Secciones métricas de la tabla 4.1 (IEC 60228)
export const MM2_IEC = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400, 500, 630];
export const metricaQueCubre = (mm2) => MM2_IEC.find((s) => s >= mm2 - 1e-9) ?? null;

// ---------- Tuberías ----------
// Tubería metálica por diámetro nominal en pulgadas: [pulgadas, EMT Ø ext, EMT Ø int, galvanizada pesada Ø ext, Ø int] en mm
// EMT según ANSI C80.3 y galvanizada (RMC) según ANSI C80.1; diámetros interiores de la tabla 4 de NFPA 70.
export const TUBOS_PULGADAS = [
  ['1/2"', 17.9, 15.8, 21.3, 16.1],
  ['3/4"', 23.4, 20.9, 26.7, 21.2],
  ['1"', 29.5, 26.6, 33.4, 27.0],
  ['1 1/4"', 38.4, 35.1, 42.2, 35.4],
  ['1 1/2"', 44.2, 40.9, 48.3, 41.2],
  ['2"', 55.8, 52.5, 60.3, 52.9],
  ['2 1/2"', 73.0, 69.4, 73.0, 63.2],
  ['3"', 88.9, 85.2, 88.9, 78.5],
  ['4"', 114.3, 110.1, 114.3, 102.9],
];
// Tubería de PVC por diámetro exterior en mm y su equivalente por medida en pulgadas
export const PVC_MM = [[16, '5/8"'], [20, '3/4"'], [25, '1"'], [32, '1 1/4"'], [40, '1 1/2"'], [50, '2"'], [63, '2 1/2"'], [75, '3"'], [90, '3 1/2"'], [110, '4"']];
