// Informe Visual de Instalación y Verificación (IVIV) del TE4, según la RGR N°01/2024 (punto 7.3.5 y
// disposiciones transitorias): fotos georreferenciadas (latitud y longitud WGS84) en el orden que pide la SEC.
// Funciones puras (plantilla, avance, coordenadas y lectura del GPS de la foto) para poder probarlas.

// Condiciones que activan secciones o puntos "según corresponda". El IVIV pide las fotos de la techumbre desde 30 kW
// (IX a), pero la RGR N°02 7.7 ya exige acceso y cuerda de vida desde 10 kW, así que se piden desde ahí.
export const CONDICIONES = {
  bess: 'Tiene baterías (BESS)',
  flotante: 'Es una planta fotovoltaica flotante',
  techo30: 'Va en techumbre y suma 10 kW o más',
  limitacion: 'Tiene limitación de inyección',
  potInversa: 'Tiene protección de potencia inversa',
  ri: 'Tiene protección RI centralizada',
  acoplamiento: 'Tiene interruptor de acoplamiento',
  multiple: 'Instalación múltiple (varias viviendas o tecnologías)',
  conjunto: 'Equipamiento de generación conjunto (un empalme para el condominio)',
  regularizacion: 'Es una regularización de un TE4 ya inscrito',
};

// [id, qué fotografiar, condición (opcional)]
export const SECCIONES_IVIV = [
  { id: 'I', titulo: 'I. Datos generales', items: [
    ['I-a1', 'Numeración de la propiedad'],
    ['I-a2', 'Fachada de la propiedad'],
  ] },
  { id: 'II', titulo: 'II. Equipos de generación', items: [
    ['II-a1', 'Vista general de los paneles (unidad de generación)'],
    ['II-a2', 'Placa característica de los módulos'],
    ['II-a3', 'Método de aterrizaje de módulos y estructura'],
    ['II-a4', 'Señalética de peligro junto a los paneles y en cajas de paso'],
  ] },
  { id: 'III', titulo: 'III. Equipos de conversión', items: [
    ['III-a1', 'Inversor o microinversores instalados, con su señalética'],
    ['III-a2', 'Perfil de red configurado (pantalla, app o interfaz del inversor)'],
    ['III-a3', 'Número de serie del inversor (placa o pantalla)'],
  ] },
  { id: 'IV', titulo: 'IV. Tableros eléctricos', items: [
    ['IV-a1', 'Tablero con las protecciones del sistema de generación: capacidad, clase y tipo legibles'],
    ['IV-a2', 'Rotulación del tablero y cableado interior'],
    ['IV-b1', 'Punto de inyección (barra de distribución) correctamente señalizado'],
  ] },
  { id: 'V', titulo: 'V. Protecciones eléctricas', items: [
    ['V-a1', 'Sistema de limitación de inyección: ubicación y valores de ajuste', 'limitacion'],
    ['V-b1', 'Protección de potencia inversa: transformadores de corriente, medición, actuadores y ajustes', 'potInversa'],
    ['V-c1', 'Protección RI centralizada: ubicación, ajustes y cableado de control al interruptor de acoplamiento', 'ri'],
    ['V-d1', 'Interruptor de acoplamiento: ubicación y corriente nominal', 'acoplamiento'],
  ] },
  { id: 'VI', titulo: 'VI. Sistema de puesta a tierra', items: [
    ['VI-a1', 'Construcción del electrodo o malla nueva (si es nueva) o camarilla y puntos accesibles (si es existente)'],
    ['VI-a2', 'Uniones y camarilla de registro'],
    ['VI-a3', 'Valor de la medición en el instrumento'],
  ] },
  { id: 'VII', titulo: 'VII. Equipos de almacenamiento (BESS)', cond: 'bess', items: [
    ['VII-a1', 'Placa de las baterías: química, marca, modelo, capacidad y tensión de operación'],
    ['VII-b1', 'Gabinete o carcasa, con su anclaje y aterrizaje'],
    ['VII-c1', 'Protecciones del BESS (fusibles, disyuntores, BMS) con valores nominales y clase CC'],
    ['VII-d1', 'Canalización de los conductores del BESS'],
  ] },
  { id: 'VIII', titulo: 'VIII. Sistemas fotovoltaicos flotantes', cond: 'flotante', items: [
    ['VIII-a1', 'Sistema de flotadores y soportes'],
    ['VIII-b1', 'Canalización'],
    ['VIII-c1', 'Plataforma de acceso a los módulos'],
    ['VIII-d1', 'Anclaje y soporte de la planta flotante'],
  ] },
  { id: 'IX', titulo: 'IX. Instalaciones en techumbres (RGR N°02/2024)', cond: 'techo30', items: [
    ['IX-a1', 'Infraestructura de acceso y cuerda de vida (RGR N°02 7.7); desde 30 kW, también pasillo técnico y vía de tránsito (7.8)'],
    ['IX-b1', 'Señalización o pintura de las áreas de tránsito seguro'],
    ['IX-c1', 'Respaldo de la exención (techo de 5° o menos, cubierta rígida y transitable y desplazamiento seguro), si se aplica'],
  ] },
  { id: 'X', titulo: 'X. Casos especiales', items: [
    ['X-a1', 'Instalación múltiple: fotos identificadas de cada vivienda o tecnología', 'multiple'],
    ['X-b1', 'Generación conjunta: número del condominio o recinto donde está la unidad de medida', 'conjunto'],
    ['X-c1', 'Regularización: fotos de los cambios hechos', 'regularizacion'],
  ] },
];

const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function nuevoIVIV({ perfil = {}, hoy = new Date().toISOString().slice(0, 10) } = {}) {
  return {
    id: nid(), tipo: 'iviv', fecha: hoy, folio: '', clienteId: '', cliente: { nombre: '', rut: '', direccion: '', comuna: '' }, numCliente: '',
    potencia: '', inversor: '', cond: {}, items: {}, regularizacion: { motivo: '', detalle: '' }, observaciones: '',
    instalador: { nombre: perfil.nombre || '', licencia: perfil.licencia || '', rut: perfil.rut || '' },
  };
}

// Secciones y puntos que corresponden según las condiciones marcadas
export function seccionesVisibles(inf) {
  const c = inf.cond || {};
  return SECCIONES_IVIV.filter((s) => !s.cond || c[s.cond])
    .map((s) => ({ ...s, items: s.items.filter(([, , k]) => !k || c[k]).map(([id, texto, k]) => ({ id, texto, cond: k || null })) }))
    .filter((s) => s.items.length);
}

export const fotosDe = (inf, id) => inf.items?.[id]?.fotos || [];

export function avanceIVIV(inf) {
  const its = seccionesVisibles(inf).flatMap((s) => s.items);
  const r = { total: its.length, listos: 0, fotos: 0, sinGPS: 0, na: 0 };
  for (const it of its) {
    const x = inf.items?.[it.id] || {};
    const fs = x.fotos || [];
    r.fotos += fs.length;
    r.sinGPS += fs.filter((f) => !tieneGPS(f)).length;
    if (x.na) r.na++;
    if (fs.length || x.na) r.listos++;
  }
  return r;
}

export const tieneGPS = (f) => Number.isFinite(f?.lat) && Number.isFinite(f?.lon) && Math.abs(f.lat) <= 90 && Math.abs(f.lon) <= 180 && !(f.lat === 0 && f.lon === 0);

// Distancia en metros entre dos puntos (haversine)
export function distanciaM(a, b) {
  const R = 6371000; const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r; const dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Centro de la obra: mediana de las coordenadas de todas las fotos
export function centroObra(inf) {
  const ps = Object.values(inf.items || {}).flatMap((x) => x.fotos || []).filter(tieneGPS);
  if (!ps.length) return null;
  const med = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  return { lat: med(ps.map((p) => p.lat)), lon: med(ps.map((p) => p.lon)) };
}

// Fotos a más de `max` metros del centro (probablemente de otro lugar o con mal GPS)
export function fotosLejanas(inf, max = 300) {
  const c = centroObra(inf); if (!c) return [];
  const out = [];
  for (const [id, x] of Object.entries(inf.items || {})) (x.fotos || []).forEach((f, i) => { if (tieneGPS(f)) { const d = distanciaM(c, f); if (d > max) out.push({ id, i, d: Math.round(d) }); } });
  return out;
}

export const fmtCoord = (v) => (Number.isFinite(v) ? v.toFixed(6) : '—');
export const textoCoord = (f) => (tieneGPS(f) ? `Lat ${fmtCoord(f.lat)}, Lon ${fmtCoord(f.lon)} (WGS84)` : 'Sin coordenadas');
export const urlMapa = (f) => `https://www.google.com/maps?q=${fmtCoord(f.lat)},${fmtCoord(f.lon)}`;

// Lee un número como "-33,45" o "-33.45"
export function leerCoord(s, max) {
  const t = String(s ?? '').trim().replace(',', '.');
  if (!t) return null;
  const x = Number(t);
  return Number.isFinite(x) && Math.abs(x) <= max ? x : null;
}

// ---------- GPS guardado en la foto (EXIF) ----------
// Devuelve { lat, lon, fecha } o null. Recibe el ArrayBuffer del JPEG.
export function leerExifGPS(buf) {
  const dv = new DataView(buf);
  if (dv.byteLength < 4 || dv.getUint16(0) !== 0xFFD8) return null;
  let off = 2;
  while (off + 4 <= dv.byteLength) {
    const marker = dv.getUint16(off); const len = dv.getUint16(off + 2);
    if (marker === 0xFFE1 && off + 10 <= dv.byteLength && dv.getUint32(off + 4) === 0x45786966) return leerTIFF(dv, off + 10);
    if ((marker & 0xFF00) !== 0xFF00 || marker === 0xFFDA) break;
    off += 2 + len;
  }
  return null;
}

function leerTIFF(dv, t) {
  const le = dv.getUint16(t) === 0x4949;
  const u16 = (o) => dv.getUint16(o, le); const u32 = (o) => dv.getUint32(o, le);
  const ifd = (o) => {
    const tags = {}; if (o + 2 > dv.byteLength) return tags;
    const n = u16(o);
    for (let i = 0; i < n; i++) {
      const e = o + 2 + i * 12; if (e + 12 > dv.byteLength) break;
      tags[u16(e)] = { tipo: u16(e + 2), n: u32(e + 4), val: e + 8 };
    }
    return tags;
  };
  const racionales = (tag) => {
    if (!tag) return null; const p = t + u32(tag.val); const xs = [];
    for (let i = 0; i < tag.n; i++) { const d = u32(p + i * 8 + 4); xs.push(d ? u32(p + i * 8) / d : 0); }
    return xs;
  };
  const ascii = (tag) => {
    if (!tag) return ''; const p = tag.n > 4 ? t + u32(tag.val) : tag.val; let s = '';
    for (let i = 0; i < tag.n && p + i < dv.byteLength; i++) { const c = dv.getUint8(p + i); if (!c) break; s += String.fromCharCode(c); }
    return s;
  };
  try {
    const ifd0 = ifd(t + u32(t + 4));
    let fecha = '';
    if (ifd0[0x8769]) { const ex = ifd(t + u32(ifd0[0x8769].val)); fecha = ascii(ex[0x9003]); }
    if (!ifd0[0x8825]) return null;
    const g = ifd(t + u32(ifd0[0x8825].val));
    const la = racionales(g[2]); const lo = racionales(g[4]);
    if (!la || !lo || la.length < 3 || lo.length < 3) return null;
    let lat = la[0] + la[1] / 60 + la[2] / 3600; let lon = lo[0] + lo[1] / 60 + lo[2] / 3600;
    if (ascii(g[1]).toUpperCase() === 'S') lat = -lat;
    if (ascii(g[3]).toUpperCase() === 'W') lon = -lon;
    const r = { lat, lon, fecha: fecha.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3') };
    return tieneGPS(r) ? r : null;
  } catch { return null; }
}

export function nombreArchivoIVIV(inf) {
  const cli = (inf.cliente?.nombre || 'instalacion').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
  return `IVIV-TE4-${cli}-${inf.fecha}.pdf`;
}
