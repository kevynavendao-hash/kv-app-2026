// Proceso de conexión de generación distribuida (net billing, Ley 20.571 modificada por la Ley 21.118).
// Fuentes: reglamento DS N°57/2019 del Ministerio de Energía (D.O. 24-09-2020; reemplazó al DS N°71/2014), norma
// técnica de conexión y operación de equipamientos de generación (CNE, 2019: proceso expeditivo) y manual del
// usuario de la plataforma de generación distribuida de la SEC (adjuntos). Los nombres SI, SC, RSC, MC, NC y PC
// son los de los formularios de la SEC; el reglamento le dice SCR a la SC. Los artículos sin otra norma son del DS N°57.

export const PORTAL_GC = 'https://www.sec.cl/generacion-ciudadana-te4/';

/** Tope del net billing por usuario final (DS N°57/2019, art. 2 a)). */
export const LIMITE_NB = 300;

export const TIPOS_SOLICITUD = {
  individual: { t: 'Individual', anexos: null },
  remotos: { t: 'Individual con descuentos remotos', anexos: { SI: 'A.1', RSI: 'A.2', SC: 'A.3', RSC: 'A.6' } },
  conjunta: { t: 'Propiedad conjunta', anexos: { SI: 'B.1', RSI: 'B.2', SC: 'B.3', RSC: 'B.6' } },
  habitacional: { t: 'Conjunto habitacional o edificio', anexos: { SI: 'C.1', SC: 'C.3' } },
  multiple: { t: 'Solicitudes múltiples (mismo transformador)', anexos: { SI: 'D.1', SC: 'D.3' } },
};

export const CASOS = {
  1: { dias: 5, t: 'Proceso expeditivo: el EG no supera la capacidad del empalme y cumple los criterios de la norma técnica (arts. 15 b) y 44).' },
  2: { dias: 5, t: 'Con la Respuesta a la SI, el EG es menor a la capacidad del empalme, no supera la CIP y su inyección no supera la IEP (art. 15 a)).' },
  3: { dias: 10, t: 'Sin Respuesta a la SI, el EG es menor a la capacidad del empalme, no supera la CIP y su inyección no supera la IEP (art. 15 a)).' },
  4: { dias: 20, t: 'El EG supera la CIP, su inyección supera la IEP o hay que cambiar la capacidad del empalme. Son 30 días hábiles donde la densidad es muy baja (art. 15 c)).' },
  5: { dias: 20, t: 'El suministro o la ampliación del empalme se pide junto con la SC del EG (art. 14).' },
  6: { dias: 20, t: 'Conjunto habitacional, edificio u otro similar antes de la recepción definitiva, o varios usuarios del mismo transformador en una sola SC (art. 16).' },
  7: { dias: 40, t: 'Conjunto habitacional, edificio u otro similar que para tener suministro necesita modificar las redes existentes o diseñar redes nuevas (art. 16).' },
};

export const PASOS = [
  ['SI', 'Solicitud de Información (opcional)', 'Sirve para pedir los datos de la red que te falten. La distribuidora responde (RSI) en 10 días hábiles (art. 12). Si la haces antes, la SC se responde en 5 días en vez de 10 cuando el EG cabe en la CIP y la IEP (art. 15 a)).'],
  ['SC', 'Solicitud de Conexión', 'Lleva los datos del solicitante, la modalidad, la dirección, el N° de servicio, la potencia conectada y las capacidades instalada y de inyección del EG (art. 13). Si está incompleta, la distribuidora la observa en 5 días hábiles y tienes otros 5 para corregirla; el plazo de respuesta parte de nuevo con la SC corregida.'],
  ['RSC', 'Respuesta a la SC', 'Plazo según el caso: 5, 10, 20, 30 o 40 días hábiles (arts. 14 a 16). Trae la capacidad del empalme, la CIP y la IEP (salvo en el expeditivo), las obras o ajustes con su costo y plazo, el costo de la conexión y el modelo de contrato (art. 17).'],
  ['MC', 'Manifestación de Conformidad', 'Se entrega en 20 días hábiles desde la respuesta (art. 19). No se necesita en el proceso expeditivo ni si el EG no supera el 40 % de la CIP (art. 21). Aquí puedes ajustar el EG hasta la CIP y la IEP para evitar obras (art. 20).'],
  ['TE4', 'Instalación y declaración TE4', 'Un instalador autorizado ejecuta el EG y, al terminar las obras, comunica la energización a la SEC (arts. 25 y 26).'],
  ['NC', 'Notificación de Conexión', 'Se presenta antes de que venza la MC o la respuesta a la SC (arts. 24 y 27). La distribuidora puede observarla en 5 días hábiles y tienes 5 para corregirla, o 10 si es el contrato de propiedad conjunta (art. 28).'],
  ['PC', 'Conexión y protocolo', 'La fecha se acuerda en un máximo de 5 días hábiles desde la NC y la conexión se hace dentro de los 10 siguientes. Si hay que cambiar el medidor, lo pone la distribuidora (art. 29).'],
];

export const VIGENCIA_SC = [
  'La MC vale 6 meses y se prorroga una sola vez, hasta por 6 más, si lo pides con antecedentes antes de que venza (art. 24).',
  'Se prorroga hasta por 24 meses si el EG no es fotovoltaico ni eólico, si se compra total o parcialmente con fondos públicos o si es un EG conjunto (art. 24).',
  'Cuando no se necesita MC, esos mismos plazos corren para la respuesta a la SC (arts. 21 y 24).',
  'En conjuntos habitacionales y edificios vale 3 años sin prórroga, con tope de 6 meses desde la recepción definitiva (art. 24).',
  'Si no cumples un plazo, hay que presentar una SC nueva (art. 73).',
];

export const EXPEDITIVO = [
  'El EG se conecta a través de inversores.',
  'La capacidad instalada es menor o igual a la del empalme y menor a 10 kW en BT o 30 kW en MT.',
  'En BT, el EG más los otros conectados o previstos no supera el 20 % de la capacidad del transformador.',
  'En MT, el EG más los otros conectados o previstos no supera el 15 % de la capacidad nominal del alimentador en su cabecera.',
];

export const PODER_SIMPLE = [
  'Solo si la solicitud la presenta un tercero a nombre del usuario final (por ejemplo, el instalador), según los artículos 11 y 13 a).',
  'Se adjunta con la fotocopia de la cédula de identidad o del RUT del usuario final (art. 13 a)).',
  'En un EG conjunto lo otorgan al menos dos de los interesados (art. 11).',
  'El modelo de la SEC trae facultades para marcar: firmar formularios, reclamar ante la SEC, tramitar la inyección y autorizar el cobro de la tramitación en la boleta.',
  'Ese modelo no permite aceptar ni pagar obras adicionales ni el cambio de empalme: eso lo firma el propietario.',
];

/** Capacidad instalada del EG: la menor entre la suma de los módulos y la del inversor (nota 6 del formulario SC). */
export function capacidadInstalada(kwModulos, kwInversor) {
  const a = Number(kwModulos), b = Number(kwInversor);
  if (!(a > 0) && !(b > 0)) return null;
  if (!(a > 0)) return b;
  if (!(b > 0)) return a;
  return Math.min(a, b);
}

/**
 * Revisa los criterios del proceso expeditivo (norma técnica 2019). d: { inversor, kw, empalmeKw, red:'BT'|'MT', pctTrafo, pctAlim }
 * `faltan` lista los datos que no se ingresaron: con alguno pendiente no se puede asegurar que cumpla.
 */
export function revisarExpeditivo(d) {
  const fallas = [], faltan = [];
  const mt = d.red === 'MT';
  if (!d.inversor) fallas.push('No se conecta por inversores.');
  const lim = mt ? 30 : 10;
  if (!(d.kw > 0)) fallas.push('Falta la capacidad instalada.');
  else {
    if (d.kw >= lim) fallas.push(`La capacidad instalada no es menor a ${lim} kW en ${mt ? 'MT' : 'BT'}.`);
    if (d.empalmeKw > 0 && d.kw > d.empalmeKw) fallas.push('La capacidad instalada supera la del empalme.');
  }
  if (!(d.empalmeKw > 0)) faltan.push('la capacidad del empalme');
  const pct = mt ? d.pctAlim : d.pctTrafo;
  if (pct == null) faltan.push(mt ? 'el porcentaje de generación en el alimentador' : 'el porcentaje de generación en el transformador');
  else if (pct > (mt ? 15 : 20)) fallas.push(mt ? 'La generación supera el 15 % del alimentador.' : 'La generación supera el 20 % del transformador.');
  const cumple = fallas.length === 0;
  return { cumple, seguro: cumple && !faltan.length, fallas, faltan, plazo: 5 };
}

/** Antecedentes de la Notificación de Conexión (DS N°57/2019, art. 27). */
export function adjuntosNC(tipo) {
  const L = ['Contrato de conexión firmado', 'Copia de la comunicación de energización (TE4)', 'Identificación y clase del instalador', 'Comprobantes de pago de la conexión y de las obras o ajustes, si los hay'];
  if (tipo === 'remotos') L.push('Certificados de dominio vigente de los inmuebles con descuento, de no más de 30 días, o declaración jurada simple con el título para ocuparlos', 'Porcentaje de inyección para cada N° de servicio');
  if (tipo === 'conjunta') L.push('Antecedentes de la propiedad conjunta del EG', 'Contrato de propiedad conjunta');
  return L;
}

/**
 * Plan de conexión. d: { tipo, rsi, fv, inversor, red, kw, iny, cip, iep, empalmeKw, pctTrafo, pctAlim, conSuministro, modRed, redesNuevas, rural, tercero, sinFines }
 * `rural`: comuna y distribuidora clasificadas como de densidad muy baja en la norma técnica de distribución.
 */
export function planConexion(d) {
  const tipo = TIPOS_SOLICITUD[d.tipo] ? d.tipo : 'individual';
  const avisos = [];
  const ex = revisarExpeditivo(d);
  const iny = d.iny > 0 ? d.iny : d.kw; // sin el dato, puede inyectar todo lo que genera
  let caso;
  if (tipo === 'habitacional') caso = d.modRed || d.redesNuevas ? 7 : 6;
  else if (d.conSuministro) caso = 5;
  else if (tipo === 'multiple') caso = 6;
  else if (ex.seguro) caso = 1;
  else if (d.kw > 0 && d.empalmeKw > 0 && d.kw > d.empalmeKw) caso = 4;
  else if (d.rsi && d.kw > 0 && d.cip > 0) {
    const cabe = d.kw <= d.cip && (!(d.iep > 0) || iny <= d.iep) && (!(d.empalmeKw > 0) || d.kw < d.empalmeKw);
    caso = cabe ? 2 : 4;
  } else caso = null; // depende de la CIP y la IEP que calcule la distribuidora
  let dias = null;
  if (caso === 4) dias = d.rural ? 30 : 20;
  else if (caso) dias = CASOS[caso].dias;
  if (!caso) {
    if (ex.cumple && ex.faltan.length) avisos.push(`Puede entrar en el proceso expeditivo (5 días hábiles). Para confirmarlo falta ${ex.faltan.join(' y ')}.`);
    avisos.push(d.rsi ? 'Ingresa la CIP y la IEP de la respuesta a la SI para saber el plazo: 5 días hábiles si el EG cabe en ellas, o 20 si no (30 donde la densidad es muy baja).'
      : 'Sin la Respuesta a la SI, la distribuidora define si es caso 3 (10 días hábiles) o caso 4 (20, o 30 donde la densidad es muy baja). Pide antes la SI si quieres saber la CIP y la IEP.');
  }
  if (caso === 1) avisos.push('La distribuidora confirma si se cumplen los criterios del proceso expeditivo al recibir la SC.');
  if (d.kw > LIMITE_NB) avisos.push(`El net billing es para usuarios con tarifa regulada y hasta ${LIMITE_NB} kW de capacidad instalada (art. 2 a)). Con ${String(+d.kw.toFixed(1)).replace('.', ',')} kW hay que tramitar otro tipo de conexión.`);
  if (d.iny > 0 && d.kw > 0 && d.iny > d.kw) avisos.push('La inyección no puede superar la capacidad instalada (art. 20).');
  const mc = ex.seguro ? false : d.cip > 0 && d.kw > 0 ? d.kw > 0.4 * d.cip : null;
  if (mc === true) avisos.push('El EG supera el 40 % de la CIP: tienes 20 días hábiles desde la respuesta a la SC para manifestar tu conformidad (arts. 19 y 21).');
  if (mc === null) avisos.push('Habrá que manifestar conformidad en 20 días hábiles, salvo que el EG no supere el 40 % de la CIP o entre en el proceso expeditivo (arts. 19 y 21).');
  const ax = TIPOS_SOLICITUD[tipo].anexos;
  const formularios = [
    d.rsi ? null : `Opcional: 1.SI Solicitud de Información${ax?.SI ? ` + Anexo ${ax.SI}` : ''}`,
    `4.SC Solicitud de Conexión${ax?.SC ? ` + Anexo ${ax.SC}` : ''}`,
    mc === false ? null : 'Manifestación de Conformidad (después de la respuesta a la SC)',
    'Notificación de Conexión (después del TE4)',
  ].filter(Boolean);
  const adjuntos = ['Cédula de identidad o RUT', 'Foto del empalme', 'Foto del medidor', 'Foto del transformador asociado'];
  if (d.tercero) adjuntos.push('Poder simple del usuario final, con la fotocopia de su cédula o RUT');
  if (d.sinFines) adjuntos.push('Antecedentes que acrediten la persona jurídica sin fines de lucro');
  if (tipo === 'habitacional') adjuntos.push('Permiso de edificación de la DOM', 'N° de la placa poste o de la cámara más cercana (reemplaza al N° de servicio)');
  if (tipo === 'remotos') adjuntos.push('N° de servicio de cada inmueble donde se harán los descuentos');
  if (tipo === 'conjunta') adjuntos.push('Nómina preliminar de copropietarios, con nombre, RUN o RUT, N° de servicio y dirección');
  if (tipo === 'multiple') adjuntos.push('Orden de prelación entre los usuarios');
  if (d.conSuministro) adjuntos.push('Antecedentes de la solicitud de suministro o de ampliación. Si aún no hay suministro, el N° de la placa poste o de la cámara más cercana');
  if (d.red === 'MT') adjuntos.push('Foto de la protección del EG y plano unilineal de las instalaciones con el transformador y el circuito donde se conecta');
  adjuntos.push('Boleta o factura de suministro (opcional)');
  const pago = tipo === 'conjunta' ? 'Los remanentes de un EG conjunto no se pagan: solo se descuentan en las cuentas siguientes, y los que cumplen 5 años sin descontarse se usan en la comuna (arts. 57, 60 a), 65 y 66).'
    : tipo === 'remotos' && !d.sinFines ? 'Los remanentes de un EG con descuentos remotos no se pagan, salvo que sea de una persona jurídica sin fines de lucro (art. 60 b)). Los que cumplen 5 años sin descontarse se usan en la comuna (arts. 65 y 66).'
    : 'Los remanentes se descuentan en las cuentas siguientes. Los que no alcancen a descontarse se pagan si el EG está dimensionado para no dejar remanentes en un año normal; a los usuarios residenciales con hasta 20 kW conectados y a las personas jurídicas sin fines de lucro con hasta 50 kW no se les pide esa condición (arts. 56 y 60).';
  return { caso, dias, expeditivo: ex, mc, formularios, adjuntos, adjuntosNC: adjuntosNC(tipo), avisos, pago };
}
