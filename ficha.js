// Historial por instalación: memorias, sondeos y cálculos guardados en la ficha de cada cliente, y el
// registro de mantenciones con sus mediciones (RIC N°17, 6.1.3; RIC N°06, 12.3; RIC N°08, 6.9 y 6.10).
// Funciones puras, sin interfaz.
import { PLANES } from './mantenimiento.js';
import { MIN_AISLACION, T_DIF_MAX } from './verificacion.js';

export const TIPOS_ARCHIVO = {
  memoria: { icon: '📑', nombre: 'Memoria de cálculo', ruta: 'memoria', clave: 'memoria', donde: 'la memoria de cálculo' },
  sev: { icon: '📈', nombre: 'Sondeo eléctrico (SEV)', ruta: 'sev', clave: 'sev', donde: 'el SEV' },
  diagnostico: { icon: '🩺', nombre: 'Informe de diagnóstico', ruta: 'fallas-casa/informe', clave: 'diagnostico', donde: 'el informe de diagnóstico' },
  calculo: { icon: '🧮', nombre: 'Cálculo' },
};

// Planes de mantención (mantenimiento.js) y cada cuántos meses se propone volver
export const PLANES_MANT = { ...Object.fromEntries(Object.entries(PLANES).map(([k, p]) => [k, p.nombre])), otro: 'Otro trabajo' };
export const MESES_PLAN = { tablero: 12, tierra: 12, emergencia: 6, motor: 6, trafo: 12, fv: 12, otro: 12 };
export const TIPOS_MANT = { preventivo: 'Preventiva', predictivo: 'Predictiva (mediciones)', correctivo: 'Correctiva (falla)' };

const DIA = 86400000;
const nuevoId = (ahora) => ahora.getTime().toString(36) + Math.random().toString(36).slice(2, 6);
const num = (v) => { const s = String(v ?? '').trim().replace(',', '.'); if (s === '') return null; const x = Number(s); return Number.isFinite(x) ? x : null; };
const coma = (x) => String(x).replace('.', ',');
const copia = (o) => JSON.parse(JSON.stringify(o ?? null));
const fechaISO = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

// Suma meses a una fecha AAAA-MM-DD; si el día no existe en el mes de llegada queda en el último día
export function sumarMeses(iso, meses) {
  const [a, m, d] = String(iso).split('-').map(Number);
  const total = (m - 1) + Number(meses);
  const año = a + Math.floor(total / 12); const mes = ((total % 12) + 12) % 12;
  const ultimo = new Date(Date.UTC(año, mes + 1, 0)).getUTCDate();
  return `${año}-${String(mes + 1).padStart(2, '0')}-${String(Math.min(d, ultimo)).padStart(2, '0')}`;
}

// Días hasta una fecha y su estado: vencida, pronto (30 días o menos) o al día
export function estadoFecha(iso, hoy = new Date()) {
  if (!iso) return null;
  const [a, m, d] = String(iso).split('-').map(Number);
  const dias = Math.round((Date.UTC(a, m - 1, d) - Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) / DIA);
  return { dias, estado: dias < 0 ? 'vencida' : dias <= 30 ? 'pronto' : 'ok' };
}

// ---------- Archivo: copias de la memoria, del SEV o de una calculadora ----------
export function guardarEnArchivo(state, { clienteId, tipo, titulo, resumen = '', calc = null, icon = null, datos }, ahora = new Date()) {
  if (!clienteId || !TIPOS_ARCHIVO[tipo]) return { error: 'Elige el cliente.' };
  state.archivo ??= [];
  const d = copia(datos);
  if (d && typeof d === 'object') delete d._ej;
  const txt = JSON.stringify(d);
  const igual = state.archivo.find((x) => x.clienteId === clienteId && x.tipo === tipo && x.calc === calc && JSON.stringify(x.datos) === txt);
  if (igual) return { repetido: true, item: igual };
  const item = { id: `a${nuevoId(ahora)}`, fecha: ahora.toISOString(), clienteId, tipo, calc, icon, titulo: String(titulo || TIPOS_ARCHIVO[tipo].nombre), resumen: String(resumen || ''), datos: d };
  state.archivo.unshift(item);
  return { item };
}

export const archivoDe = (state, clienteId) => (state.archivo || []).filter((x) => x.clienteId === clienteId);

export function quitarDelArchivo(state, id) {
  const n = (state.archivo || []).length;
  state.archivo = (state.archivo || []).filter((x) => x.id !== id);
  return state.archivo.length < n;
}

// ¿Lo que está abierto (memoria o SEV) tiene datos que no quedaron en ninguna ficha? Abrir otra copia los reemplazaría.
export function abiertoSinGuardar(state, tipo, esVacio = () => false) {
  const T = TIPOS_ARCHIVO[tipo];
  const actual = T?.clave ? state[T.clave] : null;
  if (!actual || esVacio(actual)) return false;
  const txt = JSON.stringify(actual);
  return !(state.archivo || []).some((x) => x.tipo === tipo && JSON.stringify(x.datos) === txt);
}

// Devuelve lo que hay que escribir en el estado para abrir una copia: { clave, valor, ruta }
export function abrirCopia(item) {
  if (item.tipo === 'calculo') return { clave: item.calc, valor: { ...copia(item.datos), _ej: false }, ruta: item.calc };
  const T = TIPOS_ARCHIVO[item.tipo];
  return { clave: T.clave, valor: copia(item.datos), ruta: T.ruta };
}

// ---------- Compartir un proyecto con otro instalador ----------
// Un archivo .json con una sola copia de la ficha (memoria, SEV, informe o cálculo), sin los demás datos del cliente
export const FORMATO_PROYECTO = 'calculadoras-ric-proyecto';

export function exportarProyecto(item, cliente = null, fecha = new Date()) {
  const { tipo, calc = null, icon = null, titulo, resumen = '', datos } = item;
  return { formato: FORMATO_PROYECTO, version: 1, fecha: fecha.toISOString(), tipo, calc, icon, titulo, resumen, datos: copia(datos),
    obra: cliente ? { nombre: String(cliente.nombre || ''), direccion: String(cliente.direccion || '') } : null };
}

export function nombreProyecto(item) {
  const base = String(item.titulo || 'proyecto').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'proyecto';
  return `${base}.ric.json`;
}

// Valida el archivo recibido; lanza un error con un mensaje para la persona
export function leerProyecto(texto) {
  let p;
  try { p = JSON.parse(texto); } catch { throw new Error('El archivo no es un proyecto de Calculadoras RIC (no se pudo leer).'); }
  if (p?.formato === 'calculadoras-ric-respaldo') throw new Error('Ese archivo es un respaldo completo: se restaura en Más › Respaldo de datos.');
  if (!p || p.formato !== FORMATO_PROYECTO || !TIPOS_ARCHIVO[p.tipo] || p.datos == null) throw new Error('El archivo no es un proyecto de Calculadoras RIC.');
  if (p.tipo === 'calculo' && !p.calc) throw new Error('Al proyecto le falta la calculadora de origen.');
  return p;
}

// Lo guarda en la ficha del cliente, como cualquier otra copia
export function importarProyecto(state, p, clienteId, ahora = new Date()) {
  return guardarEnArchivo(state, { clienteId, tipo: p.tipo, calc: p.calc || null, icon: p.icon || null, titulo: p.titulo, resumen: p.resumen, datos: p.datos }, ahora);
}

// ---------- Mantenciones ----------
export function nuevaMantencion(p = {}, ahora = new Date()) {
  const fecha = p.fecha || fechaISO(ahora);
  const plan = PLANES_MANT[p.plan] ? p.plan : 'otro';
  const meses = num(p.meses) ?? MESES_PLAN[plan];
  return {
    id: `m${nuevoId(ahora)}`, fecha, plan, tipo: TIPOS_MANT[p.tipo] ? p.tipo : 'preventivo',
    hechas: Array.isArray(p.hechas) ? p.hechas.map(Number).filter((i) => Number.isInteger(i) && i >= 0) : [],
    trabajo: String(p.trabajo || ''), Rt: num(p.Rt), aislacion: num(p.aislacion), tDif: num(p.tDif),
    meses, proxima: meses > 0 ? sumarMeses(fecha, meses) : '',
  };
}

// Revisa las mediciones de una mantención: aislación (RIC N°19, tabla 19.1, ensayo a 500 V) y disparo del diferencial
export function revisarMediciones(m) {
  const obs = [];
  if (m.aislacion != null && m.aislacion < MIN_AISLACION[500]) obs.push(`Aislación de ${coma(m.aislacion)} MΩ, bajo el mínimo de ${coma(MIN_AISLACION[500])} MΩ con ensayo a 500 V (RIC N°19, tabla 19.1).`);
  if (m.tDif != null && m.tDif > T_DIF_MAX) obs.push(`El diferencial disparó en ${coma(m.tDif)} ms, sobre los ${T_DIF_MAX} ms a IΔn.`);
  return obs;
}

// Variación de una medición respecto de la mantención anterior que la tiene (RIC N°06, 12.3: comparar con las anteriores)
export function tendencia(mantenciones, campo, id) {
  const ms = [...(mantenciones || [])].filter((m) => m[campo] != null).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const i = ms.findIndex((m) => m.id === id);
  if (i < 1) return null;
  const antes = ms[i - 1][campo]; const ahora = ms[i][campo];
  if (!(antes > 0)) return null;
  return { antes, ahora, pct: ((ahora - antes) / antes) * 100, fechaAntes: ms[i - 1].fecha };
}

// Próxima mantención de cada plan: manda la última registrada de ese plan
export function proximas(mantenciones, hoy = new Date()) {
  const ult = {};
  for (const m of mantenciones || []) if (m.proxima && (!ult[m.plan] || m.fecha > ult[m.plan].fecha)) ult[m.plan] = m;
  return Object.values(ult).map((m) => ({ plan: m.plan, nombre: PLANES_MANT[m.plan] || m.plan, proxima: m.proxima, ...estadoFecha(m.proxima, hoy) }))
    .sort((a, b) => a.proxima.localeCompare(b.proxima));
}

// Clientes con mantenciones vencidas o próximas, para avisar en la lista de clientes
export function avisosMantencion(clientes, hoy = new Date()) {
  const out = [];
  for (const k of clientes || []) for (const p of proximas(k.mantenciones, hoy)) if (p.estado !== 'ok') out.push({ ...p, clienteId: k.id, cliente: k.nombre || '' });
  return out.sort((a, b) => a.dias - b.dias);
}

// Informes de verificación o IVIV del cliente: enlazados por id, o por el nombre si no quedaron enlazados
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
export function informesDe(k, informes) {
  return (informes || []).filter((x) => (x.clienteId ? x.clienteId === k.id : !!norm(k.nombre) && norm(x.cliente?.nombre) === norm(k.nombre)))
    .sort((a, b) => String(b.fecha || '').localeCompare(String(a.fecha || '')));
}
