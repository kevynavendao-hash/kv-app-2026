// Plan de mantenimiento de instalaciones eléctricas: tipos de mantenimiento, rutinas por equipo y
// criterio de termografía. Lo normativo sigue el RIC N°17 (programa de seguridad eléctrica y 5 reglas
// de oro), RIC N°06 punto 12 (tierra) y RIC N°08 6.9 a 6.11 (emergencia). Las frecuencias son
// recomendaciones de buena práctica: manda el manual del fabricante.

export const TIPOS_MANT = [
  { id: 'correctivo', nombre: 'Correctivo', que: 'Se repara después de la falla.', cuando: 'Equipos baratos, con respaldo o cuya falla no detiene nada.', contra: 'Paradas no planificadas, costo alto de urgencia y riesgo de daño mayor.' },
  { id: 'preventivo', nombre: 'Preventivo', que: 'Tareas fijas cada cierto tiempo o cada cierta cantidad de horas, aunque el equipo funcione bien.', cuando: 'Tableros, motores, luminarias de emergencia, protecciones.', contra: 'A veces se interviene un equipo que estaba sano.' },
  { id: 'predictivo', nombre: 'Predictivo', que: 'Se mide la condición del equipo (temperatura, aislación, vibración, corriente) y se interviene cuando la medición muestra deterioro.', cuando: 'Equipos críticos o caros: motores grandes, transformadores, tableros generales.', contra: 'Requiere instrumentos (cámara termográfica, megóhmetro, analizador) y registro histórico.' },
  { id: 'proactivo', nombre: 'Proactivo (mejora)', que: 'Se busca la causa raíz de las fallas repetidas y se corrige el diseño o la operación.', cuando: 'Cuando una misma falla se repite.', contra: 'Toma tiempo de análisis.' },
];

export const PASOS_PLAN = [
  ['Inventario', 'Lista de equipos con ubicación, datos de placa, planos actualizados y quién los opera.'],
  ['Criticidad', 'Clasifica cada equipo según qué pasa si falla: seguridad de personas, producción y costo.'],
  ['Rutinas', 'Para cada equipo define tareas, frecuencia, instrumento, valor aceptable y tiempo estimado.'],
  ['Programa', 'Calendario anual con fechas, responsables y cortes de energía coordinados con el cliente.'],
  ['Registro y mejora', 'Anota cada mantención y medición, compara con las anteriores y ajusta la frecuencia (RIC N°17, 6.1.3).'],
];

// frecuencia: M mensual, T trimestral, S semestral, A anual; tipo: V visual, P preventivo, D predictivo (medición)
export const PLANES = {
  tablero: {
    nombre: 'Tablero (TDA, TG, TFza)', ref: 'RIC N°02 y RIC N°17, 6.1.3. Siempre con las 5 reglas de oro (6.3.2).',
    tareas: [
      ['M', 'V', 'Puerta, chapa y cubierta cubre equipos en su lugar; rotulación de circuitos legible', 'RIC N°02, 6.1.11'],
      ['M', 'V', 'Sin olor a quemado, ruidos ni protecciones calientes al tacto por fuera de la cubierta', ''],
      ['T', 'D', 'Termografía con carga (sobre 40 % de la nominal) de barras, bornes y protecciones', ''],
      ['T', 'D', 'Medir corriente por fase y desbalance; comparar con la capacidad de los conductores', ''],
      ['S', 'P', 'Probar cada diferencial con su botón de prueba y registrar', ''],
      ['A', 'P', 'Sin tensión: reapriete de bornes con torque del fabricante, limpieza con aspiradora y brocha seca', ''],
      ['A', 'D', 'Probar el tiempo de disparo de los diferenciales con instrumento (≤ 300 ms a IΔn)', 'RIC N°19'],
      ['A', 'D', 'Medir aislación de los circuitos y continuidad del conductor de protección', 'RIC N°19, tabla 19.1'],
      ['A', 'P', 'Actualizar el diagrama unilineal y el cuadro de cargas si hubo cambios', 'RIC N°18'],
    ],
  },
  tierra: {
    nombre: 'Puesta a tierra', ref: 'RIC N°06, punto 12 (pruebas 12.2 y registro 12.3).',
    tareas: [
      ['S', 'V', 'Cámara de inspección limpia y accesible; uniones y conectores sin corrosión', 'RIC N°06, 12.3 b y c'],
      ['A', 'D', 'Medir la resistencia de puesta a tierra (caída de potencial, 62 %) y comparar con el valor de diseño', 'RIC N°06, 12.2 b'],
      ['A', 'D', 'Ensayos de equipotencialidad y continuidad de las masas', 'RIC N°06, 12.2 a y d'],
      ['A', 'D', 'Medir corriente circulando por el conductor de tierra (corrientes no deseadas)', 'RIC N°06, 12.2 c'],
      ['A', 'P', 'Registro con valores, fotos, cambios desde la última inspección y certificado de calibración del instrumento', 'RIC N°06, 12.3'],
    ],
  },
  emergencia: {
    nombre: 'Alumbrado y sistemas de emergencia', ref: 'RIC N°08, 6.9 a 6.11: pruebas periódicas según el fabricante y nunca más de un año entre una y otra, con registro escrito.',
    tareas: [
      ['M', 'P', 'Cortar el circuito y comprobar que todos los equipos autónomos encienden', 'RIC N°08, 6.9'],
      ['M', 'V', 'Piloto de carga encendido y señalética de salida visible', ''],
      ['S', 'P', 'Prueba de autonomía (descarga completa) y anotar el tiempo logrado', 'RIC N°08, tabla 8.3'],
      ['A', 'P', 'Baterías de equipos de emergencia: revisar o reemplazar según el fabricante', 'RIC N°08, 6.11'],
      ['A', 'P', 'Grupo electrógeno: prueba con carga y transferencia automática', 'RIC N°08, 6.9'],
      ['A', 'P', 'Registro de pruebas disponible para la SEC', 'RIC N°08, 6.10'],
    ],
  },
  motor: {
    nombre: 'Motor y partidor', ref: 'RIC N°07 y RIC N°17. Hay un checklist más completo en Motores › Checklist de mantenimiento.',
    tareas: [
      ['M', 'V', 'Ruido, vibración, temperatura de carcasa y ventilación despejada', ''],
      ['T', 'D', 'Medir corriente por fase y desbalance: hasta 10 % en corriente, que suele venir de un desbalance de tensión cercano a 1 %', ''],
      ['T', 'D', 'Termografía de bornera, contactor y relé térmico', ''],
      ['S', 'D', 'Aislación con megóhmetro corregida a 40 °C e índice de polarización', 'IEEE 43'],
      ['S', 'P', 'Reapriete de bornes, revisión de contactos del contactor y ajuste del térmico', 'RIC N°07, 5.6'],
      ['A', 'P', 'Rodamientos: lubricación o cambio según horas de uso', ''],
    ],
  },
  trafo: {
    nombre: 'Transformador y subestación', ref: 'RIC N°13 y RIC N°17. Trabajos en MT solo con personal calificado y procedimiento escrito.',
    tareas: [
      ['M', 'V', 'Nivel y fugas de aceite, color del silicagel, ruido y temperatura', ''],
      ['T', 'D', 'Termografía de bornes de BT y MT y de las conexiones', ''],
      ['S', 'V', 'Limpieza de aisladores y estado del recinto (ventilación, cierre, señalética)', 'RIC N°13'],
      ['A', 'D', 'Rigidez dieléctrica del aceite y análisis de gases disueltos', ''],
      ['A', 'D', 'Aislación de devanados y relación de transformación (TTR)', ''],
      ['A', 'D', 'Resistencia de la malla de tierra de la subestación', 'RIC N°06'],
    ],
  },
  fv: {
    nombre: 'Sistema fotovoltaico', ref: 'RGR N°02/2024, punto 25 (el propietario debe tener procedimientos de operación, mantención y emergencia) y manual del inversor.',
    tareas: [
      ['T', 'V', 'Limpieza de paneles y revisión de sombras nuevas', ''],
      ['S', 'V', 'Estructura, fijaciones y cables (sin roces ni UV dañado)', ''],
      ['S', 'D', 'Comparar la producción con la esperada y revisar alarmas del inversor', ''],
      ['A', 'D', 'Voc e Isc por string y aislación de + y − a tierra', 'RGR N°02, punto 24'],
      ['A', 'D', 'Termografía de paneles (puntos calientes) y de la caja CC', ''],
      ['A', 'P', 'Probar seccionador, DPS (indicador) y diferencial del lado CA', ''],
    ],
  },
};
export const FRECUENCIAS = { M: 'Mensual', T: 'Trimestral', S: 'Semestral', A: 'Anual' };
export const TIPOS_TAREA = { V: 'Inspección visual', P: 'Preventivo', D: 'Predictivo (medición)' };

// Termografía: prioridad según el aumento de temperatura, criterio NETA MTS (tabla 100.18).
// comparacion: 'similar' (contra un componente igual con la misma carga) o 'ambiente'.
export function prioridadTermografia({ T, Tref, comparacion = 'similar' }) {
  if (T == null || Tref == null) return null;
  const dT = T - Tref;
  // [hasta °C, nivel de prioridad (1 = la más urgente), estado, acción]
  const tramos = comparacion === 'similar'
    ? [[3, 4, 'Posible deficiencia', 'Investigar en la próxima mantención.'], [15, 3, 'Probable deficiencia', 'Reparar cuando el programa lo permita.'], [Infinity, 1, 'Deficiencia grave', 'Reparar de inmediato.']]
    : [[10, 4, 'Posible deficiencia', 'Investigar en la próxima mantención.'], [20, 3, 'Probable deficiencia', 'Reparar cuando el programa lo permita.'], [40, 2, 'Monitorear', 'Vigilar de cerca hasta poder reparar.'], [Infinity, 1, 'Deficiencia grave', 'Reparar de inmediato.']];
  if (dT < 1) return { dT, nivel: 0, estado: 'Normal', accion: 'Sin acción. Guarda la imagen como referencia.' };
  const t = tramos.find(([hasta]) => dT <= hasta);
  return { dT, nivel: t[1], estado: t[2], accion: t[3] };
}

// La corriente al medir rara vez es la nominal: el aumento de temperatura escala con el cuadrado de la carga
export function corregirCarga({ dT, Imedida, Inominal }) {
  if (dT == null || !(Imedida > 0 && Inominal > 0)) return null;
  return dT * (Inominal / Imedida) ** 2;
}

// ---------- Calendario de mantenimiento ----------
// Cada tarea tiene una frecuencia en meses y la fecha en que se hizo por última vez. Fechas ISO (AAAA-MM-DD).
// El RIC pide las tareas, pero casi nunca fija cada cuánto: donde el plazo no sale de la norma va «Criterio:».
export const TAREAS_SUGERIDAS = [
  ['Guantes aislantes: ensayo dieléctrico', 6, 'NFPA 70E, tabla 130.7(C)(7)(b)'],
  ['Calibración del instrumento de medición', 12, 'RIC N°06: 1 año para medir la puesta a tierra (anexo 6.3) y 24 meses como máximo (11.4)'],
  ['Probar diferenciales con el botón de prueba', 6, 'Criterio: o cuando lo indique el fabricante'],
  ['Medir la resistencia de puesta a tierra', 12, 'RIC N°06, 12.1 y 12.2 (no fija el plazo). Criterio: una vez al año'],
  ['Alumbrado de emergencia: prueba de encendido', 1, 'RIC N°08, 6.9: según el fabricante y nunca a más de un año. Criterio: mensual'],
  ['Alumbrado de emergencia: prueba de autonomía', 6, 'RIC N°08, 6.9: según el fabricante y nunca a más de un año. Criterio: semestral'],
  ['Termografía del tablero general', 3, 'RIC N°17, 6.1.3 (no fija el plazo). Criterio: trimestral'],
  ['Reapriete y limpieza del tablero (sin tensión)', 12, 'RIC N°17, 6.1.3 (no fija el plazo). Criterio: una vez al año'],
  ['Grupo electrógeno: prueba con carga y transferencia', 1, 'RIC N°08, 6.9: según el fabricante y nunca a más de un año. Criterio: mensual'],
  ['Limpieza de paneles fotovoltaicos', 6, 'Criterio: según el polvo del lugar y el fabricante'],
  ['Revisar la etiqueta de arco del tablero', 60, 'NFPA 70E, 130.5(H): cada 5 años como máximo o cuando cambie el sistema'],
];

const aFecha = (iso) => { const [a, m, d] = String(iso || '').split('-').map(Number); return a && m && d ? new Date(Date.UTC(a, m - 1, d)) : null; };
const aISO = (f) => f.toISOString().slice(0, 10);

// Suma meses sin pasarse del último día del mes (31 ene + 1 mes = 28 o 29 feb)
export function sumarMeses(iso, meses) {
  const f = aFecha(iso);
  if (!f || !(meses > 0)) return null;
  const dia = f.getUTCDate();
  const r = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + Number(meses), 1));
  const ultimo = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  r.setUTCDate(Math.min(dia, ultimo));
  return aISO(r);
}

// estado: 'vencida' (pasó la fecha), 'pronto' (faltan `aviso` días o menos), 'al-dia' o 'sin-fecha'
export function estadoTarea({ ultima, meses }, hoy, aviso = 15) {
  const prox = sumarMeses(ultima, meses);
  if (!prox) return { prox: null, dias: null, estado: 'sin-fecha' };
  const dias = Math.round((aFecha(prox) - aFecha(hoy)) / 86400000);
  return { prox, dias, estado: dias < 0 ? 'vencida' : dias <= aviso ? 'pronto' : 'al-dia' };
}

// Ordena por urgencia y cuenta vencidas y próximas
export function resumenCalendario(tareas = [], hoy, aviso = 15) {
  const orden = { vencida: 0, 'sin-fecha': 1, pronto: 2, 'al-dia': 3 };
  const lista = tareas.map((t) => ({ ...t, ...estadoTarea(t, hoy, aviso) }))
    .sort((a, b) => orden[a.estado] - orden[b.estado] || (a.dias ?? 0) - (b.dias ?? 0));
  return { lista, vencidas: lista.filter((t) => t.estado === 'vencida').length, pronto: lista.filter((t) => t.estado === 'pronto').length };
}
