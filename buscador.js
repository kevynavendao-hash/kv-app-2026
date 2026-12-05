// Buscador de preguntas sobre los pliegos RIC (sin conexión, sin IA).
// Indexa los puntos numerados de cada pliego y ordena por relevancia (BM25).

const STOP = new Set('cuantos cuantas puede pueden tener tiene a al algo como con cual cuales cuando cuanto cuantos cuanta cuantas de del desde donde e el ella en entre es esta este esto hay la las le lo los mas me mi o para pero por que se si sin sobre su sus tiene un una uno y ya debe deben deberia puede pueden ser va van son esta estan tengo usar uso hacer cosa forma'.split(' '));
const SINONIMOS = {
  piso: ['piso', 'suelo', 'nivel'], altura: ['altura', 'metros', 'm'], cuantos: [], metros: ['m', 'metros'],
  enchufe: ['enchufe', 'tomacorriente'], tomacorriente: ['enchufe'], ducto: ['ducto', 'tuberia', 'canalizacion'], tubo: ['tuberia', 'ducto'],
  cable: ['conductor', 'cable'], conductor: ['conductor', 'cable'], automatico: ['termomagnetico', 'proteccion'], breaker: ['termomagnetico', 'interruptor'],
  diferencial: ['diferencial', 'residual'], tierra: ['tierra', 'puesta'], bano: ['bano', 'volumen'], tablero: ['tablero', 'gabinete'],
  empotrado: ['embutido', 'embutida'], embutido: ['embutido', 'embutida', 'embutidas'], sobrepuesto: ['vista', 'sobrepuesta'], enterrado: ['subterranea', 'enterrados'],
  caida: ['caida', 'tension'], maxima: ['superar', 'exceder', 'maximo'], maximo: ['superar', 'exceder', 'maxima'],
  casa: ['vivienda'], domiciliario: ['vivienda'], domiciliaria: ['vivienda'], neutralizacion: ['neutralizacion', 'tn'], tn: ['neutralizacion'],
  circuito: ['circuito', 'derivar'], prohibido: ['prohibe', 'permitira'], instalar: ['instalacion', 'permitira'], seccion: ['seccion', 'mm2'], moldura: ['moldura', 'molduras', 'bandeja'],
};

export const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[²]/g, '2');
const stem = (w) => (w.length > 4 ? w.replace(/(es|s)$/, '') : w);
export function tokens(s) {
  return norm(s).split(/[^a-z0-9ñ]+/).filter((w) => w && !STOP.has(w)).map(stem);
}

let INDEX = null;
// Une el texto de los pliegos con las consultas y respuestas publicadas por la SEC (faq-sec.json)
export function unir(data, extra) {
  if (!extra?.chunks?.length) return data;
  return { titulos: { ...data.titulos, ...extra.titulos }, chunks: [...data.chunks, ...extra.chunks] };
}
// y con normas-extra.json (DS N°8, pliegos RPTD del DS 109, ITG RIC N°9.1, norma técnica net billing y guías FV y de almacenamiento)
export async function cargarIndice(url = './ric-index.json', urlFaq = './faq-sec.json', urlExtra = './normas-extra.json') {
  if (INDEX) return INDEX;
  const opcional = (u) => (u ? fetch(u).then((r) => r.json()).catch(() => null) : null);
  const [data, faq, extra] = await Promise.all([fetch(url).then((r) => r.json()), opcional(urlFaq), opcional(urlExtra)]);
  return (INDEX = construir(unir(unir(data, faq), extra)));
}
export function construir(data) {
  const docs = data.chunks.map((c) => {
    const tf = new Map();
    const toks = tokens(c.x);
    for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1);
    return { ...c, tf, len: toks.length };
  });
  const df = new Map();
  for (const d of docs) for (const t of d.tf.keys()) df.set(t, (df.get(t) || 0) + 1);
  const avg = docs.reduce((a, d) => a + d.len, 0) / docs.length;
  return { docs, df, avg, titulos: data.titulos };
}

export function buscar(idx, pregunta, k = 8, soloPliego = null) {
  const q = tokens(pregunta);
  if (!q.length) return [];
  const terms = new Map();
  for (const t of q) {
    terms.set(t, Math.max(terms.get(t) || 0, 1));
    for (const s of SINONIMOS[t] || []) { const st = stem(s); if (!terms.has(st)) terms.set(st, 0.5); }
  }
  // Pliego mencionado en la pregunta, por ejemplo "ric 4" o "n°10"
  const mp = norm(pregunta).match(/(?:ric|n°|no|nº|pliego)\s*n?°?\s*(\d{1,2})/);
  const pliego = mp ? `RIC N°${mp[1].padStart(2, '0')}` : null;
  const N = idx.docs.length;
  const k1 = 1.4, b = 0.7;
  const res = [];
  for (const d of idx.docs) {
    if (soloPliego && d.p !== soloPliego) continue;
    let s = 0; let hits = 0;
    for (const [t, w] of terms) {
      const f = d.tf.get(t);
      if (!f) continue;
      hits += w >= 1 ? 1 : 0;
      const idf = Math.log(1 + (N - idx.df.get(t) + 0.5) / (idx.df.get(t) + 0.5));
      s += w * idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.len / idx.avg));
    }
    if (!s) continue;
    s *= 1 + 0.35 * hits; // premia cubrir más palabras de la pregunta
    if (/\d+[,.]\d+\s?m\b|\d+\s?(mm|cm|m)\b/.test(d.x) && /(altura|piso|cielo|distancia|metros|profundidad|cuant)/.test(norm(pregunta))) s *= 1.25;
    if (pliego && d.p === pliego) s *= 1.6;
    else if (!pliego && /RIC N°(1[2-6]|09)|RGR N°0[3-6]|RPTD|Guía almacenamiento/.test(d.p)) s *= 0.8; // pliegos especializados pesan menos si no se piden
    if (d.p === 'Conexión GD') s *= 1.4; // resumen práctico del trámite: va antes que el texto largo de la norma técnica
    res.push({ d, s });
  }
  res.sort((a, b2) => b2.s - a.s);
  return res.slice(0, k).map(({ d, s }) => ({ pliego: d.p, titulo: idx.titulos[d.p], punto: d.n, texto: d.x, score: s, terms: [...terms.keys()] }));
}

export function resaltar(texto, terms, max = 420) {
  const n = norm(texto);
  // ventana alrededor de la primera coincidencia
  let pos = -1;
  for (const t of terms) { const i = n.search(new RegExp(`\\b${t}`)); if (i >= 0 && (pos < 0 || i < pos)) pos = i; }
  let ini = Math.max(0, pos - 120);
  let frag = texto.length > max ? texto.slice(ini, ini + max) : texto;
  if (texto.length > max) frag = (ini > 0 ? '… ' : '') + frag + (ini + max < texto.length ? ' …' : '');
  const esc = frag.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const nfrag = norm(esc);
  const marks = [];
  for (const t of terms) {
    if (t.length < 3) continue;
    const re = new RegExp(`\\b${t}[a-z]*`, 'g');
    let m;
    while ((m = re.exec(nfrag))) marks.push([m.index, m.index + m[0].length]);
  }
  marks.sort((a, b) => a[0] - b[0]);
  let out = ''; let last = 0;
  for (const [a, b] of marks) { if (a < last) continue; out += esc.slice(last, a) + '<mark>' + esc.slice(a, b) + '</mark>'; last = b; }
  return out + esc.slice(last);
}

const SUGERENCIAS = [
  '¿A qué altura del piso va la canalización embutida?',
  '¿A qué altura van las molduras?',
  '¿Qué profundidad debe tener un ducto subterráneo?',
  '¿Cuántos circuitos puede tener un diferencial?',
  '¿Dónde no se puede instalar un tablero?',
  '¿Qué conductores se usan en lugares de reunión de personas?',
  '¿Cuál es la resistencia máxima de la puesta a tierra de servicio?',
  '¿Qué esquema de tierra lleva una vivienda?',
  '¿Qué enchufes se permiten en el baño?',
  '¿Se pueden usar circuitos mixtos en una casa?',
];

export function vistaBuscador(app, setTitle, { q: q0 = '', pliego = null } = {}) {
  setTitle('Preguntas RIC');
  app.innerHTML = `<form class="calc" id="qf" autocomplete="off">
      ${pliego ? `<p class="filtro">Buscando solo en <b>${pliego}</b> <button type="button" id="quitarp" class="link">Buscar en todos ›</button></p>` : ''}
      <label class="field"><span>Escribe tu pregunta</span><input id="q" type="search" enterkeyhint="search" placeholder="Ej: a qué altura del piso va la canalización"></label>
      ${pliego ? '' : `<div class="sug">${SUGERENCIAS.map((s) => `<button type="button" class="chip">${s}</button>`).join('')}</div>`}
    </form>
    <section id="qres"><p class="note">Busca en el texto del DS N°8, los 19 pliegos RIC, las 6 instrucciones técnicas RGR de generación distribuida, los pliegos RPTD 01 al 16 (líneas, postes y distribución), la ITG RIC N°9.1 de FV aislada, la norma técnica net billing, las guías de buenas prácticas FV y de almacenamiento, el proceso de conexión net billing y 53 consultas respondidas por la SEC. Muestra los puntos que responden tu pregunta, con su número para que lo cites. Funciona sin internet.</p></section>`;
  const input = app.querySelector('#q');
  const out = app.querySelector('#qres');
  input.value = q0;
  const run = async () => {
    const q = input.value.trim();
    if (!q) return;
    out.innerHTML = '<p class="placeholder">Buscando…</p>';
    let idx;
    try { idx = await cargarIndice(); } catch { out.innerHTML = '<p class="warn">No se pudo cargar el texto de los pliegos. Abre la app con internet una vez para guardarlo.</p>'; return; }
    const r = buscar(idx, q, pliego ? 15 : 8, pliego);
    if (!r.length) { out.innerHTML = `<p class="placeholder">No encontré puntos que coincidan${pliego ? ` en ${pliego}` : ''}. Prueba con otras palabras, por ejemplo "altura", "ducto", "diferencial".</p>`; return; }
    out.innerHTML = r.map((x, i) => `<article class="result hit">
        <div class="hit-h"><b>${x.pliego === 'Consulta SEC' ? `💬 Respuesta oficial SEC N°${x.punto}` : x.pliego === 'Oficio SEC' ? `📄 ${x.punto}` : `${x.pliego}${x.punto ? (/^\d/.test(x.punto) ? `, punto ${x.punto}` : ` · ${x.punto}`) : ''}`}</b><small>${x.titulo || ''}</small></div>
        <p class="hit-t" data-i="${i}">${resaltar(x.texto, x.terms)}</p>
        ${x.texto.length > 420 ? `<button type="button" class="more" data-i="${i}">Ver punto completo</button>` : ''}
      </article>`).join('') + '<p class="disclaimer">Texto extraído de los pliegos. Verifica siempre en el documento oficial vigente de la SEC.</p>';
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    out.querySelectorAll('.more').forEach((b) => { b.onclick = () => { const x = r[b.dataset.i]; out.querySelector(`.hit-t[data-i="${b.dataset.i}"]`).innerHTML = resaltar(x.texto, x.terms, 1e9); b.remove(); }; });
  };
  app.querySelector('#qf').addEventListener('submit', (e) => { e.preventDefault(); input.blur(); run(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); run(); } });
  app.querySelectorAll('.chip').forEach((b) => { b.onclick = () => { input.value = b.textContent; run(); }; });
  const quitar = app.querySelector('#quitarp');
  if (quitar) quitar.onclick = () => { location.hash = `#/preguntas${input.value.trim() ? `?q=${encodeURIComponent(input.value.trim())}` : ''}`; };
  cargarIndice().catch(() => {});
  if (q0) run(); else if (pliego) input.focus();
}
