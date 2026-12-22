// Cotizaciones: lógica pura (totales, RUT, plantillas, importación desde "Nueva instalación").
import { CANALIZACIONES, provisorioDe } from './instalacion.js';

export const IVA = 0.19;
// Retención de boletas de honorarios por año de emisión (Ley 21.133, alza gradual hasta 17 % en 2028)
export const RETENCION_LEY = { 2020: 10.75, 2021: 11.5, 2022: 12.25, 2023: 13, 2024: 13.75, 2025: 14.5, 2026: 15.25, 2027: 16, 2028: 17 };
export function retencionVigente(fecha = new Date()) {
  const y = typeof fecha === 'string' ? Number(fecha.slice(0, 4)) : fecha.getFullYear();
  if (!(y >= 2020)) return RETENCION_LEY[2020];
  return RETENCION_LEY[Math.min(y, 2028)];
}
// Si el perfil tiene la tasa legal de un año anterior (no una escrita a mano), se pasa a la del año en curso
export function actualizarRetencion(perfil, fecha = new Date()) {
  const vig = retencionVigente(fecha);
  const legales = Object.values(RETENCION_LEY);
  if (perfil.retencion == null || (legales.includes(Number(perfil.retencion)) && Number(perfil.retencion) < vig)) perfil.retencion = vig;
  return perfil;
}
export const RETENCION_DEFECTO = retencionVigente(); // Editable en "Mis datos".

export const GRUPOS = { mat: 'Materiales', mo: 'Mano de obra', otros: 'Otros (traslados, trámites, arriendo de equipos)' };
export const UNIDADES = ['un', 'm', 'm²', 'm³', 'gl', 'hr', 'día', 'kit', 'rollo', 'caja', 'módulo', 'kW', 'kWp', 'Wp'];
export const TIPOS_TRABAJO = [
  'Instalación eléctrica nueva', 'Suministro provisorio (food truck, ferias, eventos, faenas)', 'Ampliación o modificación', 'Mantención preventiva', 'Reparación de falla',
  'Regularización y declaración TE1 (SEC)', 'Cambio o normalización de tablero', 'Puesta a tierra',
  'Cargador de vehículo eléctrico (RIC N°15)', 'Sistema fotovoltaico (TE4)', 'Iluminación', 'Canalización subterránea',
  'Empalme y medidor', 'Motores y bombas', 'Generador de respaldo', 'Otro',
];
export const TRABAJO_PROVISORIO = TIPOS_TRABAJO[1];
// Tipo de trabajo de una cotización hecha desde «Nueva instalación»
export const tipoTrabajoDe = (p) => (provisorioDe(p?.tipo) ? TRABAJO_PROVISORIO : TIPOS_TRABAJO[0]);
export const ESTADOS = { borrador: 'Borrador', enviada: 'Enviada', aceptada: 'Aceptada', rechazada: 'Rechazada' };
export const MODALIDADES = {
  factura: 'Factura (neto + IVA 19%)',
  honorarios: 'Boleta de honorarios (con retención)',
  exento: 'Sin impuestos (precio final)',
};

export const CONDICIONES_DEFECTO = [
  'Forma de pago: 50% al aceptar la cotización y 50% contra entrega del trabajo.',
  'Plazo de ejecución: a convenir con el cliente una vez aceptada la cotización.',
  'Garantía de 6 meses en mano de obra. Los materiales tienen la garantía de su fabricante.',
  'Trabajos ejecutados según el DS N°8/2019 del Ministerio de Energía y sus pliegos técnicos RIC.',
  'No incluye reparación de terminaciones (yeso, pintura, cerámica) salvo que se indique en los ítems.',
  'Cualquier trabajo adicional no indicado se cotizará por separado.',
].join('\n');

// ---------- Tarifas de mano de obra (valores de referencia, editables) ----------
// Rangos de mercado en Chile, 2026, solo mano de obra y sin materiales. Fuentes consultadas en noviembre de 2026:
// cotizaciones publicadas en 2×3 y Cronoshare, tarifas publicadas por empresas de servicios y precios de instalación de Sodimac.
// No son un arancel: la SEC no fija precios. El "precio" de cada tarifa es el valor sugerido que el usuario ajusta.
export const CATEGORIAS_MO = {
  visitas: 'Visitas y horas',
  puntos: 'Puntos (centro, enchufe o interruptor) y artefactos',
  canal: 'Canalización y cableado',
  tableros: 'Tableros y protecciones',
  mant: 'Mantenciones, reparaciones y puesta a tierra',
  tramites: 'Trámites y traslados',
  propias: 'Mis tarifas',
};
const tf = (id, cat, desc, unidad, min, max, precio, grupo = 'mo') => ({ id, cat, desc, unidad, min, max, precio, grupo });
export const TARIFAS_MO = [
  tf('visita', 'visitas', 'Visita técnica y diagnóstico (incluye la primera hora)', 'un', 20000, 35000, 25000),
  tf('hora', 'visitas', 'Hora técnica adicional', 'hr', 15000, 25000, 15000),
  tf('jornada', 'visitas', 'Jornada de trabajo (8 horas)', 'día', 100000, 160000, 120000),

  tf('punto_vista', 'puntos', 'Punto nuevo a la vista (canalización sobrepuesta)', 'un', 12000, 20000, 15000),
  tf('punto_embutido', 'puntos', 'Punto nuevo embutido en albañilería u hormigón (incluye picado y tapado básico)', 'un', 18000, 30000, 22000),
  tf('punto_tabique', 'puntos', 'Punto nuevo embutido en tabique (volcanita o madera)', 'un', 15000, 25000, 18000),
  tf('cambio_artefacto', 'puntos', 'Cambio de enchufe o interruptor existente', 'un', 10000, 20000, 12000),
  tf('lampara', 'puntos', 'Instalación de lámpara o luminaria en punto existente', 'un', 10000, 25000, 15000),
  tf('foco_ext', 'puntos', 'Instalación de foco o luminaria exterior', 'un', 12000, 25000, 18000),
  tf('ventilador', 'puntos', 'Instalación de ventilador de techo', 'un', 20000, 40000, 25000),
  tf('circ_exclusivo', 'puntos', 'Circuito exclusivo desde el tablero (horno, encimera, termo), hasta 15 m', 'un', 40000, 80000, 50000),

  tf('canal_vista', 'canal', 'Canalización a la vista con tubería o moldura (por metro)', 'm', 3000, 6000, 4500),
  tf('canal_embutida', 'canal', 'Canalización embutida con picado y tapado (por metro)', 'm', 6000, 12000, 8000),
  tf('canal_sub', 'canal', 'Canalización subterránea con excavación y relleno (por metro)', 'm', 8000, 15000, 10000),
  tf('recableado', 'canal', 'Recableado en ducto existente (por metro)', 'm', 2500, 5000, 3500),
  tf('alimentador', 'canal', 'Tendido de alimentador (por metro)', 'm', 3000, 6000, 4000),

  tf('tablero_armado', 'tableros', 'Armado e instalación de tablero domiciliario', 'un', 40000, 90000, 60000),
  tf('tablero_cambio', 'tableros', 'Cambio de tablero existente (desmontaje, montaje y traspaso de circuitos)', 'un', 60000, 120000, 80000),
  tf('proteccion', 'tableros', 'Cambio o instalación de protección (automático o diferencial)', 'un', 10000, 20000, 15000),
  tf('tablero_normalizar', 'tableros', 'Normalización de tablero (orden, peinetas, rotulación y reapriete)', 'gl', 30000, 60000, 40000),

  tf('mantencion', 'mant', 'Mantención preventiva de instalación domiciliaria', 'gl', 45000, 90000, 60000),
  tf('mediciones', 'mant', 'Mediciones con informe: aislamiento, puesta a tierra y diferenciales (RIC N°19)', 'gl', 35000, 70000, 45000),
  tf('falla', 'mant', 'Búsqueda y reparación de falla simple (cortocircuito, fuga a tierra, diferencial que se dispara)', 'gl', 25000, 60000, 35000),
  tf('puesta_tierra', 'mant', 'Construcción de puesta a tierra con medición', 'un', 40000, 80000, 50000),

  tf('te1', 'tramites', 'Planos y declaración TE1 ante la SEC', 'gl', 70000, 300000, 100000, 'otros'),
  tf('traslado', 'tramites', 'Traslado fuera de la zona habitual', 'gl', 5000, 15000, 8000, 'otros'),
];

// Recargos opcionales sobre la mano de obra de una cotización (porcentajes editables)
export const RECARGOS_DEFECTO = [
  { id: 'altura', nombre: 'Trabajo en altura o espacios difíciles (entretecho, sobre 3 m, shaft)', pct: 20 },
  { id: 'urgencia', nombre: 'Urgencia (atención el mismo día)', pct: 30 },
  { id: 'finde', nombre: 'Fin de semana, festivo o fuera de horario', pct: 25 },
  { id: 'te1', nombre: 'Trámite TE1 (planos, memoria y declaración ante la SEC)', pct: 25 },
];

// Valor hora = (ingreso deseado + gastos del mes) / horas facturables al mes
export const HORAS_FACTURABLES_DEFECTO = 100;
export const GASTOS_DEFECTO = { vehiculo: 180000, herramientas: 50000, telefono: 30000, otros: 40000 };
export const VALOR_HORA_DEFECTO = { ingreso: 1200000, ...GASTOS_DEFECTO, horas: HORAS_FACTURABLES_DEFECTO };
export function valorHora(v = {}) {
  const n = (x) => Number(x) || 0;
  const gastos = n(v.vehiculo) + n(v.herramientas) + n(v.telefono) + n(v.otros);
  const horas = n(v.horas) || HORAS_FACTURABLES_DEFECTO;
  const hora = Math.round((n(v.ingreso) + gastos) / horas / 100) * 100;
  return { gastos, horas, hora, jornada: hora * 8, visita: Math.round(hora * 1.5 / 1000) * 1000 };
}
// Monto bruto de boleta para recibir "liquido" después de la retención
export const brutoParaLiquido = (liquido, pct = RETENCION_DEFECTO) => Math.round(liquido / (1 - (Number(pct) || 0) / 100) / 100) * 100;

// Completa precios vacíos de ítems que vienen de una tarifa (campo "tarifa" con el id)
export function preciosDesdeTarifas(items, tarifas = TARIFAS_MO) {
  const mapa = new Map(tarifas.map((t) => [t.id, t]));
  return items.map((i) => {
    const t = i.tarifa && mapa.get(i.tarifa);
    return t && (i.precio === '' || i.precio == null) ? { ...i, precio: t.precio } : i;
  });
}

// ---------- Utilidades ----------
export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const pesos = (n) => '$ ' + Math.round(n || 0).toLocaleString('es-CL');

export function limpiarRut(r) { return String(r || '').replace(/[^0-9kK]/g, '').toUpperCase(); }
export function dvRut(cuerpo) {
  let s = 0; let m = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) { s += Number(cuerpo[i]) * m; m = m === 7 ? 2 : m + 1; }
  const r = 11 - (s % 11);
  return r === 11 ? '0' : r === 10 ? 'K' : String(r);
}
export function validarRut(r) {
  const c = limpiarRut(r);
  if (c.length < 2) return false;
  return dvRut(c.slice(0, -1)) === c.slice(-1);
}
export function formatearRut(r) {
  const c = limpiarRut(r);
  if (c.length < 2) return r || '';
  const cuerpo = c.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${cuerpo}-${c.slice(-1)}`;
}

// ---------- Totales ----------
export function totales(c, perfil = {}) {
  const items = c.items || [];
  const sub = {};
  for (const g of Object.keys(GRUPOS)) sub[g] = 0;
  for (const it of items) sub[it.grupo || 'mat'] += (Number(it.cant) || 0) * (Number(it.precio) || 0);
  const recargos = (c.recargos || []).map((r) => ({ ...r, monto: Math.round(sub.mo * (Number(r.pct) || 0) / 100) }));
  const totalRecargos = recargos.reduce((a, r) => a + r.monto, 0);
  const subtotal = Object.values(sub).reduce((a, b) => a + b, 0) + totalRecargos;
  const pctDesc = Math.min(100, Math.max(0, Number(c.descuento) || 0));
  const descuento = Math.round(subtotal * pctDesc / 100);
  const base = subtotal - descuento;
  const mod = c.modalidad || 'factura';
  if (mod === 'factura') {
    const neto = Math.round(base);
    const iva = Math.round(neto * IVA);
    return { sub, recargos, totalRecargos, subtotal, pctDesc, descuento, modalidad: mod, neto, iva, total: neto + iva };
  }
  if (mod === 'honorarios') {
    const pct = Number(c.retencion ?? perfil.retencion ?? RETENCION_DEFECTO) || 0;
    const bruto = Math.round(base);
    const retencion = Math.round(bruto * pct / 100);
    return { sub, recargos, totalRecargos, subtotal, pctDesc, descuento, modalidad: mod, bruto, pctRet: pct, retencion, liquido: bruto - retencion, total: bruto };
  }
  return { sub, recargos, totalRecargos, subtotal, pctDesc, descuento, modalidad: mod, total: Math.round(base) };
}

// ---------- Plantillas ----------
const it = (grupo, desc, unidad = 'un', cant = 1) => ({ grupo, desc, unidad, cant, precio: '' });
// Ítem tomado de una tarifa de mano de obra (el precio se completa con la tarifa del usuario)
const tarifaPorId = (id, tarifas = TARIFAS_MO) => tarifas.find((t) => t.id === id) || TARIFAS_MO.find((t) => t.id === id);
const itT = (id, cant = 1, tarifas) => { const t = tarifaPorId(id, tarifas); return { grupo: t.grupo, desc: t.desc, unidad: t.unidad, cant, precio: '', tarifa: id }; };
export const PLANTILLAS = {
  mantencion: {
    nombre: 'Mantención preventiva de tablero e instalación',
    descripcion: 'Mantención preventiva de la instalación eléctrica: inspección del tablero, reapriete de conexiones, pruebas de protecciones y mediciones según RIC N°17 y RIC N°19, con informe técnico.',
    items: [
      it('mo', 'Inspección visual de tablero, canalizaciones y puntos de consumo', 'gl'),
      it('mo', 'Limpieza interior de tablero y reapriete de conexiones', 'gl'),
      it('mo', 'Prueba de protectores diferenciales (botón de prueba y disparo)', 'un'),
      it('mo', 'Medición de resistencia de aislamiento por circuito (RIC N°19, tabla 19.1)', 'gl'),
      it('mo', 'Medición de resistencia de puesta a tierra (RIC N°06)', 'gl'),
      it('mo', 'Revisión de temperatura y estado de conductores y protecciones', 'gl'),
      it('mo', 'Informe técnico con resultados y recomendaciones', 'un'),
      itT('traslado'),
    ],
  },
  enchufe: {
    nombre: 'Instalación de enchufe o centro adicional',
    descripcion: 'Instalación de nuevos puntos de enchufe y/o iluminación desde circuito existente o circuito nuevo, con canalización y protección según RIC N°04 y RIC N°10.',
    items: [
      it('mat', 'Enchufe doble 10/16 A con caja', 'un'),
      it('mat', 'Conductor 2,5 mm² (fase, neutro y tierra)', 'm', 30),
      it('mat', 'Tubería conduit 20 mm', 'm', 10),
      it('mat', 'Caja de derivación', 'un', 2),
      itT('punto_embutido'),
    ],
  },
  tablero: {
    nombre: 'Cambio o normalización de tablero',
    descripcion: 'Reemplazo de tablero eléctrico por uno normalizado según RIC N°02, con protección general omnipolar, protectores diferenciales de 30 mA (máximo 3 circuitos por diferencial) y rotulación de circuitos.',
    items: [
      it('mat', 'Gabinete de tablero con riel DIN, barra de neutro y barra de tierra', 'un'),
      it('mat', 'Interruptor termomagnético general 2P', 'un'),
      it('mat', 'Protector diferencial 2P 40 A 30 mA tipo A', 'un', 2),
      it('mat', 'Interruptor termomagnético 1P 10 A curva B', 'un', 2),
      it('mat', 'Interruptor termomagnético 1P 16 A curva C', 'un', 2),
      it('mat', 'Terminales, peinetas y rotulación', 'gl'),
      itT('tablero_cambio'),
      itT('mediciones'),
    ],
  },
  tierra: {
    nombre: 'Puesta a tierra',
    descripcion: 'Construcción de puesta a tierra con barra Copperweld y camarilla de registro, esquema TN-S (neutralización): bajadas independientes de tierra de servicio y de protección unidas en el electrodo y en el tablero principal, antes de los diferenciales (RIC N°05 6.4.3). Medición de resistencia según RIC N°06.',
    items: [
      it('mat', 'Barra Copperweld 5/8" x 1,5 m con conector', 'un'),
      it('mat', 'Conductor de cobre desnudo o aislado para tierra', 'm', 10),
      it('mat', 'Conductores de bajada independientes: tierra de servicio (RIC N°06 6.6.2) y tierra de protección, igual a la fase del alimentador (RIC N°06 7.11 b), los dos de 4 mm² como mínimo', 'm', 6),
      it('mat', 'Camarilla de registro (Ø mínimo 160 mm, RIC N°06 5.15)', 'un'),
      it('mat', 'Aditivo mejorador de terreno', 'un'),
      itT('puesta_tierra'),
    ],
  },
  te1: {
    nombre: 'Regularización y declaración TE1 ante SEC',
    descripcion: 'Levantamiento de la instalación, elaboración de planos y memoria según RIC N°18, mediciones de puesta en servicio según RIC N°19 y declaración TE1 ante la SEC.',
    items: [
      it('mo', 'Levantamiento de la instalación existente', 'gl'),
      it('mo', 'Elaboración de planos y cuadro de cargas (RIC N°18)', 'gl'),
      it('mo', 'Mediciones de aislamiento, puesta a tierra y diferenciales (RIC N°19)', 'gl'),
      it('otros', 'Trámite de declaración TE1 ante la SEC', 'gl'),
    ],
  },
  provisorio: {
    nombre: 'Suministro provisorio: food truck, stand o feria', tipoTrabajo: TRABAJO_PROVISORIO,
    descripcion: 'Instalación eléctrica provisoria para carro de comida (food truck), stand o puesto de feria, según el RIC N°11 sección 17: tablero metálico a prueba de lluvia con parada de emergencia, protecciones que cortan fase y neutro, diferenciales de 30 mA tipo A o B y de 10 mA en los circuitos de aparatos portátiles a la intemperie, cordón multiconductor, cajas IP45, puesta a tierra de protección de 20 Ω o menos y declaración TE1 provisoria ante la SEC.',
    items: [
      it('mat', 'Tablero en caja metálica a prueba de lluvia, que se abra con llave o herramienta (RIC N°11, 17.4.1.5 y 17.4.5.4)', 'un'),
      it('mat', 'Parada de emergencia en la tapa del tablero (RIC N°11, 17.4.1.4)', 'un'),
      it('mat', 'Interruptor termomagnético general 2P, corta fase y neutro (RIC N°11, 17.4.1.7)', 'un'),
      it('mat', 'Interruptor termomagnético 2P 10 A curva B, corta fase y neutro (RIC N°11, 17.4.2.4)', 'un'),
      it('mat', 'Interruptor termomagnético 2P 16 A curva C, corta fase y neutro (RIC N°11, 17.4.2.4)', 'un', 2),
      it('mat', 'Protector diferencial 2P 25 A 30 mA tipo A o B según la componente continua (RIC N°11, 17.3.1 y 17.4.2.5)', 'un'),
      it('mat', 'Protector diferencial 2P 25 A 10 mA para circuitos de aparatos portátiles a la intemperie (RIC N°11, 5.6.1)', 'un', 2),
      it('mat', 'Enchufe tipo toma industrial 16 A con caja, IPX4 o más a la intemperie (RIC N°11, 17.3.16 y 5.6.4)', 'un', 3),
      it('mat', 'Base macho empotrada tipo toma industrial para la entrada de energía (por ejemplo IEC 60309 2P+T 16 A)', 'un'),
      it('mat', 'Cordón multiconductor H07RN-F 3×2,5 mm² para circuitos (RIC N°11, 17.3.2 y 17.3.6)', 'm', 30),
      it('mat', 'Cordón multiconductor H07RN-F para la alimentación, sección según corriente y caída de tensión', 'm', 15),
      it('mat', 'Tubería metálica rígida con el código impreso del RIC N°04 anexo 4.12 (EMT adentro, galvanizada en caliente afuera)', 'm', 10),
      it('mat', 'Caja de derivación IP45 o más (RIC N°11, 17.4.5.8)', 'un', 4),
      it('mat', 'Pasacables de piso para cruces (compresión e impacto «muy fuerte», RIC N°11, 17.4.5.3)', 'm', 3),
      it('mat', 'Puesta a tierra de protección: barra Copperweld con conector, para 20 Ω o menos medidos (RIC N°11, 17.4.2.3)', 'kit'),
      itT('tablero_armado'),
      itT('punto_vista', 6),
      itT('puesta_tierra'),
      itT('mediciones'),
      itT('te1'),
    ],
  },
  faena: {
    nombre: 'Suministro provisorio: faena de construcción', tipoTrabajo: TRABAJO_PROVISORIO,
    descripcion: 'Instalación provisional de faena de construcción según el RIC N°11 sección 16: tablero con parada de emergencia y seccionador bloqueable por sector, diferencial en todos los circuitos (30 mA en enchufes y portátiles de hasta 32 A, 10 mA en portátiles a la intemperie), cable 450/750 V con cubierta de policloropreno, equipos a la intemperie IP45, iluminación de emergencia y declaración TE1 provisoria ante la SEC.',
    items: [
      it('mat', 'Tablero de faena con parada de emergencia en la tapa (RIC N°11, 16.4.2.4)', 'un'),
      it('mat', 'Seccionador de corte omnipolar en carga, bloqueable en abierto, por sector (RIC N°11, 16.4.3.7 y 16.4.3.8)', 'un'),
      it('mat', 'Interruptor termomagnético general', 'un'),
      it('mat', 'Interruptor termomagnético 16 A curva C', 'un', 3),
      it('mat', 'Protector diferencial 30 mA para enchufes y portátiles de hasta 32 A (RIC N°11, 16.4.3.5)', 'un'),
      it('mat', 'Protector diferencial 10 mA para circuitos de aparatos portátiles a la intemperie (RIC N°11, 5.6.1)', 'un', 2),
      it('mat', 'Enchufe tipo industrial IP45 o más para la intemperie (RIC N°11, 16.3.5)', 'un', 4),
      it('mat', 'Cable H07RN-F 450/750 V con cubierta de policloropreno, apto para servicio móvil (RIC N°11, 16.4.4.3)', 'm', 50),
      it('mat', 'Catenaria de acero y amarras para tendido aéreo a 2,50 m o más (RIC N°11, 16.4.4.2)', 'm', 20),
      it('mat', 'Luminaria de emergencia para evacuación, según la obra (RIC N°11, 16.3.4)', 'un', 2),
      it('mat', 'Puesta a tierra: barra Copperweld, conector y camarilla de registro', 'kit'),
      itT('tablero_armado'),
      itT('alimentador', 20),
      itT('puesta_tierra'),
      itT('mediciones'),
      itT('te1'),
    ],
  },
  ve: {
    nombre: 'Cargador de vehículo eléctrico',
    descripcion: 'Instalación de punto de carga para vehículo eléctrico con circuito exclusivo y protecciones según RIC N°15.',
    items: [
      it('mat', 'Cargador (wallbox) de vehículo eléctrico, autorizado por la SEC (RIC N°15, 16.1)', 'un'),
      it('mat', 'Conductor para circuito exclusivo del cargador: 450/750 V en monofásico o 0,6/1 kV en trifásico (RIC N°15, 10.4)', 'm', 20),
      it('mat', 'Canalización del circuito', 'm', 15),
      it('mat', 'Termomagnético omnipolar de 1,10 veces la corriente del cargador (RIC N°15, 12.6.2 y 12.6.4)', 'un'),
      it('mat', 'Diferencial tipo B, o tipo A de 30 mA si el cargador detecta la fuga de 6 mA CC (RIC N°15, 12.5.4 y 12.5.5)', 'un'),
      it('mo', 'Instalación de circuito exclusivo y cargador', 'gl'),
      it('otros', 'Declaración TE6 ante la SEC', 'gl'),
    ],
  },
};

// ---------- Importar materiales desde "Nueva instalación" ----------
const fmtS = (s) => String(s).replace('.', ',');
const red5 = (m) => Math.ceil(m / 5) * 5;

// est (opcional): estimación del plano (plano.js, estimarRecorridos). Si viene, los metros de cable y canalización
// de cada circuito salen del plano en vez del largo típico de circuito.
// opciones.tablero = false: sin el gabinete ni las protecciones, cuando vienen del armado del tablero (armador.js)
export function materialesDesdeInstalacion(r, p, tarifas = TARIFAS_MO, est = null, { tablero = true } = {}) {
  const items = [];
  const add = (grupo, desc, unidad, cant) => { if (cant > 0) items.push({ grupo, desc, unidad, cant, precio: '' }); };
  const canal = p.canalizaciones?.[0] || 'embutido';
  const L = p.largoCircuito || 15;
  const tri = p.sistema === 'tri';
  const prov = provisorioDe(p.tipo);

  // Tablero y protecciones
  if (tablero) {
    add('mat', `Gabinete de tablero ${r.tablero.gabinete} módulos con riel DIN, barra de neutro y barra de tierra${prov === 'feria' ? ', metálico a prueba de lluvia y que se abra con llave o herramienta (RIC N°11, 17.4.1.5 y 17.4.5.4)' : ''}`, 'un', 1);
    if (r.InGeneral) add('mat', `Interruptor termomagnético general ${r.tablero.general.polos}P ${r.InGeneral} A`, 'un', 1);
    const dif = {};
    for (const d of r.diferenciales) { const k = `Protector diferencial ${d.polos}P ${d.In} A ${d.sens || 30} mA${d.tipoDif ? ` tipo ${d.tipoDif}` : ''}`; dif[k] = (dif[k] || 0) + 1; }
    for (const [k, n] of Object.entries(dif)) add('mat', k, 'un', n);
    const aut = {};
    for (const c of r.circuitos) { const k = `Interruptor termomagnético ${c.polos || 1}P ${c.In} A curva ${c.curva}`; aut[k] = (aut[k] || 0) + 1; }
    for (const [k, n] of Object.entries(aut)) add('mat', k, 'un', n);
  }

  // Conductores y ductos de circuitos: fase, neutro y tierra. Con plano, los metros estimados en él;
  // si no, el largo típico + 20% de holgura en cable y 10% en ducto.
  const cond = {}; const duct = {};
  for (const c of r.circuitos) {
    const e = est?.porCircuito?.[c.id];
    const conPlano = e && e.puntos > 0;
    // Multiconductor (provisorios): un solo cable de 3 conductores por circuito
    const multi = !!prov;
    const kc = multi ? `${c.conductor} ${c.polos === 4 ? 5 : 3}×${fmtS(c.S)} mm²` : `Conductor ${c.conductor} ${fmtS(c.S)} mm²`;
    cond[kc] = (cond[kc] || 0) + (conPlano ? (multi ? e.cable / 3 : e.cable) : (multi ? 1 : 3) * L * 1.2);
    if (!c.ducto?.d) continue;
    const kd = (tipo) => `Tubería Ø ${c.ducto.d} mm (${CANALIZACIONES[tipo].toLowerCase()})`;
    if (conPlano && e.porTipo) { // separada en tramos embutidos y sobrepuestos según el plano
      for (const [tipo, m] of Object.entries(e.porTipo)) if (m > 0) duct[kd(tipo)] = (duct[kd(tipo)] || 0) + m;
    } else duct[kd(canal)] = (duct[kd(canal)] || 0) + (conPlano ? e.canal : L * 1.1);
  }
  // Alimentador
  const al = r.alimentador;
  if (al?.Smm && p.largoAlimentador) {
    const La = p.largoAlimentador * 1.1;
    if (prov) { // cable multiconductor con fases, neutro y protección de la misma sección
      const kf = `${al.conductor} ${tri ? 5 : 3}×${fmtS(al.Smm)} mm² (alimentación)`;
      cond[kf] = (cond[kf] || 0) + La;
    } else {
      for (const [S, n] of [[al.Smm, tri ? 3 : 1], [al.SnMm ?? al.Smm, 1]]) { // fases y neutro
        const kf = `Conductor ${al.conductor} ${fmtS(S)} mm² (alimentador)`;
        cond[kf] = (cond[kf] || 0) + n * La;
      }
      const kt = `Conductor de protección ${fmtS(al.SpeMm)} mm² (alimentador)`;
      cond[kt] = (cond[kt] || 0) + La;
    }
    if (al.ducto?.d) { const kd = `Tubería Ø ${al.ducto.d} mm para alimentador (${CANALIZACIONES[p.canalAlimentador || canal].toLowerCase()})`; duct[kd] = (duct[kd] || 0) + La; }
  }
  for (const [k, m] of Object.entries(cond)) add('mat', k, 'm', red5(m));
  for (const [k, m] of Object.entries(duct)) add('mat', k, 'm', red5(m));
  // Tramos sobrepuestos: abrazaderas cada 1,2 m (PVC de 16 a 25 mm, RIC N°04, tabla 4.24) y una junto a cada caja (7.16.4.5)
  if (est?.total?.porTipo?.vista > 0) {
    const pv = est.lista.reduce((a, x) => a + (x.puntosTipo?.vista || 0), 0);
    add('mat', 'Abrazaderas para tubería sobrepuesta (cada 1,2 m y a 0,4 m de cada caja, RIC N°04 7.16.4.5 y tabla 4.24)', 'un', red5(est.total.porTipo.vista / 1.2 + pv));
  }

  // Puntos
  const centros = r.recintos.reduce((a, x) => a + (x.nC || 0), 0);
  const enchufes = r.recintos.reduce((a, x) => a + (x.nE || 0), 0);
  // Interruptores: los del plano si se usa; si no, uno por recinto con centros
  const recCentros = est?.interruptores ?? r.recintos.filter((x) => x.nC > 0).length;
  const ct = est?.cajasTipo;
  if (prov) {
    // Suministro provisorio: lo que pide el RIC N°11 (sección 17 en ferias y carros, 16 en faenas)
    const feria = prov === 'feria';
    add('mat', feria ? 'Parada de emergencia en la tapa del tablero, que corte todo el tablero y sus enchufes (RIC N°11, 17.4.1.4)' : 'Parada de emergencia en la tapa del tablero móvil, que corte todo el tablero y sus enchufes (RIC N°11, 16.4.2.4)', 'un', 1);
    if (!feria) add('mat', 'Seccionador de corte omnipolar en carga, bloqueable en abierto (RIC N°11, 16.4.3.7 y 16.4.3.8)', 'un', 1);
    add('mat', feria ? 'Enchufe tipo toma industrial 16 A con caja, IPX4 o más a la intemperie (RIC N°11, 17.3.16 y 5.6.4)' : 'Enchufe tipo industrial con caja, IP45 o más a la intemperie (RIC N°11, 16.3.5)', 'un', enchufes);
    add('mat', 'Interruptor de iluminación con caja, IPX4 o más a la intemperie (revisar según comandos)', 'un', recCentros);
    add('mat', 'Caja de derivación IP45 o más para uniones y derivaciones (RIC N°11, 17.4.5.8)', 'un', Math.max(centros, r.circuitos.length));
    if (feria) add('mat', 'Base macho empotrada tipo toma industrial para la entrada de energía (por ejemplo IEC 60309)', 'un', 1);
    add('mat', 'Tubería metálica rígida con el código impreso del RIC N°04 anexo 4.12 (diámetro según tabla 4.21)', 'm', red5(L * 1.1 * r.circuitos.length));
    add('mat', 'Pasacables de piso para cruces (compresión e impacto «muy fuerte», RIC N°11, 17.4.5.3 y 16.4.4.5)', 'm', 5);
  } else if (ct) { // con plano: artefactos y cajas por separado, embutidas o sobrepuestas según el tramo que llega a cada una
    add('mat', 'Enchufe doble o triple 10/16 A', 'un', enchufes);
    add('mat', 'Interruptor de iluminación (revisar según comandos)', 'un', recCentros);
    const caja = (desc, g) => { add('mat', `${desc} embutida`, 'un', ct[g].embutido); add('mat', `${desc} sobrepuesta`, 'un', ct[g].vista); };
    caja('Caja para centro de iluminación', 'centro');
    caja('Caja rectangular para enchufe, interruptor o equipo', 'artefacto');
    caja('Caja de derivación para uniones y derivaciones', 'derivacion');
  } else {
    add('mat', 'Enchufe doble o triple 10/16 A con caja', 'un', enchufes);
    add('mat', 'Interruptor de iluminación con caja (revisar según comandos)', 'un', recCentros);
    add('mat', 'Caja de derivación para centro de iluminación', 'un', centros);
  }
  add('mat', prov === 'feria' ? 'Puesta a tierra de protección: barra Copperweld y conector, para 20 Ω o menos medidos (RIC N°11, 17.4.2.3)' : 'Puesta a tierra: barra Copperweld, conector y camarilla de registro', 'kit', 1);
  add('mat', 'Fijaciones, terminales, huincha aislante y misceláneos', 'gl', 1);

  // Mano de obra según tus tarifas (cantidades orientativas). Se cobra por punto: centros, enchufes e interruptores.
  const T = (id, cant) => { if (cant > 0) items.push(itT(id, cant, tarifas)); };
  const pt = est?.lista?.reduce((a, x) => ({ embutido: a.embutido + (x.puntosTipo?.embutido || 0), vista: a.vista + (x.puntosTipo?.vista || 0) }), { embutido: 0, vista: 0 });
  if (pt && pt.embutido + pt.vista > 0) { T('punto_embutido', pt.embutido); T('punto_vista', pt.vista); } // según los tramos del plano
  else T(canal === 'embutido' && !prov ? 'punto_embutido' : 'punto_vista', centros + enchufes + recCentros);
  T('tablero_armado', 1);
  if (p.largoAlimentador) {
    T('alimentador', Math.ceil(p.largoAlimentador));
    if ((p.canalAlimentador || canal) === 'subterraneo') T('canal_sub', Math.ceil(p.largoAlimentador));
  }
  T('puesta_tierra', 1);
  T('mediciones', 1);
  T('te1', 1);

  const descripcion = `${r.tipoInfo.nombre}: ${r.circuitos.length} circuitos,${prov ? ` según el RIC N°11 sección ${prov === 'feria' ? 17 : 16} y declaración TE1 provisoria,` : ''} demanda de ${(r.kWdem).toLocaleString('es-CL', { maximumFractionDigits: 2 })} kW, protección general de ${r.InGeneral ?? '–'} A, según pliegos técnicos RIC.${est ? ' Metros de cable y canalización estimados desde el plano (aproximado).' : ''}`;
  return { items, descripcion };
}

// Completa precios con la lista de precios del usuario (coincidencia exacta de descripción, sin distinguir mayúsculas)
// ---------- Mis materiales: base de materiales y precios ----------
export const CATEGORIAS_MAT = {
  cond: 'Conductores', canal: 'Canalización y cajas', tab: 'Tableros y protecciones', art: 'Enchufes, interruptores e iluminación',
  tierra: 'Puesta a tierra', fv: 'Fotovoltaica', varios: 'Otros materiales', mo: 'Mano de obra', otros: 'Traslados y trámites',
};
export const catDe = (x) => (CATEGORIAS_MAT[x.cat] ? x.cat : x.grupo === 'mo' ? 'mo' : x.grupo === 'otros' ? 'otros' : 'varios');
// Lista inicial de materiales comunes, sin precios. Los nombres coinciden con los que arma "Nueva instalación"
// y la instalación fotovoltaica, así el precio se completa solo al importar.
const m = (cat, desc, unidad = 'un') => ({ cat, desc, unidad, precio: '', grupo: 'mat' });
const tubo = (d, tipo) => m('canal', `Tubería Ø ${d} mm (${CANALIZACIONES[tipo].toLowerCase()})`, 'm');
export const MATERIALES_COMUNES = [
  ...[1.5, 2.5, 4, 6].map((x) => m('cond', `Conductor H07V-K (o THHN) ${String(x).replace('.', ',')} mm²`, 'm')),
  ...['14', '12', '10'].map((x) => m('cond', `Conductor THHN ${x} AWG`, 'm')),
  ...[4, 6, 10, 16].map((x) => m('cond', `Conductor RV-K 0,6/1 kV ${x} mm² (alimentador)`, 'm')),
  m('cond', 'Cable preensamblado de aluminio 2×16 mm²', 'm'),
  ...[16, 20, 25].map((d) => tubo(d, 'embutido')), ...[16, 20, 25].map((d) => tubo(d, 'vista')),
  m('canal', 'Tubería EMT 3/4"', 'm'), m('canal', 'Moldura 20×10 mm', 'm'),
  m('canal', 'Caja de derivación para centro de iluminación'), m('canal', 'Caja de derivación estanca IP65'),
  m('canal', 'Curva PVC 20 mm'), m('canal', 'Copla PVC 20 mm'), m('canal', 'Abrazadera para tubería 20 mm'),
  ...[12, 18, 24].map((n) => m('tab', `Gabinete de tablero ${n} módulos con riel DIN, barra de neutro y barra de tierra`)),
  m('tab', 'Interruptor termomagnético 1P 10 A curva B'), m('tab', 'Interruptor termomagnético 1P 16 A curva C'), m('tab', 'Interruptor termomagnético 1P 20 A curva C'),
  ...[25, 32, 40].map((a) => m('tab', `Interruptor termomagnético general 2P ${a} A`)),
  m('tab', 'Protector diferencial 2P 25 A 30 mA tipo A'), m('tab', 'Protector diferencial 2P 40 A 30 mA tipo A'), m('tab', 'Peineta de conexión para automáticos'),
  m('art', 'Enchufe doble o triple 10/16 A con caja'), m('art', 'Interruptor de iluminación con caja (revisar según comandos)'),
  m('art', 'Interruptor 9/15 de escalera'), m('art', 'Enchufe exterior IP44 con tapa'), m('art', 'Panel LED 18 W embutido'),
  m('art', 'Foco LED exterior 30 W'), m('art', 'Portalámpara con ampolleta LED 9 W'),
  m('tierra', 'Puesta a tierra: barra Copperweld, conector y camarilla de registro', 'kit'), m('tierra', 'Conductor de cobre desnudo 25 mm² (electrodo o malla)', 'm'), m('tierra', 'Conductor de cobre desnudo 16 mm²', 'm'),
  m('tierra', 'Gel o sales para mejorar la puesta a tierra'),
  m('fv', 'Panel fotovoltaico 550 Wp'), m('fv', 'Cable solar H1Z2Z2-K 4 mm² rojo (+)', 'm'), m('fv', 'Cable solar H1Z2Z2-K 4 mm² negro (−)', 'm'),
  m('fv', 'Conectores MC4 (par macho y hembra)'), m('fv', 'Estructura de montaje por panel'),
  m('varios', 'Fijaciones, terminales, huincha aislante y misceláneos', 'gl'), m('varios', 'Amarras plásticas (bolsa de 100)'),
];
// Agrega a la lista los materiales comunes que falten (por descripción) y devuelve cuántos agregó
export function agregarComunes(lista) {
  const hay = new Set(lista.map((x) => String(x.desc || '').trim().toLowerCase()));
  let n = 0;
  for (const x of MATERIALES_COMUNES) if (!hay.has(x.desc.toLowerCase())) { lista.push({ ...x }); n++; }
  return n;
}
// Búsqueda sin tildes ni mayúsculas, por todas las palabras
const sinTildes = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const coincideMaterial = (x, q) => { const t = sinTildes(x.desc); return sinTildes(q).split(/\s+/).filter(Boolean).every((w) => t.includes(w)); };

export function aplicarPrecios(items, lista = []) {
  const mapa = new Map(lista.map((x) => [x.desc.trim().toLowerCase(), x]));
  return items.map((i) => {
    const k = String(i.desc).trim().toLowerCase();
    // Desde la 1.66.0 los diferenciales dicen «tipo A»: también calzan con el precio que tenías guardado sin el tipo
    const m = mapa.get(k) || (k.startsWith('protector diferencial') ? mapa.get(k.replace(/ tipo a$/, '')) : undefined);
    return m && (i.precio === '' || i.precio == null) ? { ...i, precio: m.precio, unidad: i.unidad || m.unidad } : i;
  });
}

export function nuevaCotizacion(perfil = {}, contador = 1) {
  const hoy = new Date();
  return {
    id: nuevoId(), numero: String(contador).padStart(4, '0'), fecha: hoy.toISOString().slice(0, 10), validez: perfil.validez || 15,
    estado: 'borrador', cliente: {}, tipoTrabajo: TIPOS_TRABAJO[0], descripcion: '', items: [],
    descuento: 0, modalidad: perfil.modalidad || 'factura', condiciones: perfil.condiciones || CONDICIONES_DEFECTO,
  };
}
