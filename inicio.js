// Pestañas de abajo, favoritos y pantallas usadas hace poco.
// Funciones puras (sin DOM) para que se puedan probar; app.js las dibuja.

export const CLAVE_INICIO = 'ric-inicio-v1';
// Favoritos con que parte la app, hasta que la persona marque o quite los suyos
export const FAV_DEFECTO = ['caida', 'conductor', 'proteccion', 'tierra'];
export const MAX_RECIENTES = 8;

// Pestañas de abajo. Cada una muestra las secciones indicadas (ids de SECCIONES_INICIO en app.js).
// ruta: lo que va después de #/ ('' es el inicio).
export const PESTANAS = [
  { id: 'inicio', ruta: '', nombre: 'Inicio', icono: 'house', secciones: [] },
  { id: 'calcular', ruta: 'calcular', nombre: 'Calcular', icono: 'calculator', secciones: ['proyectar', 'calculadoras', 'motores', 'automatizacion'], filtro: true },
  { id: 'terreno', ruta: 'terreno', nombre: 'Terreno', icono: 'wrench', secciones: ['terreno', 'seguridad'] },
  { id: 'norma', ruta: 'norma', nombre: 'Norma', icono: 'library', secciones: ['normativa', 'tramites', 'aprender'] },
  { id: 'negocio', ruta: 'negocio', nombre: 'Negocio', icono: 'briefcase', secciones: ['negocio'] },
];

export const pestanaDeRuta = (ruta) => PESTANAS.find((p) => p.ruta === ruta) || null;

// Pestaña que contiene una pantalla (por el id de su sección)
export function pestanaDePantalla(id, secciones) {
  const s = secciones.find((x) => idsDe(x).includes(id));
  return s ? PESTANAS.find((p) => p.secciones.includes(s.id)) || null : null;
}

export const idsDe = (s) => (s.ids ? s.ids : s.grupos.flatMap((g) => g.ids));

// Bloques de una pestaña, cada uno con su filtro (chip): una sección entera o, si la sección lo pide
// (chips: 'grupos'), cada uno de sus grupos.
export function bloquesDe(pestana, secciones) {
  const out = [];
  for (const id of pestana.secciones) {
    const s = secciones.find((x) => x.id === id);
    if (!s) continue;
    const grupos = s.ids ? [{ titulo: '', ids: s.ids }] : s.grupos;
    grupos.forEach((g, i) => {
      const porGrupo = s.chips === 'grupos';
      out.push({
        seccion: s.id, tituloSeccion: s.titulo, titulo: g.titulo, ids: g.ids,
        chip: porGrupo ? `${s.id}:${i}` : s.id,
        chipTxt: porGrupo ? (g.corto || g.titulo) : (s.corto || sinEmoji(s.titulo)),
      });
    });
  }
  return out;
}

// Chips de filtro de una pestaña, sin repetir
export function chipsDe(pestana, secciones) {
  const vistos = new Map();
  for (const b of bloquesDe(pestana, secciones)) if (!vistos.has(b.chip)) vistos.set(b.chip, b.chipTxt);
  return [...vistos].map(([id, txt]) => ({ id, txt }));
}

export const sinEmoji = (t) => String(t || '').replace(/^\S+\s+/u, (m) => (/[\p{L}\p{N}]/u.test(m) ? m : '')).trim();

export const normalizar = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

// ¿La pantalla calza con lo escrito en el filtro? Todas las palabras deben aparecer en el título o la descripción.
export function calzaFiltro(p, q) {
  const palabras = normalizar(q).split(' ').filter(Boolean);
  if (!palabras.length) return true;
  const txt = normalizar(`${p.titulo} ${p.sub || ''}`);
  return palabras.every((w) => txt.includes(w));
}

// ---------- favoritos y recientes ----------
export function leerInicio(storage) {
  let d = null;
  try { d = JSON.parse(storage.getItem(CLAVE_INICIO)); } catch { /* dato dañado */ }
  if (!d || typeof d !== 'object') d = {};
  return {
    fav: Array.isArray(d.fav) ? d.fav.filter((x) => typeof x === 'string') : [...FAV_DEFECTO],
    rec: Array.isArray(d.rec) ? d.rec.filter((x) => typeof x === 'string') : [],
    chip: typeof d.chip === 'string' ? d.chip : '',
  };
}

export function guardarInicio(storage, d) {
  try { storage.setItem(CLAVE_INICIO, JSON.stringify({ fav: d.fav, rec: d.rec, chip: d.chip || '' })); } catch { /* sin espacio */ }
}

export const esFavorito = (d, id) => d.fav.includes(id);

export function alternarFavorito(d, id) {
  const fav = d.fav.includes(id) ? d.fav.filter((x) => x !== id) : [...d.fav, id];
  return { ...d, fav };
}

export function anotarReciente(d, id, max = MAX_RECIENTES) {
  return { ...d, rec: [id, ...d.rec.filter((x) => x !== id)].slice(0, max) };
}
