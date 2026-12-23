// Asistente "Nueva instalación": reglas y cálculo de un proyecto preliminar.
// Fuentes: RIC N°02, N°03, N°04, N°05, N°10 y N°11. Resultado orientativo, no reemplaza el proyecto.
import { PROTECCIONES, metodoValido } from './data.js';
import { demandaAlumbrado, dimensionarConductor, seccionPorCorriente, caidaTension, corrienteDesdePotencia, dimensionarDucto, ductoDesdeMedidor, F_EXPLOSIVO, RHO_CAIDA_CU, X_CAIDA, capacidadCorregida, seccionNormalizada, seccionProteccion, SECCIONES_MM2 } from './calc.js';
import { neutroMinimoRIC } from './calidad.js';
import { circuitoBanco } from './factor-potencia.js';
import { DIFS_IN, verificarDiferencial, verificarTablero, verificarInstalacion } from './ric02.js';
import { recinto as recintoLux, lumenes } from './iluminacion.js';

export const TIPOS_INSTALACION = {
  vivienda: { nombre: 'Casa habitación o departamento', demanda: 'casa', reunion: false },
  comercio: { nombre: 'Local comercial', demanda: 'comercio', reunion: false },
  oficina: { nombre: 'Oficina', demanda: 'comercio', reunion: false },
  reunion: { nombre: 'Lugar de reunión de personas (colegio, restaurante, iglesia, gimnasio, teatro)', demanda: 'otro', reunion: true },
  salud: { nombre: 'Centro asistencial (hospital, clínica, consulta)', demanda: 'hospital', reunion: true },
  hotel: { nombre: 'Hotel o motel', demanda: 'hotel', reunion: false },
  bodega: { nombre: 'Bodega', demanda: 'bodega', reunion: false },
  industrial: { nombre: 'Taller o industria pequeña', demanda: 'otro', reunion: false },
  // Suministros provisorios. provisorio: 'feria' sigue el RIC N°11 sección 17; 'faena', la sección 16.
  // Demanda al 100 % (tabla 3.1, «todo otro tipo»). te1: destino de la propiedad del TE-1 (manual e-declarador, anexo 14).
  carro: { nombre: 'Provisorio: carro de comida (food truck) o carro de venta', demanda: 'otro', reunion: false, provisorio: 'feria', te1: '14.- Circos, Ferias y fondas', giro: '9 Hoteles y Restaurantes' },
  feria: { nombre: 'Provisorio: stand, puesto de feria o fonda', demanda: 'otro', reunion: false, provisorio: 'feria', te1: '14.- Circos, Ferias y fondas' },
  evento: { nombre: 'Provisorio: evento masivo, carnaval o circo', demanda: 'otro', reunion: false, provisorio: 'feria', te1: '8.- Eventos masivos y Carnavales (los circos van en 14.- Circos, Ferias y fondas)' },
  faena: { nombre: 'Provisorio: faena de construcción, remodelación o montaje', demanda: 'otro', reunion: false, provisorio: 'faena', giro: '7 Construcción' },
};

// 'feria' (RIC N°11 §17), 'faena' (§16) o null si la instalación no es provisoria
export const provisorioDe = (tipo) => TIPOS_INSTALACION[tipo]?.provisorio || null;
// Tipo de diferencial (RIC N°05, 7.8.3): A cuando se prevén corrientes de fuga no senoidales, como con cargas no lineales
// (LED, computadores, electrónica), y B si la carga puede no tener paso por cero. En ferias y carros se elige según la
// componente continua (RIC N°11, 17.4.2.5); en recintos asistenciales, el A es exigencia de los grupos 0 y 1 (3.8.1.1).
export const NOTA_TIPO_DIF = 'Tipo de diferencial: A cuando la corriente de fuga puede no ser senoidal, como con cargas no lineales (luces LED, computadores, electrodomésticos con electrónica), y B si la carga puede no tener paso por cero (RIC N°05, 7.8.3). En la app: todos salen tipo A; pide tipo B para el circuito de un variador trifásico u otra carga con continua lisa. Los cargadores de vehículos siguen el RIC N°15, 12.5.';
export const tipoDifPorCC = (cc) => (cc === 'si' ? 'B' : cc === 'nose' ? 'A o B' : 'A');

export const RECINTOS = {
  dormitorio: 'Dormitorio', living: 'Living', comedor: 'Comedor', estar: 'Sala de estar',
  cocina: 'Cocina', bano: 'Baño', lavadero: 'Lavadero', pasillo: 'Pasillo o hall',
  exterior: 'Patio o exterior', local: 'Sala de ventas o local', oficina: 'Oficina',
  sala: 'Sala de reuniones o comedor público', aula: 'Sala de clases', bodega: 'Bodega', taller: 'Taller',
};

export const CANALIZACIONES = {
  embutido: 'Embutida en muros o losas',
  vista: 'A la vista (sobrepuesta) en interior',
  intemperie: 'A la vista en exterior (intemperie)',
  subterraneo: 'Subterránea (enterrada en ductos)',
};

const W_CENTRO_DEFECTO = 100; // RIC N°10, 5.1.4.5
const W_ENCHUFE_DEFECTO = 250; // RIC N°10, 5.1.4.6
const V_MONO = 220;
const V_TRI = 380;

// ---------- Mínimos por recinto ----------
// Fuera de vivienda el RIC no fija una cantidad de centros: la iluminación se diseña para el nivel de iluminación
// del anexo 10.1 y la potencia se reparte en los centros necesarios (RIC N°10, 5.3). Aquí se elige el nivel de cada recinto.
const LUX_RECINTO = {
  local: 'com-ventas', oficina: 'ofi-escritura', sala: 'ofi-reunion', aula: 'edu-aula', bodega: 'bod-almacen',
  bano: 'san-banos', lavadero: 'san-banos', pasillo: 'circ-pasillo', cocina: 'san-casino', comedor: 'san-casino', taller: 'ind-soldadura',
};
export function luxRecinto(tipoInst, tipo) {
  if (tipoInst === 'vivienda') return null; // en viviendas el RIC fija centros (5.2.3), no lux
  // Anexo 10.1, 5.2: en comedores de restaurante y salas de público el nivel se diseña según el ambiente, sin valor fijo
  if (['reunion', 'hotel'].includes(tipoInst) && ['sala', 'comedor'].includes(tipo)) return null;
  let id = LUX_RECINTO[tipo];
  if (tipo === 'cocina' && ['reunion', 'hotel', 'salud'].includes(tipoInst)) id = 'res-cocina';
  if (tipo === 'local' && tipoInst === 'oficina') id = 'ofi-escritura';
  const x = id ? recintoLux(id) : null;
  if (!x) return null;
  const punto = x.grupo.match(/anexo 10\.1, ([\d.]+)/)?.[1];
  return { id: x.id, Em: x.Em, nombre: x.nombre, ref: `RIC N°10, 5.3 y anexo 10.1${punto ? `, ${punto}` : ''}` };
}

// Estimación de luminarias por el método de los lúmenes, con supuestos simples: techo de 2,7 m, paredes claras,
// factor de mantenimiento 0,8 y LED de 100 lm/W (o un panel LED de 36 W si no se indica la potencia).
export const SUPUESTOS_LUX = { hTecho: 2.7, fm: 0.8, lmPorW: 100, ledW: 36 };
export function estimarCentros(tipoInst, r) {
  const lux = luxRecinto(tipoInst, r.tipo);
  const area = r.area || 0;
  if (!lux || !(area > 0)) return null;
  const dims = r.ancho > 0 && r.largo > 0;
  const a = dims ? r.ancho : Math.sqrt(area);
  const b = dims ? r.largo : Math.sqrt(area);
  const W = r.wCentro > 0 ? r.wCentro : SUPUESTOS_LUX.ledW;
  const flujo = W * SUPUESTOS_LUX.lmPorW;
  // En pasillos el anexo pide la iluminancia a nivel del suelo
  const l = lumenes({ a, b, hTecho: SUPUESTOS_LUX.hTecho, hTrabajo: r.tipo === 'pasillo' ? 0 : 0.85, Em: lux.Em, flujo, fm: SUPUESTOS_LUX.fm });
  if (!l) return null;
  const emCon = (n) => Math.round((n * flujo * l.CU * l.fm) / l.S);
  return { ...lux, N: l.Nmin, W, flujo, supuestoW: !(r.wCentro > 0), emCon };
}

export function minimosRecinto(tipoInst, r) {
  const area = r.area || 0;
  const perim = r.perimetro || (area ? 4 * Math.sqrt(area) : 0);
  // null = el RIC no fija una cantidad para ese recinto (distinto de un mínimo de 0)
  const out = { centros: null, enchufes: null, notas: [] };
  if (tipoInst === 'vivienda') {
    if (['dormitorio', 'living', 'comedor', 'estar', 'cocina', 'bano'].includes(r.tipo)) {
      out.centros = area > 10 ? 2 : 1;
    } else if (['pasillo', 'lavadero', 'exterior'].includes(r.tipo)) out.centros = 1;
    if (['dormitorio', 'living', 'comedor', 'estar'].includes(r.tipo)) out.enchufes = perim ? Math.ceil(perim / 8) : 0;
    if (r.tipo === 'cocina') out.enchufes = 3;
    if (r.tipo === 'lavadero') out.enchufes = 1;
    out.ref = 'RIC N°10, 5.2.2';
  } else {
    out.lux = luxRecinto(tipoInst, r.tipo);
    if (r.tipo === 'oficina' || (tipoInst === 'oficina' && ['local', 'sala', 'estar'].includes(r.tipo))) {
      out.enchufes = area ? (area < 40 ? Math.ceil(perim / 6) : 5 + 3 * Math.ceil((area - 40) / 40)) : 0;
      out.ref = 'RIC N°10, 5.3';
    } else if (r.tipo === 'aula') {
      // Salas de clases: mínimo 3 enchufes triples (4.3.3); el punto 4.3.6 (1 cada 5 m²) excluye las salas de clases
      out.enchufes = 3;
      out.ref = 'RIC N°11, 4.3.3 (salas de clases)';
    } else if (tipoInst === 'comercio') {
      // Locales comerciales: 1 enchufe triple por cada 15 m² o fracción del local, mínimo 3. La regla es para el local
      // completo, no por recinto: aquí solo se sugiere cuántos poner en la sala de ventas.
      if (r.tipo === 'local') out.enchufesSug = area ? Math.ceil(area / 15 - 1e-9) : 3;
      out.ref = 'RIC N°10, 5.3';
      out.enchufesLocal = true;
    }
  }
  if (r.tipo === 'bano') out.notas.push('Respeta los volúmenes 0 a 3 del baño: sin enchufes ni interruptores en volúmenes 0, 1 y 2, y equipos IPX4 en volúmenes 1 y 2 (RIC N°11, sección 6).');
  if (r.tipo === 'exterior') out.notas.push(tipoInst === 'vivienda'
    ? 'Equipos exteriores IP44 o más bajo alero e IP54 o más expuestos a la lluvia (RIC N°10, 5.2.4), con protección UV si les da el sol (RIC N°10, 5.2.5).'
    : 'Analogía: equipos exteriores IP44 o más bajo alero e IP54 o más expuestos a la lluvia, con protección UV si les da el sol (RIC N°10, 5.2.4 y 5.2.5, que están en la sección de viviendas). Los tableros sí lo exigen en todo recinto (RIC N°02, 6.1.21.3).');
  return out;
}

// Enchufes del local comercial completo: 1 triple por cada 15 m² o fracción, mínimo 3 (RIC N°10, 5.3)
export const enchufesLocalComercial = (area) => Math.max(3, Math.ceil((area || 0) / 15 - 1e-9));

// ---------- Selección de materiales ----------
const CAJAS_400 = 'Cajas de derivación de 400 cm³ o menos: 12 conductores de hasta 8,37 mm² como máximo y 5 entradas. Con conductores más gruesos se deja libre el 25 % del volumen (RIC N°10, 5.1.2.14).';
export function materiales({ tipo, canalizaciones = [], canalAlimentador = '', costero = false, explosivo = false }) {
  const reunion = TIPOS_INSTALACION[tipo]?.reunion;
  const conductores = [];
  const canal = [];
  const generales = [];

  const prov = provisorioDe(tipo);
  if (prov) {
    conductores.push({ uso: 'Circuitos y alimentador', tipo: prov === 'feria'
      ? 'Cordón o cable multiconductor flexible para uso extrapesado; en exteriores, apto para lugares mojados y resistente a la luz solar (RIC N°11, 17.3.2, 17.3.6 y 17.4.5.6). Por ejemplo H07RN-F (RIC N°04, tabla 4.2: apto para exteriores e instalaciones provisionales).'
      : 'Cable 450/750 V con cubierta de policloropreno o similar, apto para servicio móvil (RIC N°11, 16.4.4.3), por ejemplo H07RN-F (RIC N°04, tabla 4.2: apto para instalaciones provisionales).', ref: prov === 'feria' ? 'RIC N°11, 17.3.2' : 'RIC N°11, 16.4.4.3' });
    if (canalizaciones.includes('subterraneo') || canalAlimentador === 'subterraneo') conductores.push({ uso: 'Tramos en ducto subterráneo', tipo: `Cable multiconductor RV-K 0,6/1 kV: la tabla 4.2 del RIC N°04 lo da como apto para subterráneo y no dice lo mismo del H07RN-F.${prov === 'feria' ? ' El alimentador va en cable multiconductor adecuado al uso, también el subterráneo (RIC N°11, 17.4.1.6).' : ' Criterio: en faenas el 16.4.4.3 pide cubierta de policloropreno y servicio móvil en acometidas e instalaciones exteriores, sin distinguir las enterradas; confírmalo con la SEC o lleva ese tramo a la vista.'}`, ref: 'RIC N°04, tabla 4.2' });
    if (prov === 'feria') conductores.push({ uso: 'Prohibidos', tipo: 'Conductores desnudos y monopolares de menos de 10 mm² (RIC N°11, 17.3.2): no se cablea con H07V-K ni THHN dentro de tubo.', ref: 'RIC N°11, 17.3.2' });
    canal.push({
      titulo: 'Instalación provisoria',
      items: [
        `A la vista, con los sistemas del RIC N°04 sección 7, salvo los tendidos subterráneos (RIC N°11, ${prov === 'feria' ? '17.4.5.1' : '16.4.4.1'}).`,
        'Tubería: el RIC no pide «EMT» ni «galvanizada» por nombre, sino un código mínimo impreso en la tubería (RIC N°04, 7.16.1.9). Metálica rígida sobrepuesta: 432211542010; en el exterior en ambientes húmedos o mojados con agentes químicos activos, o en zonas costeras, 432211544010 (anexo 4.12). El 9.º dígito es la corrosión: 2 protección media (placa electrozincada) y 4 alta (galvanizado en caliente o acero inoxidable) (anexo 4.11).',
        tipo === 'carro' ? 'Criterio: en el carro, galvanizada en caliente afuera y bajo el chasis; adentro sirve EMT si su código impreso cumple y se arma con uniones de compresión estancas. En la costa, galvanizada también adentro. Conexión final a cada equipo con tubería metálica flexible estanca conectada a tierra (RIC N°04, 7.16.2.4 y 7.16.2.6); el RIC no trata la vibración.' : null,
        'Tubería metálica conectada a tierra con continuidad asegurada, sin usarla como conductor de protección ni de neutro (RIC N°04, 7.16.2.4 y 7.16.2.5), con todos los conductores del circuito en el mismo tubo (7.16.2.1).',
        'Cable multiconductor dentro de tubo: el llenado sale de la tabla 4.21 (RIC N°04, 7.16.1.14). En la app: por eso no se propone un diámetro de ducto para estos circuitos.',
        prov === 'feria' ? 'Cajas de unión o derivación IP45 o más (RIC N°11, 17.4.5.8), una en cada punto de conexión, salida, interruptor o unión (17.3.9).' : 'Equipos y cajas a la intemperie IP45 como mínimo (RIC N°11, 16.3.5).',
        prov === 'feria' ? 'Enchufes tipo toma industrial (RIC N°11, 17.3.16). Criterio: base macho empotrada IEC 60309 en el tablero o el carro (azul 2P+T a 230 V o roja 3P+N+T a 400 V), nunca un cable con pines vivos.' : null,
        'Pasacables de resistencia a la compresión y al impacto «muy fuerte» donde el cable cruza pasos o va por el suelo (RIC N°11, 17.4.5.3 y 16.4.4.5).',
      ].filter(Boolean),
    });
  } else if (reunion) {
    conductores.push({ uso: 'Circuitos finales', tipo: 'H07Z1-U / H07Z1-K (libre de halógenos, 70 °C)', ref: 'RIC N°04, tabla 4.2' });
    conductores.push({ uso: 'Alimentadores y subalimentadores', tipo: 'RZ1-K (libre de halógenos, 90 °C, 0,6/1 kV)', ref: 'RIC N°04, tabla 4.2' });
    conductores.push({ uso: 'Circuitos de emergencia y seguridad contra incendio', tipo: 'RZ1-K (AS+) resistente al fuego', ref: 'RIC N°04, tabla 4.2' });
    generales.push('Lugar de reunión de personas: conductores, tuberías, bandejas y cajas no metálicas deben ser retardantes de llama, no propagadores de incendio, de baja emisión de humos, libres de halógenos y de baja toxicidad. Las canalizaciones metálicas se consideran aptas (RIC N°04, 5.5, 5.6 y 5.12.1).');
    generales.push('Excepción: en circuitos finales embutidos con barrera térmica F90 (F120 en edificios de más de 5 pisos) se pueden usar ductos no metálicos comunes. No aplica a alimentadores ni circuitos de emergencia (RIC N°04, 5.7).');
  } else {
    conductores.push({ uso: 'Circuitos finales en ambiente seco', tipo: 'H07V-U / H07V-K (70 °C) o THHN (90 °C)', ref: 'RIC N°04, tabla 4.2' });
    conductores.push({ uso: 'Alimentadores y subalimentadores', tipo: 'THHN / THWN-2 en ducto, o RV-K (0,6/1 kV)', ref: 'RIC N°04, tabla 4.2' });
  }
  if (explosivo) {
    generales.push('Ambiente explosivo: en las áreas clasificadas, los cables fijos son de 450/750 V como mínimo en tubería metálica rígida o flexible, o tienen protección mecánica propia: aislación mineral con cubierta metálica, o armadura de alambre de acero galvanizado (RIC N°12, 11.1.2 y 11.2.1). La tubería es de compresión y de impacto «fuerte», código 4 (tabla 12.1); la metálica va conectada a tierra (11.3.4). En la app: los conductores y tuberías de esta lista son los de una instalación convencional, así que en esas áreas cámbialos por estos.');
    generales.push('Ambiente explosivo: donde una canalización pasa de una zona a otra, o a un lugar no peligroso, se impide el paso de gases, vapores o líquidos inflamables, por ejemplo con sellos (RIC N°12, 11.1.6).');
  }
  if (tipo === 'salud') generales.push('Centro asistencial: los circuitos finales de los grupos 0 y 1 llevan diferencial tipo A de hasta 30 mA (RIC N°11, 3.8.1.1). En el grupo 2, los equipos electromédicos y de soporte vital del área del paciente van con sistema IT médico: transformador de aislación y vigilante de aislamiento (3.8.3.1 y 3.8.3.2). En la app: se dimensiona en la calculadora Sistema IT médico.', 'Centro asistencial: clasifica los consumos por grupos de continuidad de servicio y considera sistemas de emergencia (RIC N°11 sección 3 y RIC N°08). Requiere estudio de selectividad.');

  if (canalizaciones.includes('embutido')) canal.push({
    titulo: CANALIZACIONES.embutido,
    items: [
      'Tubería no metálica rígida o curvable (conduit) con las características de la tabla 4.25; si va en hormigón, la tabla 4.26 (compresión fuerte).',
      'Dejar la tubería recubierta por una capa de 1 cm de espesor como mínimo (RIC N°04, 7.16.5.3).',
      'Recorridos verticales u horizontales: a 0,30 m del cielo o 0,20 m del piso (RIC N°04, 7.16.3.3).',
      'Cambios de dirección con curvas, o con codos y "T" que tengan tapa de registro (7.16.5.5).',
      reunion ? 'Tubería y cajas libres de halógenos, salvo la excepción del punto 5.7.' : 'Cajas de derivación no propagadoras de la llama, con un máximo de 50% de las entradas ocupadas (5.12).',
      CAJAS_400,
    ],
  });
  if (canalizaciones.includes('vista')) canal.push({
    titulo: CANALIZACIONES.vista,
    items: [
      'Tubería preferentemente rígida (PVC conduit o metálica tipo EMT/galvanizada) según la tabla 4.23, fijada con abrazaderas (RIC N°04, 7.16.4).',
      'Soportes: tubería metálica cada 1,5 m como máximo (7.16.4.4); PVC de 16 a 25 mm cada 1,2 m, de 32 a 63 mm cada 1,5 m y de 75 a 90 mm cada 1,8 m (tabla 4.24), con abrazaderas a 0,4 m de cajas, tableros y extremos de la tubería (7.16.4.5).',
      'Molduras o bandejas livianas: solo a la vista en recintos secos y limpios, a 0,20 m o más del piso, IP 4X e IK 07 (7.7.2 y 7.7.5).',
      'Las tuberías metálicas se conectan a tierra y no se usan como conductor de protección ni neutro (7.16.2.4 y 7.16.2.5).',
      reunion ? 'Molduras, tuberías y cajas no metálicas libres de halógenos (5.5).' : 'Con conductores aislados sin cubierta (H07V, THHN) siempre usar tubería o moldura, nunca fijación directa (tabla 4.8).',
      canalizaciones.includes('embutido') ? null : CAJAS_400,
    ].filter(Boolean),
  });
  if (canalizaciones.includes('intemperie')) canal.push({
    titulo: CANALIZACIONES.intemperie,
    items: [
      'Tubería metálica galvanizada, o PVC marcada en forma indeleble como apta para radiación solar. El PVC común no puede quedar expuesto al sol (RIC N°04, 7.16.3.2 c).',
      'Conductores: dentro de ducto con humedad, THWN-2, RV-K o RZ1-K; al aire libre, RV, RV-K, RZ1 o RZ1-K (tabla 4.2), resistentes al sol si quedan expuestos (7.1.3.3 y 7.7.2).',
      'Tableros IP44 bajo techo e IP54 a la intemperie (RIC N°02, 6.1.21.3). Enchufes, interruptores y luminarias IP44 bajo alero e IP54 expuestos a lluvia (RIC N°10, 5.2.4, sección de viviendas; en otros recintos es analogía).',
      costero ? 'Zona costera o ambiente agresivo: canalización metálica con protección a la corrosión alta, código 4 (notas de las tablas 4.23 y 4.27).' : 'En zona costera o con agentes químicos, la canalización metálica debe tener protección alta contra la corrosión (código 4).',
    ],
  });
  if (canalizaciones.includes('subterraneo')) canal.push({
    titulo: CANALIZACIONES.subterraneo,
    items: [
      'Ductos según la tabla 4.28 (PVC o HDPE para uso subterráneo), diámetro mínimo 25 mm (RIC N°04, 7.9.7.1).',
      'Profundidad mínima hasta la parte superior del ducto: 0,45 m en zonas peatonales o jardines, y 0,80 m con tránsito vehicular, con protección mecánica (7.9.7.2).',
      'Cama de arena y pendiente mínima de 0,25% hacia las cámaras; cámaras tipo A, B o C según el punto 7.9.8.4 (7.9.7.3).',
      'Conductores aptos para subterráneo: RV-K o RZ1-K. No se aceptan H07V ni THHN en ductos subterráneos con cámaras a la intemperie (tabla 4.2 y 7.9.1).',
      'No se permite enterrar cables directamente, salvo en industrias con personal calificado permanente, a 1 m de profundidad (7.9.3).',
    ],
  });
  return { conductores, canal, generales };
}

// Texto del tubo que une el medidor con el primer tablero (RIC N°01, 7.15). d: resultado de ductoDesdeMedidor (null si el
// alimentador es un cordón o cable multiconductor); S: sección de la fase.
export function textoDuctoMedidor(d, S) {
  const mm2 = (x) => `${String(x).replace('.', ',')} mm²`;
  const regla = 'el diámetro del tubo debe permitir ampliar al doble la sección instalada y nunca ser menor de 32 mm (RIC N°01, 7.15)';
  if (!d) return `Si este tramo une el medidor con el primer tablero y va en tubo, ${regla}.`;
  if (!d.d) return `Entre el medidor y el primer tablero, ${regla}. Ningún tubo de las tablas admite el doble de ${mm2(S)}: usa bandeja o escalerilla, o reparte el alimentador en varios tubos con conductores en paralelo.`;
  return `Entre el medidor y el primer tablero, ${regla}. ${d.dHoy < d.d ? `Para ${mm2(S)} bastaría Ø ${d.dHoy} mm; con Ø ${d.d} mm caben` : `En Ø ${d.d} mm caben`} los mismos conductores con las fases en ${mm2(d.Sfuturo)} (RIC N°04, ${d.metodo.replace(/ \((.*)\)$/, ': $1')}). Criterio: se toma la sección normalizada que llega al doble o la pasa.`;
}

// ---------- Conductor según instalación (RIC N°04, tabla 4.2 y punto 5.5) ----------
export function conductorPara(tipoInst, canal, rol) {
  // Provisorios: solo cable multiconductor o cordón (RIC N°11, 17.3.2, 17.4.1.6 y 17.4.5.6; en faenas, 16.4.4.3). En ducto
  // subterráneo la tabla 4.2 del RIC N°04 no describe el H07RN-F como apto, y sí el RV-K.
  if (provisorioDe(tipoInst)) {
    return canal === 'subterraneo'
      ? { nombre: 'Cable multiconductor RV-K 0,6/1 kV', familia: 'fuerza', tipo: 90, multi: true }
      : { nombre: 'Cordón multiconductor H07RN-F (o equivalente)', familia: 'fuerza', tipo: 70, multi: true };
  }
  const reunion = TIPOS_INSTALACION[tipoInst]?.reunion;
  const exterior = canal === 'intemperie' || canal === 'subterraneo';
  if (rol === 'alimentador' || exterior) {
    return reunion
      ? { nombre: 'RZ1-K 0,6/1 kV (libre de halógenos)', familia: 'fuerza', tipo: 90 }
      : { nombre: 'RV-K 0,6/1 kV', familia: 'fuerza', tipo: 90 };
  }
  return reunion
    ? { nombre: 'H07Z1-K (libre de halógenos)', familia: 'dom', tipo: 70 }
    : { nombre: 'H07V-K (o THHN)', familia: 'dom', tipo: 70 };
}

// ---------- Cálculo del proyecto ----------
const mismoGrupoCocina = (t) => t === 'cocina' || t === 'lavadero';

function empaquetar(items, capW) {
  // items: [{nombre, W, n, k, clase, ri}] -> circuitos [{W, partes:[]}]
  const circs = [];
  let cur = null;
  for (const it of items) {
    let restN = it.n;
    const wUnit = it.W / it.n;
    while (restN > 0) {
      if (!cur || cur.W + wUnit > capW + 1e-9) { cur = { W: 0, partes: [] }; circs.push(cur); }
      const caben = Math.max(1, Math.floor((capW - cur.W) / wUnit + 1e-9));
      const cant = Math.min(restN, caben);
      cur.W += cant * wUnit;
      const ult = cur.partes[cur.partes.length - 1];
      if (ult && ult.nombre === it.nombre && ult.k === it.k) ult.n += cant;
      else cur.partes.push(parteDe(it, cant));
      restN -= cant;
    }
  }
  return circs;
}

// Una parte de circuito: cuántas unidades de una carga (centros, enchufes o un equipo) lleva
function parteDe(it, n) {
  const x = { nombre: it.nombre, n, w: it.W / it.n };
  for (const c of ['k', 'clase', 'ri', 'cocina', 'motor', 'horno', 'punto', 'portatil']) if (it[c] != null) x[c] = it[c];
  return x;
}

function siguienteProteccion(I, min = 10) {
  return PROTECCIONES.find((x) => x >= Math.max(I, min)) ?? null;
}

const METODO_CANAL = { embutido: 'A1', vista: 'B1', intemperie: 'B1', subterraneo: 'D1' };

// Tipo de cable y método con que se calcula el alimentador. El cordón H07RN-F de los provisorios tiene su tabla propia, la
// 4.5 del RIC N°04, que solo da valores al aire (método E). Criterio: como va canalizado (RIC N°11, 17.4.5.1 y 16.4.4.1),
// se calcula dentro de tubería con la columna de 70 °C de la tabla 4.4, porque el RIC no trae un multiconductor de 70 °C en
// tubería (B2): B1 da lo mismo que la IEC 60364-5-52 con dos conductores cargados (monofásico) y A1 no pasa del valor con
// tres (trifásico).
export function cableAlimentador(tipoInst, canal, tri) {
  const c = conductorPara(tipoInst, canal, 'alimentador');
  const metodo = METODO_CANAL[canal] || 'B1';
  if (c.tipo === 90) return { tipo: 90, metodo };
  return { tipo: 70, metodo: tri ? 'A1' : metodoValido(70, metodo), cordon: true };
}

const CAP_LUZ = 0.9 * 10 * V_MONO; // 10 A, centros al 90% (RIC N°10, 5.1.4.4)
const CAP_ENCH = 0.9 * 16 * V_MONO;
const HORNO = /horno|cocina|encimera/i;
const COMERCIAL = ['comercio', 'oficina', 'bodega', 'industrial'];

function circuitosAutomaticos({ luces, enchufesGen, enchufesCocina, equipos, recintos, p }) {
  const circuitos = [];
  for (const c of empaquetar(luces, CAP_LUZ)) circuitos.push({ tipo: 'Iluminación', W: c.W, In: 10, curva: 'B', S: 1.5, partes: c.partes });
  for (const c of empaquetar(enchufesGen, CAP_ENCH)) circuitos.push({ tipo: 'Enchufes', W: c.W, In: 16, curva: 'C', S: 2.5, partes: c.partes });
  if (p.tipo === 'vivienda' && (enchufesCocina.length || recintos.some((r) => mismoGrupoCocina(r.tipo)))) {
    const cs = empaquetar(enchufesCocina.length ? enchufesCocina : [{ nombre: 'Cocina/lavadero', n: 1, W: W_ENCHUFE_DEFECTO, clase: 'ench', cocina: true }], CAP_ENCH);
    for (const c of cs) circuitos.push({ tipo: 'Enchufes cocina y lavadero (exclusivo)', W: c.W, In: 16, curva: 'C', S: 2.5, partes: c.partes });
  }
  for (const e of equipos) {
    if (e.W >= 1500 || e.dedicado) {
      circuitos.push({ tipo: 'Equipo dedicado', W: e.W, In: 16, curva: e.motor ? 'D' : 'C', S: null, partes: [parteDe(e, 1)] });
    } else {
      // Equipos menores se suman a un circuito de enchufes generales con espacio
      const dest = circuitos.find((c) => c.tipo === 'Enchufes' && c.W + e.W <= CAP_ENCH);
      if (dest) { dest.W += e.W; dest.partes.push(parteDe(e, 1)); }
      else circuitos.push({ tipo: 'Enchufes', W: e.W, In: 16, curva: 'C', S: 2.5, partes: [parteDe(e, 1)] });
    }
  }
  return circuitos;
}

// Texto de una parte de circuito: "Living: 2 centros", "Cocina: 3 enchufes" o el nombre del equipo
export function textoParte(x) {
  const pl = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`;
  if (x.clase === 'luz') return `${x.nombre}: ${pl(x.n, 'centro')}`;
  if (x.clase === 'ench') return `${x.nombre}: ${pl(x.n, 'enchufe')}`;
  if (x.clase === 'eq') return x.nombre;
  return `${x.nombre}${x.n > 1 ? ` (${x.n})` : ''}`;
}

// Tipo de un circuito según lo que lleva
export function tipoSegunCarga(partes, tipoInst) {
  const cl = new Set(partes.map((x) => x.clase));
  if (cl.size === 1 && cl.has('luz')) return 'Iluminación';
  if (cl.size === 1 && cl.has('eq')) return partes.length === 1 ? 'Equipo dedicado' : 'Equipos';
  if (!cl.has('luz')) {
    const cocina = tipoInst === 'vivienda' && partes.some((x) => x.cocina) && partes.every((x) => x.cocina || (x.clase === 'eq' && !x.punto));
    return cocina ? 'Enchufes cocina y lavadero (exclusivo)' : 'Enchufes';
  }
  return cl.has('ench') ? 'Iluminación y enchufes' : 'Iluminación y equipos';
}

/**
 * Ordena los circuitos que armó la persona contra las cargas actuales.
 * manual: { lista: [{ nombre, cargas: { clave: cantidad } }], libres: { clave: cantidad } }.
 * Lo que ya no existe se descarta; si una carga creció (o es nueva), lo que falta va al circuito que ya tiene más
 * de ella, y si ninguno la tiene queda sin circuito.
 */
export function conciliarCircuitos(manual, cargas) {
  const porK = new Map(cargas.map((c) => [c.k, c]));
  const lista = (manual?.lista || []).map((m) => ({ nombre: String(m?.nombre || ''), cargas: {} }));
  const libres = {};
  const asignado = new Map();
  const tomar = (dest, k, n0) => {
    const c = porK.get(k); if (!c) return;
    const ya = asignado.get(k) || 0;
    const t = Math.min(Math.max(0, Math.floor(Number(n0) || 0)), c.n - ya);
    if (t > 0) { dest[k] = (dest[k] || 0) + t; asignado.set(k, ya + t); }
  };
  (manual?.lista || []).forEach((m, i) => { for (const [k, n] of Object.entries(m?.cargas || {})) tomar(lista[i].cargas, k, n); });
  for (const [k, n] of Object.entries(manual?.libres || {})) tomar(libres, k, n);
  for (const c of cargas) {
    const falta = c.n - (asignado.get(c.k) || 0);
    if (falta <= 0) continue;
    let mejor = null;
    for (const x of lista) if ((x.cargas[c.k] || 0) > (mejor?.cargas[c.k] || 0)) mejor = x;
    const dest = mejor ? mejor.cargas : libres;
    dest[c.k] = (dest[c.k] || 0) + falta;
  }
  return { lista, libres };
}

function circuitosManuales(manual, cargas, p) {
  const out = [];
  manual.lista.forEach((m, i) => {
    // Las partes siguen el orden de las cargas: luces, enchufes y equipos
    const partes = cargas.filter((c) => m.cargas[c.k] > 0).map((c) => parteDe(c, m.cargas[c.k]));
    if (!partes.length) return;
    const W = partes.reduce((a, x) => a + x.n * x.w, 0);
    const c = { manual: true, mi: i, tipo: tipoSegunCarga(partes, p.tipo), W, S: null, partes };
    if (m.nombre.trim()) c.nombre = m.nombre.trim();
    out.push(c);
  });
  return out;
}

// Pasa los circuitos que propuso la app al formato editable
export function manualDesdeAutomaticos(r) {
  return {
    lista: (r.circuitos || []).map((c) => {
      const cargas = {};
      for (const x of c.partes || []) if (x.k) cargas[x.k] = (cargas[x.k] || 0) + x.n;
      return { nombre: c.nombre || '', cargas };
    }),
    libres: {},
  };
}

/**
 * Mueve cargas entre circuitos editados (modifica m). desde/hacia: índice del circuito, 'libre' (sin circuito)
 * o, solo en hacia, 'nuevo' (crea un circuito al final). cant: cuántas unidades (por defecto todas).
 */
export function moverCarga(m, desde, k, cant, hacia) {
  const src = desde === 'libre' ? m.libres : m.lista[desde]?.cargas;
  if (!src) return false;
  const tiene = src[k] || 0;
  const t = Math.min(cant == null ? tiene : Math.max(1, Math.floor(cant)), tiene);
  if (!t) return false;
  let dst;
  if (hacia === 'nuevo') { m.lista.push({ nombre: '', cargas: {} }); dst = m.lista[m.lista.length - 1].cargas; }
  else dst = hacia === 'libre' ? m.libres : m.lista[hacia]?.cargas;
  if (!dst || dst === src) return false;
  src[k] = tiene - t; if (!src[k]) delete src[k];
  dst[k] = (dst[k] || 0) + t;
  return true;
}

// Automático de referencia según lo que lleva el circuito (RIC N°10, 5.1.4.1, 5.1.4.2 y 5.1.4.4)
function proteccionCircuito(c, tipoInst) {
  c.motor = c.partes.some((x) => x.clase === 'eq' && x.motor);
  const soloEquipos = c.tipo === 'Equipo dedicado' || c.tipo === 'Equipos';
  if (c.tipo === 'Equipo dedicado') c.In = siguienteProteccion((c.W * 1.1) / V_MONO, 16);
  else c.In = siguienteProteccion(c.W / (0.9 * V_MONO), c.tipo === 'Iluminación' ? 10 : 16) ?? PROTECCIONES[PROTECCIONES.length - 1];
  c.curva = c.tipo === 'Iluminación' ? 'B' : soloEquipos && c.motor ? 'D' : 'C';
  // Ferias y eventos: todas las termomagnéticas cortan a la vez sus polos activos y el neutro (RIC N°11, 17.4.2.4)
  c.polos = provisorioDe(tipoInst) === 'feria' ? (c.trifasico ? 4 : 2) : c.trifasico ? 3 : 1;
}

const fmtW = (w) => Math.round(w).toLocaleString('es-CL');
const conEnchufes = (c) => c.partes.some((x) => x.clase === 'ench');

// Avisos del RIC para un circuito. No bloquean el cálculo.
function avisosCircuito(c, tipoInst) {
  const out = [];
  if (c.tipo === 'Iluminación' && c.In > 10) out.push(`Con ${fmtW(c.W)} W pasa del 90 % de un automático de 10 A (${fmtW(CAP_LUZ)} W), por eso queda en ${c.In} A. Para dejarlo en 10 A con 1,5 mm², pasa centros a otro circuito (RIC N°10, 5.1.4.4).`);
  if (conEnchufes(c) && c.In > 16) out.push(`Con ${fmtW(c.W)} W pasa del 90 % de un automático de 16 A (${fmtW(CAP_ENCH)} W). Los enchufes de 10/16 A no pueden quedar con una protección mayor que su corriente (RIC N°10, 5.1.2.9): divide el circuito en vez de subir el automático (5.1.4.4).`);
  if (c.tipo === 'Equipo dedicado' && c.In > 16) out.push(`Con automático de ${c.In} A no sirve un enchufe de 10/16 A: el módulo no puede ser de menos corriente que la protección (RIC N°10, 5.1.2.9). Usa un enchufe de ${c.In > 32 ? 'mayor corriente' : '32 A'} o conexión fija en caja.`);
  if (tipoInst === 'vivienda') {
    const cocina = c.partes.filter((x) => x.cocina);
    if (cocina.length && c.tipo !== 'Enchufes cocina y lavadero (exclusivo)') out.push('Los enchufes de cocina y lavadero deben ir en un circuito exclusivo de 16 A o más (RIC N°10, 5.2 d).');
    for (const h of c.partes.filter((x) => x.clase === 'eq' && x.horno)) {
      if (c.partes.length > 1) out.push(`${h.nombre}: el horno o cocina eléctrica necesita un circuito independiente de 16 A o más (RIC N°10, 5.2 e).`);
    }
  }
  if ((COMERCIAL.includes(tipoInst) || tipoInst === 'salud') && c.partes.some((x) => x.clase === 'luz') && conEnchufes(c)) out.push(tipoInst === 'salud'
    ? 'En recintos asistenciales la iluminación y los enchufes van en circuitos exclusivos, separados (RIC N°11, 3.5.3).'
    : 'En locales comerciales, oficinas e industrias la iluminación y los enchufes van en circuitos exclusivos, separados (RIC N°10, 5.3).');
  for (const e of c.partes.filter((x) => x.clase === 'eq' && x.punto && !(tipoInst === 'vivienda' && x.horno))) {
    if (c.partes.length > 1) out.push(`${e.nombre} (${fmtW(e.w)} W) conviene dejarlo en un circuito propio: desde 1.500 W la app lo separa de los demás.`);
  }
  return out;
}

export function calcularInstalacion(p) {
  const tipoInfo = TIPOS_INSTALACION[p.tipo];
  const faltantes = [];
  const avisos = [];
  const tri = p.sistema === 'tri';
  const recintos = (p.recintos || []).filter((r) => r && r.tipo);
  if (!recintos.length) faltantes.push('Agrega al menos un recinto con su superficie.');

  // Cargas por recinto
  const luces = [];
  const enchufesGen = [];
  const enchufesCocina = [];
  const detalleRecintos = [];
  const areaTotal = p.areaTotal || recintos.reduce((a, r) => a + (r.area || 0), 0);
  // 1) Cantidades de cada recinto: lo indicado, el mínimo del RIC o, fuera de vivienda, la estimación por lux
  const filas = recintos.map((r, i) => {
    const mismos = recintos.filter((x) => x.tipo === r.tipo);
    const nombre = r.nombre || (mismos.length > 1 ? `${RECINTOS[r.tipo]} ${mismos.indexOf(r) + 1}` : RECINTOS[r.tipo]);
    const min = minimosRecinto(p.tipo, r);
    const est = min.lux ? estimarCentros(p.tipo, r) : null;
    const nC = r.centros ?? min.centros ?? est?.N ?? 0;
    const nE = r.enchufes ?? min.enchufes ?? min.enchufesSug ?? 0;
    return { r, i, nombre, min, est, nC, nE, extraE: 0 };
  });
  // 2) Local comercial: los enchufes se exigen para el local completo (1 por cada 15 m² o fracción, mínimo 3).
  // Si faltan y hay recintos sin cantidad indicada, se completan en el más grande (primero la sala de ventas).
  let enchufesLocal = null;
  if (p.tipo === 'comercio' && filas.length) {
    const req = enchufesLocalComercial(areaTotal);
    let tiene = filas.reduce((a, f) => a + f.nE, 0);
    if (tiene < req) {
      const cand = filas.filter((f) => f.r.enchufes == null && !['bano', 'exterior'].includes(f.r.tipo))
        .sort((x, y) => (y.r.tipo === 'local') - (x.r.tipo === 'local') || (y.r.area || 0) - (x.r.area || 0))[0];
      if (cand) { cand.extraE = req - tiene; cand.nE += cand.extraE; tiene = req; }
    }
    enchufesLocal = { area: areaTotal, req, tiene, ok: tiene >= req, ref: 'RIC N°10, 5.3' };
    if (!enchufesLocal.ok) avisos.push(`El local tiene ${tiene} enchufes y por sus ${fmtW(areaTotal)} m² necesita al menos ${req}: 1 por cada 15 m² o fracción del local, con un mínimo de 3 (RIC N°10, 5.3).`);
  }
  // 3) Avisos, verificación y cargas
  for (const { r, i, nombre, min, est, nC, nE, extraE } of filas) {
    const wC = r.wCentro || W_CENTRO_DEFECTO;
    const wE = r.wEnchufe || W_ENCHUFE_DEFECTO;
    if (!r.area) faltantes.push(`Superficie de "${nombre}" (sirve para verificar los mínimos de centros y enchufes).`);
    if (r.centros == null) {
      if (min.centros != null) avisos.push(`"${nombre}": no indicaste cantidad de centros, se usó el mínimo (${nC}).`);
      else if (est) {
        const lum = `${nC} luminaria${nC === 1 ? '' : 's'}`;
        avisos.push(est.supuestoW
          ? `"${nombre}": no indicaste centros ni potencia. Fuera de vivienda el RIC no fija una cantidad de centros, sino ${est.Em} lx (${est.ref}): con paneles LED de ${est.W} W (≈${fmtW(est.flujo)} lm) harían falta ${lum}. Para la potencia del circuito se consideraron ${W_CENTRO_DEFECTO} W por centro (RIC N°10, 5.1.4.5). Confírmalo en Iluminación con el flujo real.`
          : `"${nombre}": no indicaste centros. Fuera de vivienda el RIC no fija una cantidad de centros, sino ${est.Em} lx (${est.ref}): con luminarias de ${est.W} W (≈${fmtW(est.flujo)} lm) harían falta ${lum}. Confírmalo en Iluminación con el flujo real.`);
      }
      else avisos.push(`"${nombre}": no indicaste cantidad de centros y el RIC no fija una cantidad para este recinto: indícala para considerar su iluminación.`);
    }
    if (r.enchufes == null && nE) {
      if (extraE) avisos.push(`"${nombre}": no indicaste cantidad de enchufes, se usaron ${nE} para que el local completo cumpla 1 por cada 15 m² o fracción, con un mínimo de 3 (RIC N°10, 5.3).`);
      else if (min.enchufes != null) avisos.push(`"${nombre}": no indicaste cantidad de enchufes, se usó el mínimo (${nE}).`);
      else avisos.push(`"${nombre}": no indicaste cantidad de enchufes, se usaron ${nE}: 1 por cada 15 m² o fracción de esta sala (RIC N°10, 5.3).`);
    }
    if (r.wEnchufe > 0 && r.wEnchufe < W_ENCHUFE_DEFECTO && nE) avisos.push(`"${nombre}": ${fmtW(r.wEnchufe)} W por enchufe. El RIC considera 250 W por enchufe; usa menos solo si conoces la potencia de lo que se conectará (RIC N°10, 5.1.4.6).`);
    if (!r.wCentro && nC && !(r.centros == null && est)) avisos.push(`"${nombre}": sin potencia por luminaria, se consideraron ${W_CENTRO_DEFECTO} W (RIC N°10, 5.1.4.5).`);
    const bajoMin = [];
    if (r.centros != null && min.centros != null && r.centros < min.centros) bajoMin.push(`centros: tiene ${r.centros}, mínimo ${min.centros}`);
    if (r.enchufes != null && min.enchufes != null && r.enchufes < min.enchufes) bajoMin.push(`enchufes: tiene ${r.enchufes}, mínimo ${min.enchufes}`);
    // Nivel de iluminación estimado con las luminarias indicadas (solo si se conoce su potencia, o si la app las estimó)
    const lux = est ? { Em: est.Em, nombre: est.nombre, ref: est.ref, N: est.N, W: est.W, supuestoW: est.supuestoW, EmEst: (r.wCentro > 0 || r.centros == null) ? est.emCon(nC) : null } : (min.lux || null);
    const luxBajo = !!(lux && lux.EmEst != null && lux.EmEst < lux.Em);
    const rid = r.id || `i${i}`;
    if (nC) luces.push({ nombre, n: nC, W: nC * wC, k: `${rid}:c`, clase: 'luz', ri: i });
    if (nE) {
      const cocina = p.tipo === 'vivienda' && mismoGrupoCocina(r.tipo);
      (cocina ? enchufesCocina : enchufesGen).push({ nombre, n: nE, W: nE * wE, k: `${rid}:e`, clase: 'ench', ri: i, cocina });
    }
    detalleRecintos.push({ nombre, tipo: r.tipo, area: r.area, nC, wC, nE, wE, min, bajoMin, lux, luxBajo, centrosEstimados: r.centros == null && min.centros == null && !!est, enchufesAgregados: extraE });
  }

  const equipos = (p.equipos || []).map((e, j) => (e && e.W ? {
    nombre: e.nombre || 'Equipo', n: 1, W: e.W, k: `q:${e.id || `i${j}`}`, clase: 'eq', motor: !!e.motor,
    horno: HORNO.test(e.nombre || ''), punto: e.W >= 1500 || !!e.dedicado, dedicado: !!e.dedicado, portatil: !!e.portatil,
  } : null)).filter(Boolean);
  const Pluz = luces.reduce((a, x) => a + x.W, 0);
  const Penchufes = [...enchufesGen, ...enchufesCocina].reduce((a, x) => a + x.W, 0);
  const Pequipos = equipos.reduce((a, e) => a + e.W, 0);
  const Ptotal = Pluz + Penchufes + Pequipos;
  const cargas = [...luces, ...enchufesGen, ...enchufesCocina, ...equipos];
  const minCirc = areaTotal >= 30 ? 3 : 2;

  // Circuitos: los arma la app o los define la persona
  const manual = p.circuitosManual ? conciliarCircuitos(p.circuitosManual, cargas) : null;
  const circuitos = manual ? circuitosManuales(manual, cargas, p) : circuitosAutomaticos({ luces, enchufesGen, enchufesCocina, equipos, recintos, p });

  // Mínimo de circuitos en vivienda (RIC N°10, 5.2 b). Los automáticos se dividen; los manuales solo avisan.
  if (p.tipo === 'vivienda' && !manual) {
    while (circuitos.length && circuitos.length < minCirc) {
      const puntos = (c) => c.partes.reduce((s, x) => s + x.n, 0);
      const mayor = [...circuitos].sort((a, b) => puntos(b) - puntos(a))[0];
      const total = puntos(mayor);
      if (total < 2) break;
      // La mitad de los puntos (los últimos) pasa a un circuito nuevo del mismo tipo
      let mover = Math.floor(total / 2);
      const nuevas = [];
      for (let j = mayor.partes.length - 1; j >= 0 && mover > 0; j--) {
        const pa = mayor.partes[j];
        const t = Math.min(mover, pa.n);
        pa.n -= t; mover -= t;
        nuevas.unshift({ ...pa, n: t });
      }
      mayor.partes = mayor.partes.filter((x) => x.n > 0);
      const Wn = nuevas.reduce((a, x) => a + x.n * x.w, 0);
      mayor.W -= Wn;
      circuitos.push({ ...mayor, W: Wn, partes: nuevas });
    }
    if (circuitos.length < minCirc) avisos.push(`Una vivienda de ${areaTotal >= 30 ? '30 m² o más' : 'menos de 30 m²'} necesita al menos ${minCirc} circuitos (RIC N°10, 5.2 b).`);
  }

  // Sección y caída de cada circuito
  const Lcirc = p.largoCircuito || 15;
  const canalPrincipal = p.canalizaciones?.[0] || 'embutido';
  const metodoCirc = METODO_CANAL[canalPrincipal] === 'D1' ? 'B1' : METODO_CANAL[canalPrincipal];
  const pctMaxCirc = 5 - Math.min(3, p.pctAlimentador ?? 3);
  const fEx = p.explosivo ? F_EXPLOSIVO : 1;
  for (const c of circuitos) {
    const Ib = (c.W * 1.1) / V_MONO;
    proteccionCircuito(c, p.tipo);
    const Smin = c.tipo === 'Iluminación' ? 1.5 : 2.5; // RIC N°04, 5.4
    const porI = seccionPorCorriente({ I: c.In, tipo: 70, metodo: metodoCirc, temp: p.temp || 30, nConductores: 2, fEx });
    const SECC = [1.5, 2.5, 4, 6, 10, 16, 25, 35];
    let S = SECC.find((x) => x >= Math.max(Smin, porI?.S ?? Smin)) ?? 35;
    let cd = caidaTension({ sistema: 'mono', V: V_MONO, I: Ib, L: Lcirc, S, rho: RHO_CAIDA_CU, X: X_CAIDA });
    while (cd.pct > pctMaxCirc && SECC.find((x) => x > S)) {
      S = SECC.find((x) => x > S);
      cd = caidaTension({ sistema: 'mono', V: V_MONO, I: Ib, L: Lcirc, S, rho: RHO_CAIDA_CU, X: X_CAIDA });
    }
    const cond = conductorPara(p.tipo, canalPrincipal, 'circuito');
    // Un cable multiconductor en tubo ocupa otro porcentaje (tabla 4.21): el ducto se elige aparte
    const ducto = cond.multi ? null : dimensionarDucto([{ familia: cond.familia, S, n: 3 }], { subterraneo: canalPrincipal === 'subterraneo' });
    Object.assign(c, { Ib, S, caida: cd.pct, Sminima: Smin, conductor: cond.nombre, ducto });
    c.avisos = avisosCircuito(c, p.tipo);
  }

  // Avisos generales de los circuitos editados a mano (no bloquean)
  const avisosCirc = [];
  if (manual) {
    circuitos.forEach((c, i) => { c.id = `C${i + 1}`; });
    const sin = Object.values(manual.libres).reduce((a, n) => a + n, 0);
    if (sin) avisosCirc.push(`Hay ${sin === 1 ? '1 punto o equipo' : `${sin} puntos o equipos`} sin circuito: no se consideran en las protecciones, el tablero, el diagrama ni los materiales.`);
    if (p.tipo === 'vivienda' && circuitos.length < minCirc) avisosCirc.push(`Una vivienda de ${areaTotal >= 30 ? '30 m² o más' : 'menos de 30 m²'} necesita al menos ${minCirc} circuitos y tienes ${circuitos.length} (RIC N°10, 5.2 b).`);
    if (p.tipo === 'vivienda' && enchufesCocina.length && !circuitos.some((c) => c.tipo === 'Enchufes cocina y lavadero (exclusivo)')) avisosCirc.push('Falta un circuito exclusivo para los enchufes de cocina y lavadero, de 16 A o más (RIC N°10, 5.2 d).');
  }

  // Fases en trifásico: balance simple
  if (tri) {
    const fases = { L1: 0, L2: 0, L3: 0 };
    for (const c of [...circuitos].sort((a, b) => b.W - a.W)) {
      const f = Object.keys(fases).sort((a, b) => fases[a] - fases[b])[0];
      c.fase = f; fases[f] += c.W;
    }
    circuitos.fases = fases;
  }

  // Demanda (RIC N°03, Tabla 3.1). Se aplica a la potencia de alumbrado (luces + enchufes); equipos dedicados al 100%.
  const dem = demandaAlumbrado({ tipo: tipoInfo.demanda, kW: (Pluz + Penchufes) / 1000 });
  const kWdem = dem.total + Pequipos / 1000;
  const Vsis = tri ? V_TRI : V_MONO;
  const Idem = corrienteDesdePotencia({ P: kWdem * 1000, V: Vsis, fp: p.fp || 1, sistema: tri ? 'tri' : 'mono' });
  // Con fases desbalanceadas, la fase más cargada manda
  let Idis = Idem;
  if (tri && circuitos.fases) {
    const maxFase = Math.max(...Object.values(circuitos.fases));
    const factor = kWdem * 1000 / Ptotal || 1;
    Idis = Math.max(Idem, (maxFase * factor) / V_MONO);
  }
  const minGeneral = p.tipo === 'vivienda' ? 25 : 10; // RIC N°10, 5.2
  const InGeneral = siguienteProteccion(Idis, minGeneral);

  // Alimentador
  const canalAlim = p.canalAlimentador || canalPrincipal;
  const cableAlim = cableAlimentador(p.tipo, canalAlim, tri);
  const condAlim = conductorPara(p.tipo, canalAlim, 'alimentador');
  // Neutro del alimentador. En trifásico, con cargas no lineales (LED, computadores, variadores) y sin filtros de
  // armónicos, 50 % mayor que la fase. p.neutro: 'nl' (o sin dato) | 'dist' (filtros repartidos o en cada carga) | 'lin'
  const neutro = tri ? neutroMinimoRIC({ noLineal: p.neutro !== 'lin', filtros: p.neutro === 'dist' ? 'dist' : 'no' }) : { k: 1, punto: 'RIC N°03, 6.4.1' };
  let alimentador = null;
  if (p.largoAlimentador && InGeneral) {
    const datosAlim = {
      sistema: tri ? 'tri' : 'mono', uso: 'alimentador', I: InGeneral, V: Vsis, L: p.largoAlimentador, fp: p.fp || 1,
      pctMax: p.pctAlimentador ?? 3, tipo: cableAlim.tipo, metodo: cableAlim.metodo, temp: cableAlim.metodo === 'D1' ? 20 : p.temp || 30, nConductores: tri ? 3 : 2, fEx,
      // Los mismos valores con que se muestra la caída: si se elige con otros, la sección puede quedar corta
      rho: RHO_CAIDA_CU, X: X_CAIDA, lista: SECCIONES_MM2,
    };
    // En un cordón o cable multiconductor todos los conductores son iguales y manda el neutro. Criterio: se usa el cable
    // cuya sección llega a 1,5 veces la que piden las fases
    const dimensionar = (datos) => {
      const a = dimensionarConductor(datos);
      const S = condAlim.multi && neutro.k > 1 && a.S ? seccionNormalizada(neutro.k * a.S, SECCIONES_MM2) : null;
      return S ? { ...a, Sfase: a.S, S, caida: caidaTension({ ...datos, S }), cap: capacidadCorregida({ ...datos, S }), Spe: seccionProteccion(S) } : a;
    };
    alimentador = dimensionar(datosAlim);
    // El mismo cordón al aire, con su tabla (RIC N°04, tabla 4.5)
    if (cableAlim.cordon) alimentador.alAire = dimensionar({ ...datosAlim, tipo: 60, metodo: 'E' });
  } else faltantes.push('Largo del alimentador, desde el empalme o medidor hasta el tablero.');
  if (alimentador?.S) {
    const Sd = alimentador.S;
    const Spe = alimentador.Spe;
    alimentador.Smm = Sd;
    alimentador.caidaMm = alimentador.caida.pct;
    alimentador.pctMax = p.pctAlimentador ?? 3;
    alimentador.SpeMm = Spe;
    alimentador.conductor = condAlim.nombre;
    alimentador.tipoCable = cableAlim.tipo; alimentador.metodo = cableAlim.metodo;
    const Sn = condAlim.multi ? Sd : seccionNormalizada(neutro.k * Sd, SECCIONES_MM2);
    alimentador.SnMm = Sn; alimentador.neutro = neutro;
    // Fases, neutro y protección en el mismo tubo, agrupados por sección
    const enTubo = new Map();
    for (const [S, n] of [[Sd, tri ? 3 : 1], [Sn ?? Sd, 1], [Spe, 1]]) enTubo.set(S, (enTubo.get(S) || 0) + n);
    alimentador.ducto = condAlim.multi ? null : ductoDesdeMedidor([...enTubo].map(([S, n]) => ({ familia: condAlim.familia, S, n })), { subterraneo: canalAlim === 'subterraneo' });
  }

  // Diferenciales: máximo 3 circuitos por diferencial (RIC N°10, 5.1.3.7)
  // En trifásico se agrupan por fase, para que cada diferencial bipolar quede en una sola fase.
  const DIFS = DIFS_IN;
  const diferenciales = [];
  const pendientes = tri ? ['L1', 'L2', 'L3'].flatMap((f) => circuitos.filter((c) => c.fase === f)).concat(circuitos.filter((c) => !c.fase)) : [...circuitos];
  // Si un diferencial agrupa varios circuitos, no puede cubrir el 100 % de la instalación (5.1.3.7):
  // con 3 circuitos o menos se reparten en al menos dos diferenciales.
  const maxPorDif = circuitos.length > 1 ? Math.min(3, circuitos.length - 1) : 1;
  // Provisorios a la intemperie (local mojado, RIC N°11 5.1 y 5.6.2): los circuitos que alimentan aparatos móviles o
  // portátiles van con 10 mA (5.6.1). Se consideran así los de enchufes y los de equipos marcados como portátiles.
  // Criterio: cada diferencial de 10 mA protege un solo circuito, para que la fuga normal de un equipo no corte los demás.
  const prov = provisorioDe(p.tipo);
  const intemperie = !!prov && p.intemperie !== false;
  const diez = (c) => intemperie && (conEnchufes(c) || c.partes.some((x) => x.clase === 'eq' && x.portatil));
  const tipoDif = tipoDifPorCC(prov === 'feria' ? p.cc : 'no');
  while (pendientes.length) {
    const fase = pendientes[0].fase;
    // Recintos educacionales: cada circuito de enchufes con su propio diferencial (RIC N°11, 4.3.5)
    const educ = recintos.some((r) => r.tipo === 'aula');
    const dedicado = (c) => (educ && conEnchufes(c)) || diez(c);
    let n = dedicado(pendientes[0]) ? 1 : pendientes.slice(0, maxPorDif).filter((c) => c.fase === fase).length;
    if (n > 1) n = pendientes.slice(0, n).findIndex(dedicado) > 0 ? pendientes.slice(0, n).findIndex(dedicado) : n;
    let grupo = pendientes.splice(0, n);
    const req = (g) => Math.min(g.reduce((a, c) => a + c.In, 0), InGeneral ?? Infinity);
    while (grupo.length > 1 && !DIFS.find((d) => d >= req(grupo))) pendientes.unshift(grupo.pop());
    // RIC N°02, 6.2.6: In del diferencial ≥ general de arriba, o ≥ suma de los automáticos que dependen de él
    const In = DIFS.find((d) => d >= req(grupo)) ?? null;
    const v = verificarDiferencial({ In, InArriba: InGeneral, InAbajo: grupo.map((c) => c.In) });
    diferenciales.push({ In, sens: diez(grupo[0]) ? 10 : 30, tipoDif, polos: tri && (grupo.some((c) => c.trifasico) || new Set(grupo.map((c) => c.fase)).size > 1) ? 4 : 2, fase: tri ? fase : undefined, circuitos: grupo,
      ok: In == null ? false : v.ok, suma: v.suma, porArriba: v.porArriba, porSuma: v.porSuma, InArriba: InGeneral ?? null });
  }
  // Numeración en el orden del tablero (los editados a mano conservan el orden que les dio la persona)
  if (!manual) {
    const enOrden = diferenciales.flatMap((d) => d.circuitos);
    circuitos.splice(0, circuitos.length, ...enOrden);
    circuitos.forEach((c, i) => { c.id = `C${i + 1}`; });
  }
  // Diferencial que protege a cada circuito
  diferenciales.forEach((d, i) => { for (const c of d.circuitos) c.dif = { n: i + 1, In: d.In, sens: d.sens, tipoDif: d.tipoDif, polos: d.polos, con: d.circuitos.filter((x) => x !== c).map((x) => x.id) }; });

  // Banco de condensadores (opcional, trifásico): sale de la barra con su propio automático tripolar, sin
  // diferencial, con conductores y protección según el RIC N°07, 6.2.4 a 6.2.6 (los kvar los da Compensación de reactivos)
  let banco = null;
  if (tri && p.bancoKvar > 0) {
    const metodo = METODO_CANAL[canalPrincipal]; const temp = metodo === 'D1' ? 20 : p.temp || 30;
    banco = circuitoBanco({ kvar: p.bancoKvar, V: V_TRI, protecciones: PROTECCIONES, secciones: SECCIONES_MM2, iz: (S) => capacidadCorregida({ S, tipo: 90, metodo, temp, nConductores: 3, fEx })?.Ic ?? null });
    if (banco) avisos.push(`Banco de condensadores de ${banco.kvar} kvar: automático tripolar de ${banco.prot ?? '…'} A curva D y conductores de ${banco.S ?? '…'} mm² (135 % de ${Math.round(banco.In * 10) / 10} A, RIC N°07, 6.2.4 a 6.2.6), conectado a través de resistencias de inserción (6.1.4), con resistencias de descarga (6.2.2) y carcasa a tierra (6.1.3).`);
    if (banco?.prot && InGeneral && banco.prot >= InGeneral) avisos.push(`La protección del banco (${banco.prot} A) no es menor que la general (${InGeneral} A): revisa los kvar del banco, que deben salir de Compensación de reactivos con la demanda real.`);
  } else if (!tri && p.bancoKvar > 0) avisos.push('El banco de condensadores se dibuja solo en empalmes trifásicos.');

  // Tablero: módulos DIN, 25% de reserva (RIC N°02, 6.1.16.3)
  const modGeneral = tri ? 4 : 2;
  // Luces piloto (RIC N°02, 6.2.14 y 6.2.15): su automático de 10 A y una luz por fase, salvo vivienda de hasta 3 circuitos;
  // multimedidor (4 módulos) desde 100 A (6.2.13). Así cuenta lo mismo que el armado del tablero.
  const conPilotos = !(p.tipo === 'vivienda' && circuitos.length <= 3);
  const modSenal = (conPilotos ? (tri ? 6 : 2) : 0) + ((InGeneral || 0) >= 100 ? 4 : 0);
  const modulos = modGeneral + modSenal + diferenciales.reduce((a, d) => a + d.polos, 0) + circuitos.reduce((a, c) => a + (c.polos || (c.trifasico ? 3 : 1)), 0) + (banco ? 3 : 0);
  const modulosConReserva = Math.ceil(modulos * 1.25);
  const GABINETES = [4, 8, 12, 18, 24, 36, 48, 54, 72, 96];
  const gabinete = GABINETES.find((g) => g >= modulosConReserva) ?? modulosConReserva;

  if (!p.largoCircuito) avisos.push('No indicaste el largo típico de los circuitos; se usaron 15 m para la caída de tensión.');
  if (p.explosivo) avisos.push('Ambiente explosivo: los conductores se eligen con un 15 % menos de capacidad, además de los factores de corrección (RIC N°12, 11.1.5; en islas de combustible, 12.3.3). Criterio: la app lo aplica a todos los conductores del proyecto, aunque algunos queden completos fuera de las áreas clasificadas.',
    'Ambiente explosivo: todo circuito que alimente equipos en áreas peligrosas lleva detector de falla de arco (RIC N°12, 8.3.3). La app no lo pone en el tablero, porque no sabe qué circuitos entran a esas áreas: agrégalo tú.');
  if (p.tipo === 'vivienda') avisos.push('Esquema de tierra TN-S, protección general con corte omnipolar y diferencial de 30 mA en todos los circuitos (RIC N°10, 5.2).');
  if (prov && (p.canalizaciones || []).includes('embutido')) avisos.push(`Las instalaciones provisorias van a la vista, con los sistemas del RIC N°04 sección 7, salvo los tendidos subterráneos (RIC N°11, ${prov === 'feria' ? '17.4.5.1' : '16.4.4.1'}): cambia la canalización embutida.`);
  avisos.push('El tablero no puede ir en dormitorios, baños, lavaderos, closets no destinados a uso eléctrico ni lugares de difícil acceso (RIC N°10, 5.1.3.2).');
  if (recintos.some((r) => r.tipo === 'aula')) avisos.push('Recinto educacional: cada circuito de enchufes lleva su propio diferencial, los de iluminación también van con diferencial, y los enchufes son de alvéolos protegidos (RIC N°11, 4.3.5). En salas de párvulos, mínimo 2 enchufes triples a 1,5 m de altura (4.3.3 y 4.3.4). En los demás recintos, un enchufe triple por cada 5 m² o fracción (4.3.6).');

  // Revisión del RIC N°02 (tablero único que sale del empalme)
  const difsR = diferenciales.map((d, i) => ({ nombre: String(i + 1), In: d.In, sens: d.sens, polos: d.polos, nCirc: d.circuitos.length, suma: d.suma, InArriba: d.InArriba, porArriba: d.porArriba, ok: d.ok, masDe3: d.circuitos.length > 3 }));
  const ric02 = [
    ...verificarInstalacion([{ id: 'td', nombre: 'T.D.A.', desde: '', nCirc: circuitos.length, L: p.largoAlimentador }]),
    ...verificarTablero({ nombre: 'T.D.A.', In: InGeneral, tri, nCirc: circuitos.length + (banco ? 1 : 0), domiciliario: p.tipo === 'vivienda',
      circuitos: circuitos.map((c) => ({ nombre: c.nombre || c.tipo, tri: c.trifasico, n: 1, sens: c.dif?.sens ?? null })), difs: difsR, reserva: true, S: alimentador?.Smm }),
  ];
  for (const d of difsR) if (d.In == null) avisos.push(`Diferencial ${d.nombre}: ningún diferencial normal cumple el RIC N°02, 6.2.6 con sus circuitos; divide la carga en más circuitos.`);

  return {
    tipoInfo, Pluz, Penchufes, Pequipos, Ptotal, demanda: dem, kWdem, Idem, Idis, InGeneral, Vsis,
    alimentador, cableAlim, metodoCirc, circuitos, fases: circuitos.fases, diferenciales, cargas, manual, avisosCirc, minCirc, banco, ric02,
    tablero: { modulos, modulosConReserva, gabinete, general: { In: InGeneral, polos: tri ? 4 : 2 } },
    recintos: detalleRecintos, enchufesLocal, faltantes, avisos, materiales: materiales(p),
    provisorio: prov ? exigenciasProvisorio(p, diferenciales) : null,
  };
}

// ---------- Suministros provisorios: carros de comida, ferias, eventos y faenas ----------
// Exigencias que la app agrega al proyecto. Cada texto cita pliego y punto; lo que no es texto literal va marcado con
// «Analogía:» (regla de otra sección aplicada por similitud) o «Criterio:» (lectura de la app). Contrastado con los PDF
// del RIC N°04, N°05, N°10 y N°11 y con el manual de e-declarador (TE-1, anexos 2 y 14).
export function exigenciasProvisorio(p, diferenciales = []) {
  const tipo = p.tipo;
  const info = TIPOS_INSTALACION[tipo];
  const prov = info?.provisorio;
  if (!prov) return null;
  const intemperie = p.intemperie !== false;
  const hay10 = diferenciales.some((d) => d.sens === 10);
  const secciones = [];
  const add = (titulo, items) => secciones.push({ titulo, items: items.filter(Boolean) });
  const tipoDif = tipoDifPorCC(p.cc);
  let alcance;

  if (prov === 'feria') {
    alcance = tipo === 'carro'
      ? 'Los pliegos RIC no tienen una sección para carros de comida (food truck). Criterio SEC: el aviso de e-declarador de diciembre de 2026 pide que las declaraciones TE-1 de instalaciones provisorias para ferias navideñas, circos, stands comerciales, entre otros, cumplan el RIC N°11, capítulo 17; un carro que vende en ferias o eventos calza en «stands comerciales, entre otros». Además, las casas rodantes deben cumplir el reglamento si se conectan a una instalación de consumo (RIC N°11, 10.3.7). Lo que viene de otras secciones va marcado como analogía.'
      : tipo === 'evento'
        ? 'RIC N°11, sección 17: carnavales, circos, ferias y eventos masivos cuyas máquinas y estructuras se instalan en repetidas ocasiones, de manera temporal o permanente (17.1.1). Evento masivo: aglomeración planeada de público en un lugar con capacidad e infraestructura para ello (17.2.4).'
        : 'RIC N°11, sección 17: carnavales, circos, ferias y eventos masivos (17.1.1). El aviso de e-declarador de diciembre de 2026 lo confirma para los TE-1 provisorios de ferias navideñas, circos y stands comerciales.';
    add('Alimentación y tablero', [
      'Se puede alimentar desde un tablero existente de la instalación base solo si tiene potencia y espacio disponibles y no se altera su funcionamiento ni su seguridad; si no, desde un tablero exclusivo (RIC N°11, 17.4.1.2).',
      'Cada stand, cabina o juego tiene sus propios medios de desconexión, protección de sobrecorriente y diferencial, fácilmente accesibles (17.4.1.7).',
      'Tablero en caja metálica resistente y a prueba de lluvia, u otro material igual de resistente y estanco (17.4.1.5), con parada de emergencia en la tapa exterior que desconecte todo el tablero y sus enchufes (17.4.1.4), accesible solo a personal calificado (17.4.1.3) y que se abra solo con llave o herramienta (17.4.5.4).',
      'Alimentadores entre tableros en cable multiconductor, adecuado al uso (aéreo, por tierra o subterráneo) (17.4.1.6).',
      'Generador: solo con neutralización (17.4.7.2), con el neutro del punto estrella unido a sus masas y equipotencialidad en todo el sistema (17.4.7.3), y sus partes calientes protegidas (17.4.7.1).',
      'Analogía: si hay red y generador, conectarlos con un dispositivo que impida interconectarlos, como un conmutador 1-0-2 (RIC N°11, 16.4.1.3, de la sección de faenas).',
    ]);
    add('Protecciones', [
      'Los dispositivos de desconexión cortan todas las fases y el neutro (17.4.1.7) y todas las termomagnéticas cortan a la vez sus polos activos y la tierra de servicio (17.4.2.4). En la app: por eso los automáticos de los circuitos salen de 2 polos (fase y neutro) en monofásico y de 4 en trifásico.',
      'Todo circuito con diferencial de cabecera de 30 mA como máximo (17.3.1 y 17.4.2.1). Los circuitos finales de iluminación, enchufes de hasta 32 A y equipos portátiles de 32 A o menos, además, con diferencial tipo A o tipo B de 30 mA como máximo, según la componente continua del circuito (17.4.2.5).',
      `Tipo de diferencial elegido: ${tipoDif}. El clase A asegura la desconexión con corriente alterna senoidal y continua pulsante; el clase B, cuando las cargas pueden no tener paso por cero, con fallas en continua o alterna (RIC N°05, 7.8.3). Criterio: tipo A para inducción y electrónica monofásica; tipo B si hay variadores trifásicos o cargas con continua lisa.`,
      'Criterio: el diferencial de cada circuito cumple a la vez como diferencial de cabecera (17.3.1) y como protección adicional (17.4.2.5); el RIC N°05, 7.8.2 reconoce el de 30 mA como protección complementaria. Si te piden un diferencial general aparte, agrégalo en el armado del tablero.',
      intemperie ? 'A la intemperie es local mojado (RIC N°11, 5.1 y 5.6.2): todos los circuitos con 30 mA como máximo y los que alimentan aparatos móviles o portátiles con 10 mA como máximo, o con tensión extra baja (5.6.1).' : 'Bajo techo, sin lluvia ni salpicaduras, los portátiles quedan con el 30 mA del 17.4.2.5. Si algo queda a la intemperie, marca «Se instala a la intemperie».',
      intemperie ? `En la app: van con 10 mA los circuitos con enchufes y los de equipos marcados como portátiles${hay10 ? '' : ' (en este proyecto no hay ninguno)'}. Criterio: cada diferencial de 10 mA protege un solo circuito, para que la fuga normal de un equipo no corte los demás. Verifica con el comprobador que cada uno dispare a 10 mA o menos.` : null,
      intemperie && tipo === 'carro' ? 'Criterio: decisión adoptada, el carro que opera en el exterior se trata entero como intemperie, por dentro y por fuera, porque el pliego no define «intemperie» y es la lectura más estricta.' : null,
      'Las protecciones no se usan para prender y apagar cargas (17.3.17). Motores con control automático o remoto sin supervisión continua, con protección de sobretemperatura de reposición manual (17.4.4).',
    ]);
    add('Puesta a tierra', [
      'Neutralización (17.4.2.2); si el suministro es TN, solo TN-S (17.4.2.6.1). Puesta a tierra según los RIC N°05 y N°06 (17.3.15).',
      'Toda instalación conectada a una puesta a tierra de protección de resistencia medida no superior a 20 Ω (17.4.2.3). También con generador: hay que llevar un electrodo y medirlo. Criterio: medirlo en cada montaje y dejar el valor en el informe de verificación.',
    ]);
    add('Conductores', [
      'Prohibidos los conductores desnudos y los monopolares de menos de 10 mm²; se permiten los de tipo cordón (17.3.2). Los cables temporales de distribución son multipolares, salvo circuitos sobre 125 A (17.4.5.6).',
      'Solo cordones flexibles aprobados para uso extrapesado; en exteriores, aprobados para lugares mojados y resistentes a la luz solar (17.3.6). Revisar la aislación y no usar conductores en mal estado (17.3.8).',
      'Criterio: el H07RN-F es el cordón que la tabla 4.2 del RIC N°04 describe como apto para exteriores e instalaciones provisionales; la RGR N°02/2024 (11.24) también lo nombra como cordón para uso extrapesado en paneles con seguimiento solar. Confirma con el fabricante que el que compras esté aprobado para uso extrapesado, lugares mojados y luz solar.',
    ]);
    add('Canalizaciones, cajas y enchufes', [
      'A la vista, con los sistemas del RIC N°04 sección 7, salvo los tendidos subterráneos (17.4.5.1). Nunca directo sobre el suelo: en pasacables con resistencia a la compresión y al impacto «muy fuerte» (17.4.5.2, 17.4.5.3 y 17.4.5.9). Cables enterrados marcados y protegidos (17.4.5.7); cables aéreos a la altura del RIC N°04, 7.3.5 (17.3.3).',
      'Una caja en cada punto de conexión, salida, interruptor o unión (17.3.9). Uniones o derivaciones de cables o cordones solo dentro de cajas IP45 o más (17.4.5.8), estén o no a la intemperie.',
      intemperie ? 'Local mojado: canalizaciones estancas y conexiones IPX4 como mínimo (RIC N°11, 5.6.3); mando, protección y enchufes fuera de la zona o IPX4 (5.6.4); artefactos IPX4 (5.6.5). Analogía: en faenas, todo lo que está a la intemperie es IP45 como mínimo (16.3.5).' : null,
      'Equipos conectados con enchufes tipo toma industrial de la capacidad adecuada (17.3.16).',
      'Luminarias y guirnaldas sujetas a la estructura, sin colgar del cable (17.4.6.1); lámparas protegidas contra rotura y nunca sin luminaria (17.3.14 y 17.4.6.5).',
    ]);
    if (tipo === 'carro' || tipo === 'feria') add('Gas y calor', [
      'Canalizaciones eléctricas a 0,6 m como mínimo de las tuberías de gas o combustible en ambientes abiertos, y nunca en un conducto o espacio cerrado común con ellas; enchufes, interruptores y cajas de derivación cuentan como canalización (RIC N°04, 5.47, que aplica a toda instalación de consumo, punto 2).',
      'A 0,15 m como mínimo de ductos de escape de gases o aire caliente, como el de la campana; si no se puede, aisladas térmicamente en ese tramo (RIC N°04, 5.46).',
    ]);
  } else {
    alcance = 'RIC N°11, sección 16: instalaciones provisionales durante la construcción, remodelación o demolición de edificios o estructuras, y el montaje o desmontaje de equipos (16.1), por un período no superior a 18 meses (16.2.1). No aplica a faenas mineras.';
    add('Alimentación y tablero', [
      'Conectada a la red por un empalme provisional exclusivo, o a una instalación permanente con empalme definitivo (16.3.1). El empalme provisional dura 18 meses, renovable una vez por el mismo plazo (16.3.2).',
      'Proyecto técnicamente concebido (16.3.3) y, según la obra, iluminación de emergencia para evacuar (16.3.4).',
      'Desde un tablero existente solo si tiene potencia y espacio y no se altera su funcionamiento ni su seguridad; si no, desde un tablero exclusivo (16.4.2.2). Con varias fuentes (red y generadores), conectadas con dispositivos que impidan interconectarlas (16.4.1.2 y 16.4.1.3).',
      'Tableros que cumplen el RIC N°02 (16.4.2.1), accesibles solo a personal calificado (16.4.2.3); los móviles, con parada de emergencia en la tapa exterior que desconecte todo el tablero y sus enchufes (16.4.2.4).',
      'Analogía: tablero en caja metálica resistente y a prueba de lluvia (RIC N°11, 17.4.1.5, que nombra las instalaciones provisionales pero está en la sección de ferias).',
    ]);
    add('Protecciones', [
      'Todos los circuitos o equipos con diferencial (16.4.3.4). Enchufes de 32 A o menos y equipos portátiles de 32 A o menos, con 30 mA como máximo (16.4.3.5); enchufes sobre 32 A, hasta 300 mA (16.4.3.6).',
      NOTA_TIPO_DIF,
      intemperie ? 'A la intemperie es local mojado (RIC N°11, 5.1 y 5.6.2): todos los circuitos con 30 mA como máximo, así que el 300 mA del 16.4.3.6 no se usa afuera, y los que alimentan aparatos móviles o portátiles con 10 mA como máximo o tensión extra baja (5.6.1).' : null,
      intemperie ? `En la app: van con 10 mA los circuitos con enchufes y los de equipos marcados como portátiles${hay10 ? '' : ' (en este proyecto no hay ninguno)'}. Criterio: cada diferencial de 10 mA protege un solo circuito.` : null,
      'En la alimentación de cada sector, seccionamiento y corte omnipolar en carga (16.4.3.7), con el seccionador bloqueable en abierto, por ejemplo dentro de una caja con llave (16.4.3.8).',
      'Contra contactos directos, aislamiento o barreras y envolventes; no se permiten obstáculos ni puesta fuera de alcance (16.4.3.1 y 16.4.3.2). En esquema TT, tensión límite convencional de 24 V ca o 60 V cc (16.4.3.3).',
    ]);
    add('Conductores y canalizaciones', [
      'A la vista, con los sistemas del RIC N°04 sección 7, salvo los tendidos subterráneos (16.4.4.1). Tendido aéreo de cables multiconductores en catenaria de acero a 2,50 m como mínimo (16.4.4.2).',
      'Cables de acometidas e instalaciones exteriores de 450/750 V como mínimo, con cubierta de policloropreno o similar y aptos para servicio móvil (16.4.4.3). En la tabla 4.2 del RIC N°04 el H07RN-F se describe como apto para instalaciones provisionales.',
      'Sin esfuerzo sobre las conexiones de los cables (16.4.4.4). No tender cables en pasos de peatones o vehículos; si es necesario, con protección mecánica y tuberías de resistencia a la compresión y al impacto «muy fuerte» (16.4.4.5).',
      'Todo lo que está a la intemperie, IP45 como mínimo (16.3.5).',
    ]);
  }
  const te1 = [
    'Se declara en e-declarador como TE-1 con «Suministro provisorio: SÍ» (campo descrito en el manual de e-declarador, anexo 2).',
    info.te1 ? `Destino de la propiedad: «${info.te1}» (manual de e-declarador, anexo 14, versión 13-01-2022; la pantalla actual puede haber cambiado).` : 'Destino de la propiedad: el manual de e-declarador (anexo 14) no trae uno propio para faenas de construcción; elige el que corresponda a la obra.',
    info.giro ? `Criterio: giro específico «${info.giro}» (lista del anexo 14).` : null,
    prov === 'feria' ? 'Criterio SEC: el aviso de e-declarador de diciembre de 2026 pide que los TE-1 provisorios de ferias navideñas, circos y stands comerciales cumplan el RIC N°11, capítulo 17, con plazo de recepción para los trámites municipales.' : null,
    tipo === 'carro' ? 'Criterio: para una unidad móvil, la dirección a declarar no está resuelta (probablemente la del evento o feria). Conviene consultarlo a la SEC antes de ingresar la declaración.' : null,
  ].filter(Boolean);
  return { tipo: prov, intemperie, alcance, secciones, te1, ref: prov === 'feria' ? 'RIC N°11, 5.6 y sección 17; RIC N°04, 5.46 y 5.47; RIC N°05, 7.8.' : 'RIC N°11, 5.6 y sección 16; RIC N°04, tabla 4.2; RIC N°05, 7.8.' };
}
