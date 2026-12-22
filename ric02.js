// RIC N°02 (Tableros eléctricos, SEC 2020): diferenciales y verificación de cada tablero y de la instalación.
// Lo usan Nueva instalación, la Memoria de cálculo, el Proyecto paso a paso, el Árbol de tableros, los
// unilineales y el PDF de la memoria, así todos revisan lo mismo. Funciones puras.

// Corrientes nominales de diferenciales normales (modulares 25 a 100 A; 125 A en caja moldeada o con toroide)
export const DIFS_IN = [25, 40, 63, 80, 100, 125];

const sumaIn = (xs) => xs.reduce((a, x) => a + (Number(x) || 0), 0);

// 6.2.6: "Toda protección diferencial deberá estar protegida a la sobrecarga y al cortocircuito mediante una
// protección termomagnética. Para esto la corriente nominal de la protección diferencial deberá ser igual o mayor a
// la corriente nominal de la protección termomagnética instalada aguas arriba o se aceptará también, que la suma de
// las corrientes nominales de las protecciones termomagnéticas aguas abajo que dependan del diferencial, no sean
// mayor a la capacidad nominal de este."
//  - In: corriente nominal del diferencial (A).
//  - InArriba: termomagnética aguas arriba (la general del tablero, o la que tenga delante el diferencial).
//  - InAbajo: corrientes nominales de los automáticos que dependen del diferencial (uno por circuito).
export function verificarDiferencial({ In, InArriba = null, InAbajo = [] }) {
  const suma = sumaIn(InAbajo);
  const arriba = Number(InArriba) > 0 ? Number(InArriba) : null;
  const I = Number(In) > 0 ? Number(In) : null;
  const porArriba = I != null && arriba != null && I >= arriba - 1e-9;
  const porSuma = I != null && suma > 0 && I >= suma - 1e-9;
  // Sin termomagnética de ningún lado el diferencial queda sin protección contra sobrecarga y cortocircuito
  const sinTM = arriba == null && !(suma > 0);
  return { In: I, InArriba: arriba, suma, porArriba, porSuma, sinTM, ok: I == null ? null : !sinTM && (porArriba || porSuma) };
}

// El diferencial normal más chico que cumple el 6.2.6: igual o mayor que la menor de las dos condiciones.
export function inDiferencial(InAbajo, InArriba = null) {
  const suma = sumaIn(InAbajo);
  const arriba = Number(InArriba) > 0 ? Number(InArriba) : Infinity;
  const req = Math.min(suma > 0 ? suma : Infinity, arriba);
  if (!Number.isFinite(req)) return null;
  return DIFS_IN.find((d) => d >= req - 1e-9) ?? null;
}

// Agrupa los circuitos de un tablero bajo sus diferenciales.
// circs: [{ key, In, n (circuitos iguales), tri, sens (mA o null = sin diferencial), grupo ('' = automático), difIn }]
// - Los que traen grupo escrito van juntos (mismo número = mismo diferencial).
// - Los automáticos se juntan de a máximo 3 circuitos (RIC N°10, 5.1.3.7), con la misma sensibilidad; un circuito
//   trifásico va con su propio diferencial tetrapolar.
// - Si hay más de un circuito, ningún diferencial cubre todos (5.1.3.7).
// - La In de cada diferencial es la escrita (la mayor del grupo) o la normal más chica que cumple el 6.2.6.
export function agruparDiferenciales(circs = [], { InArriba = null, max = 3 } = {}) {
  const total = circs.reduce((a, c) => a + (c.n || 1), 0);
  const tope = total > 1 ? Math.min(max, total - 1) : 1;
  const grupos = [];
  const porNombre = new Map();
  let actual = null;
  const nuevo = (c, manual) => { const g = { circuitos: [], sens: c.sens, manual, nombre: manual ? String(c.grupo) : '' }; grupos.push(g); return g; };
  // Tipo del diferencial (A, B…): el primero que venga escrito en sus circuitos (RIC N°11, 17.4.2.5)
  for (const c of circs) {
    if (!(c.sens > 0)) { actual = null; continue; }
    const n = c.n || 1;
    if (c.grupo) {
      const k = String(c.grupo);
      if (!porNombre.has(k)) porNombre.set(k, nuevo(c, true));
      porNombre.get(k).circuitos.push(c);
      continue;
    }
    const cuenta = actual ? actual.circuitos.reduce((a, x) => a + (x.n || 1), 0) : 0;
    const req = actual ? Math.min(sumaIn([...actual.circuitos, c].map((x) => x.In * (x.n || 1))), InArriba > 0 ? InArriba : Infinity) : 0;
    const cabe = actual && !c.tri && !actual.circuitos.some((x) => x.tri) && actual.sens === c.sens && cuenta + n <= tope && DIFS_IN.some((d) => d >= req - 1e-9);
    if (!cabe) actual = nuevo(c, false);
    actual.circuitos.push(c);
    if (c.tri) actual = null;
  }
  return grupos.map((g, i) => {
    const InAbajo = g.circuitos.flatMap((c) => Array(c.n || 1).fill(Number(c.In) || 0));
    const escrito = Math.max(0, ...g.circuitos.map((c) => Number(c.difIn) || 0));
    // Termomagnética propia antes del diferencial (difTM): es la de aguas arriba para el 6.2.6
    const tm = Math.max(0, ...g.circuitos.map((c) => Number(c.difTM) || 0));
    const arriba = tm > 0 ? tm : InArriba;
    const nCirc = InAbajo.length;
    // Un circuito de más de 125 A no tiene diferencial normal: lleva relé diferencial con toroide que abre su automático
    // (la SEC acepta el relé y el toroide: Consulta SEC N°31)
    const rele = !(escrito > 0) && nCirc === 1 && InAbajo[0] > DIFS_IN.at(-1) && inDiferencial(InAbajo, arriba) == null;
    const In = escrito > 0 ? escrito : rele ? InAbajo[0] : inDiferencial(InAbajo, arriba);
    const v = verificarDiferencial({ In, InArriba: arriba, InAbajo });
    return {
      n: i + 1, nombre: g.nombre || String(i + 1), manual: g.manual, sens: g.sens, tipoDif: g.circuitos.find((c) => c.tipoDif)?.tipoDif || null, In, escrito: escrito > 0, tm: tm > 0 ? tm : null,
      polos: g.circuitos.some((c) => c.tri) ? 4 : 2, keys: g.circuitos.map((c) => c.key), nCirc,
      masDe3: nCirc > max, rele, ...v, ok: In == null ? false : v.ok,
    };
  });
}

// ---------- Tabla N°2.3: barras de cobre rectangulares (A permanentes) ----------
// [dimensiones, pintadas I, II, III, IV(II-II), desnudas I, II, III, IV]
export const BARRAS = [
  ['12x2', 125, 225, null, null, 110, 200, null, null], ['15x2', 155, 270, null, null, 140, 240, null, null],
  ['15x3', 185, 330, null, null, 170, 300, null, null], ['20x2', 205, 350, null, null, 185, 315, null, null],
  ['20x3', 245, 425, null, null, 220, 380, null, null], ['20x5', 325, 560, null, null, 295, 500, null, null],
  ['25x3', 300, 520, null, null, 270, 460, null, null], ['25x5', 395, 670, null, null, 350, 600, null, null],
  ['30x3', 355, 610, null, null, 315, 540, null, null], ['30x5', 450, 780, null, null, 400, 700, null, null],
  ['30x10', 676, 1200, null, null, 573, 1060, null, null], ['40x3', 460, 790, null, null, 425, 710, null, null],
  ['40x5', 600, 1000, null, null, 520, 900, null, null], ['40x10', 850, 1500, 2060, 2800, 760, 1350, 1850, 2500],
  ['50x5', 720, 1220, 1750, 2300, 630, 1100, 1650, 2100], ['50x10', 1030, 1800, 2450, 3330, 920, 1600, 2250, 3000],
  ['60x5', 850, 1430, 1950, 2650, 760, 1250, 1760, 2400], ['60x10', 1200, 2100, 2800, 3700, 1060, 1900, 2600, 3500],
  ['80x5', 1070, 1900, 2500, 3200, 870, 1700, 2300, 3000], ['80x10', 1560, 2500, 3300, 4500, 1380, 2300, 3100, 4200],
  ['100x5', 1350, 2300, 3000, 3800, 1200, 2050, 2850, 3500], ['100x10', 1880, 3100, 4000, 5400, 1700, 2800, 3650, 5000],
  ['120x10', 2250, 3500, 4500, 6100, 2000, 3100, 4100, 5100], ['160x10', 2800, 4400, 5800, 7800, 2500, 3900, 5300, 7300],
  ['200x10', 3350, 5300, 6900, 9400, 3000, 4750, 6350, 8800],
];
const NBARRAS = ['1 barra', '2 barras', '3 barras', '2 + 2 barras (luz 50 mm)'];
// Barra por fase más chica (por sección) que lleva la corriente: primero una sola barra; si no alcanza, varias.
export function barraPara(I, { pintada = true } = {}) {
  if (!(I > 0)) return null;
  const off = pintada ? 1 : 5;
  const area = (d) => d.split('x').reduce((a, x) => a * Number(x), 1);
  for (let k = 0; k < 4; k++) {
    const op = BARRAS.filter((b) => b[off + k] != null && b[off + k] >= I - 1e-9).sort((a, b) => area(a[0]) * [1, 2, 3, 4][k] - area(b[0]) * [1, 2, 3, 4][k])[0];
    if (op) return { dim: op[0], n: NBARRAS[k], I: op[off + k], pintada };
  }
  return null;
}

// ---------- Servicios de un tablero (6.6.3) ----------
// Clasificación aproximada por el nombre: fuerza (trifásicos, motores, máquinas), climatización y alumbrado
// (alumbrado y enchufes). Sirve para avisar, no para decidir.
export function servicioDe(c = {}) {
  const s = String(c.nombre || '').toLowerCase();
  if (/clima|aire acond|\ba\.?a\.?\b|calefac|split|ventilaci|extract/.test(s)) return 'climatización';
  if (c.tri || /motor|bomba|compres|horno|m[aá]quina|amasad|c[aá]mara|torno|soldad|ascensor|fuerza/.test(s)) return 'fuerza';
  return 'alumbrado';
}

// ---------- Qué punto exige el diferencial de un circuito ----------
// Según el servicio del circuito (clasificado por su nombre: sirve para avisar). max: sensibilidad máxima en mA. El RIC
// N°07 exige el diferencial en motores y climatización sin decir la sensibilidad: rige la del esquema (RIC N°05, 8.7.6.3
// en TN y 8.7.7.4 en TT). La SEC responde que es obligatorio en todo tipo de instalación (Consulta SEC N°13).
const MOTOR = /motor|bomba|compres|m[aá]quina|amasad|torno|ascensor|montacarga|c[aá]maras? (de )?(fr[ií]o|frigor|conserv)|refriger|extract|ventilad|port[oó]n/i;
export function exigeDiferencial(c = {}, { vivienda = false, esquema = 'TN' } = {}) {
  const esq = esquema === 'TT' ? 'RIC N°05, 8.7.7.4' : 'RIC N°05, 8.7.6.3';
  const s = servicioDe(c);
  if (s === 'climatización') return { ref: 'RIC N°07, 7.4.5', que: 'Todo circuito de climatización lleva protección termomagnética y diferencial', max: 30, refMax: esq };
  if (MOTOR.test(c.nombre || '')) return { ref: 'RIC N°07, 5.6.2.9', que: 'Todo motor lleva un protector diferencial; en motores grandes, un relé diferencial con toroide (Consulta SEC N°31)', max: 30, refMax: esq };
  if (vivienda) return { ref: 'RIC N°10, 5.2 c)', que: 'En una vivienda todos los circuitos llevan diferencial', max: 30, refMax: 'RIC N°10, 5.1.3.5' };
  if (s === 'alumbrado') return { ref: 'RIC N°10, 5.1.3.5', que: 'Todo circuito de alumbrado (iluminación y enchufes) va protegido por un diferencial de 30 mA o menos', max: 30, refMax: 'RIC N°10, 5.1.3.5' };
  return { ref: esq, que: `En esquema ${esquema === 'TT' ? 'TT' : 'TN'} se usan diferenciales de 30 mA o menos junto con la protección de sobrecorriente, y la SEC responde que el diferencial es obligatorio en todo tipo de instalación (Consulta SEC N°13)`, max: 30, refMax: esq };
}

// ---------- Verificación de un tablero ----------
// t: { nombre, In (general), tri, nCirc, domiciliario, hijos (tableros que alimenta), circuitos [{nombre, tri, n, sens}]
//      (sens: mA de su diferencial, null = sin diferencial; si no viene no se revisa), esquema ('TN', 'TT' o 'IT'),
//      difs (de agruparDiferenciales), especial (6.6.4), reserva (true si ya se dejó el 25 %), S (alimentador mm²),
//      L (m, solo si viene del empalme) }
// Devuelve [{ ref, texto, estado }] con estado 'ok' (cumple), 'no' (no cumple), 'exige' (debe llevarlo) o 'info'.
export function verificarTablero(t = {}) {
  const out = [];
  const add = (estado, ref, texto) => out.push({ estado, ref, texto });
  const nCirc = t.nCirc ?? (t.circuitos || []).reduce((a, c) => a + (c.n || 1), 0);
  const In = Number(t.In) > 0 ? Number(t.In) : null;
  const polos = t.tri ? 4 : 2;
  const domHasta3 = !!t.domiciliario && nCirc <= 3;
  const hijos = t.hijos || 0;

  if (nCirc > 0) add(nCirc <= 25 ? 'ok' : 'no', '6.6.1', nCirc <= 25 ? `${nCirc} circuitos con una protección general (máximo 25).` : `${nCirc} circuitos con una sola protección general: el máximo es 25. Divide el tablero o agrega otra general.`);
  if (hijos > 1 || nCirc > 0) {
    if (domHasta3 && !hijos) add('info', '6.6.2', 'Tablero domiciliario de hasta 3 circuitos: el RIC N°02 lo exceptúa del interruptor general. Criterio: instálalo igual, porque el RIC N°10 (5.1.3.3 y 5.2 a) pide una protección general de corte omnipolar en la vivienda y remite a este mismo punto.');
    else add(In ? 'ok' : 'exige', hijos > 1 ? '6.5.3' : '6.6.2', `Interruptor general de corte omnipolar (fases y neutro)${In ? `: ${polos}P ${In} A` : ''}.`);
    if (In > 630) add('info', 'RIC N°03 5.2.5', 'Sobre 630 A, el dispositivo del alimentador principal está exceptuado del corte omnipolar. El RIC N°02 (6.5.3 y 6.6.2) no repite esa excepción para el interruptor general del tablero: consúltalo con la SEC antes de usar uno que no corte el neutro.');
  }
  // 6.6.3: servicios distintos con 4 o más circuitos cada uno
  if (t.circuitos?.length) {
    const cuenta = {};
    for (const c of t.circuitos) { const s = servicioDe(c); cuenta[s] = (cuenta[s] || 0) + (c.n || 1); }
    const grandes = Object.entries(cuenta).filter(([, k]) => k >= 4);
    if (Object.keys(cuenta).length > 1 && grandes.length) add('exige', '6.6.3', `Servicios distintos en el mismo tablero (${Object.entries(cuenta).map(([s, k]) => `${s} ${k}`).join(', ')}): agrupar cada servicio en su sección, con general omnipolar propia para ${grandes.map(([s]) => s).join(' y ')} (4 o más circuitos). Clasificado por el nombre de cada circuito: revísalo.`);
  }
  // Circuitos sin diferencial o con más sensibilidad que la permitida (en IT rigen las reglas de su propio esquema)
  const conDato = (t.circuitos || []).filter((c) => c.sens !== undefined);
  if (conDato.length && t.esquema !== 'IT') {
    const sin = new Map(); const alto = new Map();
    for (const c of conDato) {
      const x = exigeDiferencial(c, { vivienda: !!t.domiciliario, esquema: t.esquema });
      const nom = String(c.nombre || '').trim() || 'Circuito sin nombre';
      if (!(c.sens > 0)) sin.set(x.ref, { x, nombres: [...(sin.get(x.ref)?.nombres || []), nom] });
      else if (c.sens > x.max) alto.set(x.refMax, { x, nombres: [...(alto.get(x.refMax)?.nombres || []), `${nom} (${c.sens} mA)`] });
    }
    for (const [ref, { x, nombres }] of sin) add('no', ref, `Sin diferencial: ${nombres.join(', ')}. ${x.que}.`);
    for (const [ref, { x, nombres }] of alto) add('no', ref, `Diferencial de más de ${x.max} mA: ${nombres.join(', ')}. El máximo es ${x.max} mA; el RIC admite más solo en casos puntuales, como cargadores de más de 100 kW (RIC N°15, 12.5.5 y 12.5.6), lugares públicos con fugas normales sobre 22 mA (RIC N°11, 19.3.2) o generación de 10 kW o más (RIC N°09, 6.4.1).`);
    if (!sin.size && !alto.size) add('ok', t.esquema === 'TT' ? 'RIC N°05, 8.7.7.4' : 'RIC N°05, 8.7.6.3', 'Todos los circuitos tienen diferencial de 30 mA o menos.');
  }
  // 6.2.6 y 6.2.4 por diferencial
  for (const d of t.difs || []) {
    const nom = `Diferencial ${d.nombre}`;
    if (d.rele) add('exige', '6.2.6', `${nom}: con ${d.In} A no hay diferencial normal (llegan a ${DIFS_IN.at(-1)} A). Usa un relé diferencial de ${d.sens} mA con toroide que abra el automático del circuito; la SEC lo acepta (Consulta SEC N°31).`);
    else if (d.In == null) add('no', '6.2.6', `${nom}: ningún diferencial normal (hasta ${DIFS_IN.at(-1)} A) cumple con los ${d.nCirc} circuitos que protege; reparte los circuitos en más diferenciales.`);
    else if (d.ok) add('ok', '6.2.6', `${nom} ${d.polos}P ${d.In} A ${d.sens} mA: ${d.porArriba ? `≥ general de ${d.InArriba} A` : `≥ suma de sus automáticos (${d.suma} A)`}.`);
    else add('no', '6.2.6', `${nom} ${d.polos}P ${d.In} A: es menor que la termomagnética de arriba (${d.InArriba ?? '–'} A) y que la suma de sus automáticos (${d.suma} A). Sube el diferencial a ${inDiferencial(Array(1).fill(d.suma), d.InArriba) ?? 'uno mayor'} A o reparte los circuitos.`);
    if (d.masDe3) add('no', 'RIC N°10 5.1.3.7', `${nom}: protege ${d.nCirc} circuitos (máximo 3). Repártelos en más diferenciales; si es una línea con varios circuitos iguales, divídela en líneas de 3 o menos.`);
    if (d.nCirc > 1) add('exige', '6.2.4.2', `${nom}: del diferencial a sus ${d.nCirc} automáticos con barra de distribución o peine (con el 100 % de sus accesorios, 6.2.4.3), no de dispositivo a dispositivo.`);
  }
  if ((t.difs || []).length > 1) add('exige', '6.2.4.1', `De la protección general a los ${t.difs.length} diferenciales con barra de distribución o peine, protegido contra sobrecarga y cortocircuito por la general (6.2.5.1).`);
  // Equipamiento
  if (In && In >= 100) add('exige', '6.2.13', `Instrumentos que indiquen tensión y corriente en cada fase (tablero de ${In} A ≥ 100 A).`);
  if (nCirc > 0 || hijos) {
    if (domHasta3 && !hijos) add('info', '6.2.14', 'Tablero domiciliario de hasta 3 circuitos: no necesita luces piloto.');
    else add('exige', '6.2.14 y 6.2.15', `Luces piloto en cada fase${t.tri ? ' (3)' : ''}, conectadas a la entrada del alimentador, con circuito propio protegido con 10 A como máximo y poder de ruptura adecuado${t.emergencia ? '; distinguir la fuente normal de la de emergencia' : ''}.`);
  }
  if (nCirc >= 8) {
    add('exige', '6.2.12', `Regletas de conexión para los cables que salen a los consumos (${nCirc} circuitos, desde 8).`);
    add('exige', '6.1.16.1', 'Bandejas portaconductores dentro del tablero, ocupadas como máximo al 50 %.');
  }
  if (nCirc > 0) add(t.reserva ? 'ok' : 'exige', '6.1.16.3', t.reserva ? 'Gabinete con 25 % de espacio de reserva en barras y riel.' : 'Gabinete con 25 % de espacio de reserva por cada servicio (barras y riel DIN).');
  if (In && In >= 100) {
    const b = barraPara(In);
    if (b) add('info', '6.2.10', `Barras de cobre pintadas para ${In} A: ${b.n} de ${b.dim} mm por fase (${b.I} A, tabla 2.3). Orden de izquierda a derecha, de arriba abajo y de adelante hacia atrás: azul, negro, rojo (R-S-T) (6.2.9).`);
  }
  if (In && In > 500) add('exige', '6.2.8', 'Cálculo de esfuerzos dinámicos en los soportes de barras con la Ik del tablero, en la memoria.');
  if (In && In > 100 && In < 1500) add('exige', '6.10.2', 'Verificaciones de diseño y pruebas de rutina del anexo 2.3.');
  if (In && In >= 1500) add('exige', '6.10.3', 'Verificaciones de diseño y pruebas de rutina según IEC 61439-1, 61439-2 y 61439-5.');
  if (t.especial && (nCirc > 0)) add('exige', '6.6.4', 'Edificio del punto 6.6.4: general omnipolar más un diferencial general de 300 mA en este tablero (además de los de cada circuito), o detección de falla de arco (IEC 62606) en todos sus circuitos.');
  if (t.S) add('exige', '5.3.9', `Rotular la sección del alimentador que llega a la barra o a la general: ${String(t.S).replace('.', ',')} mm².`);
  add('exige', '5.3.5 a 5.3.7', `Placa indeleble: marca, nombre del tablero (${t.nombre || '…'}), servicio (${t.emergencia ? 'emergencia' : 'normal'}), tensión, corriente nominal${In ? ` (${In} A)` : ''}, fases (${t.tri ? 3 : 1}), empresa, año y grado IP; cuadro de circuitos, unilineal plastificado y cada protección rotulada.`);
  add('exige', '6.1.3, 6.1.4 y 6.1.21', `Cubierta cubreequipos y puerta con cierre; grado IP ${t.ip || '41 en interior, 44 en exterior bajo techo, 54 a la intemperie'}.`);
  add('exige', '6.4', 'Conexión a la tierra de protección con continuidad hasta el conductor de protección (RIC N°06).');
  return out;
}

// ---------- Verificación de la instalación (tableros generales) ----------
// tableros: [{ id, nombre, desde (id o ''), nCirc, L (m del alimentador) }]
export function verificarInstalacion(tableros = []) {
  const out = [];
  const add = (estado, ref, texto) => out.push({ estado, ref, texto });
  const raices = tableros.filter((t) => !t.desde);
  const distribucion = tableros.filter((t) => t.nCirc > 0);
  if (distribucion.length > 1) {
    if (raices.length === 1) add('ok', '6.5.1', `Hay un tablero general (${raices[0].nombre || 'T.G.'}) para los ${distribucion.length} tableros de distribución.`);
    else add('no', '6.5.1', `Hay ${distribucion.length} tableros de distribución y ${raices.length} salen directo del empalme: se necesita un tablero general del que dependan todos.`);
  }
  if (raices.length === 1 && distribucion.length === 1 && raices[0].nCirc > 0) {
    const L = Number(raices[0].L) || 0;
    if (L > 30) add('no', '6.5.2', `El único tablero de distribución está a ${String(L).replace('.', ',')} m del medidor (más de 30 m): coloca un tablero general junto al empalme.`);
    else if (L > 0) add('ok', '6.5.2', `El tablero está a ${String(L).replace('.', ',')} m del medidor (hasta 30 m no necesita tablero general).`);
  }
  return out;
}

export const resumen = (items = []) => ({
  no: items.filter((x) => x.estado === 'no').length,
  ok: items.filter((x) => x.estado === 'ok').length,
  exige: items.filter((x) => x.estado === 'exige').length,
});

// HTML de la lista (lo usan las pantallas). esc escapa texto.
const ICONO = { ok: '✅', no: '❌', exige: '📌', info: 'ℹ️' };
export function htmlVerificacion(items = [], esc = (s) => s, { titulo = 'Revisión del RIC N°02', abierto = false, fuente = 'RIC N°02, Tableros eléctricos (Res. Ex. N°33.877 de 2020).' } = {}) {
  if (!items.length) return '';
  const r = resumen(items);
  const orden = { no: 0, ok: 1, exige: 2, info: 3 };
  const xs = [...items].sort((a, b) => orden[a.estado] - orden[b.estado]);
  return `<details class="ric02"${abierto || r.no ? ' open' : ''}><summary>${esc(titulo)}: ${r.no ? `<b class="ric02-no">${r.no} no cumple${r.no > 1 ? 'n' : ''}</b> · ` : ''}${r.ok} cumple${r.ok === 1 ? '' : 'n'} · ${r.exige} por incluir</summary>
    <ul class="ric02-l">${xs.map((x) => `<li class="ric02-${x.estado}">${ICONO[x.estado]} <b>${esc(x.ref)}</b> ${esc(x.texto)}</li>`).join('')}</ul>
    <p class="tref">✅ cumple · ❌ no cumple · 📌 debe llevarlo el tablero (la app no lo puede comprobar) · ℹ️ dato. ${esc(fuente)}</p></details>`;
}
