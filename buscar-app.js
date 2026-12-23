// Buscador general del inicio: encuentra calculadoras y pantallas, fichas de Zonas de seguridad y de Redes industriales, esquemas de conexión,
// acciones (nueva cotización, nuevo cliente…), clientes y cotizaciones guardadas. Tolera tildes, mayúsculas y errores de tipeo, y conoce sinónimos de terreno
// («voltaje» por «tensión», «breaker» por «automático», «presupuesto» por «cotización»). Todo es local, sin internet.

export const normalizar = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/²/g, '2').replace(/[^a-z0-9ñ]+/g, ' ').trim();

// Palabras que no aportan a la búsqueda
const VACIAS = new Set('a al como con de del el en es la las lo los me mi mis o para por que quiero un una unos unas y ver hacer calcular calculo buscar abrir ir necesito tengo'.split(' '));

// Raíz simple: plurales y diminutivos comunes («cables» → «cable», «tableros» → «tablero»)
const raiz = (w) => (w.length <= 4 || !w.endsWith('s') ? w : w.endsWith('ces') ? `${w.slice(0, -3)}z` : /[lnrdj]es$/.test(w) ? w.slice(0, -2) : w.slice(0, -1));
export const palabras = (s) => normalizar(s).split(' ').filter((w) => w && !VACIAS.has(w)).map(raiz);

// Sinónimos de palabras sueltas: la palabra escrita también busca estas otras
const SINONIMOS = {
  voltaje: ['tension'], volt: ['tension'], tension: ['voltaje'], baja: ['caida'], perdida: ['caida'],
  breaker: ['automatico', 'proteccion', 'termomagnetico'], automatico: ['proteccion', 'termomagnetico'], termomagnetico: ['proteccion', 'automatico'],
  disyuntor: ['proteccion', 'automatico'], taco: ['proteccion', 'automatico'], tapon: ['proteccion', 'automatico'], fusible: ['proteccion'],
  diferencial: ['tt'], rcd: ['diferencial'], idr: ['diferencial'],
  cable: ['conductor', 'seccion'], conductor: ['cable'], calibre: ['seccion', 'conductor'], grosor: ['seccion'], mm2: ['seccion'],
  presupuesto: ['cotizacion'], cotizar: ['cotizacion'], cotizacion: ['presupuesto'], cliente: ['contacto'], contacto: ['cliente'],
  pago: ['cobro'], deuda: ['cobro'], abono: ['cobro'], cobrar: ['cobro', 'partida'], precio: ['tarifa', 'material'],
  factura: ['compra'], boleta: ['compra'], stock: ['bodega'], inventario: ['bodega'], materiales: ['material', 'bodega'],
  malla: ['tierra'], jabalina: ['electrodo', 'tierra'], barra: ['electrodo'], spt: ['tierra'], resistividad: ['tierra', 'wenner', 'sev'],
  solar: ['fv', 'panel'], fotovoltaico: ['fv', 'panel'], fotovoltaica: ['fv', 'panel'], placa: ['panel'], netbilling: ['net', 'billing'],
  bateria: ['bess'], generador: ['grupo', 'electrogeno'], electrogeno: ['generador'],
  tubo: ['ducto', 'tuberia'], tuberia: ['ducto'], canalizacion: ['ducto', 'bandeja'], conduit: ['ducto'], emt: ['ducto', 'tuberia'],
  ampere: ['corriente'], amper: ['corriente'], amperaje: ['corriente'], potencia: ['corriente'], watt: ['potencia'], kw: ['potencia'],
  cortocircuito: ['ik'], icc: ['cortocircuito'], ik: ['cortocircuito'], curva: ['proteccion'],
  auto: ['vehiculo'], electrico: ['electrica'], cargador: ['ev', 'vehiculo'], electromovilidad: ['ev', 'te6'],
  luz: ['iluminacion', 'alumbrado'], luminaria: ['iluminacion', 'alumbrado'], lux: ['iluminacion'], lumenes: ['iluminacion'],
  pliego: ['ric'], norma: ['ric', 'normativa'], reglamento: ['ric'], sec: ['declarar', 'tramite'], tramite: ['declarar'],
  aire: ['clima'], climatizacion: ['clima'], camara: ['cctv'], camaras: ['cctv'], seguridad: ['epp'],
  bano: ['zona'], piscina: ['zona'], motor: ['motores'], partidor: ['partida'], contactor: ['comando', 'mando'],
  falla: ['fallas'], averia: ['falla'], reparacion: ['falla'], megger: ['aislamiento'], aislacion: ['aislamiento'],
  unilineal: ['memoria', 'tablero'], diagrama: ['unilineal', 'esquema'], plano: ['memoria'], respaldar: ['respaldo'], backup: ['respaldo'],
  termopar: ['termocupla'], termocupla: ['termopar'], rtd: ['pt100'], conexionado: ['conexion'],
  mono: ['monofasico'], tri: ['trifasico'], monofasica: ['monofasico'], trifasica: ['trifasico'],
};

// Palabras de búsqueda extra por pantalla (cómo la nombra la gente en terreno). No son datos de la norma.
export const CLAVES = {
  basicos: 'potencia corriente amperes amperaje watts kva kvar factor de potencia cos fi monofasico trifasico triangulo de potencias',
  ohm: 'ley de ohm resistencia voltaje corriente',
  caida: 'caida de tension caida de voltaje perdida de tension largo del cable distancia monofasico trifasico porcentaje 3% 5%',
  conductor: 'seccion del cable calibre conductor capacidad de corriente ampacidad grosor del cable',
  cableprot: 'cable protección coordinacion ib in ic automatico calibre',
  demanda: 'demanda maxima alimentador factor de demanda cuadro de cargas potencia instalada',
  proteccion: 'automatico termomagnetico breaker disyuntor curva b c d tacos',
  tt: 'diferencial tierra de proteccion tn-s tt esquema de conexion a tierra',
  tierra: 'puesta a tierra malla resistividad wenner jabalina barra spt',
  electrodos: 'barra jabalina copperweld electrodo puesta a tierra',
  sev: 'sondeo electrico vertical resistividad del terreno capas schlumberger wenner',
  'paso-contacto': 'tension de paso tension de contacto malla subestacion',
  ducto: 'ducto tuberia conduit llenado cuantos cables caben emt pvc',
  bandeja: 'bandeja escalerilla portaconductores llenado',
  cortocircuito: 'corriente de cortocircuito ik icc poder de corte',
  selectividad: 'selectividad coordinacion protecciones aguas arriba',
  aislamiento: 'megger resistencia de aislamiento aislacion prueba',
  dps: 'supresor de transientes pararrayos sobretension rayos dps',
  'balance-fases': 'desbalance de fases equilibrar cargas fases',
  armonicos: 'armonicos neutro thd variadores',
  compensacion: 'banco de condensadores factor de potencia reactivos cos fi multa',
  ric14: 'eficiencia energetica edificio ric 14',
  'grupo-electrogeno': 'generador grupo electrogeno respaldo petroleo kva',
  'iluminacion-emergencia': 'luces de emergencia alumbrado de emergencia autonomia red inerte bomberos edificio',
  iluminacion: 'luminarias lumenes lux iluminacion interior focos',
  'ev-cargador': 'cargador auto electrico vehiculo electrico electromovilidad wallbox',
  'ev-te6': 'te6 cargador vehiculo electrico tramite',
  v2g: 'vehiculo auto que inyecta entrega energia a la red v2g bidireccional v2h proteccion ri anti isla',
  'it-medico': 'sistema it medico transformador de aislacion aislamiento vigilante hospital clinica pabellon quirofano uci equipotencial',
  clima: 'aire acondicionado split btu climatizacion',
  cctv: 'camaras de seguridad cctv dvr nvr',
  'fv-paneles': 'paneles solares cuantos paneles fotovoltaico kwp consumo',
  'fv-angulo': 'inclinacion orientacion paneles solares',
  'fv-caida': 'caida de tension continua dc paneles solares strings',
  'fv-prot': 'fusibles string seccionador dc solar',
  'fv-inversor': 'inversor solar mppt voc',
  bess: 'baterias litio almacenamiento banco de baterias',
  'bess-plomo': 'baterias plomo acido ventilacion carga',
  ip: 'grado ip proteccion contra polvo y agua hermetico',
  colores: 'colores de cables fase neutro tierra verde amarillo',
  awg: 'awg mm2 calibre tabla equivalencia',
  tuberias: 'pulgadas milimetros diametro tubo',
  motor: 'motor electrico guardamotor contactor cable del motor',
  'motor-grupo': 'varios motores alimentador grupo de motores sala de maquinas ccm bombas enclavamiento',
  'motor-partida': 'partida directa estrella triangulo partidor suave variador',
  'motor-conexiones': 'placa de bornes conexion estrella triangulo dahlander',
  'motor-velocidad': 'rpm polos deslizamiento torque',
  'motor-fp': 'condensador motor factor de potencia',
  'motor-mono': 'motor monofasico condensador de partida',
  'motor-desbalance': 'desbalance tension corriente motor',
  'motor-megger': 'megger motor aislamiento bobinas',
  'motor-eficiencia': 'eficiencia motor ie2 ie3 perdidas',
  'motor-checklist': 'mantencion motor checklist',
  transformador: 'transformador trafo kva relacion',
  'sensor-temp': 'sensor de temperatura rtd termopar ohm milivolt',
  'transmisor-temp': 'conectar sensor cabezal bornes bornera pt100 rtd 2 hilos 3 hilos 4 hilos termocupla termopar milivolt 4-20 ma novus txblock endress hauser itemp tmt71 tmt180 wika t32 pr electronics 5333',
  isa: 'simbolos letras tag p&id diagrama de instrumentacion hoja de lazo globo sis',
  comandos: 'esquema de mando contactor partida directa inversion de giro fuerza y control',
  instalacion: 'nueva instalacion casa vivienda local comercial proyecto circuitos tablero enchufes alumbrado',
  'instalacion-fv': 'instalacion solar fotovoltaica net billing on grid off grid',
  'paso-a-paso': 'proyecto completo paso a paso',
  memoria: 'memoria de calculo cuadro de cargas unilineal pdf te1',
  'arbol-tableros': 'tablero general subtableros alimentadores',
  'fallas-casa': 'falla domiciliaria salta el automatico se corta la luz diferencial salta',
  zonas: 'baño piscina volumenes gas zonas de seguridad recintos instalaciones especiales',
  esquemas: 'como conectar cablear conexionado dibujo diagrama bornes hilos',
  redes: 'comunicaciones industriales protocolo profinet profibus modbus rs485 ethernet iot iiot scada red de plc',
  'redes-ip': 'subred mascara ip registro modbus rtu trama crc',
  plc: 'automata siemens s7 logo allen bradley ladder entradas salidas pnp npn',
  practica: 'practicar aprender entrenar juego simulador niveles ejercicios capacitacion curso generacion hidroelectrica turbina sincronismo pid',
  verificacion: 'informe de verificacion pruebas medicion certificado',
  iviv: 'informe visual fotos gps te4',
  declarar: 'te1 te2 te3 te4 declaracion sec tramite e-declarador',
  'conexion-nb': 'net billing ley 21118 ds 57 2019 solicitud de conexion distribuidora',
  alumbrado: 'alumbrado publico calles te2',
  permisos: 'permiso de trabajo bloqueo loto candado energizado',
  'trabajo-seguro': 'trabajo seguro checklist bloqueo',
  'arco-energia': 'arco electrico energia incidente cal cm2',
  'arco-categoria': 'categoria epp arco nfpa 70e',
  'epp-arco': 'epp guantes ropa ignifuga',
  'distancias-aprox': 'distancias de seguridad aproximacion nfpa',
  catastrofe: 'incendio catastrofe excepcion nuble biobio',
  preguntas: 'preguntas al ric buscar en los pliegos norma',
  biblioteca: 'pliegos pdf ds 8 normativa documentos',
  'norma-aplica': 'nch 4 2003 o ric permiso de edificacion',
  empalmes: 'empalme medidor distribuidora enel cge',
  cotizaciones: 'cotizacion presupuesto pdf iva boleta honorarios',
  partidas: 'cuanto cobrar precio mano de obra valor partidas',
  clientes: 'clientes contactos',
  cobros: 'cobros pagos deudas abonos obras',
  bodega: 'bodega stock materiales inventario',
  compras: 'facturas de compra proveedores iva credito',
  'mant-plan': 'mantenimiento mantencion preventiva plan',
  'mant-calendario': 'calendario mantenciones fechas',
  termografia: 'termografia camara termica punto caliente',
};

// Fichas de Zonas de seguridad (zonas.js) por su id: otras palabras con que se buscan
export const CLAVES_FICHAS = {
  bano: 'ducha tina lavamanos volumenes', cocina: 'lavaplatos calefon gas', educacional: 'escuela colegio jardin sala cuna',
  prefabricada: 'casa modular modulo contenedor container', inteligente: 'domotica casa inteligente inmotica sensores',
  humedo: 'lavanderia intemperie bodega', piscina: 'jacuzzi spa hidromasaje', fuente: 'pileta ornamental chorros de agua', tablero: 'sala electrica espacio de trabajo',
  subestacion: 'media tension transformador', explosivo: 'zona clasificada atex polvo gas', isla: 'bencinera surtidor servicentro bencina',
  agricola: 'establo gallinero campo riego', grua: 'puente grua tecle monorriel', datacenter: 'data center servidores rack',
  mineria: 'mina minera subterranea', ascensor: 'montacargas elevador plataforma salvaescaleras', teatro: 'cine escenario camarin concierto',
  deportivo: 'gimnasio cancha estadio polideportivo', letrero: 'publicidad neon anuncio luminoso', medico: 'hospital clinica consulta dental pabellon',
  feria: 'food truck carro de comida stand evento', provisional: 'obra construccion', muelle: 'marina yate puerto',
  flotante: 'casa flotante', cerco: 'cerco alambre energizador muralla', publico: 'plaza vereda porton', ev: 'cargador auto electrico',
  alcance: 'accesibilidad distancia', lineas: 'altura cables aereos',
};

// Acciones directas: abren la pantalla ya lista para empezar
export const ACCIONES = [
  { icon: '➕', titulo: 'Nueva cotización', sub: 'Crea una cotización en blanco', ruta: '#/cotizaciones/nueva', claves: 'crear hacer presupuesto cotizar nueva cotizacion' },
  { icon: '➕', titulo: 'Nuevo cliente', sub: 'Agrega un contacto', ruta: '#/clientes/nuevo', claves: 'crear agregar cliente contacto' },
  { icon: '➕', titulo: 'Nuevo cobro de obra', sub: 'Registra pagos y deudas de un trabajo', ruta: '#/cobros/nueva', claves: 'crear obra pago abono deuda' },
  { icon: '➕', titulo: 'Registrar factura de compra', sub: 'Saca una foto o escribe la factura', ruta: '#/compras/nueva', claves: 'nueva compra factura boleta proveedor' },
  { icon: '➕', titulo: 'Nuevo informe de verificación', sub: 'Elige el tipo de informe', ruta: '#/verificacion', claves: 'crear informe prueba medicion certificado' },
  { icon: '➕', titulo: 'Nuevo informe visual IVIV', sub: 'Fotos con GPS para el TE4', ruta: '#/iviv/nuevo', claves: 'crear informe fotos te4' },
  { icon: '➕', titulo: 'Nuevo permiso de trabajo o bloqueo', sub: 'Elige el tipo de permiso', ruta: '#/permisos', claves: 'crear permiso bloqueo loto' },
  { icon: '👤', titulo: 'Mis datos', sub: 'Nombre, RUT, licencia SEC y logo', ruta: '#/cotizaciones/perfil', claves: 'perfil logo rut licencia firma empresa' },
  { icon: '📦', titulo: 'Mis materiales y precios', sub: 'Tu lista de precios para cotizar', ruta: '#/cotizaciones/precios', claves: 'lista de precios materiales' },
  { icon: '💲', titulo: 'Tarifas de mano de obra', sub: 'Valor por punto, visita y hora', ruta: '#/cotizaciones/tarifas', claves: 'valor hora mano de obra precio punto' },
  { icon: '💾', titulo: 'Respaldo', sub: 'Guardar o recuperar tus datos', ruta: '#/respaldo', claves: 'backup copia de seguridad exportar importar respaldar' },
  { icon: '⚙️', titulo: 'Ajustes', sub: 'Apariencia, bodega y suscripción', ruta: '#/ajustes', claves: 'configuracion opciones tema apariencia colores' },
  { icon: '🕘', titulo: 'Historial de cálculos', sub: 'Los cálculos que guardaste', ruta: '#/historial', claves: 'guardados calculos anteriores' },
  { icon: '📖', titulo: 'Manual de usuario', sub: 'Cómo usar cada parte de la app', ruta: '#/ayuda', claves: 'ayuda instrucciones tutorial' },
  { icon: '✨', titulo: 'Qué hay de nuevo', sub: 'Novedades de la última versión', ruta: '#/ayuda?s=novedades', claves: 'novedades version cambios actualizacion' },
];

// Distancia de edición con trasposición (Damerau, versión restringida), cortando antes si supera el máximo
export function distancia(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let menor = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      menor = Math.min(menor, d[i][j]);
    }
    if (menor > max) return max + 1;
  }
  return d[a.length][b.length];
}

// Qué tan bien calza una palabra buscada con una palabra del texto (0 a 1)
function calce(q, w) {
  if (q === w) return 1;
  if (q.length >= 2 && w.startsWith(q)) return 0.9; // se está escribiendo: «caí» → «caida»
  if (q.length >= 4 && q.startsWith(w) && w.length >= 4) return 0.8;
  const tol = q.length >= 8 ? 2 : q.length >= 5 ? 1 : 0; // palabras cortas como «juan» o «ducto» no se corrigen
  if (!tol) return 0;
  // Error de tipeo en la palabra completa o en el comienzo de una palabra más larga («tenison» → «tension»)
  if (distancia(q, w, tol) <= tol) return 0.75;
  if (w.length > q.length && distancia(q, w.slice(0, q.length), tol) <= tol) return 0.6;
  return 0;
}

// Prepara un elemento buscable: título (pesa más), subtítulo y palabras clave
export function prepararItem({ tipo, icon, titulo, sub = '', ruta, claves = '', extra = '' }) {
  const t = palabras(titulo);
  return { tipo, icon, titulo, sub, ruta, pt: t, ps: [...new Set([...palabras(sub), ...palabras(claves), ...palabras(extra)])], nt: normalizar(titulo) };
}

function puntaje(item, q, frase) {
  let total = 0; let faltan = 0;
  for (const { w, alt } of q) {
    let mejor = 0;
    for (const [cand, peso] of [[w, 1], ...alt.map((a) => [a, 0.6])]) {
      for (const x of item.pt) { const c = calce(cand, x); mejor = Math.max(mejor, c * peso * (c >= 0.9 ? 1.5 : 1.3)); } // el título pesa más
      for (const x of item.ps) mejor = Math.max(mejor, calce(cand, x) * peso);
      if (mejor >= 1.5) break;
    }
    if (!mejor) faltan++;
    total += mejor;
  }
  // Todas las palabras deben aparecer; con 3 o más se perdona una
  if (faltan > (q.length >= 3 ? 1 : 0)) return 0;
  if (item.nt.startsWith(frase)) total += 1.5;
  else if (item.nt.includes(frase)) total += 0.8;
  return total / q.length;
}

const limpiarRut = (s) => String(s ?? '').toLowerCase().replace(/[^0-9k]/g, '');
const pareceRut = (s) => /^\d{1,2}\.?\d{3}\.?\d{3}-?[\dkK]?$|^\d{6,9}[\dkK]?$/.test(String(s).trim());
// Una pregunta para los pliegos, no el nombre de una pantalla
export const esPregunta = (q) => /^[¿?]|^(que|cual|cuales|como|donde|cuando|cuanto|cuanta|cuantos|cuantas|se puede|puedo|es obligatorio|hay que|debe|deben)\b/.test(normalizar(q).replace(/^\s*/, '')) || /[¿?]/.test(q) || palabras(q).length >= 6;

// Arma el índice con las pantallas de la app, las fichas de Zonas de seguridad y de Redes industriales, los esquemas de
// conexión, las acciones, los clientes y las cotizaciones
export function indice({ pantallas = [], fichas = [], esquemas = [], redes = [], clientes = [], cotizaciones = [] } = {}) {
  const items = [];
  for (const p of pantallas) items.push(prepararItem({ tipo: 'pantalla', icon: p.icon, titulo: p.titulo, sub: p.sub, ruta: `#/${p.id}`, claves: CLAVES[p.id] || '' }));
  // De las fichas se busca por el título y sus palabras clave; el subtítulo («… diferencial y tierra») solo se muestra
  for (const z of fichas) items.push({ ...prepararItem({ tipo: 'ficha', icon: z.icon, titulo: z.titulo, ruta: `#/zonas/${z.id}`, claves: CLAVES_FICHAS[z.id] || '' }), sub: z.sub });
  for (const e of esquemas) items.push(prepararItem({ tipo: 'esquema', icon: e.icon, titulo: e.titulo, sub: e.sub, ruta: `#/esquemas/${e.id}`, claves: `${e.claves} esquema conexion conectar` }));
  for (const r of redes) items.push(prepararItem({ tipo: 'red', icon: '📡', titulo: r.titulo, sub: r.sub, ruta: `#/redes/${r.id}`, claves: `${r.claves} red industrial` }));
  for (const a of ACCIONES) items.push(prepararItem({ tipo: 'accion', ...a }));
  for (const k of clientes) {
    if (!String(k.nombre || '').trim() && !k.rut) continue;
    const it = prepararItem({ tipo: 'cliente', icon: '👤', titulo: k.nombre || 'Sin nombre', sub: [k.rut, k.comuna, k.telefono].filter(Boolean).join(' · '), ruta: `#/clientes/${k.id}`, extra: [k.comuna, k.direccion, k.email, k.telefono].filter(Boolean).join(' ') });
    it.rut = limpiarRut(k.rut); it.tel = String(k.telefono || '').replace(/\D/g, '');
    items.push(it);
  }
  for (const c of cotizaciones) {
    const cli = c.cliente?.nombre || 'Sin cliente';
    const it = prepararItem({ tipo: 'cotizacion', icon: '🧾', titulo: `N° ${c.numero} · ${cli}`, sub: [c.tipoTrabajo, c.fecha].filter(Boolean).join(' · '), ruta: `#/cotizaciones/${c.id}`, extra: [cli, c.tipoTrabajo, c.descripcion, c.cliente?.direccion, c.cliente?.comuna, c.estado].filter(Boolean).join(' ') });
    it.numero = String(c.numero || '').replace(/^0+/, ''); it.rut = limpiarRut(c.cliente?.rut); it.fecha = c.fecha || '';
    items.push(it);
  }
  return items;
}

const MAX = { pantalla: 8, ficha: 4, esquema: 4, red: 4, accion: 4, cliente: 6, cotizacion: 6 };

// Devuelve los resultados ordenados, por grupo, y al final siempre la opción de preguntar a los pliegos
export function buscarEnApp(items, texto) {
  const crudo = String(texto ?? '').trim();
  const frase = normalizar(crudo);
  const ws = palabras(crudo);
  if (!frase) return [];
  const q = ws.length ? ws.map((w) => ({ w, alt: (SINONIMOS[w] || []).map(raiz) })) : [{ w: frase, alt: [] }];
  const num = (frase.match(/^(?:n|no|nro|numero|cotizacion|cot)?\s*(\d{1,6})$/) || [])[1];
  const rut = pareceRut(crudo) ? limpiarRut(crudo) : '';
  const digitos = frase.replace(/\D/g, '');
  const res = [];
  for (const it of items) {
    let s = puntaje(it, q, frase);
    if (['ficha', 'esquema', 'red'].includes(it.tipo)) s = Math.min(s, 1) * 0.92 + Math.max(0, s - 1) * 0.6; // si calzan igual, la calculadora va antes
    if (num && it.tipo === 'cotizacion' && it.numero === num.replace(/^0+/, '')) s = Math.max(s, 3);
    if (rut && it.rut && it.rut.startsWith(rut)) s = Math.max(s, 3);
    if (digitos.length >= 6 && it.tel && it.tel.includes(digitos)) s = Math.max(s, 3);
    if (s >= 0.55) res.push({ ...it, s });
  }
  // A igual puntaje: cliente antes que sus cotizaciones, la cotización más reciente y el título más corto
  const orden = { accion: 0, cliente: 1, pantalla: 2, esquema: 3, red: 4, ficha: 5, cotizacion: 6 };
  res.sort((a, b) => b.s - a.s || orden[a.tipo] - orden[b.tipo] || (b.fecha || '').localeCompare(a.fecha || '') || a.titulo.length - b.titulo.length);
  const cuenta = {};
  const tope = res[0]?.s || 0;
  const out = res.filter((r) => r.s >= tope * 0.4 && ((cuenta[r.tipo] = (cuenta[r.tipo] || 0) + 1) <= MAX[r.tipo]));
  const ric = { tipo: 'ric', icon: '💬', titulo: `Preguntar a los pliegos: «${crudo}»`, sub: 'Busca en el texto del RIC, el DS 8 y las respuestas de la SEC', ruta: `#/preguntas?q=${encodeURIComponent(crudo)}`, s: 0 };
  // Si parece una pregunta o nada calza bien, la búsqueda en los pliegos va primero
  return esPregunta(crudo) || !out.length || out[0].s < 0.9 ? [ric, ...out] : [...out, ric];
}

export const TITULOS_GRUPO = { accion: 'Acciones', pantalla: 'Calculadoras y pantallas', ficha: 'Zonas de seguridad', esquema: 'Esquemas de conexión', red: 'Redes industriales', cliente: 'Clientes', cotizacion: 'Cotizaciones', ric: 'Normativa' };
