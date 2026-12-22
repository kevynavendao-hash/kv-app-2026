// "Qué hacer para que cumpla": junto a cada resultado que no cumple, explica qué significa y qué cambiar,
// con los valores calculados (sección, largo, kvar, resistencia, paneles por string…) y el punto del pliego.
// Funciones puras: devuelven HTML (texto vacío si no hay nada que corregir) y se prueban en tests/que-hacer.test.mjs.
import { caidaTension, RHO_CAIDA_CU, X_CAIDA } from './calc.js';
import { PROTECCIONES } from './data.js';

export const fmt = (x, d = 2) => (x == null || !Number.isFinite(x) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const SQRT3 = Math.sqrt(3);
// Redondeos hacia el lado seguro para los valores que se recomiendan
const arriba = (x, d = 1) => Math.ceil(x * 10 ** d - 1e-9) / 10 ** d;
const abajo = (x, d = 1) => Math.floor(x * 10 ** d + 1e-9) / 10 ** d;

// Recuadro común
export function caja({ titulo = 'Qué hacer para que cumpla', que = '', pasos = [], ref = '' } = {}) {
  const p = pasos.filter(Boolean);
  if (!que && !p.length) return '';
  return `<div class="que-hacer" role="note"><p class="qh-t">🛠️ ${titulo}</p>
    ${que ? `<p class="qh-que"><b>Qué significa:</b> ${que}</p>` : ''}
    ${p.length ? `<ol class="qh-pasos">${p.map((x) => `<li>${x}</li>`).join('')}</ol>` : ''}
    ${ref ? `<p class="qh-ref">📘 ${ref}</p>` : ''}</div>`;
}

// ---------- Caída de tensión (RIC N°03, 5.1.3) ----------
// Primera sección de la lista con la que la caída queda dentro del límite (con la misma fórmula de la calculadora)
export function seccionQueCumple({ sistema, V, I, L, fp = 1, rho = RHO_CAIDA_CU, X = X_CAIDA, pctMax, lista }) {
  for (const S of lista) {
    const c = caidaTension({ sistema, V, I, L, S, fp, rho, X });
    if (c.pct <= pctMax + 1e-9) return { S, pct: c.pct };
  }
  return null;
}
// La caída es proporcional al largo y a la corriente
export const largoMaximo = ({ L, pct, pctMax }) => (pct > 0 ? (L * pctMax) / pct : null);
export const corrienteMaxima = ({ I, pct, pctMax }) => (pct > 0 ? (I * pctMax) / pct : null);

// p: datos del tramo (sistema, V, I, L, S, fp, rho, X), pct calculado, pctMax, lista de secciones, etiqueta de sección
// acum: caída que ya trae el tramo desde aguas arriba (solo para circuitos dentro de un árbol)
// Sin rho ni X usa las del resto de la app (cobre en servicio y 0,08 Ω/km), para no proponer una sección que no alcance
export function qhCaida({ sistema = 'mono', V, I, L, S, fp = 1, rho = RHO_CAIDA_CU, X = X_CAIDA, pct, pctMax, lista = [], label = (x) => `${fmt(x)} mm²`, tramo = '' }) {
  if (!(pct > pctMax)) return '';
  const sig = seccionQueCumple({ sistema, V, I, L, fp, rho, X, pctMax, lista: lista.filter((x) => x > S) });
  const Lmax = largoMaximo({ L, pct, pctMax });
  const Imax = corrienteMaxima({ I, pct, pctMax });
  const que = `la tensión baja ${fmt(pct)} % entre el origen y el final del ${tramo || 'tramo'}, y el máximo es ${fmt(pctMax, 0)} %. Con más caída los equipos reciben menos tensión que la nominal: los motores se calientan y cuesta que partan, las luces bajan y se pierde energía calentando el cable.`;
  const pasos = [
    sig ? `<b>Sube la sección a ${label(sig.S)}</b>: la caída queda en ${fmt(sig.pct)} %. Revisa que el automático y el ducto sigan sirviendo para esa sección.`
      : `Ninguna sección de la lista alcanza: divide la carga en dos o más circuitos o alimentadores, o usa conductores en paralelo.`,
    `O <b>acorta el recorrido</b>: con ${label(S)} el largo máximo es ${fmt(abajo(Lmax))} m (hoy ${fmt(L)} m). Por ejemplo, acerca el tablero o pon un subtablero cerca de las cargas.`,
    `O <b>baja la corriente del tramo</b> a ${fmt(abajo(Imax))} A como máximo, repartiendo las cargas en más circuitos.`,
    sistema === 'mono' && V > 200 ? 'Si la carga es grande y hay empalme trifásico, pásalo a trifásico 380 V con las fases equilibradas: con la misma potencia la caída en % baja a cerca de la sexta parte.' : '',
  ];
  return caja({ que, pasos, ref: 'RIC N°03, punto 5.1.3: hasta 3 % en alimentadores y subalimentadores, y 5 % total hasta el punto más desfavorable.' });
}

// ---------- Factor de potencia ----------
// P en W, Qc y Qc93 en var, V entre fases. Corriente del banco y conductor mínimo (RIC N°07, 6.2.4: 135 %).
export function bancoCondensadores({ Qc, V = 380 }) {
  if (!(Qc > 0)) return null;
  const Ic = Qc / (SQRT3 * V);
  return { Ic, Icond: 1.35 * Ic };
}
export function qhFP({ fp, Qc93, Qc, fpObj = 0.95, V = 380, conBanco = false }) {
  if (!(fp < 0.93)) return '';
  const recom = Qc > Qc93 ? Qc : Qc93;
  const b = bancoCondensadores({ Qc: recom, V });
  const que = `el factor de potencia (${fmt(fp, 3)}) está bajo 0,93 inductivo, el mínimo que la norma técnica de distribución pide en el empalme (art. 3-10; no rige para clientes residenciales). La instalación pide mucha energía reactiva (motores, transformadores, fluorescentes, soldadoras): por los cables y el empalme circula más corriente de la necesaria y la distribuidora cobra un recargo por mal factor de potencia en la boleta.${conBanco ? ` El FP de arriba es <b>sin</b> el banco: con el banco que se indica, el FP queda en ${fmt(Math.max(0.93, Qc > Qc93 ? fpObj : 0.93), 2)} y el alimentador ya se calculó así.` : ''}`;
  const pasos = [
    `<b>Instala un banco de condensadores de al menos ${fmt(Qc93 / 1000, 2)} kvar</b> (lo justo para llegar a 0,93).${Qc > Qc93 ? ` Lo recomendable es <b>${fmt(Qc / 1000, 2)} kvar</b> para llegar a ${fmt(fpObj, 2)} con margen.` : ''} Elige el tamaño comercial igual o mayor.`,
    'Si la carga cambia durante el día (motores que parten y paran), usa un <b>banco automático por etapas con regulador</b> (relé varimétrico): así no queda sobrecompensado cuando las máquinas están detenidas. El límite por ese lado es 0,95 capacitivo.',
    'Los µF que aparecen son <b>por fase</b>. En triángulo cada condensador queda a la tensión entre fases (380 V): pídelos para 400 V o más. En estrella queda a 220 V, pero necesita el triple de µF.',
    b ? `Corriente del banco ${fmt(b.Ic, 1)} A a ${fmt(V, 0)} V: conductor para ${fmt(b.Icond, 1)} A como mínimo (135 %) y protección contra sobrecorriente en cada fase.` : '',
    'El banco debe descargarse a 75 V o menos en 3 minutos (con resistencias de descarga conectadas siempre), su carcasa metálica va a tierra y se conecta a través de resistencias de inserción, que trae el contactor para condensadores.',
    'Un motor grande que trabaja siempre con carga puede llevar su propio condensador (calculadora "Condensador para el motor").',
  ];
  return caja({ que, pasos, ref: 'Límites: norma técnica de calidad de servicio para sistemas de distribución (CNE, 2024), art. 3-10 y 3-11. Recargo de 1 % por cada 0,01 bajo 0,93: decreto de precio de nudo vigente, punto 5.2 (DS 4T/2026). Condensadores: RIC N°07, puntos 6.1.3, 6.1.4, 6.2.2, 6.2.4 y 6.2.5.' });
}

// ---------- Protección vs conductor (RIC N°10, 5.1.3.4) ----------
// maxIn: mayor automático que protege al conductor; minS: texto de la sección mínima para In; Ib opcional
export function qhProteccionConductor({ In, Ic, Ib = null, maxIn = null, minS = null }) {
  const okCable = In <= Ic + 1e-9;
  const okIb = Ib == null || Ib <= In + 1e-9;
  if (okCable && okIb) return '';
  const pasos = [];
  let que = '';
  if (!okCable) {
    que = `el automático de ${fmt(In)} A deja pasar más corriente que la que soporta el conductor (${fmt(Ic, 1)} A). Con una sobrecarga el cable se calienta antes de que el automático corte: se daña la aislación y hay riesgo de incendio.`;
    if (maxIn && (Ib == null || maxIn >= Ib - 1e-9)) pasos.push(`<b>Baja el automático a ${maxIn} A</b>${Ib != null ? ` (sigue siendo mayor que la corriente del circuito, ${fmt(Ib, 1)} A)` : ''}.`);
    pasos.push(`${pasos.length ? 'O ' : ''}<b>sube la sección${minS ? ` a ${minS}` : ''}</b> para que el conductor soporte los ${fmt(In)} A.`);
    pasos.push('Si son muchos conductores en el mismo ducto o hace calor, separarlos en otro ducto o cambiar el método de instalación también sube la capacidad (factores fn y ft).');
  }
  if (!okIb) {
    que += `${que ? ' Además, ' : ''}la corriente del circuito (${fmt(Ib, 1)} A) es mayor que el automático (${fmt(In)} A): va a cortar en uso normal.`;
    const In2 = PROTECCIONES.find((x) => x >= Ib - 1e-9);
    pasos.push(`Usa un automático de ${In2 ?? 'mayor'} A o más y un conductor que lo soporte, o divide la carga en dos circuitos.`);
  }
  return caja({ que, pasos, ref: 'RIC N°10, 5.1.3.4: la protección debe ser adecuada a la capacidad de los conductores que protege (Ib ≤ In ≤ Ic). RIC N°04, tablas 4.4, 4.6 y 4.7.' });
}

// ---------- Contactos indirectos (RIC N°05) ----------
// Límites del bucle con diferencial (RIC N°19): TT menos de 80 Ω (anexo 19.2); TN, tabla 19.2.1 u 80 Ω con doble protección
// diferencial (7.6.6.4). La fórmula del RIC N°05 con 30 mA da 1.666 Ω, así que casi siempre manda el RIC N°19.
export function qhTT({ RA, Ia, UL = 50, Zs = null }) {
  const pasaUL = RA * Ia > UL + 1e-9;
  const pasa80 = (Zs > 0 ? Zs : RA) >= 80;
  if (!pasaUL && !pasa80) return '';
  const RAmax = UL / Ia;
  const meta = Math.min(RAmax, 79);
  return caja({
    que: pasaUL
      ? `si una carcasa queda energizada, la tensión que tocaría una persona sería ${fmt(RA * Ia, 1)} V, sobre el límite de ${fmt(UL, 0)} V. El diferencial no alcanzaría a proteger.`
      : `la fórmula RA × Ia da ${fmt(RA * Ia, 1)} V y pasa, pero en TT la impedancia del bucle de falla debe ser inferior a 80 Ω y ${Zs > 0 ? `mediste ${fmt(Zs, 1)} Ω` : `solo la tierra de protección ya tiene ${fmt(RA, 1)} Ω (el bucle suma además la del transformador y los cables)`}.`,
    pasos: [
      `<b>Baja la resistencia de tierra a ${fmt(abajo(meta))} Ω o menos</b>: barra más larga o varias barras unidas, separadas al menos el doble de su largo (RIC N°06, 8.3.2). Usa la calculadora Puesta a tierra para el largo necesario.`,
      pasaUL && Ia > 0.03 + 1e-9 ? `O usa un <b>diferencial más sensible</b>: con 30 mA el límite pasa a ser el del bucle, menos de 80 Ω (la fórmula sola aceptaría ${fmt(abajo(UL / 0.03, 0), 0)} Ω).` : '',
      'Revisa que el conductor de protección llegue a todas las masas y que las uniones en la camarilla estén firmes; después vuelve a medir.',
    ],
    ref: 'RIC N°05, puntos 5.8 y 8.7.7 (RA × Ia ≤ UL). RIC N°19, anexo 19.2 (bucle inferior a 80 Ω en TT). RIC N°06, 7.3 y 8.3.2.',
  });
}
// lim: límite del bucle según el RIC N°19 (80 Ω con doble diferencial o el de la tabla 19.2.1; null si no se conoce)
export function qhTNdif({ Zs, Ia, UL = 50, lim = null, tabla = false }) {
  const pasaUL = Zs * Ia > UL + 1e-9;
  const tope = lim ?? 80;
  if (!pasaUL && !(Zs > tope + 1e-9)) return '';
  const ZsMax = Math.min(UL / Ia, tope);
  return caja({
    que: pasaUL
      ? `con esa impedancia de bucle, una falla a masa dejaría ${fmt(Zs * Ia, 1)} V en la carcasa al operar el diferencial, sobre los ${fmt(UL, 0)} V permitidos. Un valor así de alto casi siempre indica que el conductor de protección está cortado o mal conectado.`
      : `la fórmula Zs × IΔn pasa, pero el RIC N°19 pide además que el bucle no supere ${fmt(tope, 2)} Ω${tabla ? ' (tabla 19.2.1, para que también corte el automático)' : ' (con doble protección diferencial)'}. ${Zs > 2 ? 'En un esquema TN el bucle normalmente mide menos de 2 Ω: un valor alto indica conductor de protección cortado, flojo o sin unir al neutro.' : ''}`,
    pasos: [
      `Lleva Zs a ${fmt(abajo(ZsMax, 2))} Ω o menos: revisa la continuidad del conductor de protección desde la toma hasta la barra de tierra del tablero, aprieta bornes y reemplaza tramos dañados.`,
      tabla && Zs <= 80 ? 'O agrega doble protección diferencial: el del circuito y uno principal de 300 mA o menos. Con los dos se acepta un bucle de hasta 80 Ω (RIC N°19, 7.6.6.4).' : '',
      'Revisa el puente entre neutro y tierra en el tablero principal y la bajada a la puesta a tierra.',
    ],
    ref: 'RIC N°05, puntos 6.4 y 8.7.6 (Zs × Ia ≤ UL). RIC N°19, 7.6.6.4, anexo 19.2 y tabla 19.2.1.',
  });
}
const K_CURVA = { B: 5, C: 10, D: 20 };
// Mayor automático de cada curva con el que esa Zs todavía cumple 220 V / (k · In)
export function inMaxPorZs({ Zs, curva, U0 = 220 }) {
  const lim = U0 / (K_CURVA[curva] * Zs);
  return [...PROTECCIONES].reverse().find((x) => x <= lim + 1e-9) ?? null;
}
export function qhTNaut({ Zs, curva = 'C', In }) {
  const ZsMax = 220 / (K_CURVA[curva] * In);
  if (!(Zs > ZsMax)) return '';
  const alt = ['B', 'C', 'D'].filter((c) => c !== curva).map((c) => ({ c, Zm: 220 / (K_CURVA[c] * In) })).filter((x) => x.Zm >= Zs);
  const inB = inMaxPorZs({ Zs, curva });
  return caja({
    que: `con la tensión nominal, la corriente de falla a tierra sería ${fmt(220 / Zs, 0)} A (220 V / Zs) y no alcanza para que el automático ${curva}${fmt(In)} dispare en forma instantánea (necesita ${fmt(K_CURVA[curva] * In, 0)} A, tabla 19.2.1). Una carcasa energizada quedaría con tensión peligrosa más tiempo del permitido.`,
    pasos: [
      'Si el circuito tiene diferencial de 30 mA, este corta la falla: verifica con la opción "Diferencial" (es obligatorio en circuitos de alumbrado y enchufes).',
      `<b>Baja Zs a ${fmt(abajo(ZsMax, 2))} Ω o menos</b>: aprieta conexiones, revisa empalmes del conductor de protección y de la fase, sube su sección o acorta el circuito.`,
      alt.length ? `O cambia a curva ${alt.map((x) => `${x.c} (Zs máx. ${fmt(x.Zm, 2)} Ω)`).join(' o ')}, si la carga lo permite (curva B no sirve para motores con partida fuerte).` : '',
      inB ? `Con curva ${curva}, esa Zs cumple con automáticos de hasta ${inB} A, si la carga lo permite.` : '',
    ],
    ref: 'RIC N°19, tabla 19.2.1 y 7.6.6. RIC N°05, 6.4 y 8.7.6. RIC N°10, 5.1.3.5 (diferencial de 30 mA).',
  });
}

// ---------- Puesta a tierra (RIC N°06) ----------
// Medida del electrodo para llegar a Rmax con la fórmula de la tabla 6.4
export function medidaElectrodo({ tipo, rho, Rmax }) {
  if (!(rho > 0 && Rmax > 0)) return null;
  if (tipo === 'pica') return { L: rho / Rmax };
  if (tipo === 'horizontal') return { L: (2 * rho) / Rmax };
  if (tipo === 'placa') return { P: (0.8 * rho) / Rmax };
  return null;
}
// criterios: [{ max, texto, id?, cumple }]
export function qhTierra({ tipo, rho, R, criterios = [], L = null, P = null, extra = [] }) {
  const malos = criterios.filter((c) => c.cumple === false);
  if (!malos.length) return '';
  const Rmax = Math.min(...malos.map((c) => c.max));
  const m = medidaElectrodo({ tipo, rho, Rmax });
  const pasos = [];
  if (m?.L != null && tipo === 'pica') pasos.push(`<b>Barra de ${fmt(arriba(m.L))} m o más</b> en ese terreno (R = ρ / L)${L ? `, hoy ${fmt(L)} m` : ''}. Si no se puede enterrar tanto, usa varias barras unidas con conductor de 16 mm² o más, separadas al menos el doble de su largo: la resistencia baja, pero menos que dividir por la cantidad de barras.`);
  if (m?.L != null && tipo === 'horizontal') pasos.push(`<b>Conductor horizontal de ${fmt(arriba(m.L))} m o más</b> (R = 2 · ρ / L)${L ? `, hoy ${fmt(L)} m` : ''}, o combínalo con barras verticales.`);
  if (m?.P != null) pasos.push(`<b>Placa de ${fmt(arriba(m.P))} m de perímetro o más</b> (R = 0,8 · ρ / P)${P ? `, hoy ${fmt(P)} m` : ''}, o varias placas a 3 m o más entre ellas.`);
  pasos.push(...extra);
  if (!m && tipo === 'malla' && !extra.length) pasos.push(`Agranda la malla (lo que más influye es el área), agrega conductor o barras verticales en el perímetro hasta llegar a ${fmt(abajo(Rmax))} Ω.`);
  if (!m && tipo !== 'malla') pasos.push(`Baja la resistencia a ${fmt(abajo(Rmax))} Ω o menos: alarga la barra o agrega barras unidas con conductor de 16 mm² o más, separadas al menos el doble de su largo (8.3.2), o agranda la malla.`);
  pasos.push('Mejorar el terreno alrededor del electrodo (tierra vegetal compactada, aditivos de baja resistividad) también baja la resistencia; la profundidad debe ser tal que la sequía o las heladas no la suban.');
  if (malos.some((c) => c.max === 20)) {
    pasos.push('Para la tierra de servicio se aceptan hasta 80 Ω solo con neutralización (TN-S), interruptor general que corte también el neutro y: potencia instalada de 10 kW o menos con diferencial de 300 mA en los alimentadores y de 30 mA en todos los circuitos (6.2.1), o protecciones de sobretensión permanente y transitoria en todos los tableros (6.2.2).');
  }
  if (malos.some((c) => c.id === 'proteccion' || /RTP/.test(c.texto || ''))) pasos.push(`Para la tierra de protección también sirve un diferencial más sensible: con 30 mA, RTP máx. = 50 V / 0,03 A = ${fmt(50 / 0.03, 0)} Ω.`);
  pasos.push('Después de cualquier cambio, mide de nuevo: el valor que vale es el medido (RIC N°06, 8.14 y 9.2).');
  return caja({
    que: `la resistencia ${tipo ? 'estimada' : 'medida'} (${fmt(R, 1)} Ω) es mayor que ${malos.map((c) => `${fmt(c.max, 1)} Ω`).join(' y ')}. Con una tierra alta la corriente de falla no se va a tierra con facilidad: las carcasas pueden quedar con tensión peligrosa y las protecciones tardan o no operan.`,
    pasos,
    ref: 'RIC N°06, puntos 6.1, 6.2, 7.3, 8.3.2, 8.3.3, 8.11 y tabla 6.4.',
  });
}

// ---------- Ducto (RIC N°04, 7.16.1.14 y tabla 4.21) ----------
export function qhDucto({ Acond, pct, limite, dDucto }) {
  if (!(pct > limite)) return '';
  const dMin = Math.sqrt((4 * Acond) / (Math.PI * (limite / 100)));
  return caja({
    que: `los conductores ocupan el ${fmt(pct, 1)} % del ducto y el máximo es ${limite} %. Muy lleno, cuesta pasar los cables (se raspa la aislación) y se calientan más.`,
    pasos: [
      `<b>Usa un ducto de ${fmt(arriba(dMin, 0), 0)} mm de diámetro interior o más</b> (hoy ${fmt(dDucto)} mm). Ojo: el diámetro nominal del tubo es mayor que el interior; revisa la ficha.`,
      'O reparte los conductores en dos ductos.',
      'En tuberías de unión entre tableros de hasta 1 m se acepta hasta 60 %.',
    ],
    ref: 'RIC N°04, punto 7.16.1.14 y tabla 4.21.',
  });
}
// Bandeja portaconductores (RIC N°04, 7.10.19; en molduras y bandejas livianas, 7.7.9)
export function qhBandeja({ ocupada, util, pct, ancho, alto }) {
  if (!(pct > 40)) return '';
  const utilMin = ocupada / 0.4;
  const anchoMin = alto > 0 ? utilMin / alto : null;
  return caja({
    que: `los cables usan el ${fmt(pct, 1)} % del área útil de la bandeja y el máximo es 40 %. Muy llena, los cables no disipan el calor y no queda espacio para ampliaciones.`,
    pasos: [
      `<b>Bandeja con ${fmt(arriba(utilMin, 0), 0)} mm² de área útil o más</b> (hoy ${fmt(util, 0)} mm²)${anchoMin ? `: con ${fmt(alto)} mm de alto, ${fmt(arriba(anchoMin, 0), 0)} mm de ancho o más` : ''}.`,
      'O separa los cables en dos bandejas (por ejemplo, fuerza en una y control en otra).',
      'Recuerda aplicar a la capacidad de los cables los factores de agrupamiento de los puntos 6.2.4 y 6.2.5.',
    ],
    ref: 'RIC N°04, punto 7.10.19; en molduras y bandejas livianas, 7.7.9.',
  });
}

// ---------- Resistencia de aislamiento (RIC N°19, 7.3 y tabla 19.1) ----------
export function qhAislamiento({ MOhm, min }) {
  if (!(MOhm < min)) return '';
  return caja({
    que: `la aislación (${fmt(MOhm, 2)} MΩ) es menor que el mínimo de ${fmt(min, 2)} MΩ: hay una fuga de corriente entre conductores o hacia tierra. Puede hacer saltar el diferencial, calentar el punto con falla y dar descargas.`,
    pasos: [
      'No energices el circuito. Desconecta todos los artefactos y equipos (y los equipos electrónicos o con filtro) y vuelve a medir: si sube, la falla está en un equipo.',
      'Si sigue bajo, abre el circuito por partes (cajas de derivación, enchufes, interruptores) y mide cada tramo para ubicar la falla.',
      'Busca humedad en cajas y ductos, empalmes mal aislados, conductores pisados por tornillos o clavos y aislación quemada o reseca.',
      'Seca o reemplaza el tramo dañado y vuelve a medir con la misma tensión de ensayo, durante 1 minuto.',
      'Si el circuito tiene dispositivos electrónicos, mide con fase y neutro unidos (7.3.4). Si hay protección de sobretensión que no se puede sacar, ensaya a 250 V y exige 1 MΩ (7.3.6).',
    ],
    ref: 'RIC N°19, puntos 7.3.2, 7.3.4, 7.3.6 y tabla 19.1.',
  });
}

// ---------- Fotovoltaica: string e inversor (RGR N°02/2024) ----------
// r: resultado de verificarInversor; datos del panel e inversor
export function qhInversor({ r, Ns, Np = 1, Isc, IscMppt, ImaxMppt, Wp, Pac }) {
  const pasos = [];
  const motivos = [];
  const rango = r.NsMin <= r.NsMax;
  if (!r.ok.vmax) {
    motivos.push(`en una mañana fría la tensión del string (${fmt(r.VocFrio, 0)} V) supera la máxima del inversor: lo puede dañar`);
    pasos.push(rango ? `<b>Pon ${r.NsMax} paneles por string como máximo</b> (hoy ${Ns}).` : '');
  } else if (r.ok.limite === false) {
    motivos.push(`en una mañana fría la tensión del string (${fmt(r.VocFrio, 0)} V) pasa los 1.000 V que la RGR N°02 admite en el lado de CC (5.7), aunque el inversor acepte más`);
    pasos.push(rango ? `<b>Pon ${r.NsMax} paneles por string como máximo</b> (hoy ${Ns}).` : '');
  }
  if (!r.ok.mpptMax) {
    motivos.push(`en frío la tensión de trabajo (${fmt(r.VmpFrio, 0)} V) queda sobre el rango MPPT`);
    if (r.ok.vmax && r.ok.limite !== false) pasos.push(rango ? `<b>Pon ${r.NsMax} paneles por string como máximo</b> (hoy ${Ns}).` : '');
  }
  if (!r.ok.mpptMin) {
    motivos.push(`en verano la tensión de trabajo (${fmt(r.VmpCalor, 0)} V) cae bajo el rango MPPT: el inversor deja de producir o produce menos`);
    pasos.push(rango ? `<b>Pon ${r.NsMin} paneles por string como mínimo</b> (hoy ${Ns}).` : '');
  }
  if (r.ok.corriente === false) {
    const lim = IscMppt || ImaxMppt;
    const NpMax = Math.floor(lim / Isc + 1e-9);
    motivos.push(`la corriente de cortocircuito que llega a cada entrada (${fmt(r.Ient, 1)} A) supera la que admite el inversor (${fmt(lim, 1)} A)`);
    pasos.push(NpMax >= 1 ? `<b>Conecta ${NpMax} string${NpMax > 1 ? 's' : ''} por entrada MPPT como máximo</b> (hoy ${Np}) y usa otra entrada para el resto.` : 'Ese panel tiene más Isc de la que admite cada entrada: usa un inversor con mayor corriente por MPPT.');
  }
  if (rango && pasos.some(Boolean)) pasos.push(`Con este panel e inversor sirven strings de ${r.NsMin} a ${r.NsMax} paneles.`);
  if (!rango) pasos.push('Con este panel ninguna cantidad de paneles en serie cumple a la vez la tensión máxima y el rango MPPT: <b>cambia de inversor</b> (o de panel).');
  if (!r.ok.ratio && Wp && Pac) {
    const nMin = Math.ceil((0.9 * Pac * 1000) / Wp - 1e-9);
    const nMax = Math.floor((1.35 * Pac * 1000) / Wp + 1e-9);
    pasos.push(r.ratio > 1.35 ? `Relación kWp/kW alta (${fmt(r.ratio)}): no es un incumplimiento, pero se pierde energía por recorte. Usa ${nMax} paneles como máximo o un inversor de ${fmt(arriba(r.Pdc / 1.3, 1), 1)} kW o más.` : `Relación kWp/kW baja (${fmt(r.ratio)}): el inversor queda grande. Con ${nMin} paneles o más, o un inversor más chico, se aprovecha mejor.`);
  }
  if (!motivos.length && !pasos.some(Boolean)) return '';
  return caja({
    que: motivos.length ? `${motivos.join('; ')}.` : '',
    pasos,
    ref: 'RGR N°02/2024: la tensión de los equipos debe ser igual o mayor que la tensión máxima del sistema fotovoltaico (Voc a la temperatura mínima). Rango MPPT y corrientes según la ficha del inversor.',
  });
}
// Fusible de string mayor que la corriente inversa del módulo
// aislada: ITG RIC N°9.1. Ahí la corriente inversa solo limita si los otros strings pueden devolver más de la que
// soporta el módulo (9.4), y los fusibles no se pueden omitir (14.3).
export function qhFusibleFV({ fusible, fusibleMin, Irev, Np, aislada = false, ok = fusible != null && fusible <= Irev }) {
  if (ok) return '';
  if (aislada) return caja({
    que: `no hay fusible gPV que aguante la corriente de un string (${fmt(fusibleMin, 1)} A) sin pasar lo que soporta su cable${Np > 1 ? ` o la corriente inversa del módulo (${fmt(Irev)} A, "máx. fusible en serie" en su ficha)` : ''}.`,
    pasos: [
      Np > 2 ? 'Reparte los strings en más de un controlador de carga, para que haya menos en paralelo.' : '',
      `Usa cable de string de más sección o un panel con corriente inversa máxima de ${fmt(arriba(fusible ?? fusibleMin, 0), 0)} A o más.`,
    ],
    ref: 'ITG RIC N°9.1, puntos 9.4, 14.2 y 14.3.',
  });
  return caja({
    que: `el fusible necesario (${fusible ?? 'más de'} ${fmt(fusibleMin, 1)} A mínimo) es mayor que la corriente inversa que soporta el módulo (${fmt(Irev)} A, "máx. fusible en serie" en su ficha). Ese fusible no protegería a los paneles.`,
    pasos: [
      Np > 2 ? 'Conecta como máximo 2 strings por entrada MPPT directo al inversor: así los fusibles se pueden omitir si la suma de corrientes no pasa la corriente inversa del módulo ni la capacidad del cable.' : '',
      `O elige un panel con corriente inversa máxima de ${fmt(arriba(fusible ?? fusibleMin, 0), 0)} A o más.`,
    ],
    ref: 'RGR N°02/2024, puntos 9.8, 9.9 y 14.5.',
  });
}
// Caída en CC (< 1,5 %) cuando la sección la fija la app
export function qhCaidaDC({ pct, L, S, pctMax = 1.5, nec = null }) {
  if (pct < pctMax) return '';
  const Lmax = largoMaximo({ L, pct, pctMax }) * 0.999;
  return caja({
    que: `en el cable de corriente continua se pierde ${fmt(pct)} % de la tensión y el límite es menor a ${fmt(pctMax, 1)} %: es energía que se pierde todo el día.`,
    pasos: [
      nec?.S ? `<b>Usa cable solar de ${fmt(nec.S)} mm²</b> (hoy ${fmt(S)} mm²).` : 'Ninguna sección comercial alcanza: acorta el tramo o lleva el inversor más cerca.',
      `O acorta el tramo a menos de ${fmt(abajo(Lmax))} m con ${fmt(S)} mm².`,
      'Más paneles en serie (más tensión, si el inversor lo permite) también bajan la caída en %.',
    ],
    ref: 'RGR N°02/2024 e ITG RIC N°9.1, punto 11.16: caída de tensión en CC menor a 1,5 %.',
  });
}

// ---------- Recintos bajo el mínimo (RIC N°10 y N°11) ----------
// recintos: [{ nombre, nC, nE, min: { centros, enchufes, ref } }]
export function qhRecintos(recintos = [], esc = (x) => x, local = null) {
  const malos = recintos.filter((x) => (x.min.centros && x.nC < x.min.centros) || (x.min.enchufes && x.nE < x.min.enchufes));
  const localMal = local && !local.ok;
  if (!malos.length && !localMal) return '';
  const pasos = malos.map((x) => {
    const f = [];
    if (x.min.centros && x.nC < x.min.centros) f.push(`${x.min.centros - x.nC} centro${x.min.centros - x.nC > 1 ? 's' : ''} de iluminación`);
    if (x.min.enchufes && x.nE < x.min.enchufes) f.push(`${x.min.enchufes - x.nE} enchufe${x.min.enchufes - x.nE > 1 ? 's' : ''}`);
    return `<b>${esc(x.nombre)}</b>: agrega ${f.join(' y ')}${x.min.ref ? ` (${x.min.ref})` : ''}.`;
  });
  if (localMal) {
    const d = local.req - local.tiene;
    pasos.push(`<b>Local completo</b>: agrega ${d} enchufe${d > 1 ? 's' : ''} triple${d > 1 ? 's' : ''} donde se usen. Tiene ${local.tiene} y por sus ${fmt(local.area)} m² necesita ${local.req}: 1 por cada 15 m² o fracción del local, con un mínimo de 3 (RIC N°10, 5.3).`);
  }
  return caja({
    que: 'hay recintos con menos centros o enchufes que el mínimo del RIC para ese tipo de recinto. La SEC observa la instalación y además se terminan usando alargadores y zapatillas.',
    pasos,
    ref: 'Mínimos por recinto: RIC N°10, puntos 5.2.2 (viviendas) y 5.3 (oficinas y locales); RIC N°11, 4.3.3 (salas de clases).',
  });
}

// Fuera de vivienda: recintos cuya iluminación estimada queda bajo el nivel del anexo 10.1 (RIC N°10, 5.3)
export function qhLux(recintos = [], esc = (x) => x) {
  const bajos = recintos.filter((x) => x.luxBajo && x.lux);
  if (!bajos.length) return '';
  return caja({
    titulo: 'Qué revisar en la iluminación',
    que: 'fuera de vivienda el RIC no pide una cantidad de centros, sino un nivel de iluminación según el uso del recinto. Con las luminarias que indicaste la estimación queda bajo ese nivel.',
    pasos: bajos.map((x) => {
      const L = x.lux;
      const otra = `${L.N} luminaria${L.N > 1 ? 's' : ''} de ${fmt(L.W, 0)} W`;
      if (!x.nC) return `<b>${esc(x.nombre)}</b>: no tiene luminarias y el RIC pide ${L.Em} lx (${L.ref}). Pon unas ${otra}.`;
      const wNec = Math.ceil((L.W * L.Em) / Math.max(1, L.EmEst));
      const cambio = x.nC === 1 ? `cambia la luminaria por una de unos ${wNec} W (≈${fmt(wNec * 100, 0)} lm)` : `deja las ${x.nC} con unos ${wNec} W (≈${fmt(wNec * 100, 0)} lm) cada una`;
      return `<b>${esc(x.nombre)}</b>: da ≈${L.EmEst} lx y pide ${L.Em} lx (${L.ref}). Usa ${otra}, o ${cambio}.`;
    }),
    ref: 'RIC N°10, 5.3 y anexo 10.1. Estimación con techo de 2,7 m, paredes claras y LED de 100 lm/W: confírmala en la calculadora <a href="#/iluminacion">Iluminación</a> con el flujo real de la luminaria.',
  });
}

// ---------- Mediciones de la verificación inicial (RIC N°19) ----------
// e: resultado de evaluarCircuito; m: mediciones
export function qhMedicionCircuito(e, m = {}, { tdisMax = 300, caidaMax = 5 } = {}) {
  if (!e || !e.malos.length) return '';
  const n = (k) => { const v = Number(String(m[k] ?? '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const pasos = [];
  const ais = e.malos.filter((k) => k.startsWith('a'));
  if (ais.length) pasos.push(`<b>Aislación bajo ${fmt(e.min, 2)} MΩ</b> (${ais.map((k) => ({ aFF: 'F-F', aFN: 'F-N', aFT: 'F-T', aNT: 'N-T' }[k])).join(', ')}): desconecta los equipos y vuelve a medir; si sigue bajo, mide por tramos para ubicar la falla (humedad, empalmes, cable pisado) y repara antes de energizar (RIC N°19, 7.3 y tabla 19.1).`);
  if (e.malos.includes('zs') && e.zsMax === 80) pasos.push(`<b>Zs de 80 Ω o más</b>: en TT el bucle debe ser inferior a 80 Ω (RIC N°19, anexo 19.2) y en TN con doble protección diferencial no puede pasarlos (7.6.6.4). Revisa la continuidad del conductor de protección y sus uniones, y baja la resistencia de la puesta a tierra.`);
  else if (e.malos.includes('zs')) pasos.push(`<b>Zs sobre ${fmt(e.zsMax, 2)} Ω</b>: el automático no cortaría una falla a tiempo. Aprieta conexiones y revisa el conductor de protección; si no baja, usa curva o corriente menor (con esa Zs, curva C sirve hasta ${inMaxPorZs({ Zs: n('zs'), curva: 'C' }) ?? '–'} A y curva B hasta ${inMaxPorZs({ Zs: n('zs'), curva: 'B' }) ?? '–'} A) y confirma que el diferencial de 30 mA opera (RIC N°19, tabla 19.2.1).`);
  if (e.malos.includes('tdis')) pasos.push(`<b>Diferencial lento</b> (${fmt(n('tdis'), 0)} ms, máximo ${tdisMax} ms a IΔn): prueba con el botón de test y repite la medición; si sigue lento, cámbialo. Revisa que sea de 30 mA y que la medición sea a IΔn.`);
  if (e.malos.includes('caida')) pasos.push(`<b>Caída de tensión sobre ${caidaMax} %</b>: sube la sección del circuito o del alimentador, o acorta el recorrido (usa la calculadora Caída de tensión para la sección exacta; RIC N°03, 5.1.3).`);
  return caja({ titulo: 'Qué hacer con este circuito', pasos });
}
// Puesta a tierra medida (informe de puesta a tierra)
export function qhSPT(e) {
  if (!e || e.cumple !== false) return '';
  const criterios = [];
  if (e.cumpleS === false) criterios.push({ id: 'servicio', max: e.limServicio, cumple: false, texto: 'servicio' });
  if (e.cumpleP === false) criterios.push({ id: 'proteccion', max: e.limProteccion, cumple: false, texto: 'RTP' });
  return qhTierra({ tipo: null, rho: null, R: e.rFinal, criterios });
}
// String fotovoltaico medido (RGR N°02, tabla 2 y punto 24)
export function qhMedicionString(e, s = {}, { vocMax = 1000, desvio = 5 } = {}) {
  if (!e || !e.malos.length) return '';
  const n = (k) => { const v = Number(String(s[k] ?? '').replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const pasos = [];
  if (e.malos.includes('voc')) {
    const voc = n('voc'); const esp = n('vocEsp');
    pasos.push(voc > vocMax ? `<b>Voc sobre ${fmt(vocMax, 0)} V</b>: el string tiene demasiados paneles en serie; sácale paneles hasta quedar bajo el límite (RGR N°02, punto 24).`
      : `<b>Voc distinta a la esperada</b> (${fmt(voc, 1)} V contra ${fmt(esp, 1)} V, más de ${desvio} %): ${voc < esp ? 'puede faltar un panel, haber un diodo de bypass en corto, un conector mal armado o un panel con sombra o dañado' : 'puede haber un panel de más en el string o la Voc esperada está mal calculada'}. Mide panel por panel hasta encontrarlo.`);
  }
  if (e.malos.includes('pol')) pasos.push('<b>Polaridad invertida</b>: no conectes el string al inversor. Corrige los conectores (positivo rojo, negativo negro) y vuelve a medir.');
  if (e.malos.some((k) => k.startsWith('a'))) pasos.push(`<b>Aislación bajo ${fmt(e.min, 2)} MΩ</b>: hay fuga a tierra. Revisa conectores MC4 mal crimpados o mojados, cables pelados contra la estructura y cajas de conexión con agua; mide cada panel si es necesario.`);
  return caja({ titulo: 'Qué hacer con este string', pasos });
}
