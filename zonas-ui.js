// Pantalla "Zonas de seguridad": fichas por tipo de instalación (zonas y volúmenes del RIC con lo que se
// permite en cada una), calculadoras de "¿en qué zona queda este punto?" y esquemas en SVG.
import * as Z from './zonas.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (x, d = 2) => (x == null || !Number.isFinite(Number(x)) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }));
const num = (s) => { const n = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const ref = (t) => `<p class="ref">📘 ${t}</p>`;
// Marca lo que no es texto literal del RIC
const ETIQUETAS = { 'Analogía:': ['ana', 'Analogía'], 'Criterio:': ['cri', 'Criterio'], 'En la app:': ['app', 'En la app'] };
const item = (t) => {
  const k = Object.keys(ETIQUETAS).find((e) => t.startsWith(e));
  return k ? `<span class="zs-tag ${ETIQUETAS[k][0]}">${ETIQUETAS[k][1]}</span> ${esc(t.slice(k.length).trim())}` : esc(t);
};

const STORE = 'zonas-v1';
const st = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
const guardar = () => { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch { /* sin almacenamiento */ } };

export function rutaZonas(app, sub, { setTitle }) {
  const z = Z.zonaPorId(sub);
  if (z) return ficha(app, z, setTitle);
  return indice(app, setTitle);
}

function indice(app, setTitle) {
  setTitle('Zonas de seguridad');
  const tarjeta = (z) => `<a class="tile zs-tile" href="#/zonas/${z.id}" data-id="${z.id}"><span class="ic">${z.icon}</span><b>${esc(z.titulo)}</b><small>${esc(z.sub)}</small></a>`;
  app.innerHTML = `<p class="intro">Elige el tipo de instalación y verás sus zonas o volúmenes de seguridad según el RIC: dónde empieza y termina cada una, qué equipos, IP, interruptores, enchufes, canalizaciones y diferenciales se permiten, y el punto del pliego. En baños, piscinas, fuentes, tableros, subestaciones e islas de combustible puedes ubicar un punto y la app te dice en qué zona queda.</p>
    <input id="zs-q" placeholder="Buscar, por ejemplo: ducha, gas, polvo, food truck, 10 mA" aria-label="Buscar zona de seguridad">
    <div id="zs-lista">${Z.GRUPOS_ZONAS.map((g) => `<section data-g="${g.id}"><h3 class="grupo">${esc(g.titulo)}</h3><div class="tiles">${Z.ZONAS.filter((z) => z.grupo === g.id).map(tarjeta).join('')}</div></section>`).join('')}</div>
    <p class="note" id="zs-nada" hidden>No hay fichas con esas palabras. Prueba con otra, o búscala en <a href="#/preguntas">Preguntas RIC</a>.</p>
    <p class="note">El RIC N°11 también regula recintos que aquí no tienen ficha: grúas (sección 7), ascensores y escaleras mecánicas (8), data center (9), construcciones prefabricadas (10), cercos eléctricos (12), faenas mineras (13), construcciones flotantes (14), teatros y estudios (18), letreros publicitarios (20), recintos deportivos (21) e instalaciones inteligentes (22). Búscalos en <a href="#/preguntas">Preguntas RIC</a> o en la Biblioteca.</p>
    <p class="disclaimer">Resumen de apoyo. Las figuras y tablas completas están en los pliegos (Biblioteca): ante la duda manda el texto vigente del RIC.</p>`;
  app.querySelector('#zs-q').addEventListener('input', (ev) => {
    const ids = new Set(Z.buscarZonas(ev.target.value).map((z) => z.id));
    app.querySelectorAll('.zs-tile').forEach((a) => { a.hidden = !ids.has(a.dataset.id); });
    app.querySelectorAll('#zs-lista section').forEach((s) => { s.hidden = !s.querySelector('.zs-tile:not([hidden])'); });
    app.querySelector('#zs-nada').hidden = ids.size > 0;
  });
}

function ficha(app, z, setTitle) {
  setTitle(z.titulo);
  const zonas = z.zonas.map((x) => `<div class="zs-zona" style="border-left-color:${x.color}">
      <h4><span class="zs-sw" style="background:${x.color}"></span>${esc(x.nombre)}</h4>
      <p class="zs-donde"><b>Dónde:</b> ${esc(x.donde)}</p>
      <ul>${x.permite.map((p) => `<li>${item(p)}</li>`).join('')}</ul></div>`).join('');
  app.innerHTML = `<p class="intro"><b>Aplica a:</b> ${esc(z.aplica)}</p>
    ${z.herramienta ? `<section class="result" id="zs-herr"></section>` : ''}
    <section class="result"><h4>Zonas y lo que se permite</h4>${zonas}</section>
    ${z.reglas?.length ? `<section class="result"><h4>Además</h4><ul>${z.reglas.map((r) => `<li>${item(r)}</li>`).join('')}</ul></section>` : ''}
    <p class="note">Sin etiqueta: resumen del texto del RIC con su punto. <span class="zs-tag ana">Analogía</span> regla de otra sección aplicada por similitud. <span class="zs-tag cri">Criterio</span> interpretación o aproximación de la app. Ante la duda manda el pliego vigente.</p>
    ${ref(esc(z.ref))}
    <p class="note">Otras fichas: ${Z.ZONAS.filter((o) => o.id !== z.id && o.grupo === z.grupo).map((o) => `<a href="#/zonas/${o.id}">${o.icon} ${esc(o.titulo)}</a>`).join(' · ') || '<a href="#/zonas">todas</a>'} · <a href="#/zonas">ver todas</a></p>`;
  if (z.herramienta) herramienta(app.querySelector('#zs-herr'), z.herramienta);
}

// ---------- Herramientas ----------
function herramienta(cont, tipo) {
  const v = st[tipo] ||= {};
  const def = DEFECTOS[tipo] || {};
  for (const k of Object.keys(def)) if (v[k] == null) v[k] = def[k];
  const campo = (k, label, hint = '') => `<label class="field"><span>${label}</span><input inputmode="decimal" data-in="${k}" value="${esc(v[k] ?? '')}">${hint ? `<small>${hint}</small>` : ''}</label>`;
  const seg = (k, label, ops) => `<label class="field"><span>${label}</span><div class="seg" data-seg="${k}">${ops.map(([x, l]) => `<button type="button" data-v="${x}" class="${String(v[k]) === x ? 'on' : ''}">${l}</button>`).join('')}</div></label>`;
  const pintar = () => { cont.querySelector('.zs-res').innerHTML = RESULTADOS[tipo](v); };
  const dibujar = () => {
    cont.innerHTML = `<h4>${TITULOS[tipo]}</h4><form class="calc" autocomplete="off" onsubmit="return false">${FORMS[tipo]({ v, campo, seg })}</form><div class="zs-res"></div>`;
    pintar();
  };
  cont.addEventListener('input', (ev) => { const k = ev.target.dataset?.in; if (!k) return; v[k] = ev.target.value; guardar(); pintar(); });
  cont.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-seg] button'); if (!b) return;
    v[b.parentElement.dataset.seg] = b.dataset.v; guardar(); dibujar();
  });
  dibujar();
}

const TITULOS = {
  bano: '📍 ¿En qué volumen queda este punto?', lavamanos: '📍 ¿Queda dentro del volumen 2 del lavaplatos?', piscina: '📍 ¿En qué zona queda este punto?', fuente: '📍 ¿En qué volumen queda este punto?',
  tablero: '📏 Espacio de trabajo frente al tablero', subestacion: '📏 Distancias de la subestación', isla: '📍 ¿En qué zona queda este punto?', alcance: '✋ ¿Está al alcance de la mano?', diferencial: '🛡️ Elegir el diferencial del circuito',
};
const DEFECTOS = {
  bano: { tipo: 'banera', d: '0,4', h: '1,2', techo: '2,4', hR: '0,5' },
  lavamanos: { d: '0,2', h: '1,0', hR: '0,85' },
  piscina: { dentro: 'no', d: '1,5', h: '1', lugar: 'int', chorros: 'no' },
  fuente: { dentro: 'no', d: '1,5', h: '1' },
  tablero: { cond: '2', frente: 'no' },
  subestacion: { kV: '13,2' },
  isla: { r: '1,5' },
  alcance: { h: '2', l: '0,5' },
  diferencial: { uso: 'portatil', lugar: 'ext', hasta32: 'si', cc: 'no', mA: '30' },
};

const FORMS = {
  bano: ({ v, campo, seg }) => `${seg('tipo', 'Tipo', Z.TIPOS_BANO.filter((t) => t[0] !== 'lavamanos'))}
    ${campo('d', v.tipo === 'banera' ? 'Distancia horizontal desde el borde de la bañera o receptáculo (m)' : 'Distancia horizontal desde la toma de agua o el difusor (m)', v.tipo === 'banera' ? '0 si está sobre la bañera o ducha.' : 'Se mide desde la toma en la pared (difusor móvil) o desde el difusor (fijo).')}
    ${campo('h', 'Altura del punto sobre el piso (m)', 'Por ejemplo, un enchufe a 1,2 m o una luminaria en el cielo.')}
    ${campo('techo', 'Altura del cielo (m)')}
    ${v.tipo === 'banera' ? campo('hR', 'Altura del borde de la bañera o receptáculo (m)') : ''}`,
  lavamanos: ({ campo }) => `${campo('d', 'Distancia horizontal desde el borde del lavaplatos o lavamanos (m)', '0 si está sobre él.')}
    ${campo('h', 'Altura del punto sobre el piso (m)')}${campo('hR', 'Altura del borde del lavaplatos o lavamanos (m)')}`,
  piscina: ({ v, campo, seg }) => `${seg('dentro', '¿Dónde está?', [['no', 'Fuera del agua'], ['si', 'Dentro del recipiente']])}
    ${v.dentro === 'si' ? '' : `${campo('d', 'Distancia horizontal desde el borde de la piscina (m)', 'Si hay trampolín, partidor o tobogán, la zona 1 también se extiende 1,5 m a su alrededor y 2,5 m sobre él.')}${campo('h', 'Altura sobre el suelo o la superficie ocupada (m)')}`}
    ${seg('lugar', 'Ubicación', [['int', 'Interior'], ['ext', 'Exterior']])}
    ${seg('chorros', '¿Se limpia con chorro de agua?', [['no', 'No'], ['si', 'Sí']])}`,
  fuente: ({ v, campo, seg }) => `${seg('dentro', '¿Dónde está?', [['no', 'Fuera del agua'], ['si', 'Dentro del recipiente o bajo los chorros']])}
    ${v.dentro === 'si' ? '' : `${campo('d', 'Distancia horizontal desde el borde del recipiente (m)')}${campo('h', 'Altura sobre el borde o el suelo (m)')}`}`,
  tablero: ({ seg }) => `${seg('cond', 'Qué hay frente al tablero', Z.CONDICIONES_TRABAJO.map(([k]) => [k, `Condición ${k}`]))}
    <p class="note">${Z.CONDICIONES_TRABAJO.map(([k, t]) => `<b>${k}:</b> ${esc(t)}`).join('<br>')}</p>
    ${seg('frente', '¿Hay partes energizadas descubiertas al frente del tablero?', [['no', 'No'], ['si', 'Sí']])}`,
  subestacion: ({ campo }) => campo('kV', 'Tensión nominal (kV)', 'Por ejemplo 13,2 o 23.'),
  isla: ({ campo }) => campo('r', 'Distancia al punto superior de la tapa de registro, boca de carga o extremo del venteo (m)'),
  diferencial: ({ v, seg }) => `${seg('uso', 'Qué alimenta el circuito', Z.USOS_DIF_FERIA)}
    ${seg('lugar', 'Dónde está', [['ext', 'A la intemperie'], ['int', 'Bajo techo, sin lluvia ni salpicaduras']])}
    ${v.uso === 'enchufe' || v.uso === 'portatil' ? seg('hasta32', 'Protección del circuito', [['si', '32 A o menos'], ['no', 'Más de 32 A']]) : ''}
    ${seg('cc', '¿Tiene componente continua?', [['no', 'No'], ['si', 'Sí'], ['nose', 'No sé']])}
    <p class="note"><span class="zs-tag cri">Criterio</span> La producen rectificadores trifásicos, como variadores de frecuencia trifásicos, cargadores de vehículos o inversores. Luces, hervidores, refrigeradores y motores sin variador no la producen.</p>
    ${seg('mA', 'Diferencial que quieres usar', [['30', '30 mA'], ['10', '10 mA']])}`,
  alcance: ({ campo }) => `${campo('h', 'Altura de la parte energizada sobre la superficie donde está la persona (m)', 'Negativa si está más abajo (por ejemplo, bajo una pasarela).')}
    ${campo('l', 'Distancia horizontal desde el borde de esa superficie (m)', '0 si está sobre o dentro de la superficie.')}`,
};

const badgeZona = (n, txt) => `<span class="badge ${n == null ? 'ok' : n <= 1 ? 'bad' : 'warn'}">${txt}</span>`;

const RESULTADOS = {
  bano(v) {
    const r = Z.volumenBano({ tipo: v.tipo, d: num(v.d), h: num(v.h), techo: num(v.techo), hR: num(v.hR) });
    if (!r) return '<p class="note">Escribe la distancia y la altura.</p>';
    const vb = Z.VOLUMENES_BANO.find((x) => x.vol === r.vol);
    return `<div class="big">${r.vol == null ? 'Fuera de los volúmenes' : `Volumen ${r.vol}`} ${badgeZona(r.vol, r.vol == null ? 'reglas generales' : vb.ip.split(' ')[0])}</div>
      <p class="note">${esc(r.limite)}.</p>
      ${vb ? `<table class="kv"><tr><td>Grado IP mínimo</td><td>${esc(vb.ip)}</td></tr><tr><td>Interruptores y enchufes</td><td>${esc(vb.mecanismos)}</td></tr><tr><td>Otros aparatos y centros</td><td>${esc(vb.aparatos)}</td></tr><tr><td>Cableado</td><td>${esc(vb.cableado)}</td></tr></table>`
        : '<p>Fuera de los volúmenes rigen las reglas generales: enchufes de alvéolos protegidos y diferencial de 30 mA en los circuitos de alumbrado y enchufes (RIC N°10, 5.1.2.8 y 5.1.3.5).</p>'}
      ${svgBano({ tipo: v.tipo, d: num(v.d), h: num(v.h), techo: num(v.techo), hR: num(v.hR) })}
      <p class="note">Una pared fija corta los volúmenes; una mampara o un falso techo no (6.4.1).</p>
      ${ref('RIC N°11, 6.4.1 y tabla del punto 6.4.3.')}`;
  },
  lavamanos(v) {
    const r = Z.volumenBano({ tipo: 'lavamanos', d: num(v.d), h: num(v.h), hR: num(v.hR) });
    if (!r) return '<p class="note">Escribe la distancia y la altura.</p>';
    return `<div class="big">${r.vol == null ? 'Fuera del volumen 2' : 'Volumen 2'} ${badgeZona(r.vol, r.vol == null ? 'reglas generales' : 'IPX4')}</div>
      <p class="note">${esc(r.limite)}.</p>
      ${r.vol === 2 ? '<p class="warn">⚠️ Dentro del volumen 2 no se permiten interruptores ni enchufes de 220 V: muévelos más allá de 0,3 m del borde o más de 0,3 m sobre él.</p>' : ''}
      ${svgBano({ tipo: 'lavamanos', d: num(v.d), h: num(v.h), hR: num(v.hR) })}
      ${ref('RIC N°11, 6.4.1.3 c) y figura 11.6.8.')}`;
  },
  piscina(v) { return resPiscina(v, false); },
  fuente(v) { return resPiscina(v, true); },
  tablero(v) {
    const r = Z.espacioTrabajo({ cond: v.cond, frenteDescubierto: v.frente === 'si' });
    return `<div class="big">${fmt(r.espacio)} m libres al frente</div>
      <table class="kv"><tr><td>Espacio libre mínimo (hasta 1000 V a tierra)</td><td>${fmt(r.espacio)} m</td></tr>
      <tr><td>Acceso</td><td>${fmt(r.acceso.ancho)} m de ancho × ${fmt(r.acceso.alto)} m de alto, puerta hacia afuera</td></tr>
      <tr><td>Iluminancia del espacio</td><td>${r.lux} lux</td></tr>
      <tr><td>Mandos del tablero</td><td>entre 0,45 m y 2,0 m del piso</td></tr></table>
      ${svgTablero(r.espacio, v.cond)}
      ${ref(`${r.ref}, 5.4.4, 5.4.6 y 6.1.22.`)}`;
  },
  subestacion(v) {
    const kV = num(v.kV);
    if (!(kV > 0)) return '<p class="note">Escribe la tensión nominal.</p>';
    const a = Z.alcanceSubestacion(kV);
    const b = Z.barreraSubestacion(kV);
    return `<table class="kv"><tr><td>Zona alcanzable: hacia arriba</td><td>${fmt(a.arriba)} m</td></tr>
      <tr><td>Hacia el lado y hacia abajo</td><td>${fmt(a.lado)} m</td></tr></table>
      ${b ? `<h4>Distancia de la protección a las partes energizadas (tabla 13.2, fila ${fmt(b.kV)} kV)</h4>${b.kV !== kV ? `<p class="note"><span class="zs-tag cri">Criterio</span> ${fmt(kV)} kV no está en la tabla: se usa la fila siguiente, de ${fmt(b.kV)} kV.</p>` : ''}
      <table class="kv"><tr><td>Cajas o celdas metálicas</td><td>${b.caja} mm</td></tr>
      <tr><td>Barrera o baranda bajo 1,6 m</td><td>${b.bajaInt} mm interior · ${b.bajaExt} mm intemperie</td></tr>
      <tr><td>Barrera o baranda sobre 1,6 m</td><td>${b.altaInt} mm interior · ${b.altaExt} mm intemperie</td></tr></table>` : '<p class="warn">⚠️ Sobre 23 kV la tabla 13.2 no da valores: revisa el DS 109/2017.</p>'}
      ${ref('RIC N°13, 6.4.4, 6.4.6 y tabla 13.2.')}`;
  },
  isla(v) {
    const r = Z.zonaIsla(num(v.r));
    if (!r) return '<p class="note">Escribe la distancia.</p>';
    return `<div class="big">${r.zona == null ? 'Fuera de las esferas' : `Zona ${r.zona}`} ${badgeZona(r.zona, r.zona == null ? 'sin clasificar por esta fuente' : `equipo apto zona ${r.zona}`)}</div>
      <p class="note">${esc(r.texto)}.</p>${svgIsla(num(v.r))}
      ${ref('RIC N°12, 12.2.2.4.7 y anexo 12.1.')}`;
  },
  diferencial(v) {
    const r = Z.diferencialFeria(v);
    const e = r.elegido;
    return `<div class="big">${e.mA} mA tipo ${r.tipo} <span class="badge ${!e.cumple ? 'bad' : e.aviso ? 'warn' : 'ok'}">${!e.cumple ? 'no cumple' : e.aviso ? 'revisar' : 'cumple'}</span></div>
      <p class="${e.cumple ? 'note' : 'warn'}">${esc(e.motivo)}</p>
      <h4>Lo que exige el RIC para este circuito</h4>
      <ul>${r.exige.map((x) => `<li>${esc(x)}</li>`).join('')}${r.condicion ? `<li>${esc(r.condicion)}</li>` : ''}<li>${esc(r.tipoTxt)}</li></ul>
      <h4>El de ${e.mA} mA es ideal para</h4>
      <ul>${e.ideal.map((x) => `<li>${item(x)}</li>`).join('')}</ul>
      ${ref('RIC N°11, 5.1, 5.6.1, 5.6.2, 17.3.1 y 17.4.2.5.')}`;
  },
  alcance(v) {
    const r = Z.alAlcance({ h: num(v.h), l: num(v.l) });
    if (!r) return '<p class="note">Escribe la altura.</p>';
    return `<div class="big">${r.alcance ? 'Al alcance de la mano' : 'Fuera de alcance'} <span class="badge ${r.alcance ? 'bad' : 'ok'}">${r.alcance ? 'proteger' : 'ok'}</span></div>
      ${r.alcance ? `<p>Esa parte necesita aislamiento, barrera o envolvente (IP2X; IP4X en tapas horizontales accesibles)${r.faltaArriba ? `, o subirla ${fmt(r.faltaArriba)} m` : ''}${r.faltaLado ? `, o alejarla ${fmt(r.faltaLado)} m hacia el lado` : ''}. El alejamiento solo vale en recintos eléctricos con acceso de personal autorizado.</p>` : '<p>Está fuera del volumen de accesibilidad. Si es un recinto eléctrico, igual se señaliza y se pone alumbrado de emergencia (7.7.7).</p>'}
      ${svgAlcance(num(v.h), num(v.l))}
      <p class="note"><span class="zs-tag cri">Criterio</span> El cálculo es una aproximación conservadora de la figura del anexo 5.1: no redondea las esquinas.</p>
      ${ref('RIC N°05, 7.5, 7.7 y anexo 5.1.')}`;
  },
};

function resPiscina(v, fuente) {
  const r = Z.zonaPiscina({ d: num(v.d), h: num(v.h), fuente, dentro: v.dentro === 'si' });
  if (!r) return '<p class="note">Escribe la distancia y la altura.</p>';
  const ip = Z.ipPiscina(r.zona, { exterior: v.lugar === 'ext', chorros: v.chorros === 'si', fuente });
  const nombre = fuente ? 'Volumen' : 'Zona';
  const z = Z.zonaPorId(fuente ? 'fuente' : 'piscina').zonas.find((x) => x.nombre === `${nombre} ${r.zona}`);
  return `<div class="big">${r.zona == null ? `Fuera de ${fuente ? 'los volúmenes' : 'las zonas'}` : `${nombre} ${r.zona}`} ${badgeZona(r.zona, ip || 'reglas generales')}</div>
    <p class="note">${esc(r.limite)}.</p>
    ${z ? `<ul>${z.permite.map((p) => `<li>${item(p)}</li>`).join('')}</ul>` : `<p>Fuera de ${fuente ? 'los volúmenes' : 'las zonas'}: si está a la intemperie es local mojado: diferencial de 30 mA e IPX4 (RIC N°11, 5.6).</p>`}
    ${svgPiscina({ d: num(v.d), h: num(v.h), fuente, dentro: v.dentro === 'si' })}
    ${fuente ? '<p class="note">Las medidas del volumen 1 (2 m y 2,5 m) salen de la figura 11.5.3; el texto del pliego no las escribe.</p>' : ''}
    ${ref(fuente ? 'RIC N°11, 5.8 y figura 11.5.3.' : 'RIC N°11, 5.7.2 y 5.7.3.4.')}`;
}

// ---------- Esquemas SVG (corte lateral, 1 m = 100 px) ----------
const S = 100;
const t = (x, y, txt, o = '') => `<text x="${x}" y="${y}" ${o}>${esc(txt)}</text>`;
const marco = (w, h, cuerpo, alt) => `<div class="zs-svg"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}" xmlns="http://www.w3.org/2000/svg">${cuerpo}</svg></div>`;
const punto = (x, y) => (Number.isFinite(x) && Number.isFinite(y) ? `<circle cx="${x}" cy="${y}" r="7" fill="#d62828" stroke="#fff" stroke-width="2"/><text x="${x + 10}" y="${y - 8}" class="zs-p">punto</text>` : '');
const col = (n) => Z.VOLUMENES_BANO.find((x) => x.vol === n)?.color;

export function svgBano({ tipo = 'banera', d, h, techo = 2.4, hR } = {}) {
  const T = Math.min(Math.max(Number(techo) || 2.4, 2.25), 3.2);
  const tope = Math.min(T, 3);
  const X0 = 30; const Y0 = 30 + T * S; // piso
  const X = (m) => X0 + m * S; const Y = (m) => Y0 - m * S;
  const rect = (x1, x2, y1, y2, c, op = 0.85) => `<rect x="${X(x1)}" y="${Y(y2)}" width="${(x2 - x1) * S}" height="${(y2 - y1) * S}" fill="${c}" fill-opacity="${op}"/>`;
  let cuerpo = ''; let W; let px;
  if (tipo === 'lavamanos') {
    const b = Number(hR) > 0 ? Number(hR) : 0.85;
    W = 0.5;
    cuerpo += rect(0, W + 0.3, 0, b + 0.3, col(2));
    cuerpo += `<path d="M${X(0)} ${Y(b)} h${W * S} v${0.15 * S} q-${W * S / 2} ${0.12 * S} -${W * S} 0 z" fill="#fff" stroke="#555" stroke-width="2"/><rect x="${X(0.2)}" y="${Y(b - 0.15)}" width="${0.1 * S}" height="${(b - 0.15) * S}" fill="#bbb"/>`;
    cuerpo += t(X(W + 0.05), Y(b + 0.15), 'Vol. 2', 'class="zs-l"') + t(X(W), Y(b + 0.32), '0,3 m', 'class="zs-c"') + t(X(0.05), Y(b + 0.35), `${fmt(b + 0.3)} m`, 'class="zs-c"');
    px = W + Math.max(0, Number(d) || 0);
    const ancho = 2.2;
    return marco(X(ancho) + 10, Y0 + 30, `${cuerpo}<line x1="${X0}" y1="${Y0}" x2="${X(ancho)}" y2="${Y0}" class="zs-piso"/><line x1="${X0}" y1="${Y(T)}" x2="${X0}" y2="${Y0}" class="zs-muro"/>${t(X(0), Y0 + 20, 'piso', 'class="zs-c"')}${punto(X(px), Y(Number(h)))}`, 'Corte del volumen 2 alrededor del lavamanos');
  }
  const r0 = tipo === 'ducha-movil' ? 1.2 : tipo === 'ducha-fija' ? 0.6 : 0;
  W = r0 || 0.8;
  const b0 = r0 ? 0.05 : (Number(hR) > 0 ? Math.min(Number(hR), 1) : 0.5);
  const anchoTot = W + 0.6 + 2.4;
  cuerpo += rect(W + 0.6, anchoTot, 0, 2.25, col(3)) + rect(W, W + 0.6, 2.25, tope, col(3));
  cuerpo += rect(W, W + 0.6, 0, 2.25, col(2)) + rect(0, W, 2.25, tope, col(2));
  cuerpo += rect(0, W, b0, 2.25, col(1));
  cuerpo += rect(0, W, 0, b0, col(0), 1);
  if (!r0) cuerpo += `<rect x="${X(0)}" y="${Y(b0)}" width="${W * S}" height="${b0 * S}" fill="none" stroke="#333" stroke-width="3"/>`;
  else cuerpo += `<line x1="${X0}" y1="${Y(2)}" x2="${X(0.25)}" y2="${Y(2)}" stroke="#555" stroke-width="4"/><circle cx="${X(0.25)}" cy="${Y(2)}" r="6" fill="#555"/>`;
  cuerpo += t(X(W / 2), Y(1.9), 'Vol. 1', 'class="zs-l" text-anchor="middle"') + t(X(W + 0.3), Y(1.9), 'Vol. 2', 'class="zs-l" text-anchor="middle"') + t(X(W + 1.8), Y(1.9), 'Vol. 3', 'class="zs-l" text-anchor="middle"');
  cuerpo += t(X(W / 2), Y(b0) + (r0 ? -4 : b0 * S / 2 + 5), 'Vol. 0', `class="zs-l zs-w" text-anchor="middle"`);
  cuerpo += `<line x1="${X(anchoTot) + 4}" y1="${Y(2.25)}" x2="${X(anchoTot) + 4}" y2="${Y0}" class="zs-cota"/>` + t(X(anchoTot) - 4, Y(2.25) + 14, '2,25 m', 'class="zs-c" text-anchor="end"');
  cuerpo += t(X(W), Y(0) + 18, r0 ? `${fmt(r0)} m` : 'borde', 'class="zs-c" text-anchor="middle"') + t(X(W + 0.6), Y(0) + 18, '+0,6 m', 'class="zs-c" text-anchor="middle"') + t(X(anchoTot), Y(0) + 18, '+2,4 m', 'class="zs-c" text-anchor="end"');
  cuerpo += `<line x1="${X0}" y1="${Y(T)}" x2="${X(anchoTot)}" y2="${Y(T)}" class="zs-cielo"/>${t(X(anchoTot) - 4, Y(T) - 4, `cielo ${fmt(T)} m`, 'class="zs-c" text-anchor="end"')}`;
  px = (r0 ? 0 : W) + Math.max(0, Number(d) || 0);
  if (!r0 && !(Number(d) > 0)) px = W / 2;
  return marco(X(anchoTot) + 20, Y0 + 30, `${cuerpo}<line x1="${X0}" y1="${Y0}" x2="${X(anchoTot)}" y2="${Y0}" class="zs-piso"/><line x1="${X0}" y1="${Y(T)}" x2="${X0}" y2="${Y0}" class="zs-muro"/>${Number.isFinite(Number(h)) && px <= anchoTot + 0.3 ? punto(X(px), Y(Math.min(Number(h), T))) : ''}`, 'Corte de los volúmenes del baño');
}

export function svgPiscina({ d, h, fuente = false, dentro = false } = {}) {
  const Wp = 1.6; const prof = 0.9; const z1 = 2; const z2 = fuente ? 0 : 1.5;
  const X0 = 20; const Y0 = 20 + 2.7 * S;
  const X = (m) => X0 + (m + Wp) * S; const Y = (m) => Y0 - m * S;
  const total = z1 + z2;
  let c = `<rect x="${X(0)}" y="${Y(2.5)}" width="${z1 * S}" height="${2.5 * S}" fill="#3d8de0" fill-opacity=".8"/>`;
  if (z2) c += `<rect x="${X(z1)}" y="${Y(2.5)}" width="${z2 * S}" height="${2.5 * S}" fill="#7fb8ee" fill-opacity=".8"/>`;
  c += `<rect x="${X(-Wp)}" y="${Y(0)}" width="${Wp * S}" height="${prof * S}" fill="#1f5fbf"/><rect x="${X(-Wp)}" y="${Y(2.5)}" width="${Wp * S}" height="${2.5 * S}" fill="#3d8de0" fill-opacity=".8"/>`;
  c += t(X(-Wp / 2), Y(-prof / 2) + 5, fuente ? 'Vol. 0' : 'Zona 0', 'class="zs-l zs-w" text-anchor="middle"') + t(X(z1 / 2), Y(1.25), fuente ? 'Vol. 1' : 'Zona 1', 'class="zs-l" text-anchor="middle"');
  if (z2) c += t(X(z1 + z2 / 2), Y(1.25), 'Zona 2', 'class="zs-l" text-anchor="middle"');
  c += `<line x1="${X(-Wp)}" y1="${Y0}" x2="${X(total) + 10}" y2="${Y0}" class="zs-piso"/>`;
  c += t(X(z1), Y0 + 18, '2 m', 'class="zs-c" text-anchor="middle"') + (z2 ? t(X(total), Y0 + 18, '+1,5 m', 'class="zs-c" text-anchor="end"') : '') + t(X(total) + 8, Y(2.5) + 4, '2,5 m', 'class="zs-c"');
  const px = dentro ? X(-Wp / 2) : X(Math.max(0, Number(d) || 0)); const py = dentro ? Y(-prof / 3) : Y(Math.min(Number(h), 2.7));
  return marco(X(total) + 60, Y0 + prof * S + 10, `${c}${(dentro || (Number(d) <= total + 0.5)) ? punto(px, py) : ''}`, fuente ? 'Corte de los volúmenes de la fuente' : 'Corte de las zonas de la piscina');
}

export function svgTablero(esp, cond) {
  const X0 = 30; const Y0 = 20; const Wt = 2.4;
  const X = (m) => X0 + m * S; const Y = (m) => Y0 + m * S;
  let c = `<rect x="${X(0)}" y="${Y(0)}" width="${Wt * S}" height="${0.4 * S}" fill="#888" stroke="#333"/>${t(X(Wt / 2), Y(0.25), 'Tablero', 'class="zs-l zs-w" text-anchor="middle"')}`;
  c += `<rect x="${X(0)}" y="${Y(0.4)}" width="${Wt * S}" height="${esp * S}" fill="#f6c445" fill-opacity=".7"/>${t(X(Wt / 2), Y(0.4 + esp / 2) + 5, `Espacio libre ${fmt(esp)} m`, 'class="zs-l" text-anchor="middle"')}`;
  const op = cond === '1' ? 'Lado opuesto no conductor' : cond === '2' ? 'Muro o metal puesto a tierra' : 'Otro tablero con partes descubiertas';
  c += `<rect x="${X(0)}" y="${Y(0.4 + esp)}" width="${Wt * S}" height="${(cond === '3' ? 0.4 : 0.15) * S}" fill="${cond === '3' ? '#888' : cond === '2' ? '#b08968' : '#ddd'}" stroke="#333"/>${t(X(Wt / 2), Y(0.4 + esp) + (cond === '3' ? 25 : 30), op, `class="zs-c" text-anchor="middle"`)}`;
  c += `<line x1="${X(Wt) + 12}" y1="${Y(0.4)}" x2="${X(Wt) + 12}" y2="${Y(0.4 + esp)}" class="zs-cota"/>`;
  return marco(X(Wt) + 30, Y(0.4 + esp) + 70, c, 'Planta del espacio de trabajo frente al tablero');
}

export function svgIsla(r) {
  const X0 = 240; const Y0 = 230;
  let c = `<path d="M${X0 - 200} ${Y0} A200 200 0 0 1 ${X0 + 200} ${Y0} Z" fill="#f4d03f" fill-opacity=".8"/><path d="M${X0 - 100} ${Y0} A100 100 0 0 1 ${X0 + 100} ${Y0} Z" fill="#e67e22" fill-opacity=".9"/>`;
  c += `<rect x="${X0 - 40}" y="${Y0}" width="80" height="40" fill="#c0392b"/>${t(X0, Y0 + 26, 'Zona 0', 'class="zs-l zs-w" text-anchor="middle"')}`;
  c += t(X0, Y0 - 45, 'Zona 1 (1 m)', 'class="zs-l" text-anchor="middle"') + t(X0, Y0 - 140, 'Zona 2 (2 m)', 'class="zs-l" text-anchor="middle"');
  c += `<line x1="20" y1="${Y0}" x2="${X0 + 220}" y2="${Y0}" class="zs-piso"/>${t(X0 + 50, Y0 + 18, 'tapa de registro, boca de carga', 'class="zs-c"') + t(X0 + 50, Y0 + 34, 'o extremo del venteo', 'class="zs-c"')}`;
  const rr = Number(r);
  if (Number.isFinite(rr) && rr <= 2.3) { const a = Math.PI / 4; c += punto(X0 + Math.cos(a) * rr * S, Y0 - Math.sin(a) * rr * S); }
  return marco(X0 + 230, Y0 + 50, c, 'Zonas alrededor de una tapa de registro');
}

export function svgAlcance(h, l) {
  const Xb = 180; const Y0 = 300; // borde de la superficie
  const R = 1.25 * S;
  let c = `<path d="M30 ${Y0 - 2.5 * S} H${Xb + R} V${Y0} A${R} ${R} 0 0 1 ${Xb} ${Y0 + R} V${Y0 + 10} H30 Z" fill="#e07a5f" fill-opacity=".35" stroke="#e07a5f" stroke-dasharray="6 4"/>`;
  c += `<rect x="30" y="${Y0}" width="${Xb - 30}" height="10" fill="#555"/>${t(40, Y0 - 8, 'S: donde se para la persona', 'class="zs-c"')}`;
  c += t(Xb + R + 6, Y0 - 2.5 * S + 12, '2,5 m', 'class="zs-c"') + t(Xb + R / 2, Y0 - 6, '1,25 m', 'class="zs-c" text-anchor="middle"');
  const hh = Number(h); const ll = Math.max(0, Number(l) || 0);
  if (Number.isFinite(hh) && hh <= 2.9 && hh >= -1.4 && ll <= 2.2) c += punto(Xb + ll * S, Y0 - hh * S);
  return marco(Xb + R + 90, Y0 + R + 20, c, 'Volumen de accesibilidad');
}
