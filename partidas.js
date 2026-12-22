// Cotizador por partidas: cada partida pide unos pocos datos, aplica lo que exige el pliego que corresponde
// (con su referencia) y arma la mano de obra y los materiales con precios de referencia editables.
import { corrienteDesdePotencia, caidaTension, seccionNormalizada, seccionPorCorriente, dimensionarDucto, corrienteMotor, SECCIONES_MM2 } from './calc.js';
import { DIFS_IN } from './ric02.js';

// Diferenciales mínimos para n circuitos: hasta 3 por diferencial, y si agrupa varios no puede cubrir toda la instalación (RIC N°10, 5.1.3.7)
export const difsMinimos = (n) => (n <= 1 ? n : Math.max(2, Math.ceil(n / 3)));

const num = (v) => { const x = Number(String(v ?? '').trim().replace(',', '.')); return Number.isFinite(x) ? x : 0; };
const red = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
const coma = (x) => String(x).replace('.', ',');
const PROT = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250];
const protSiguiente = (I) => PROT.find((x) => x >= I - 1e-9) ?? null;
// Diferencial de In igual o mayor que el automático que lo protege (RIC N°10, 5.1.3.6)
const difDe = (In, tri) => `Diferencial ${tri ? '4P' : '2P'} ${DIFS_IN.find((d) => d >= Math.max(40, In)) ?? '…'} A, 30 mA, tipo A`;
// Tubo del circuito según las tablas 4.17 (H07) y 4.19 (RV-K, RZ1-K) del RIC N°04; 20 mm como mínimo
function addTubo(A, m, { familia, S, n }) {
  const d = Math.max(20, (S && dimensionarDucto([{ familia, S, n }])?.d) || 20);
  if (d === 20) A.add('tubo', m); else A.libre('mat', `Tubo conduit PVC ${d} mm`, 'm', m, PRECIO_TUBO[d] || 0, `tubo${d}`);
}

// RIC N°01, anexo 1.3: empalmes normalizados de baja tensión, [interruptor (A), potencia a contratar (kW)]
export const EMPALMES_BT = {
  mono: [[6, 1], [10, 2], [16, 3], [20, 4], [25, 5], [30, 6], [32, 6.5], [35, 7], [40, 8], [50, 10], [63, 13]],
  tri: [[6, 3.6], [10, 6], [16, 9.7], [20, 12], [25, 15], [30, 18], [32, 19], [35, 21], [40, 24], [50, 30], [63, 38], [80, 48], [90, 55], [100, 61], [125, 76],
    [150, 91], [160, 97], [200, 122], [225, 137], [250, 153], [320, 195], [350, 214], [400, 244], [450, 275], [500, 306], [630, 385], [800, 489], [1000, 612]],
};
// Empalme normalizado para una potencia a contratar. La protección mínima en viviendas es de 25 A (RIC N°10, 5.2)
export function empalmeNormalizado(kW, tri = false, vivienda = false) {
  const x = EMPALMES_BT[tri ? 'tri' : 'mono'].find(([A, k]) => k >= kW - 1e-9 && (!vivienda || A >= 25));
  return x ? { A: x[0], kW: x[1] } : null;
}

// ---------- Precios de referencia (pesos chilenos, netos). Se editan en la app y quedan guardados ----------
const pr = (desc, unidad, precio, grupo = 'mo') => ({ desc, unidad, precio, grupo });
export const PRECIOS = {
  // Zanja y canalización subterránea
  exc_manual: pr('Excavación y tapado manual en tierra blanda, zanja de referencia 0,6 x 0,3 m', 'm', 6000),
  exc_maquina: pr('Excavación y tapado con máquina en tierra blanda, zanja de referencia 0,6 x 0,3 m', 'm', 2000),
  maquina_dia: pr('Arriendo de minirretroexcavadora con operador', 'día', 150000, 'otros'),
  metros_dia: pr('Metros de zanja que avanza la máquina por día (dato)', 'm/día', 120, 'dato'),
  tendido: pr('Tendido de ducto, cama de arena, cinta de aviso y cableado', 'm', 2500),
  pasto: pr('Reposición de pasto o jardín sobre la zanja', 'm', 3000),
  radier: pr('Corte y reposición de radier o pavimento', 'm', 18000),
  montaje_estaca: pr('Montaje y conexión de proyector de estaca con caja estanca', 'un', 12000),
  montaje_muro: pr('Montaje y conexión de proyector en muro', 'un', 15000),
  montaje_poste: pr('Montaje y conexión de proyector en poste', 'un', 25000),
  camara_mo: pr('Instalación de cámara de registro', 'un', 8000),
  arena: pr('Arena para cama y recubrimiento del ducto', 'm³', 28000, 'mat'),
  cinta: pr('Cinta de advertencia "peligro eléctrico"', 'm', 150, 'mat'),
  mortero: pr('Mortero de cemento coloreado sobre el ducto (capa de 10 cm)', 'm³', 95000, 'mat'),
  mortero_mo: pr('Colocación de capa de mortero coloreado sobre el ducto', 'm', 2000),
  camara: pr('Cámara de registro prefabricada 30 x 30 cm con tapa', 'un', 15000, 'mat'),
  caja_ip65: pr('Caja estanca IP65 con prensaestopas y regleta', 'un', 4500, 'mat'),
  proyector: pr('Proyector LED exterior IP65', 'un', 18000, 'mat'),
  // Circuitos, puntos y tableros
  circuito_nuevo: pr('Tendido de circuito nuevo desde el tablero (conexión y rotulado)', 'un', 25000),
  punto_vista: pr('Punto nuevo a la vista (canalización sobrepuesta)', 'un', 15000),
  punto_embutido: pr('Punto nuevo embutido en albañilería u hormigón (picado y tapado básico)', 'un', 22000),
  punto_tabique: pr('Punto nuevo embutido en tabique (volcanita o madera)', 'un', 18000),
  enchufe: pr('Enchufe doble 10/16 A con alvéolos protegidos, con caja', 'un', 4500, 'mat'),
  interruptor: pr('Interruptor 9/12 o 9/24, con caja', 'un', 3800, 'mat'),
  centro: pr('Centro de iluminación con caja de derivación y portalámpara', 'un', 3000, 'mat'),
  tubo: pr('Tubo conduit PVC 20 mm', 'm', 700, 'mat'),
  tablero_cambio: pr('Cambio de tablero existente (desmontaje, montaje y traspaso de circuitos)', 'un', 80000),
  tablero_armado: pr('Armado e instalación de tablero nuevo', 'un', 60000),
  proteccion: pr('Instalación de protección (automático o diferencial)', 'un', 8000),
  rotulacion: pr('Rotulación de circuitos y cuadro indicador', 'gl', 10000),
  gabinete_mod: pr('Tablero con cubierta cubre equipos y puerta, por módulo DIN', 'módulo', 2200, 'mat'),
  automatico_1p: pr('Automático 1P curva B o C, 6 kA', 'un', 6000, 'mat'),
  automatico_2p: pr('Automático 2P curva C, 6 kA', 'un', 14000, 'mat'),
  automatico_3p: pr('Automático 3P curva C, 6 kA', 'un', 22000, 'mat'),
  automatico_4p: pr('Automático 4P curva C, 6 kA', 'un', 30000, 'mat'),
  diferencial_2p: pr('Diferencial 2P 25/40 A, 30 mA, tipo A', 'un', 28000, 'mat'),
  diferencial_4p: pr('Diferencial 4P 40 A, 30 mA, tipo A', 'un', 65000, 'mat'),
  barras: pr('Barras de neutro y tierra, peineta y accesorios', 'gl', 9000, 'mat'),
  // Empalme y medidor
  empalme_mono_mo: pr('Construcción de empalme monofásico aéreo (mástil, caja de medidor y bajada)', 'gl', 120000),
  empalme_tri_mo: pr('Construcción de empalme trifásico', 'gl', 220000),
  aumento_mo: pr('Aumento de capacidad del empalme (cambio de protección y conductores)', 'gl', 90000),
  traslado_mo: pr('Traslado de medidor y empalme', 'gl', 110000),
  tramite_distrib: pr('Gestión de la solicitud ante la distribuidora', 'gl', 60000, 'otros'),
  empalme_mono_mat: pr('Materiales empalme monofásico (mástil, caja medidor, conductor y protección)', 'gl', 180000, 'mat'),
  empalme_tri_mat: pr('Materiales empalme trifásico', 'gl', 380000, 'mat'),
  aumento_mat: pr('Materiales aumento de capacidad (protección y conductor)', 'gl', 70000, 'mat'),
  // Trámites SEC
  visita: pr('Visita técnica y levantamiento', 'un', 25000),
  te1: pr('Planos, cuadro de cargas y declaración TE1 (hasta 10 kW)', 'gl', 100000, 'otros'),
  te1_kw: pr('TE1: adicional por kW sobre 10 kW', 'kW', 4000, 'otros'),
  te4: pr('Planos, memoria y declaración TE4 (fotovoltaica)', 'gl', 150000, 'otros'),
  te6: pr('Planos y declaración TE6 (cargador de vehículo eléctrico)', 'gl', 90000, 'otros'),
  memoria: pr('Memoria de cálculo', 'gl', 80000, 'otros'),
  mediciones: pr('Mediciones con informe: aislación, puesta a tierra y diferenciales', 'gl', 45000),
  // Cargador de vehículo eléctrico
  ev_mo: pr('Instalación, conexión y puesta en marcha del cargador', 'un', 60000),
  ev_cargador: pr('Cargador de pared (SAVE) modo 3, 7,4 kW', 'un', 650000, 'mat'),
  dif_tipo_b: pr('Diferencial tipo B, 30 mA', 'un', 250000, 'mat'),
  dc6ma: pr('Protección por fuga de corriente continua de 6 mA (RDC-DD), si el cargador no la trae', 'un', 90000, 'mat'),
  // Fotovoltaica
  fv_mo: pr('Instalación de paneles, estructura, inversor y protecciones', 'kWp', 180000),
  estructura: pr('Estructura de montaje por panel', 'un', 35000, 'mat'),
  panel_wp: pr('Panel fotovoltaico (precio por Wp)', 'Wp', 220, 'mat'),
  inversor_kw: pr('Inversor de conexión a red (precio por kW)', 'kW', 180000, 'mat'),
  fv_prot: pr('Tablero de protecciones CC y CA del sistema fotovoltaico', 'gl', 140000, 'mat'),
  cable_solar: pr('Cable solar 4 o 6 mm²', 'm', 1200, 'mat'),
  netbilling: pr('Gestión de conexión Netbilling ante la distribuidora', 'gl', 80000, 'otros'),
  // Puesta a tierra
  spt_barra_mo: pr('Hincado de barra, excavación y conexión', 'un', 25000),
  spt_malla_mo: pr('Excavación y tendido de conductor desnudo para malla', 'm', 6000),
  resistividad: pr('Medición de resistividad del terreno (Wenner o Schlumberger)', 'gl', 45000),
  informe_spt: pr('Medición de resistencia de puesta a tierra e informe', 'gl', 35000),
  barra_cu: pr('Barra copperweld 5/8" x 1,5 m', 'un', 25000, 'mat'),
  cu_desnudo: pr('Conductor de cobre desnudo 25 mm²', 'm', 4500, 'mat'),
  union_exo: pr('Unión por soldadura exotérmica o conector para enterrar', 'un', 9000, 'mat'),
  camarilla: pr('Camarilla de registro de puesta a tierra', 'un', 12000, 'mat'),
  // Motores y bombas
  motor_mo: pr('Montaje y conexión del motor o bomba', 'un', 60000),
  tablero_fuerza_mo: pr('Armado del tablero de fuerza y control', 'un', 50000),
  puesta_marcha: pr('Puesta en marcha, sentido de giro y ajuste de protecciones', 'un', 35000),
  guardamotor: pr('Guardamotor', 'un', 35000, 'mat'),
  partida_directa: pr('Contactor y mando para partida directa', 'un', 40000, 'mat'),
  partida_yd: pr('Partidor estrella-triángulo (3 contactores, temporizador y mando)', 'un', 160000, 'mat'),
  vdf_base: pr('Variador de frecuencia (base)', 'un', 180000, 'mat'),
  vdf_kw: pr('Variador de frecuencia (adicional por kW)', 'kW', 70000, 'mat'),
  suave_base: pr('Partidor suave (base)', 'un', 150000, 'mat'),
  suave_kw: pr('Partidor suave (adicional por kW)', 'kW', 40000, 'mat'),
  gabinete_fuerza: pr('Gabinete metálico para tablero de fuerza', 'un', 60000, 'mat'),
  // Mantención y diagnóstico
  hora: pr('Hora técnica', 'hr', 15000),
  termografia: pr('Inspección termográfica con informe (por tablero)', 'un', 25000),
  mantencion_tablero: pr('Mantención de tablero: limpieza, reapriete y revisión de protecciones', 'un', 40000),
  informe_mant: pr('Informe de mantención con mediciones y recomendaciones', 'gl', 30000),
  traslado: pr('Traslado fuera de la zona habitual', 'gl', 8000, 'otros'),
  // Regularización
  recableado: pr('Cambio de conductores no normados (por metro de circuito)', 'm', 3500),
  // Circuito exclusivo
  circ_exclusivo: pr('Circuito exclusivo desde el tablero (horno, encimera, termo, aire)', 'un', 50000),
  // Generador
  generador_mo: pr('Instalación y conexión del generador', 'un', 120000),
  transf_manual: pr('Tablero de transferencia manual con enclavamiento', 'un', 120000, 'mat'),
  transf_auto: pr('Tablero de transferencia automática (ATS)', 'un', 450000, 'mat'),
  transf_mo: pr('Armado y conexión del tablero de transferencia', 'un', 80000),
};
// Por diámetro (mm) y sección (mm²), precio por metro
export const PRECIO_DUCTO_SUB = { 25: 1300, 32: 1800, 40: 2600, 50: 3600, 63: 5200, 75: 7000, 90: 9500, 110: 13000 };
export const PRECIO_TUBO = { 16: 550, 20: 700, 25: 950, 32: 1400, 40: 2000, 50: 2900 };
export const PRECIO_CABLE_1C = { 1.5: 380, 2.5: 550, 4: 850, 6: 1250, 10: 2100, 16: 3300, 25: 5200, 35: 7200 }; // H07Z1-K o similar
export const PRECIO_RVK3 = { 1.5: 1300, 2.5: 1900, 4: 2800, 6: 4000, 10: 6500, 16: 10000, 25: 15500, 35: 21000 }; // RV-K 3 conductores
export const PRECIO_RVK5 = { 1.5: 2000, 2.5: 2900, 4: 4300, 6: 6200, 10: 10000, 16: 15500, 25: 24000, 35: 32000 }; // RV-K 5 conductores

// ---------- Motor de cálculo común ----------
// precios: { clave: precio } con los que el instalador cambió; cotiz: sus tarifas guardadas (mismo id)
export function armador(precios = {}, tarifas = []) {
  const tar = new Map(tarifas.map((t) => [t.id, t]));
  const P = (k) => num(precios[k] ?? tar.get(k)?.precio ?? PRECIOS[k]?.precio ?? 0);
  const items = []; const usados = new Set(); const libres = new Map();
  const add = (k, cant, extra = {}) => {
    const b = PRECIOS[k]; if (!b || !(cant > 0)) return;
    usados.add(k);
    items.push({ grupo: b.grupo === 'dato' ? 'otros' : b.grupo, desc: extra.desc || b.desc, unidad: extra.unidad || b.unidad, cant: red(cant, 2), precio: Math.round(extra.precio ?? P(k) * (extra.f || 1)), clave: k });
  };
  const libre = (grupo, desc, unidad, cant, precio, clave) => { if (cant > 0) libres.set(clave, { desc, unidad, defecto: Math.round(precio) }); if (cant > 0) items.push({ grupo, desc, unidad, cant: red(cant, 2), precio: Math.round(precios[clave] != null && precios[clave] !== '' ? num(precios[clave]) : precio), clave }); };
  return { P, add, libre, items, usados, libres };
}

// Conductor de un circuito: por corriente (RIC N°04, tablas 4.4 y 4.7) y por caída de tensión (RIC N°03 5.1.3).
// In: automático del circuito; el conductor lo aguanta completo para quedar protegido (RIC N°10, 5.1.3.4 y 5.1.5.1).
export function conductorCircuito({ I, In = 0, L, V = 220, sistema = 'mono', fp = 1, pctMax = 3, Smin = 2.5, metodo = 'B1', tipo = 70, temp = 30 }) {
  const lista = SECCIONES_MM2.filter((s) => s >= Smin && s <= 35);
  const pc = seccionPorCorriente({ I: Math.max(I, In || 0), tipo, metodo, temp, nConductores: sistema === 'tri' ? 3 : 2, lista });
  const k = sistema === 'tri' ? Math.sqrt(3) : 2;
  const pk = seccionNormalizada((k * I * L * 0.0225 * fp) / (V * pctMax / 100), lista);
  const S = pc && pk ? Math.max(pc.S, pk) : null;
  const caida = S ? caidaTension({ sistema, V, I, L, S, fp, rho: 0.0225 }).pct : null;
  return { S, porCorriente: pc?.S ?? null, porCaida: pk, caida: caida == null ? null : red(caida, 2), Iz: pc ? red(pc.Ic, 1) : null };
}

const opts = (o) => Object.entries(o).map(([v, t]) => [v, t]);
const f = (id, label, def, extra = {}) => ({ id, label, def, tipo: 'num', ...extra });
const s = (id, label, ops, def, extra = {}) => ({ id, label, ops: opts(ops), def, tipo: 'sel', ...extra });
const c = (id, label, def = false, extra = {}) => ({ id, label, def, tipo: 'chk', ...extra });

// ---------- Partidas ----------
export const PARTIDAS = [
  {
    id: 'zanja', icon: '⛏️', titulo: 'Zanja, ducto y cable subterráneo', sub: 'Proyectores de jardín, portones, bombas o casetas: precio por metro',
    base: 'metro',
    campos: [
      f('largo', 'Largo de la zanja (m)', ''),
      s('terreno', 'Terreno', { tierra: 'Tierra blanda o jardín', ripio: 'Ripio o tierra dura', roca: 'Roca, bolones o escombros' }, 'tierra'),
      s('metodo', 'Excavación', { manual: 'A mano', maquina: 'Con máquina' }, 'manual'),
      s('zona', 'Por donde pasa', { jardin: 'Jardín, parcela o vereda', vehicular: 'Con paso de vehículos' }, 'jardin'),
      s('superficie', 'Superficie a reponer', { ninguna: 'Solo tapar', pasto: 'Pasto o jardín', radier: 'Radier o pavimento' }, 'ninguna'),
      f('n', 'Cantidad de proyectores o equipos', ''),
      f('W', 'Potencia de cada uno (W)', ''),
      s('montaje', 'Montaje', { estaca: 'De estaca', muro: 'En muro', poste: 'En poste' }, 'estaca'),
      s('reparto', 'Ubicación de los equipos', { fin: 'Todos al final del tramo', repartida: 'Repartidos a lo largo' }, 'repartida'),
      f('camaras', 'Cámaras de registro', '', { ph: 'Automático' }),
      c('conEquipos', 'Incluir los proyectores en el precio'),
    ],
    calc(v, A) {
      const L = num(v.largo); if (!(L > 0)) return null;
      const n = Math.round(num(v.n)); const W = num(v.W); const Pt = n * W;
      const I = Pt ? corrienteDesdePotencia({ P: Pt, V: 220, fp: 0.9, sistema: 'mono' }) : 0;
      const Leq = v.reparto === 'repartida' && n > 1 ? L * (n + 1) / (2 * n) : L;
      const In = protSiguiente(Math.max(I * 1.1, 10)) ?? 10;
      const cc = I ? conductorCircuito({ I, In, L: Leq, fp: 0.9, metodo: 'D1', tipo: 90, temp: 20 }) : { S: 2.5, caida: null };
      const S = cc.S;
      const d = (S && dimensionarDucto([{ familia: 'fuerza', S, n: 3 }], { subterraneo: true })?.d) || 25;
      const cub = v.zona === 'vehicular' ? 0.8 : 0.45;
      const prof = red(cub + d / 1000 + 0.1, 2);
      const ancho = red(0.6 + d / 1000, 2); // el mortero se extiende 0,30 m a cada lado del ducto
      const fT = { tierra: 1, ripio: 1.6, roca: 3 }[v.terreno] || 1;
      const fP = (prof * ancho) / (0.6 * 0.3); // precios de excavación de referencia: 0,6 x 0,3 m
      const cam = v.camaras === '' || v.camaras == null ? (L <= 20 ? 0 : Math.ceil(L / 90) + 1) : Math.round(num(v.camaras));
      const terr = { tierra: 'tierra blanda', ripio: 'ripio o tierra dura', roca: 'roca o bolones' }[v.terreno];
      if (v.metodo === 'maquina') {
        A.add('exc_maquina', L, { desc: `Excavación y tapado de zanja con máquina, ${coma(prof)} x ${coma(ancho)} m (${terr})`, f: fT * fP });
        A.add('maquina_dia', Math.max(1, Math.ceil(L / ((A.P('metros_dia') || 100) / fT))));
      } else A.add('exc_manual', L, { desc: `Excavación y tapado manual de zanja de ${coma(prof)} x ${coma(ancho)} m (${terr})`, f: fT * fP });
      A.add('tendido', L); A.add('mortero_mo', L);
      if (v.superficie === 'pasto') A.add('pasto', L);
      if (v.superficie === 'radier') A.add('radier', L);
      A.add(`montaje_${v.montaje || 'estaca'}`, n);
      A.add('camara_mo', cam);
      A.add('circuito_nuevo', 1);
      A.libre('mat', `Ducto subterráneo ${d} mm (PVC o HDPE, 750 N)`, 'm', Math.ceil(L * 1.05), PRECIO_DUCTO_SUB[d] || 0, `ducto_sub${d}`);
      if (S) A.libre('mat', `Cable RV-K 3 x ${coma(S)} mm²`, 'm', Math.ceil(L * 1.1 + n * 1.5), PRECIO_RVK3[S] || 0, `rvk3_${S}`);
      A.add('arena', red(L * ancho * 0.12, 2)); A.add('mortero', red(L * ancho * 0.1, 2)); A.add('cinta', Math.ceil(L)); A.add('camara', cam); A.add('caja_ip65', n);
      if (v.conEquipos) A.add('proyector', n, { desc: `Proyector LED exterior IP65${W ? ` de ${W} W` : ''}` });
      A.add('automatico_1p', 1, { desc: `Automático 1P ${In} A curva B o C` }); A.add('diferencial_2p', 1, { desc: difDe(In) });
      return {
        cant: L, unidad: 'm',
        diagrama: { tipo: 'zanja', transito: v.zona === 'vehicular' ? 'vehicular' : 'peatonal', dMm: d },
        tecnico: [
          ['Profundidad de la zanja', `${coma(prof)} m: ducto a ${coma(cub)} m bajo la superficie${v.zona === 'vehicular' ? ', con protección mecánica' : ''}, sobre cama de arena y con pendiente de 0,25% hacia las cámaras`, 'RIC N°04 7.9.7.2 y 7.9.7.3'],
          ['Ducto', `${d} mm subterráneo, mínimo 25 mm, resistente a 750 N`, 'RIC N°04 7.9.7.1, 7.9.7.2 y tabla 4.28'],
          ['Conductor', S ? `RV-K 3 x ${coma(S)} mm² (apto para subterráneo, no THHN ni H07V)` : 'Ninguna sección hasta 35 mm² cumple: acorta el tramo o divide la carga', 'RIC N°04 tabla 4.2 y 7.9.1'],
          I ? ['Corriente y caída de tensión', `${coma(red(I, 1))} A para ${Pt} W · caída ${cc.caida != null ? coma(cc.caida) : '-'}% (máx. 3%)`, 'RIC N°03 5.1.3'] : ['Carga', 'Ingresa cantidad y potencia de los equipos para calcular el conductor', ''],
          ['Protección y señalización', `Capa de mortero coloreado de 10 cm que sobresale 0,30 m a cada lado (zanja de ${coma(ancho)} m de ancho) y cinta de peligro eléctrico encima`, 'RIC N°04 7.9.7.12'],
          ['Cámaras de registro', `${cam}: hasta 90 m entre cámaras con máximo 2 curvas de 60°; tramos de 20 m o menos pueden ir sin cámara`, 'RIC N°04 7.9.7.8 y 7.9.7.10'],
          ['Protección', `Termomagnético de ${In} A y diferencial de 30 mA. Equipos y conexiones a la intemperie IPX4 como mínimo; en viviendas, IP54 si reciben lluvia. Criterio: circuito propio y proyectores IP65`, 'RIC N°11 5.6.1 a 5.6.5, RIC N°10 5.1.3.5 y 5.2.4'],
        ],
        alertas: [S == null ? 'El largo es demasiado para la carga: la caída supera el 3% aun con 35 mm².' : null, !n ? 'Sin equipos ingresados se usa cable 3 x 2,5 mm², el mínimo para este tipo de circuito.' : null].filter(Boolean),
        descripcion: `Zanja de ${L} m de ${coma(prof)} m de profundidad con ducto de ${d} mm, cama de arena, capa de mortero coloreado y cinta de advertencia, cable RV-K 3 x ${coma(S || 2.5)} mm²${n ? ` para ${n} proyector${n > 1 ? 'es' : ''}${W ? ` de ${W} W` : ''}` : ''} y ${cam} cámaras de registro (RIC N°04 7.9).`,
      };
    },
  },
  {
    id: 'puntos', icon: '🔌', titulo: 'Puntos: enchufes, centros e interruptores', sub: 'Casa nueva, ampliación o remodelación: precio por punto',
    base: 'punto',
    campos: [
      f('enchufes', 'Enchufes', ''), f('centros', 'Centros de iluminación', ''), f('interruptores', 'Interruptores', ''),
      s('tipo', 'Instalación', { embutido: 'Embutida en albañilería u hormigón', tabique: 'Embutida en tabique', vista: 'A la vista (sobrepuesta)' }, 'embutido'),
      f('largoMedio', 'Distancia media al tablero (m)', 12),
      c('cocina', 'Incluir circuito exclusivo de enchufes de cocina o lavadero (16 A)', true),
    ],
    calc(v, A) {
      const ne = Math.round(num(v.enchufes)); const nc = Math.round(num(v.centros)); const ni = Math.round(num(v.interruptores));
      const pts = ne + nc + ni; if (!pts) return null;
      const Lm = num(v.largoMedio) || 12;
      // RIC N°10 5.1.4.4 a 5.1.4.6: centros a 100 W, enchufes a 250 W, hasta el 90% del circuito
      const cAlum = Math.max(nc ? 1 : 0, Math.ceil((nc * 100) / (0.9 * 10 * 220)));
      const cEnch = Math.max(ne ? 1 : 0, Math.ceil((ne * 250) / (0.9 * 16 * 220)));
      const circ = cAlum + cEnch + (v.cocina ? 1 : 0);
      const difs = difsMinimos(circ);
      const k = { embutido: 'punto_embutido', tabique: 'punto_tabique', vista: 'punto_vista' }[v.tipo] || 'punto_embutido';
      A.add(k, pts);
      A.add('circuito_nuevo', circ);
      A.add('enchufe', ne); A.add('interruptor', ni); A.add('centro', nc);
      const tubo = Math.ceil(pts * Lm * 0.6 + circ * Lm * 0.4);
      A.add('tubo', tubo, { desc: v.tipo === 'vista' ? 'Tubo conduit PVC 20 mm con abrazaderas (o moldura)' : undefined });
      A.libre('mat', 'Conductor H07Z1-K 1,5 mm² (alumbrado)', 'm', Math.ceil(nc * Lm * 0.7 * 3), PRECIO_CABLE_1C[1.5], 'c1_1.5');
      A.libre('mat', 'Conductor H07Z1-K 2,5 mm² (enchufes)', 'm', Math.ceil((ne * Lm * 0.7 + (v.cocina ? Lm * 2 : 0)) * 3), PRECIO_CABLE_1C[2.5], 'c1_2.5');
      A.add('automatico_1p', circ); A.add('diferencial_2p', difs); A.add('proteccion', circ + difs);
      return {
        cant: pts, unidad: 'punto',
        tecnico: [
          ['Circuitos', `${cAlum} de iluminación (10 A, curva B), ${cEnch} de enchufes (16 A, curva C)${v.cocina ? ' y 1 exclusivo de cocina o lavadero (16 A)' : ''}`, 'RIC N°10 5.1.4.2, 5.1.4.4 a 5.1.4.6 y 5.2 d)'],
          ['Diferenciales', `${difs} de 30 mA: todo circuito de alumbrado y enchufes, máximo 3 circuitos por diferencial`, 'RIC N°10 5.1.3.5 y 5.1.3.7'],
          ['Conductores', '1,5 mm² en iluminación y 2,5 mm² en enchufes; neutro igual a la fase; tierra de protección en todos los centros', 'RIC N°04 5.4 y RIC N°10 5.1.2.13 y 5.1.5.3'],
          ['Enchufes', 'Alvéolos protegidos, en puntos accesibles; en cocina al menos 3 dobles o triples', 'RIC N°10 5.1.2.7, 5.1.2.8 y 5.2'],
          ['Centros', 'Terminan en caja de derivación, salvo las luminarias embutidas', 'RIC N°10 5.1.2.12'],
        ],
        alertas: [],
        descripcion: `${pts} puntos ${v.tipo === 'vista' ? 'a la vista' : 'embutidos'}: ${ne} enchufes, ${nc} centros y ${ni} interruptores, en ${circ} circuitos con ${difs} diferencial${difs > 1 ? 'es' : ''} de 30 mA (RIC N°10).`,
      };
    },
  },
  {
    id: 'circuito', icon: '♨️', titulo: 'Circuito exclusivo', sub: 'Horno, encimera, termo, aire acondicionado o bomba de calor',
    base: 'circuito',
    campos: [f('P', 'Potencia del equipo (W)', ''), f('L', 'Distancia desde el tablero (m)', ''), s('sistema', 'Sistema', { mono: 'Monofásico 220 V', tri: 'Trifásico 380 V' }, 'mono'),
      s('tipo', 'Canalización', { embutido: 'Embutida', vista: 'A la vista' }, 'embutido')],
    calc(v, A) {
      const P = num(v.P); const L = num(v.L); if (!(P > 0) || !(L > 0)) return null;
      const tri = v.sistema === 'tri'; const V = tri ? 380 : 220;
      const I = corrienteDesdePotencia({ P, V, fp: 1, sistema: v.sistema });
      const In = Math.max(16, protSiguiente(I * 1.1) || 16);
      const cc = conductorCircuito({ I: In, L, V, sistema: v.sistema, Smin: 2.5, metodo: 'B1' });
      A.add('circ_exclusivo', 1);
      if (L > 15) A.libre('mo', 'Metros adicionales de circuito sobre 15 m', 'm', L - 15, 3000, 'circ_extra');
      if (cc.S) A.libre('mat', `Conductor H07Z1-K ${coma(cc.S)} mm²`, 'm', Math.ceil(L * 1.1 * (tri ? 5 : 3)), PRECIO_CABLE_1C[cc.S] || 0, `c1_${cc.S}`);
      addTubo(A, Math.ceil(L * 1.05), { familia: 'dom', S: cc.S, n: tri ? 5 : 3 });
      A.add(tri ? 'automatico_3p' : 'automatico_1p', 1, { desc: `Automático ${tri ? '3P' : '1P'} ${In} A curva C` });
      A.add(tri ? 'diferencial_4p' : 'diferencial_2p', 1, { desc: difDe(In, tri) });
      return {
        cant: 1, unidad: 'circuito',
        tecnico: [
          ['Corriente', `${coma(red(I, 1))} A → protección de ${In} A (potencia + 10%; 16 A como mínimo para horno o cocina eléctrica)`, 'RIC N°10 5.1.4.1 y 5.2 e)'],
          ['Conductor', cc.S ? `${coma(cc.S)} mm² (por corriente ${coma(cc.porCorriente)} mm², por caída ${coma(cc.porCaida)} mm²), caída ${coma(cc.caida)}%` : 'Ninguna sección hasta 35 mm² cumple', 'RIC N°04 tabla 4.4 y RIC N°03 5.1.3'],
          ['Protección', 'Termomagnético y diferencial de 30 mA, de corriente igual o mayor que el automático. En viviendas, el horno o la cocina eléctrica llevan un circuito independiente', 'RIC N°10 5.1.3.5, 5.1.3.6 y 5.2 c) y e)'],
        ],
        alertas: cc.S ? [] : ['La distancia es demasiado larga para esa potencia.'],
        descripcion: `Circuito exclusivo de ${In} A ${tri ? 'trifásico' : 'monofásico'} para equipo de ${P} W a ${L} m del tablero, conductor ${coma(cc.S || '-')} mm², con termomagnético y diferencial 30 mA (RIC N°10 5.2 e).`,
      };
    },
  },
  {
    id: 'tablero', icon: '🗄️', titulo: 'Tablero eléctrico', sub: 'Cambio de tablero, más circuitos o agregar diferenciales',
    base: 'tablero',
    campos: [s('trabajo', 'Trabajo', { cambio: 'Cambiar el tablero completo', nuevo: 'Tablero nuevo', ampliar: 'Agregar circuitos o diferenciales al existente' }, 'cambio'),
      s('sistema', 'Sistema', { mono: 'Monofásico', tri: 'Trifásico' }, 'mono'),
      f('circuitos', 'Circuitos', 6), f('difs', 'Diferenciales', '', { ph: 'Automático (1 cada 3 circuitos)' }), c('reserva', 'Dejar 25% de espacio para ampliaciones (obligatorio si la instalación es nueva)', true)],
    calc(v, A) {
      const nc = Math.round(num(v.circuitos)); if (!nc) return null;
      const tri = v.sistema === 'tri';
      const nd = v.difs === '' || v.difs == null ? (v.trabajo === 'ampliar' ? Math.ceil(nc / 3) : difsMinimos(nc)) : Math.round(num(v.difs));
      const mods = Math.ceil((nc + nd * (tri ? 4 : 2) + (tri ? 4 : 2)) * (v.reserva ? 1.25 : 1));
      const modsStd = [8, 12, 18, 24, 36, 48, 54, 72].find((m) => m >= mods) || mods;
      if (v.trabajo === 'cambio') A.add('tablero_cambio', 1); else if (v.trabajo === 'nuevo') A.add('tablero_armado', 1);
      A.add('proteccion', v.trabajo === 'ampliar' ? nc + nd : 0);
      A.add('rotulacion', 1);
      if (v.trabajo !== 'ampliar') { A.add('gabinete_mod', modsStd, { desc: `Tablero ${modsStd} módulos con cubierta cubre equipos y puerta` }); A.add(tri ? 'automatico_4p' : 'automatico_2p', 1, { desc: `Protección general ${tri ? '4P' : '2P'} de corte omnipolar` }); A.add('barras', 1); }
      A.add('automatico_1p', nc); A.add(tri ? 'diferencial_4p' : 'diferencial_2p', nd);
      return {
        cant: v.trabajo === 'ampliar' ? nc : 1, unidad: v.trabajo === 'ampliar' ? 'circuito' : 'tablero',
        tecnico: [
          ['Tablero', `${modsStd} módulos DIN, con cubierta cubre equipos y puerta exterior`, 'RIC N°02 6.1.3'],
          ['Espacio para ampliar', v.reserva ? '25% de la capacidad libre para crecer, exigido en instalaciones nuevas' : 'Sin espacio de reserva: solo se acepta si la instalación no es nueva', 'RIC N°02 6.1.16.3'],
          ['Protección general', 'Corte omnipolar (fases y neutro)', 'RIC N°10 5.1.3.3, RIC N°02 6.6.2 y RIC N°06 6.5'],
          ['Diferenciales', `${nd} de 30 mA, máximo 3 circuitos por diferencial`, 'RIC N°10 5.1.3.5 y 5.1.3.7'],
          ['Rotulación', 'Cuadro indicador con número y función de cada circuito, diagrama unilineal actualizado y rotulado de cada protección', 'RIC N°02 5.3.6.1, 5.3.6.2 y 5.3.7'],
        ],
        alertas: [...(v.trabajo === 'nuevo' && !v.reserva ? ['En una instalación nueva el tablero debe prever una ampliación del 25% (RIC N°02 6.1.16.3).'] : []), ...(nd * 3 < nc ? ['Hay más de 3 circuitos por diferencial (RIC N°10 5.1.3.7).'] : []), ...(v.trabajo !== 'ampliar' && nd === 1 && nc > 1 ? ['Un solo diferencial para todos los circuitos: si agrupa varios circuitos no puede cubrir el 100 % de la instalación (RIC N°10 5.1.3.7). Usa al menos 2.'] : [])],
        descripcion: `${{ cambio: 'Cambio de tablero', nuevo: 'Tablero nuevo', ampliar: 'Ampliación de tablero' }[v.trabajo]} ${tri ? 'trifásico' : 'monofásico'} con ${nc} circuitos y ${nd} diferencial${nd > 1 ? 'es' : ''} de 30 mA, rotulado según RIC N°02.`,
      };
    },
  },
  {
    id: 'empalme', icon: '🔋', titulo: 'Empalme y medidor', sub: 'Empalme nuevo, aumento de potencia o traslado de medidor',
    base: 'empalme',
    campos: [s('trabajo', 'Trabajo', { nuevo_mono: 'Empalme nuevo monofásico', nuevo_tri: 'Empalme nuevo trifásico', aumento: 'Aumento de potencia', traslado: 'Traslado de medidor' }, 'nuevo_mono'),
      f('kW', 'Potencia a contratar (kW)', ''), c('te1', 'Incluir declaración TE1', true)],
    calc(v, A) {
      const kW = num(v.kW);
      const mo = { nuevo_mono: 'empalme_mono_mo', nuevo_tri: 'empalme_tri_mo', aumento: 'aumento_mo', traslado: 'traslado_mo' }[v.trabajo];
      const mat = { nuevo_mono: 'empalme_mono_mat', nuevo_tri: 'empalme_tri_mat', aumento: 'aumento_mat', traslado: 'empalme_mono_mat' }[v.trabajo];
      A.add(mo, 1); A.add(mat, 1); A.add('tramite_distrib', 1);
      if (v.te1) { A.add('te1', 1); if (kW > 10) A.add('te1_kw', kW - 10); }
      // El monofásico normalizado llega a 13 kW (63 A); en un aumento o traslado sobre eso se toma trifásico
      const tri = v.trabajo === 'nuevo_tri' || (v.trabajo !== 'nuevo_mono' && kW > EMPALMES_BT.mono.at(-1)[1]);
      const e = kW ? empalmeNormalizado(kW, tri) : null;
      return {
        cant: 1, unidad: 'empalme',
        tecnico: [
          e ? ['Capacidad', `Empalme ${tri ? 'trifásico' : 'monofásico'} normalizado de ${e.A} A, para contratar hasta ${coma(e.kW)} kW. No puede superar la potencia total instalada que se declara, salvo el mínimo de 25 A de las viviendas`, 'RIC N°01 5.3 y anexo 1.3']
            : ['Capacidad', 'Se ajusta a un valor normalizado según la potencia total instalada, sin superarla', 'RIC N°01 5.3 y anexo 1.3'],
          ['Viviendas', 'Protección mínima de 25 A y alimentador de 4 mm² como mínimo', 'RIC N°10 5.2 y RIC N°03 5.1.2'],
          ['Ubicación del medidor', 'En la fachada, o junto a la línea de cierre, a 15 m como máximo de la puerta de acceso y con lectura fácil desde la calle. En zonas rurales se acuerda con la distribuidora', 'RIC N°01 7.1 a 7.4'],
          ['Caja de empalme', 'Resistencia mecánica IK 09 como mínimo; caja, mica y canalización no metálica con protección UV si les da el sol', 'RIC N°01 6.3 y 6.5'],
          ['Tubo entre el medidor y el primer tablero', 'Si el alimentador va en tubo, el diámetro debe permitir ampliar al doble la sección instalada, con 32 mm como mínimo', 'RIC N°01 7.15'],
          ['Protección del empalme', 'Poder de corte de 1,2 veces la corriente de cortocircuito del punto o más, y la curva más lenta de operación (otra curva solo con un estudio de coordinación y selectividad)', 'RIC N°01 8.1 y 8.2'],
          ['Energización', 'Solo con la instalación declarada ante la SEC. La distribuidora debe denegarla si el empalme no cumple, si la protección opera al energizar o si la instalación no existe o está inconclusa', 'RIC N°01 5.2 y 5.4'],
        ],
        alertas: ['Los cargos y la conexión de la distribuidora se cobran aparte.', kW && !e ? (tri ? 'Sobre 612 kW no hay empalme normalizado en baja tensión (RIC N°01, anexo 1.3): se estudia en media tensión.' : 'El empalme monofásico normalizado llega a 63 A, 13 kW a contratar (RIC N°01, anexo 1.3): con más potencia va trifásico.') : null].filter(Boolean),
        descripcion: `${{ nuevo_mono: 'Empalme nuevo monofásico', nuevo_tri: 'Empalme nuevo trifásico', aumento: 'Aumento de capacidad del empalme', traslado: 'Traslado de medidor' }[v.trabajo]}${kW ? ` para ${coma(kW)} kW` : ''}, según RIC N°01${v.te1 ? ', con declaración TE1' : ''}. No incluye los cargos de la distribuidora.`,
      };
    },
  },
  {
    id: 'tramites', icon: '📑', titulo: 'Trámites SEC (TE1, TE4, TE6)', sub: 'Planos, cuadro de cargas, memoria, mediciones y declaración',
    base: 'trámite',
    campos: [s('te', 'Declaración', { te1: 'TE1: instalación de consumo', te4: 'TE4: generación fotovoltaica', te6: 'TE6: cargador de vehículo eléctrico' }, 'te1'),
      f('kW', 'Potencia instalada (kW)', 10), c('visita', 'Incluir visita de levantamiento', true), c('memoria', 'Incluir memoria de cálculo'), c('mediciones', 'Incluir mediciones de verificación inicial', true)],
    calc(v, A) {
      const kW = num(v.kW);
      if (v.visita) A.add('visita', 1);
      A.add(v.te, 1);
      if (v.te === 'te1' && kW > 10) A.add('te1_kw', kW - 10);
      if (v.memoria) A.add('memoria', 1);
      if (v.mediciones) A.add('mediciones', 1);
      const ref = { te1: 'RIC N°18 (presentación de proyectos) y RIC N°19', te4: 'RGR N°01/2024 y DS 57/2019 (Netbilling, Ley 20.571)', te6: 'RIC N°15 y RIC N°18' }[v.te];
      return {
        cant: 1, unidad: 'trámite',
        tecnico: [
          ['Documentos', 'Planos, diagrama unilineal, cuadro de cargas y memoria según el pliego de presentación de proyectos', 'RIC N°18'],
          ['Verificación', 'Inspección, pruebas y ensayos antes de declarar; informe con fotos', 'RIC N°19 6, 7 y 8.1'],
          ['Pliego del trámite', ref, ref],
        ],
        alertas: [],
        descripcion: `Elaboración de planos y documentos, y declaración ${v.te.toUpperCase()} ante la SEC${kW ? ` (${coma(kW)} kW)` : ''}, según ${ref}.`,
      };
    },
  },
  {
    id: 'ev', icon: '🚗', titulo: 'Cargador de vehículo eléctrico', sub: 'Circuito, protecciones, instalación y TE6 · RIC N°15',
    base: 'cargador',
    campos: [s('kW', 'Potencia del cargador', { 3.7: '3,7 kW (16 A mono)', 7.4: '7,4 kW (32 A mono)', 11: '11 kW (16 A tri)', 22: '22 kW (32 A tri)' }, '7.4'),
      f('L', 'Distancia desde el tablero (m)', ''), s('dc', 'Protección por corriente continua', { trae: 'El cargador trae detección de 6 mA CC', rdc: 'Agregar RDC-DD de 6 mA', tipoB: 'Usar diferencial tipo B' }, 'trae'),
      c('conCargador', 'Incluir el cargador en el precio'), c('te6', 'Incluir declaración TE6', true)],
    calc(v, A) {
      const kW = num(v.kW); const L = num(v.L); if (!(L > 0)) return null;
      const tri = kW > 8; const V = tri ? 380 : 220;
      const I = { 3.7: 16, 7.4: 32, 11: 16, 22: 32 }[kW] ?? corrienteDesdePotencia({ P: kW * 1000, V, fp: 1, sistema: tri ? 'tri' : 'mono' });
      // La protección se ajusta a 1,10 veces la corriente nominal del cargador (12.6.2) y el conductor queda protegido por
      // ella (12.3). En trifásico los conductores son de 0,6/1 kV (10.4): H07Z1-K es de 450/750 V y no sirve.
      const In = protSiguiente(I * 1.1);
      const cc = conductorCircuito({ I, In, L, V, sistema: tri ? 'tri' : 'mono', Smin: 2.5, tipo: tri ? 90 : 70 });
      A.add('ev_mo', 1); A.add('circuito_nuevo', 1);
      if (cc.S && tri) A.libre('mat', `Conductores RV-K 0,6/1 kV 5 x ${coma(cc.S)} mm² (3 fases, neutro y tierra)`, 'm', Math.ceil(L * 1.1), PRECIO_RVK5[cc.S] || 0, `rvk5_${cc.S}`);
      else if (cc.S) A.libre('mat', `Conductor H07Z1-K ${coma(cc.S)} mm²`, 'm', Math.ceil(L * 1.1 * 3), PRECIO_CABLE_1C[cc.S] || 0, `c1_${cc.S}`);
      addTubo(A, Math.ceil(L * 1.05), { familia: tri ? 'fuerza' : 'dom', S: cc.S, n: tri ? 5 : 3 });
      A.add(tri ? 'automatico_4p' : 'automatico_2p', 1, { desc: `Automático ${tri ? '4P' : '2P'} ${In} A curva C` });
      if (v.dc === 'tipoB') A.add('dif_tipo_b', 1, { desc: difDe(In, tri).replace('tipo A', 'tipo B') }); else { A.add(tri ? 'diferencial_4p' : 'diferencial_2p', 1, { desc: difDe(In, tri) }); if (v.dc === 'rdc') A.add('dc6ma', 1); }
      if (v.conCargador) A.add('ev_cargador', 1, { desc: `Cargador de pared (SAVE) modo 3, ${coma(kW)} kW` });
      if (v.te6) A.add('te6', 1);
      return {
        cant: 1, unidad: 'cargador',
        tecnico: [
          ['Circuito', `Exclusivo para el cargador, ${coma(red(I, 1))} A → protección ${tri ? 'tetrapolar' : 'bipolar'} de ${In} A (1,10 veces la corriente del cargador)`, 'RIC N°15 12.1, 12.6.2 y 12.6.4'],
          ['Conductor', cc.S ? `${coma(cc.S)} mm² (mínimo 2,5 mm²) de ${tri ? '0,6/1 kV' : '450/750 V o más'}, caída ${coma(cc.caida)}%` : 'Ninguna sección hasta 35 mm² cumple', 'RIC N°15 10.4, 12.3 y 12.4 y RIC N°03 5.1.3'],
          ['Diferencial', v.dc === 'tipoB' ? 'Tipo B de 30 mA' : `Tipo A de 30 mA${v.dc === 'rdc' ? ' más detección de 6 mA en corriente continua' : ', el cargador detecta la fuga de 6 mA CC'}`, 'RIC N°15 12.5.4 y 12.5.5'],
          ['Cargador', 'Autorizado por la SEC, con sus conectores entre 1 y 1,3 m de altura si va en muro, el cable sin tocar el suelo y protegido de golpes de vehículos', 'RIC N°15 15.4, 15.6, 15.8 y 16.1'],
          ['Declaración', 'TE6 ante la SEC, hecha por un instalador autorizado', 'RIC N°15 5.3 y 5.14'],
        ],
        alertas: [],
        descripcion: `Instalación de cargador de vehículo eléctrico de ${coma(kW)} kW con circuito exclusivo de ${In} A, conductor ${coma(cc.S || '-')} mm² y diferencial ${v.dc === 'tipoB' ? 'tipo B' : 'tipo A con detección de 6 mA CC'} (RIC N°15 12)${v.te6 ? ', con declaración TE6' : ''}.`,
      };
    },
  },
  {
    id: 'fv', icon: '☀️', titulo: 'Paneles solares (Netbilling)', sub: 'Precio por kWp instalado, con TE4 y conexión · RGR N°02',
    base: 'kWp',
    campos: [f('kWp', 'Potencia a instalar (kWp)', ''), f('Wp', 'Potencia de cada panel (Wp)', 550),
      s('techo', 'Montaje', { zinc: 'Techo de zinc o planchas', teja: 'Techo de teja', losa: 'Losa o techo plano', suelo: 'En suelo' }, 'zinc'),
      f('Lcable', 'Metros de cable entre paneles e inversor', 20), c('conEquipos', 'Incluir paneles e inversor en el precio', true), c('te4', 'Incluir TE4 y gestión Netbilling', true)],
    calc(v, A) {
      const kWp = num(v.kWp); if (!(kWp > 0)) return null;
      const Wp = num(v.Wp) || 550; const np = Math.ceil(kWp * 1000 / Wp); const kWreal = red(np * Wp / 1000, 2);
      const fT = { zinc: 1, teja: 1.3, losa: 1.1, suelo: 1.2 }[v.techo] || 1;
      A.add('fv_mo', kWreal, { f: fT });
      A.add('estructura', np); A.add('fv_prot', 1); A.add('cable_solar', Math.ceil(num(v.Lcable) * 2));
      if (v.conEquipos) { A.add('panel_wp', np * Wp, { desc: `Paneles fotovoltaicos (${np} x ${Wp} Wp)`, unidad: 'Wp' }); A.add('inversor_kw', Math.ceil(kWreal / 1.2 * 2) / 2, { desc: 'Inversor de conexión a red (precio por kW nominal)' }); }
      if (v.te4) { A.add('te4', 1); A.add('netbilling', 1); }
      return {
        cant: kWreal, unidad: 'kWp',
        tecnico: [
          ['Paneles', `${np} paneles de ${Wp} Wp = ${coma(kWreal)} kWp, autorizados por la SEC`, 'RGR N°02 sección 8'],
          ['Inversor', 'Autorizado por la SEC para conexión a la red. Criterio: relación CC/CA cercana a 1,2', 'RGR N°02 sección 12'],
          ['Protecciones', 'Seccionamiento y protección en CC y CA, puesta a tierra de estructuras', 'RGR N°02 y RIC N°06'],
          ['Trámite', 'Declaración TE4 y conexión Netbilling con la distribuidora', 'RGR N°01/2024 y DS 57/2019 (Ley 20.571)'],
        ],
        alertas: ['Usa "Nueva instalación fotovoltaica" para dimensionar strings, cables y protecciones en detalle.'],
        descripcion: `Sistema fotovoltaico de ${coma(kWreal)} kWp (${np} paneles de ${Wp} Wp) conectado a red, ${v.conEquipos ? 'con suministro de paneles e inversor, ' : ''}estructura, protecciones CC y CA${v.te4 ? ', declaración TE4 y conexión Netbilling' : ''} (RGR N°02).`,
      };
    },
  },
  {
    id: 'spt', icon: '⏚', titulo: 'Puesta a tierra', sub: 'Resistividad, barras o malla, medición e informe · RIC N°06',
    base: 'puesta a tierra',
    campos: [s('tipo', 'Electrodo', { barra: 'Barras copperweld', malla: 'Malla de conductor desnudo' }, 'barra'),
      f('barras', 'Cantidad de barras', 1), f('mallaM', 'Metros de conductor de malla', ''), f('conexion', 'Metros de conductor hasta el tablero', 5),
      c('resistividad', 'Incluir medición de resistividad', false), c('informe', 'Incluir medición final e informe', true)],
    calc(v, A) {
      const nb = Math.round(num(v.barras)); const mm = num(v.mallaM);
      if (v.tipo === 'barra' && !nb) return null; if (v.tipo === 'malla' && !mm) return null;
      if (v.resistividad) A.add('resistividad', 1);
      if (nb) { A.add('spt_barra_mo', nb); A.add('barra_cu', nb); }
      if (mm) A.add('spt_malla_mo', mm);
      const cu = Math.ceil((mm || 0) + num(v.conexion) + (nb > 1 ? (nb - 1) * 3.5 : 0));
      A.add('cu_desnudo', cu); A.add('union_exo', nb + (mm ? Math.ceil(mm / 5) : 0) + 1); A.add('camarilla', 1);
      if (v.informe) A.add('informe_spt', 1);
      return {
        cant: 1, unidad: 'puesta a tierra',
        tecnico: [
          ['Conductor del electrodo', 'Cobre desnudo nuevo de 25 mm² como mínimo, clase 2', 'RIC N°06 8.7 y 8.9'],
          ['Profundidad y separación', 'Malla a 0,5 m como mínimo; si van varias barras, separadas al menos el doble de su largo y unidas con conductor de 16 mm² o más', 'RIC N°06 8.11 y 8.3.2'],
          ['Uniones enterradas', 'Soldadura exotérmica o conector apto para enterrar. Si la unión no queda registrable, solo soldadura de alto punto de fusión', 'RIC N°06 7.11 a) y c)'],
          ['Punto de medición', 'Camarilla de 160 mm o cámara de 30 x 30 cm', 'RIC N°06 5.15'],
          ['Valor', 'Tierra de servicio hasta 20 Ω (80 Ω con las condiciones del 6.2); medición con instrumento calibrado y fotos', 'RIC N°06 6.1, 6.2 y 11.4'],
        ],
        alertas: [],
        descripcion: `Construcción de puesta a tierra con ${nb ? `${nb} barra${nb > 1 ? 's' : ''} copperweld` : ''}${nb && mm ? ' y ' : ''}${mm ? `malla de ${mm} m` : ''} de cobre desnudo 25 mm², uniones exotérmicas y camarilla de registro${v.informe ? ', con medición e informe' : ''} (RIC N°06).`,
      };
    },
  },
  {
    id: 'motor', icon: '⚙️', titulo: 'Motor o bomba', sub: 'Partida directa, estrella-triángulo, variador o partidor suave · RIC N°07',
    base: 'motor',
    campos: [f('kW', 'Potencia del motor (kW)', ''), s('sistema', 'Sistema', { tri: 'Trifásico 380 V', mono: 'Monofásico 220 V' }, 'tri'),
      s('partida', 'Partida', { directa: 'Directa', yd: 'Estrella-triángulo', vdf: 'Variador de frecuencia', suave: 'Partidor suave' }, 'directa'),
      f('L', 'Distancia del tablero al motor (m)', ''), c('montaje', 'Incluir montaje del motor o bomba', true)],
    calc(v, A) {
      const kW = num(v.kW); const L = num(v.L); if (!(kW > 0) || !(L > 0)) return null;
      const tri = v.sistema === 'tri'; const V = tri ? 380 : 220;
      const In = corrienteMotor({ PkW: kW, V, fp: 0.85, eta: 0.88, sistema: v.sistema });
      const cc = conductorCircuito({ I: In * 1.25, L, V, sistema: v.sistema, Smin: kW > 2.2 ? 2.5 : 1.5, fp: 0.85, pctMax: 3 });
      if (v.montaje) A.add('motor_mo', 1);
      A.add('tablero_fuerza_mo', 1); A.add('puesta_marcha', 1); A.add('gabinete_fuerza', 1);
      A.add(tri ? 'automatico_3p' : 'automatico_2p', 1, { desc: `Automático ${tri ? '3P' : '2P'} curva D o motor` });
      A.add('guardamotor', 1);
      if (v.partida === 'directa') A.add('partida_directa', 1);
      if (v.partida === 'yd') A.add('partida_yd', 1);
      if (v.partida === 'vdf') { A.add('vdf_base', 1); A.add('vdf_kw', kW); }
      if (v.partida === 'suave') { A.add('suave_base', 1); A.add('suave_kw', kW); }
      if (cc.S) A.libre('mat', `Cable RV-K ${tri ? 4 : 3} x ${coma(cc.S)} mm²`, 'm', Math.ceil(L * 1.1), (tri ? PRECIO_RVK5 : PRECIO_RVK3)[cc.S] || 0, `rvk${tri ? 4 : 3}_${cc.S}`);
      return {
        cant: 1, unidad: 'motor',
        tecnico: [
          ['Corriente nominal', `${coma(red(In, 1))} A (estimada con fp 0,85 y rendimiento 88%; usa la placa si la tienes)`, 'RIC N°07'],
          ['Conductor', cc.S ? `${coma(cc.S)} mm² para 1,25 x In; caída ${coma(cc.caida)}%` : 'Ninguna sección hasta 35 mm² cumple', 'RIC N°07 5.5.1 y 5.5.2'],
          ['Protecciones', 'Termomagnético y guardamotor exclusivos para el motor (In de 3 A o más)', 'RIC N°07 5.4.11'],
          ['Partida', v.partida === 'directa' ? 'Directa: revisa que la corriente de partida no afecte a la red' : { yd: 'Estrella-triángulo: motor con 6 bornes y tensión de triángulo igual a la red', vdf: 'Variador: cable apantallado si el fabricante lo pide', suave: 'Partidor suave con bypass' }[v.partida], 'RIC N°07 cap. 5'],
        ],
        alertas: [v.partida === 'yd' && !tri ? 'La partida estrella-triángulo es solo para motores trifásicos.' : null].filter(Boolean),
        descripcion: `Instalación eléctrica de motor o bomba de ${coma(kW)} kW ${tri ? 'trifásico' : 'monofásico'} con partida ${{ directa: 'directa', yd: 'estrella-triángulo', vdf: 'con variador de frecuencia', suave: 'con partidor suave' }[v.partida]}, termomagnético y guardamotor exclusivos y cable ${coma(cc.S || '-')} mm² (RIC N°07 5.4.11 y 5.5).`,
      };
    },
  },
  {
    id: 'mantencion', icon: '🔧', titulo: 'Mantención y diagnóstico', sub: 'Visita, horas, termografía, mediciones e informe · RIC N°17',
    base: 'visita',
    campos: [f('horas', 'Horas de trabajo (además de la primera)', 1), f('tableros', 'Tableros a mantener', 1), c('termografia', 'Inspección termográfica'),
      c('mediciones', 'Mediciones de aislación, tierra y diferenciales', true), c('informe', 'Informe escrito', true), c('traslado', 'Traslado fuera de la zona')],
    calc(v, A) {
      const nt = Math.round(num(v.tableros));
      A.add('visita', 1); A.add('hora', num(v.horas)); A.add('mantencion_tablero', nt);
      if (v.termografia) A.add('termografia', Math.max(1, nt));
      if (v.mediciones) A.add('mediciones', 1);
      if (v.informe) A.add('informe_mant', 1);
      if (v.traslado) A.add('traslado', 1);
      return {
        cant: 1, unidad: 'visita',
        tecnico: [
          ['Mantenimiento', 'Inspección, limpieza, reapriete y prueba de protecciones con la frecuencia que fija el plan de mantenimiento', 'RIC N°17 6.1'],
          ['Mediciones', 'Aislación (mín. 0,5 MΩ a 500 V), continuidad, puesta a tierra y disparo de diferenciales', 'RIC N°19 7.2, 7.3 y 7.6'],
          ['Registro', 'Informe con resultados y recomendaciones', 'RIC N°17 y RIC N°19 8.2'],
        ],
        alertas: [],
        descripcion: `Mantención de ${nt} tablero${nt === 1 ? '' : 's'}${v.termografia ? ' con termografía' : ''}${v.mediciones ? ', mediciones de aislación, puesta a tierra y diferenciales' : ''}${v.informe ? ' e informe' : ''} (RIC N°17 y N°19).`,
      };
    },
  },
  {
    id: 'regularizar', icon: '🏚️', titulo: 'Regularizar instalación antigua', sub: 'Levantamiento, correcciones típicas y TE1',
    base: 'regularización',
    campos: [f('kW', 'Potencia instalada (kW)', 6), c('tablero', 'Cambiar el tablero', true), f('circuitos', 'Circuitos del tablero', 5),
      c('spt', 'Hacer puesta a tierra nueva', true), f('recablear', 'Metros de circuito a recablear', ''), c('mediciones', 'Mediciones de verificación', true), c('te1', 'Declaración TE1', true)],
    calc(v, A) {
      const kW = num(v.kW); const nc = Math.round(num(v.circuitos)) || 4; const nd = difsMinimos(nc);
      A.add('visita', 1);
      if (v.tablero) { A.add('tablero_cambio', 1); A.add('gabinete_mod', [12, 18, 24, 36].find((m) => m >= Math.ceil((nc + nd * 2 + 2) * 1.25)) || 36); A.add('automatico_2p', 1, { desc: 'Protección general 2P de corte omnipolar' }); A.add('automatico_1p', nc); A.add('diferencial_2p', nd); A.add('barras', 1); A.add('rotulacion', 1); }
      if (v.spt) { A.add('spt_barra_mo', 1); A.add('barra_cu', 1); A.add('cu_desnudo', 6); A.add('union_exo', 2); A.add('camarilla', 1); }
      A.add('recableado', num(v.recablear));
      if (num(v.recablear)) A.libre('mat', 'Conductor H07Z1-K 2,5 mm²', 'm', Math.ceil(num(v.recablear) * 3), PRECIO_CABLE_1C[2.5], 'c1_2.5');
      if (v.mediciones) A.add('mediciones', 1);
      if (v.te1) { A.add('te1', 1); if (kW > 10) A.add('te1_kw', kW - 10); }
      return {
        cant: 1, unidad: 'regularización',
        tecnico: [
          ['Diferenciales', 'Todos los circuitos de alumbrado y enchufes con diferencial de 30 mA', 'RIC N°10 5.1.3.5 y 5.2 c)'],
          ['Tablero', 'Con cubierta cubre equipos y puerta, protección general omnipolar, unilineal y rotulado', 'RIC N°02 6.1.3, 6.6.2 y 5.3.6'],
          ['Puesta a tierra', 'Tierra de protección y de servicio con camarilla de registro', 'RIC N°06 5.15, 6 y 7'],
          ['Conductores', 'Reemplazar cables sin certificación, cordones o empalmes a la vista', 'RIC N°04'],
          ['Verificación y declaración', 'Inspección, mediciones e informe antes de declarar TE1', 'RIC N°19 y RIC N°18'],
        ],
        alertas: ['Lo que hay que corregir depende del levantamiento: ajusta las cantidades después de la visita.'],
        descripcion: `Regularización de instalación existente de ${coma(kW)} kW: levantamiento${v.tablero ? ', cambio de tablero con diferenciales' : ''}${v.spt ? ', puesta a tierra' : ''}${num(v.recablear) ? `, recableado de ${num(v.recablear)} m` : ''}${v.mediciones ? ', mediciones' : ''}${v.te1 ? ' y declaración TE1' : ''} (RIC N°10, N°02, N°06, N°19 y N°18).`,
      };
    },
  },
  {
    id: 'generador', icon: '🛢️', titulo: 'Generador de respaldo', sub: 'Tablero de transferencia manual o automática · RIC N°09 y N°08',
    base: 'generador',
    campos: [s('transf', 'Transferencia', { manual: 'Manual con enclavamiento', auto: 'Automática (ATS)' }, 'manual'), f('L', 'Distancia del generador al tablero (m)', 10),
      f('kVA', 'Potencia del generador (kVA)', ''), s('sistema', 'Sistema', { mono: 'Monofásico', tri: 'Trifásico' }, 'mono')],
    calc(v, A) {
      const kVA = num(v.kVA); const L = num(v.L); if (!(kVA > 0)) return null;
      const tri = v.sistema === 'tri'; const V = tri ? 380 : 220;
      const I = corrienteDesdePotencia({ P: kVA * 1000, V, fp: 1, sistema: v.sistema });
      const cc = conductorCircuito({ I, L: L || 10, V, sistema: v.sistema, Smin: 4 });
      A.add('generador_mo', 1); A.add('transf_mo', 1); A.add(v.transf === 'auto' ? 'transf_auto' : 'transf_manual', 1);
      if (cc.S) A.libre('mat', `Cable RV-K ${tri ? 5 : 3} x ${coma(cc.S)} mm²`, 'm', Math.ceil((L || 10) * 1.1), (tri ? PRECIO_RVK5 : PRECIO_RVK3)[cc.S] || 0, `rvk${tri ? 5 : 3}_${cc.S}`);
      return {
        cant: 1, unidad: 'generador',
        tecnico: [
          ['Transferencia', 'Abierta: la carga pasa de la red al generador sin unirlos. Los aparatos del tablero de transferencia deben poder operarse en automático y a mano y cumplir la IEC 61439. Criterio: enclavamiento mecánico y eléctrico entre la red y el generador', 'RIC N°09 4.19 y 5.14 y RIC N°02 6.7.4'],
          ['Conductor', cc.S ? `${coma(cc.S)} mm² para ${coma(red(I, 1))} A, caída ${coma(cc.caida)}%` : 'Ninguna sección hasta 35 mm² cumple', 'RIC N°04 y RIC N°03 5.1.3'],
          ['Puesta a tierra', 'Carcasa del generador conectada a la tierra de protección', 'RIC N°06 7.2'],
        ],
        alertas: v.transf === 'auto' ? [] : ['Si el generador alimenta sistemas de emergencia de los grupos 1 o 2, la transferencia debe ser automática; la manual solo sirve para el grupo 0 (RIC N°08 8.8.1).'],
        descripcion: `Instalación de generador de respaldo de ${coma(kVA)} kVA con tablero de transferencia ${v.transf === 'auto' ? 'automática' : 'manual con enclavamiento'} (RIC N°09 y N°08).`,
      };
    },
  },
];

// Calcula una partida con los datos ingresados. Devuelve los ítems, los totales y lo técnico.
export function calcularPartida(id, valores = {}, { precios = {}, tarifas = [], sinMateriales = false, imprevistos = 10 } = {}) {
  const p = PARTIDAS.find((x) => x.id === id); if (!p) return null;
  const v = Object.fromEntries(p.campos.map((c) => [c.id, valores[c.id] ?? c.def]));
  const A = armador(precios, tarifas);
  const r = p.calc(v, A); if (!r) return null;
  let items = A.items;
  if (sinMateriales) items = items.filter((i) => i.grupo !== 'mat');
  const suma = (g) => items.filter((i) => g.includes(i.grupo)).reduce((a, i) => a + i.cant * i.precio, 0);
  const mo = suma(['mo']); const otros = suma(['otros']); const mat = suma(['mat']);
  const pct = Math.max(0, num(imprevistos));
  const imp = Math.round((mo + otros + mat) * pct / 100);
  if (imp) items = [...items, { grupo: 'otros', desc: `Imprevistos y utilidad (${coma(pct)}%)`, unidad: 'gl', cant: 1, precio: imp, clave: 'imprevistos' }];
  const total = mo + otros + mat + imp;
  return { ...r, partida: p, items, mo, otros, mat, imp, total, porUnidad: r.cant ? Math.round(total / r.cant) : total, usados: [...A.usados],
    editables: [
      ...[...A.usados].map((k) => ({ clave: k, desc: PRECIOS[k].desc, unidad: PRECIOS[k].unidad, precio: A.P(k), defecto: PRECIOS[k].precio, cambiado: precios[k] != null && precios[k] !== '' })),
      ...[...A.libres].map(([k, x]) => ({ clave: k, desc: x.desc, unidad: x.unidad, precio: precios[k] != null && precios[k] !== '' ? num(precios[k]) : x.defecto, defecto: x.defecto, cambiado: precios[k] != null && precios[k] !== '' })),
    ] };
}
