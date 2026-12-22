// Permiso de trabajo energizado (NFPA 70E 2021, 130.2(B)) y registro de bloqueo y etiquetado (RIC N°17, 6.3.2;
// NFPA 70E 120.4 y 120.5). Datos y funciones puras; la pantalla está en permisos-ui.js y el PDF en pdf-permisos.js.
import { limitesAproximacion, claseGuante } from './seguridad.js';

export const KEY_PERMISOS = 'ric-permisos-v1';

export const TIPOS_PERMISO = {
  energizado: { titulo: 'Permiso de trabajo energizado', icon: '⚡', sub: 'Justificación, riesgos de choque y arco, EPP y aprobaciones · NFPA 70E 130.2(B)' },
  bloqueo: { titulo: 'Registro de bloqueo y etiquetado', icon: '🔒', sub: 'Fuentes aisladas, candados por persona, verificación y liberación · RIC N°17, 6.3.2' },
};

const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function nuevoPermiso(tipo, { hoy = '', perfil = {} } = {}) {
  const base = { id: id(), tipo, numero: '', fecha: hoy, cliente: { nombre: '', direccion: '' }, equipo: '', ubicacion: '', trabajo: '', firmas: {}, responsable: { nombre: perfil.nombre || '', rut: perfil.rut || '' } };
  if (tipo === 'bloqueo') {
    return { ...base, motivo: '', fuentes: [{ fuente: '', punto: '', candado: '', verificado: false }], personas: [{ nombre: perfil.nombre || '', candado: '', puesto: '', retirado: '' }],
      energiaAcumulada: false, tierraTemporal: false, zona: false, liberacion: { herramientas: false, personal: false, tierras: false, hora: '' } };
  }
  return { ...base, horaInicio: '', horaFin: '', justificacion: '', practicas: '', V: '380', cc: false,
    metodoArco: 'energia', energia: '', categoria: '', limiteArco: '', epp: '', restriccion: 'Cinta y letreros de peligro en el límite de aproximación limitado; vigía en el acceso.',
    charla: false, ejecutores: '', autoriza: { nombre: '', cargo: '' } };
}

// Riesgo de choque calculado desde la tensión del permiso
export function choquePermiso(p) {
  const V = Number(String(p.V ?? '').replace(',', '.'));
  const l = limitesAproximacion({ V, cc: !!p.cc });
  if (!l || l.fuera) return null;
  const g = claseGuante({ V, cc: !!p.cc });
  const m = (x) => (x == null ? 'No especificado' : x === 0 ? 'Evitar contacto' : `${String(x).replace('.', ',')} m`);
  return { V, limitado: m(l.fijo), restringido: m(l.restringido), guante: g ? `Clase ${g[0]}` : '' };
}

// Qué le falta al documento para quedar completo (se muestra antes de generar el PDF)
export function faltantes(p) {
  const f = [];
  if (!p.equipo) f.push('equipo o circuito');
  if (p.tipo === 'energizado') {
    if (!p.trabajo) f.push('descripción del trabajo');
    if (!p.justificacion) f.push('justificación de por qué no se desenergiza');
    if (!(p.metodoArco === 'energia' ? p.energia : p.categoria)) f.push('riesgo de arco');
    if (!p.epp) f.push('EPP');
    if (!p.charla) f.push('charla previa');
    if (!p.firmas?.responsable) f.push('firma del responsable');
    if (!p.firmas?.autoriza) f.push('firma de quien autoriza');
  } else {
    if (!p.fuentes.some((x) => x.fuente)) f.push('fuentes de energía');
    if (p.fuentes.some((x) => x.fuente && !x.verificado)) f.push('verificar ausencia de tensión en cada fuente');
    if (!p.tierraTemporal) f.push('poner a tierra las fases antes de tocarlas (RIC N°17, 6.3.2.4)');
    if (!p.zona) f.push('delimitar la zona de trabajo (6.3.2.5)');
    if (!p.personas.some((x) => x.nombre && x.candado)) f.push('candado de cada persona');
    if (!p.firmas?.responsable) f.push('firma del responsable');
  }
  return f;
}

// Un bloqueo está activo mientras quede algún candado puesto sin retirar
export const bloqueoActivo = (p) => p.tipo === 'bloqueo' && p.personas.some((x) => x.candado && x.puesto && !x.retirado);

export function nombreArchivoPermiso(p) {
  const eq = String(p.equipo || 'equipo').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
  return `${p.tipo === 'bloqueo' ? 'Registro-bloqueo' : 'Permiso-trabajo-energizado'}-${eq}-${p.fecha}.pdf`;
}
