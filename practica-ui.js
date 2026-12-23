// Modo práctica: el índice, con la escena que crece, y la pantalla de cada nivel. Las rutas y niveles están en practica.js,
// la lógica en practica-motor.js y los dibujos en practica-dibujos.js y practica-escenas.js. Aquí está cómo se toca cada
// tipo de etapa: montar, ubicar, cablear, ajustar, ordenar, medir y maniobrar.
import * as M from './practica-motor.js';
import * as D from './practica-dibujos.js';
import { RUTAS, rutaPorId, nivelPorId } from './practica.js';
import { ESCENAS, escena } from './practica-escenas.js';
import { marcar } from './diagramas.js';
import { svgIcono } from './iconos.js';

// El número no se separa de su unidad ni «RIC» o «RGR» de «N°» al cambiar de línea
const juntar = (t) => t.replace(/(\d) (?=(?:%|°C|[Mk]?Ω|mm²|m²|mm|cm|m|mA|A|V|kWh|kVA|kW|W|Hz|kPa|bar|L|h|min|s)(?![\wáéíóúñ²]))/g, '$1\u00a0').replace(/(RIC|RGR) N°/g, '$1\u00a0N°');
const esc = (t) => juntar(String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
const conEtiqueta = (t) => juntar(marcar(t));
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// ---------- Avance ----------
// Se lee del teléfono cada vez que se abre la pantalla. Si no se puede guardar, queda en memoria mientras la app esté abierta.
const almacen = (() => { try { return window.localStorage; } catch { return null; } })();
let avance = null; let enMemoria = false;
const leer = () => { if (!avance || !enMemoria) avance = M.leerAvance(almacen); };
const anotar = (nuevo) => { avance = nuevo; enMemoria = !M.guardarAvance(almacen, nuevo); };
// Niveles a medio hacer: se conservan si la persona sale a una calculadora y vuelve
const partidas = new Map();
const nuevaEtapa = (et) => ({ r: M.respuestaInicial(et), u: {}, pistas: 0, fallas: 0, viva: false, puntos: null, aviso: '', mandos: {} });
const nuevaPartida = (nivel) => ({ i: 0, tropiezos: 0, ...nuevaEtapa(nivel.etapas[0]) });

export function rutaPractica(app, sub, { setTitle }) {
  leer();
  const n = nivelPorId(sub);
  if (n) return vistaNivel(app, n, setTitle);
  if (rutaPorId(sub)) anotar({ ...avance, ruta: sub });
  return indice(app, setTitle);
}

// ---------- Piezas de pantalla ----------
const estrellas = (e) => `<span class="pr-est" role="img" aria-label="${e} de 3 estrellas"><i>${'★'.repeat(e)}</i>${'★'.repeat(3 - e)}</span>`;
const lienzo = ({ h, cuerpo, alt }, sobre = '') => `<svg viewBox="0 0 400 ${Math.round(h)}" role="group" aria-label="${esc(alt)}" font-family="system-ui,-apple-system,Roboto,Arial,sans-serif">${cuerpo}${sobre}</svg>`;
const boton = (t, v, html, { cl = 'pr-op', on = false } = {}) => `<button type="button" class="${cl}${on ? ' on' : ''}" data-t="${t}" data-v="${esc(v)}" data-k="${t}-${esc(v)}" aria-pressed="${on}">${html}</button>`;
const accion = (t, html, { off = false, k = t } = {}) => `<button type="button" class="pr-mini" data-t="${t}" data-k="${k}"${off ? ' disabled' : ''}>${html}</button>`;
const grupo = (nombre, html, cl) => `<div class="${cl}" role="group" aria-label="${esc(nombre)}">${html}</div>`;
// Lugar del dibujo que se toca, también con el teclado
const zona = (t, v, nombre, forma, cl = '') => `<g class="pr-z ${cl}" data-t="${t}" data-v="${v}" data-k="z-${t}-${v}" role="button" tabindex="0" aria-label="${esc(nombre)}">${forma}</g>`;
const cajaZ = ([x, y, w, h]) => `<rect class="pr-f" x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/>`;
const circZ = (x, y, r = 19) => `<circle class="pr-f" cx="${x}" cy="${y}" r="${r}"/>`;

// ============================== Tipos de etapa ==============================
// sobre: lo que se toca en el dibujo. bandeja: los controles de abajo. toques: qué hace cada toque; devuelve true si
// cambió la respuesta. p.r es la respuesta y p.u lo que está seleccionado en la pantalla.
const hueco = (et, p) => et.huecos.find((h) => h.id === p.u.sel) || et.huecos.find((h) => !p.r[h.id]) || et.huecos[0];
const pieza = (et, p) => et.piezas.find((x) => x.id === p.u.sel) || et.piezas.find((x) => !p.r[x.id]) || et.piezas[0];
const nombreB = (bs, id) => bs[id].de || bs[id].n;
const cableTxt = (et, c) => `${D.HILOS[c.k].n}: ${nombreB(et.bornes, c.a)} con ${nombreB(et.bornes, c.b)}`;
const uSeg = (c, v) => `${M.num(v, 1)}${c.u ? ` ${v === 1 && c.u1 ? c.u1 : c.u}` : ''}`;
const redondear = (x) => Math.round(x * 10) / 10;
// Palabras de un mando en una etapa de maniobras. Si el nivel no dice otra cosa, es una válvula.
const VALVULA = { si: 'Abierta', no: 'Cerrada', poner: 'abrir', sacar: 'cerrar', el: 'la' };
const voz = (m) => ({ ...VALVULA, ...m.voz });

const TIPOS = {
  montar: {
    sobre: (et, p) => et.huecos.map((h) => {
      const o = M.elegida(h, p.r); const [x, y, w, a] = h.caja;
      return zona('hueco', h.id, `${h.n}: ${o ? o.n : 'sin elegir'}`, cajaZ(h.caja) + (o ? '' : D.marca(x + w / 2, y + a / 2, '+', { f: '#0a58c2' })), `${o ? 'puesta' : ''}${h === hueco(et, p) ? ' sel' : ''}`);
    }).join(''),
    bandeja(et, p) {
      const h = hueco(et, p);
      return `${grupo('Piezas por elegir', et.huecos.map((x) => boton('hueco', x.id, `${esc(x.n)}<small>${esc(M.elegida(x, p.r)?.n || 'Sin elegir')}</small>`, { cl: 'pr-ficha', on: x === h })).join(''), 'pr-fichas')}
        ${grupo(h.n, h.ops.map((o) => boton('op', o.id, `<b>${esc(o.n)}</b><small>${esc(o.d)}</small>`, { on: p.r[h.id] === o.id })).join(''), 'pr-ops')}`;
    },
    toques: {
      hueco(p, et, v) { p.u.sel = v; },
      op(p, et, v) {
        const h = hueco(et, p); p.r = { ...p.r, [h.id]: v };
        p.u.sel = (et.huecos.find((x) => !p.r[x.id]) || h).id; // pasa sola al hueco que falta
        return true;
      },
    },
  },

  ubicar: {
    sobre: (et, p) => et.lugares.map((l) => {
      const ahi = et.piezas.filter((x) => p.r[x.id] === l.id).map((x) => x.n);
      return zona('lugar', l.id, `${l.n}${ahi.length ? `, con ${ahi.join(' y ')}` : ''}`, l.caja ? cajaZ(l.caja) : circZ(l.x, l.y, l.r), `lugar${ahi.length ? ' puesta' : ''}`);
    }).join(''),
    bandeja(et, p) {
      const x = pieza(et, p); const donde = (q) => et.lugares.find((l) => l.id === p.r[q.id])?.n;
      return `${et.piezas.length > 1 ? grupo('Piezas por ubicar', et.piezas.map((q) => boton('pieza', q.id, `${esc(q.n)}<small>${esc(donde(q) || 'Sin ubicar')}</small>`, { cl: 'pr-ficha', on: q === x })).join(''), 'pr-fichas') : ''}
        <p class="pr-guia"><b>${esc(x.n)}</b>: toca su lugar en el dibujo o en la lista.</p>
        ${grupo(`Lugares para ${x.n}`, et.lugares.map((l) => boton('lugar', l.id, `<b>${esc(l.n)}</b>`, { on: p.r[x.id] === l.id })).join(''), 'pr-ops')}`;
    },
    toques: {
      pieza(p, et, v) { p.u.sel = v; },
      lugar(p, et, v) {
        const x = pieza(et, p); const ahi = et.piezas.filter((q) => q !== x && p.r[q.id] === v); const r = { ...p.r, [x.id]: v };
        if (et.cabe && ahi.length >= et.cabe) for (const q of ahi.slice(0, ahi.length - et.cabe + 1)) delete r[q.id]; // sale la que estaba
        p.r = r; p.u.sel = (et.piezas.find((q) => !r[q.id]) || x).id;
        return true;
      },
    },
  },

  cablear: {
    sobre(et, p) {
      const usados = new Set(p.r.flatMap((c) => [c.a, c.b]));
      return D.cables(et.bornes, p.r, { sel: p.u.cable ?? -1, vivos: p.viva ? et.vivos?.(p.r, p.mandos) : [], senales: p.viva ? et.senales?.(p.r, p.mandos) : [] }) + D.bornesG(et.bornes, { sel: p.u.a, usados })
        + Object.entries(et.bornes).map(([id, b]) => zona('borne', id, nombreB(et.bornes, id), circZ(b.x, b.y, 20), 'borne')).join('');
    },
    bandeja(et, p) {
      const k = p.u.k || et.hilos[0]; const c = p.r[p.u.cable];
      const guia = c ? `Cable seleccionado. ${esc(cableTxt(et, c))}.` : p.u.a ? `Desde: <b>${esc(nombreB(et.bornes, p.u.a))}</b>. Ahora toca el otro borne.` : p.r.length ? 'Toca un borne para otro cable, o un cable para quitarlo o cambiarle el color.' : 'Toca un borne y después otro, o arrastra de uno a otro.';
      return `${et.hilos.length > 1 ? grupo('Conductor', et.hilos.map((h) => boton('hilo', h, `<i style="--c:${D.HILOS[h].c};--f:${D.HILOS[h].franja || D.HILOS[h].c}"></i>${esc(D.HILOS[h].n)}`, { cl: 'pr-hilo', on: h === (c ? c.k : k) })).join(''), 'pr-hilos') : ''}
        <p class="pr-guia" role="status">${guia}</p>
        <div class="pr-fila">${c ? accion('quitar', 'Quitar este cable') : accion('deshacer', 'Quitar el último', { off: !p.r.length })}${accion('vaciar', 'Quitar todos', { off: !p.r.length })}</div>
        ${p.r.length ? `<details class="pr-det"${p.u.lista ? ' open' : ''}><summary data-t="lista" data-k="lista">Cables puestos: ${p.r.length}</summary><ul>${p.r.map((x, i) => `<li>${esc(cableTxt(et, x))} <button type="button" class="linkbtn" data-t="sacar" data-v="${i}" data-k="sacar-${i}">Quitar</button></li>`).join('')}</ul></details>` : ''}`;
    },
    toques: {
      borne(p, et, v) {
        p.u.cable = undefined;
        if (!p.u.a) { p.u.a = v; return false; }
        if (p.u.a === v) { p.u.a = ''; return false; }
        return unir(p, et, p.u.a, v);
      },
      cable(p, et, v) { p.u.a = ''; p.u.cable = p.u.cable === Number(v) ? undefined : Number(v); },
      hilo(p, et, v) {
        p.u.k = v;
        if (p.u.cable === undefined) return false;
        p.r = p.r.map((c, i) => (i === p.u.cable ? { ...c, k: v } : c));
        return true;
      },
      quitar(p) { p.r = p.r.filter((_, i) => i !== p.u.cable); p.u.cable = undefined; return true; },
      sacar(p, et, v) { p.r = p.r.filter((_, i) => i !== Number(v)); p.u.cable = undefined; p.u.lista = true; return true; },
      deshacer(p) { p.r = p.r.slice(0, -1); p.u.a = ''; return true; },
      vaciar(p) { p.r = []; p.u = { k: p.u.k }; return true; },
      lista(p) { p.u.lista = !p.u.lista; },
    },
  },

  ajustar: {
    sobre: () => '',
    bandeja: (et, p) => et.controles.map((c) => (c.t === 'lista'
      ? `<div class="pr-ctl"><span>${esc(c.n)}</span>${grupo(c.n, c.ops.map(([v, t]) => boton(`c-${c.id}`, v, esc(t), { cl: '', on: String(p.r[c.id]) === v })).join(''), 'seg')}</div>`
      : `<div class="pr-ctl"><label for="pr-${c.id}">${esc(c.n)} <output id="pr-${c.id}-o">${uSeg(c, p.r[c.id])}</output></label>
        <div class="pr-rango"><button type="button" class="pr-mini" data-t="paso" data-v="${c.id}:-1" data-k="menos-${c.id}" aria-label="Bajar ${esc(c.n)}">−</button><input type="range" id="pr-${c.id}" data-c="${c.id}" data-k="r-${c.id}" min="${c.min}" max="${c.max}" step="${c.paso}" value="${p.r[c.id]}" aria-valuetext="${uSeg(c, p.r[c.id])}"><button type="button" class="pr-mini" data-t="paso" data-v="${c.id}:1" data-k="mas-${c.id}" aria-label="Subir ${esc(c.n)}">+</button></div></div>`)).join(''),
    toques: {
      lista(p, et, v, id) { p.r = { ...p.r, [id]: v }; return true; },
      paso(p, et, v) {
        const [id, s] = v.split(':'); const c = et.controles.find((x) => x.id === id);
        p.r = { ...p.r, [id]: Math.min(c.max, Math.max(c.min, redondear(p.r[id] + Number(s) * c.paso))) };
        return true;
      },
    },
  },

  ordenar: {
    sobre: () => '',
    bandeja(et, p) {
      const de = (id) => esc(et.tarjetas.find((t) => t.id === id).n); const libres = et.tarjetas.filter((t) => !p.r.includes(t.id));
      return `${p.r.length ? `<ol class="pr-seq">${p.r.map((id, i) => `<li><span>${de(id)}</span><button type="button" class="pr-mini" data-t="subir" data-v="${id}" data-k="subir-${id}" aria-label="Subir: ${de(id)}"${i ? '' : ' disabled'}>↑</button><button type="button" class="pr-mini" data-t="bajar" data-v="${id}" data-k="bajar-${id}" aria-label="Bajar: ${de(id)}"${i < p.r.length - 1 ? '' : ' disabled'}>↓</button><button type="button" class="pr-mini" data-t="devolver" data-v="${id}" data-k="devolver-${id}" aria-label="Sacar: ${de(id)}">✕</button></li>`).join('')}</ol>` : ''}
        ${libres.length ? `<p class="pr-guia">${p.r.length ? `¿Qué va en el paso ${p.r.length + 1}?` : '¿Qué va primero? Toca las tarjetas en orden.'}</p>${grupo('Tarjetas por ordenar', libres.map((t) => boton('tarjeta', t.id, `<b>${esc(t.n)}</b>`)).join(''), 'pr-ops una')}` : ''}`;
    },
    toques: {
      tarjeta(p, et, v) { p.r = [...p.r, v]; return true; },
      devolver(p, et, v) { p.r = p.r.filter((x) => x !== v); return true; },
      subir: (p, et, v) => mover(p, v, -1),
      bajar: (p, et, v) => mover(p, v, 1),
    },
  },

  // Con uno: true los instrumentos ya están puestos: se lee tocando cada uno, en vez de poner las dos puntas
  medir: {
    sobre(et, p) {
      const leidos = new Set(et.uno ? (p.r.pares || []).map((x) => x.a) : []);
      return (et.uno ? '' : D.bornesG(et.puntos) + D.puntas(et.puntos[p.u.a], et.puntos[p.u.b]))
        + Object.entries(et.puntos).map(([id, q]) => zona('punto', id, `${nombreB(et.puntos, id)}${leidos.has(id) ? `: ${et.leer(id, '', p.r.modo ?? et.modo)}` : ''}`, circZ(q.x, q.y, 20), et.uno && !leidos.has(id) ? 'lugar' : 'borne')).join('');
    },
    bandeja(et, p) {
      const { a, b } = p.u; const corto = (id) => et.puntos[id].c || et.puntos[id].n; const modo = p.r.modo ?? et.modo;
      const guia = et.uno ? (a ? `${esc(corto(a))}: <b>${esc(et.leer(a, '', modo))}</b>` : 'Toca un instrumento del dibujo para leerlo.')
        : a && b ? `Entre ${esc(corto(a))} y ${esc(corto(b))}: <b>${esc(et.leer(a, b, modo))}</b>` : a ? `Una punta está en ${esc(corto(a))}. Toca el otro punto.` : 'Toca dos puntos del dibujo para medir entre ellos.';
      const lista = (p.r.pares || []).filter((x) => !et.uno || x.a !== a); // la lectura de recién ya está en la guía
      return `${et.modos ? `<div class="pr-ctl"><span>${esc(et.modoN)}</span>${grupo(et.modoN, et.modos.map(([v, t]) => boton('modo', v, esc(t), { cl: '', on: v === modo })).join(''), 'seg')}</div>` : ''}
        <p class="pr-guia" role="status">${guia}</p>
        ${lista.length ? `<ul class="pr-lect">${lista.map((x) => `<li>${esc(corto(x.a))}${x.b ? ` con ${esc(corto(x.b))}` : ''}${et.modos ? `, a ${esc(et.modos.find(([v]) => v === x.modo)[1])}` : ''}: <b>${esc(et.leer(x.a, x.b, x.modo))}</b></li>`).join('')}</ul>` : ''}
        ${p.r.pares?.length ? `<p class="pr-guia">¿Qué encontraste?</p>${grupo('Diagnóstico', et.ops.map((o) => boton('dx', o.id, `<b>${esc(o.n)}</b>`, { on: p.r.dx === o.id })).join(''), 'pr-ops')}` : ''}`;
    },
    toques: {
      punto(p, et, v) {
        const { a, b } = p.u;
        if (et.uno) { p.u = { a: v, b: '' }; return medido(p, et); }
        if (!a || b) p.u = { a: v, b: '' }; else if (a === v) p.u = { a: '', b: '' }; else { p.u = { a, b: v }; return medido(p, et); }
        return false;
      },
      modo(p, et, v) { p.r = { ...p.r, modo: v }; if (p.u.a && (p.u.b || et.uno)) medido(p, et); return true; },
      dx(p, et, v) { p.r = { ...p.r, dx: v }; return true; },
    },
  },

  maniobrar: {
    sobre: (et, p) => et.mandos.map((m) => zona('mover', m.id, `${m.n}, ${M.minus(voz(m)[et.estado(p.r)[m.id] ? 'si' : 'no'])}`, circZ(m.x, m.y, 21), 'borne')).join(''),
    bandeja(et, p) {
      const hoy = et.estado(p.r); const hizo = (id, antes) => { const m = et.mandos.find((x) => x.id === id); const w = voz(m); return `${M.mayus(antes[id] ? w.sacar : w.poner)} ${w.el} ${M.minus(m.n)}`; };
      return `${grupo(et.mandosN || 'Válvulas', et.mandos.map((m) => { const w = voz(m); return boton('mover', m.id, `<b>${esc(m.n)}</b><small>${esc(hoy[m.id] ? `${w.si}. Toca para ${w.sacar}` : `${w.no}. Toca para ${w.poner}`)}</small>`); }).join(''), 'pr-ops')}
        ${p.r.length ? `<ol class="pr-lect">${p.r.map((id, i) => `<li>${esc(hizo(id, et.estado(p.r.slice(0, i))))}</li>`).join('')}</ol>` : ''}
        <div class="pr-fila">${accion('deshacer', 'Deshacer el último', { off: !p.r.length })}${accion('vaciar', 'Empezar de nuevo', { off: !p.r.length })}</div>`;
    },
    toques: {
      mover(p, et, v) {
        p.aviso = et.impide?.(p.r, v) || ''; // lo que físicamente no se puede hacer, como mover algo con candado
        if (p.aviso) return false;
        p.r = [...p.r, v]; return true;
      },
      deshacer(p) { p.r = p.r.slice(0, -1); return true; },
      vaciar(p) { p.r = []; return true; },
    },
  },
};
function unir(p, et, a, b) {
  p.u.a = ''; const k = p.u.k || et.hilos[0];
  if (M.hayCable(p.r, a, b)) { p.aviso = 'Ya hay un cable entre esos dos bornes.'; return false; }
  p.r = [...p.r, { a, b, k }];
  return true;
}
function mover(p, id, paso) {
  const r = [...p.r]; const i = r.indexOf(id);
  [r[i], r[i + paso]] = [r[i + paso], r[i]]; p.r = r;
  return true;
}
// Deja la medición en la lista. No cambia el diagnóstico, así que la respuesta sigue siendo la misma.
function medido(p, et) {
  const { a, b } = p.u; const modo = p.r.modo ?? et.modo; const pares = p.r.pares || [];
  if (!pares.some((x) => x.modo === modo && M.mismoCable(x, a, b))) p.r = { ...p.r, pares: [...pares, { a, b, modo }] };
  return false;
}

// ============================== Índice ==============================
function indice(app, setTitle) {
  setTitle('Modo práctica');
  const ruta = rutaPorId(avance.ruta) || RUTAS[0]; const { niveles } = ruta; const total = niveles.length;
  const hechos = niveles.filter((n) => avance.niveles[n.id]).map((n) => n.id); const est = M.estrellasDe(avance, niveles); const sig = niveles.findIndex((n) => !avance.niveles[n.id]);
  const estados = niveles.map((_, i) => M.estadoNivel(avance, niveles, i));
  const marcas = niveles.map((n, i) => {
    const [x, y] = ESCENAS[ruta.escena].marcas[n.id]; const e = estados[i];
    if (e === 'hecho') return `<a class="pr-m" href="#/practica/${n.id}" aria-label="Nivel ${i + 1}, ${esc(n.titulo)}, terminado"><circle cx="${x}" cy="${y}" r="17" fill="#fff" fill-opacity="0"/>${D.circ(x, y, 9, { f: D.BIEN, b: '#fff', g: 1.6 })}${D.trazo(`M${x - 4} ${y} l3 3.4 l5.4 -6.6`, { c: '#fff', g: 2.2 })}</a>`;
    if (e === 'cerrado') return `<g class="pr-m cerrado" aria-hidden="true">${D.marca(x, y, i + 1, { f: '#475569', r: 10 })}</g>`;
    return `<a class="pr-m" href="#/practica/${n.id}" aria-label="Nivel ${i + 1}, ${esc(n.titulo)}">${i === sig ? `<circle class="pr-pulso" cx="${x}" cy="${y}" r="14" fill="none" stroke="#ffb020" stroke-width="3"/>` : ''}<circle cx="${x}" cy="${y}" r="19" fill="#fff" fill-opacity="0"/>${D.marca(x, y, i + 1, { f: i === sig ? '#d9480f' : '#0a58c2', r: 13 })}</a>`;
  }).join('');
  const fila = (n, i) => {
    const e = estados[i]; const cont = `<span class="pr-num">${e === 'hecho' ? '✓' : i + 1}</span><span class="pr-tx"><b>${esc(n.titulo)}</b><small>${esc(n.sub)}</small></span>${e === 'hecho' ? estrellas(avance.niveles[n.id].e) : e === 'cerrado' ? '<small class="pr-cand">Cerrado</small>' : ''}`;
    return e === 'cerrado' ? `<li><span class="pr-nivel cerrado">${cont}</span></li>` : `<li><a class="pr-nivel ${e}" href="#/practica/${n.id}">${cont}</a></li>`;
  };
  app.innerHTML = `<p class="intro">Monta, cablea, ajusta y mide en un dibujo, sin riesgo. Si te equivocas, ves lo que pasa y la regla que lo evita.</p>
    ${grupo('Ruta', RUTAS.map((r) => boton('ruta', r.id, `<span class="ic-in">${svgIcono(r.icono)}</span> ${esc(r.nombre)}`, { cl: '', on: r === ruta })).join(''), 'seg pr-rutas')}
    <section class="result pr-inicio">
      <div class="pr-fig escena">${lienzo(escena(ruta.escena, hechos, total), marcas)}</div>
      <p>${esc(ruta.resumen)}</p>
      <div class="pr-barra" role="progressbar" aria-label="Avance de la ruta" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${hechos.length}"><i style="width:${(hechos.length / total) * 100}%"></i></div>
      <p class="pr-cuenta"><b>${hechos.length} de ${total} niveles</b><span>${est} de ${total * 3} estrellas</span></p>
      ${sig >= 0 ? `<div class="actions"><a class="btn" href="#/practica/${niveles[sig].id}">${hechos.length || sig ? 'Seguir con el' : 'Empezar el'} nivel ${sig + 1}: ${esc(niveles[sig].titulo)}</a></div>` : `<p class="pr-guia"><b>Terminaste la ruta.</b> Repite un nivel para mejorar sus estrellas.</p>`}
    </section>
    <h3 class="grupo">Los ${total} niveles</h3>
    <section class="result"><ol class="pr-niveles">${niveles.map(fila).join('')}</ol>
      <label class="chk"><input type="checkbox" id="pr-todos"${avance.todos ? ' checked' : ''}> <span>Abrir todos los niveles, sin seguir el orden</span></label></section>
    <p class="note">${esc(ruta.alcance)}</p>
    <p class="note">Cada nivel da 3 estrellas si sale a la primera, 2 con uno o dos tropiezos y 1 con más. Cada pista también cuenta como tropiezo.</p>
    ${enMemoria ? '<p class="note">⚠️ Este teléfono no deja guardar datos: tu avance se pierde al cerrar la app.</p>' : ''}
    ${hechos.length ? '<div class="actions"><button type="button" class="ghost" id="pr-borrar">Borrar mi avance en esta ruta</button></div>' : ''}
    <p class="disclaimer">Práctica de apoyo, con casos simplificados. No reemplaza un curso, el proyecto ni la supervisión de un instalador autorizado. Ante la duda manda el texto vigente del RIC y el manual del equipo.</p>`;
  const repintar = () => { const y = window.scrollY; indice(app, setTitle); window.scrollTo(0, y); };
  app.querySelector('.pr-rutas').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-v]'); if (!b) return;
    anotar({ ...avance, ruta: b.dataset.v }); repintar(); app.querySelector(`[data-k="${b.dataset.k}"]`)?.focus({ preventScroll: true });
  });
  app.querySelector('#pr-todos').addEventListener('change', (ev) => { anotar({ ...avance, todos: ev.target.checked }); repintar(); app.querySelector('#pr-todos').focus({ preventScroll: true }); });
  app.querySelector('#pr-borrar')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = 'Toca otra vez para borrar tus estrellas y volver al nivel 1'; return; }
    for (const n of niveles) partidas.delete(n.id);
    anotar({ ...avance, niveles: Object.fromEntries(Object.entries(avance.niveles).filter(([id]) => !niveles.some((n) => n.id === id))) }); repintar();
  });
}

// ============================== Un nivel ==============================
const suave = () => (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
function vistaNivel(app, { ruta, nivel, i, siguiente }, setTitle) {
  setTitle(`Nivel ${i + 1} de ${ruta.nombre}`);
  if (M.estadoNivel(avance, ruta.niveles, i) === 'cerrado') return vistaCerrado(app, { ruta, nivel, i }, setTitle);
  if (!partidas.has(nivel.id)) partidas.set(nivel.id, nuevaPartida(nivel));
  const p = partidas.get(nivel.id); const etapa = () => nivel.etapas[p.i]; let sinClic = false; let tirando = false;
  const $ = (s) => app.querySelector(s);

  function pintar() {
    const datos = `<table class="kv">${nivel.datos.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>`;
    app.innerHTML = `<section class="result pr-ot"><p class="pr-sobre">Orden de trabajo ${i + 1} · ${esc(nivel.sub)}</p><h3>${esc(nivel.titulo)}</h3>
        ${p.i ? `<details class="pr-det"><summary>Ver el encargo y los datos</summary><p>${esc(nivel.orden)}</p>${datos}</details>` : `<p>${esc(nivel.orden)}</p>${datos}`}</section>
      ${nivel.etapas.length > 1 ? `<ol class="pr-pasos" aria-label="Etapas del nivel">${nivel.etapas.map((e, k) => `<li class="${k < p.i ? 'hecha' : k === p.i ? 'actual' : ''}"${k === p.i ? ' aria-current="step"' : ''}><span>${k < p.i ? '✓' : k + 1}</span>${esc(e.titulo)}</li>`).join('')}</ol>` : ''}
      <section class="result pr-etapa" id="pr-etapa"></section>
      <p class="disclaimer">Práctica de apoyo, con casos simplificados. En una instalación real manda el texto vigente del RIC y el manual del equipo.</p>`;
    const s = $('#pr-etapa');
    s.addEventListener('click', (ev) => { if (!sinClic) tocar(ev.target); });
    s.addEventListener('keydown', (ev) => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest('.pr-z')) { ev.preventDefault(); tocar(ev.target); } });
    s.addEventListener('pointerdown', arrastrar);
    // Con el dedo, mover el cable no tiene que mover la página
    s.addEventListener('touchmove', (ev) => { if (tirando) ev.preventDefault(); }, { passive: false });
    s.addEventListener('input', deslizar);
    pintarEtapa();
  }

  const figura = () => {
    const et = etapa(); const paso = p.puntos && M.aprueba(p.puntos);
    if (!et.dibujo) return '';
    const d = et.dibujo(p.r, { viva: p.viva, hecho: !!paso, mandos: p.mandos, pistas: p.pistas, a: p.u.a, b: p.u.b, modo: p.r.modo ?? et.modo });
    // Con la etapa aprobada quedan los cables y los instrumentos, pero ya no se tocan
    return lienzo(d, paso ? (et.tipo === 'cablear' || (et.tipo === 'medir' && !et.uno) ? TIPOS[et.tipo].sobre(et, p) : '') : TIPOS[et.tipo].sobre(et, p));
  };
  function pintarEtapa({ foco = '' } = {}) {
    const et = etapa(); const s = $('#pr-etapa'); const k = foco || document.activeElement?.closest?.('[data-k]')?.dataset.k; const paso = p.puntos && M.aprueba(p.puntos);
    const quedan = et.pistas.length - p.pistas;
    const pistas = p.pistas ? `<div class="pr-pistas"><b>${p.pistas === 1 ? 'Pista' : 'Pistas'}</b><ul>${et.pistas.slice(0, p.pistas).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : '';
    const mandos = p.viva && et.tipo === 'cablear' && et.mandos ? `<div class="pr-ctl"><span>Prueba ahora</span>${grupo('Mandos', et.mandos.map((m) => boton('mando', m.id, esc(m.t || `Mover: ${m.n}`), { cl: 'pr-ficha', on: !!p.mandos[m.id] })).join(''), 'pr-fichas')}</div>` : '';
    s.classList.toggle('aprobada', !!paso);
    s.innerHTML = `<h3>${esc(et.titulo)}</h3><p class="pr-pide">${esc(et.pide)}</p>
      ${et.dibujo ? `<div class="pr-fig${p.puntos && !paso ? ' falla' : ''}" id="pr-fig">${figura()}</div>` : ''}${mandos}
      ${p.puntos ? resultado(et, paso) : `${TIPOS[et.tipo].bandeja(et, p)}${pistas}
        <p class="pr-msg" role="alert">${esc(p.aviso)}</p>
        <div class="actions">${quedan > 0 ? `<button type="button" class="ghost" data-t="pista" data-k="pista">Pista (${quedan})</button>` : ''}<button type="button" data-t="marcha" data-k="marcha">${esc(et.boton)}</button></div>
        ${p.fallas >= 2 ? '<p class="pr-ver"><button type="button" class="linkbtn" data-t="solucion" data-k="solucion">Muéstrame cómo va</button></p>' : ''}`}`;
    if (k) s.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus({ preventScroll: true });
    // Las filas de fichas se deslizan de lado: la elegida queda a la vista
    for (const f of s.querySelectorAll('.pr-fichas .on')) { const fila = f.parentElement; fila.scrollLeft = f.offsetLeft - fila.offsetLeft - (fila.clientWidth - f.offsetWidth) / 2; }
  }

  function resultado(et, paso) {
    const malos = p.puntos.filter((x) => !x.ok && !x.aviso); const ojo = p.puntos.filter((x) => !x.ok && x.aviso); const bien = p.puntos.filter((x) => x.ok && !x.omite);
    const uno = (x, signo, voz) => `<p class="pr-t"><span class="pr-ic" aria-hidden="true">${signo}</span><b>${x.ok ? esc(x.titulo) : `${voz}: ${esc(M.minus(x.titulo))}`}</b></p>${x.ok ? '' : `<p>${esc(x.pasa)}</p>`}`;
    // Los puntos que comparten regla van en la misma tarjeta, con la regla una sola vez
    const lista = (xs, cl, signo, voz) => {
      const porRegla = new Map(); for (const x of xs) porRegla.set(x.regla, [...(porRegla.get(x.regla) || []), x]);
      return xs.length ? `<ul>${[...porRegla].map(([regla, los]) => `<li class="${cl}">${los.map((x) => uno(x, signo, voz)).join('')}${regla ? `<p class="pr-r">${conEtiqueta(regla)}</p>` : ''}</li>`).join('')}</ul>` : '';
    };
    const ultima = p.i === nivel.etapas.length - 1;
    return `<div class="pr-res ${paso ? 'bien' : 'mal'}">
      <h4 id="pr-res" tabindex="-1">${paso ? 'Funciona' : `Mira lo que pasa: ${plural(malos.length, 'cosa', 'cosas')} por corregir`}</h4>
      ${paso ? `<p class="pr-logro">${esc(et.logro)}</p>` : ''}${lista(malos, 'mal', '✕', 'No se cumple')}${lista(ojo, 'ojo', '!', 'Se puede mejorar')}
      ${paso ? lista(bien, 'ok', '✓') : bien.length ? `<details class="pr-det"><summary>${plural(bien.length, 'punto está', 'puntos están')} bien</summary>${lista(bien, 'ok', '✓')}</details>` : ''}
      <div class="actions"><button type="button" data-t="${paso ? 'seguir' : 'corregir'}" data-k="ir">${paso ? (ultima ? 'Terminar el nivel' : `Seguir: ${esc(nivel.etapas[p.i + 1].titulo)}`) : 'Corregir'}</button></div></div>`;
  }

  // Después de un cambio, la puesta en marcha anterior ya no vale
  function cambio() { p.viva = false; p.puntos = null; p.mandos = {}; }
  const irA = (s) => $(s)?.scrollIntoView({ block: 'start', behavior: suave() });
  const comunes = {
    marcha() {
      const et = etapa(); p.aviso = M.falta(et, p.r);
      if (p.aviso) return pintarEtapa();
      p.puntos = et.revisar(p.r); p.viva = true; p.mandos = { ...et.mandos0 }; p.u = et.tipo === 'medir' ? p.u : { k: p.u.k };
      if (!M.aprueba(p.puntos)) { p.tropiezos++; p.fallas++; }
      pintarEtapa(); $('#pr-fig')?.classList.toggle('suena', !M.aprueba(p.puntos)); // el marco rojo late solo al probar
      $('#pr-res')?.focus({ preventScroll: true }); irA(et.dibujo ? '#pr-fig' : '#pr-res');
    },
    corregir() { cambio(); pintarEtapa({ foco: 'marcha' }); irA('#pr-etapa'); },
    pista() { p.pistas++; p.tropiezos++; pintarEtapa({ foco: p.pistas < etapa().pistas.length ? 'pista' : 'marcha' }); },
    solucion() {
      const et = etapa(); p.tropiezos += 3; p.r = Array.isArray(et.solucion) ? [...et.solucion] : { ...et.solucion, ...(p.r.pares ? { pares: p.r.pares } : {}) }; p.u = {}; p.aviso = `Así va. Toca «${et.boton}» para ver qué hace.`;
      pintarEtapa({ foco: 'marcha' }); irA('#pr-etapa');
    },
    mando(v) { const { mueve } = etapa(); p.mandos = mueve ? mueve(p.mandos, v, p.r) : { ...p.mandos, [v]: !p.mandos[v] }; pintarEtapa(); },
    seguir() {
      if (p.i === nivel.etapas.length - 1) return terminar();
      p.i++; Object.assign(p, nuevaEtapa(etapa())); pintar(); irA('.pr-pasos');
    },
  };
  function tocar(donde) {
    const el = donde.closest?.('[data-t],[data-cable]'); if (!el || !$('#pr-etapa').contains(el)) return;
    const t = el.dataset.t || 'cable'; const v = el.dataset.v ?? el.dataset.cable; const et = etapa();
    if (comunes[t]) return comunes[t](v);
    if (p.puntos && M.aprueba(p.puntos)) return;
    p.aviso = '';
    const lista = t.startsWith('c-'); const hacer = TIPOS[et.tipo].toques[lista ? 'lista' : t];
    if (!hacer) return;
    if (hacer(p, et, v, lista ? t.slice(2) : '') || p.puntos) cambio();
    pintarEtapa();
  }
  // Deslizador: mientras se mueve cambian solo el dibujo y el número
  function deslizar(ev) {
    const id = ev.target.dataset?.c; if (!id) return;
    const c = etapa().controles.find((x) => x.id === id); p.r = { ...p.r, [id]: redondear(Number(ev.target.value)) }; p.aviso = '';
    $(`#pr-${id}-o`).textContent = uSeg(c, p.r[id]); ev.target.setAttribute('aria-valuetext', uSeg(c, p.r[id]));
    $('#pr-fig').innerHTML = figura();
  }
  // Arrastrar de un borne a otro también pone el cable
  function arrastrar(ev) {
    const h = ev.target.closest?.('.pr-z[data-t="borne"]'); const et = etapa();
    if (!h || ev.button || !ev.isPrimary || (p.puntos && M.aprueba(p.puntos))) return;
    const svg = h.ownerSVGElement; const de = h.dataset.v; const a = et.bornes[de]; let hilo = null; tirando = true;
    const punto = (e) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const mueve = (e) => {
      if (!e.isPrimary) return;
      const q = punto(e);
      if (!hilo) {
        if (Math.hypot(q.x - a.x, q.y - a.y) < 14) return;
        hilo = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        for (const [k, v] of Object.entries({ x1: a.x, y1: a.y, stroke: D.HILOS[p.u.k || et.hilos[0]].c, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-opacity': 0.75, 'pointer-events': 'none' })) hilo.setAttribute(k, v);
        svg.append(hilo);
      }
      hilo.setAttribute('x2', q.x); hilo.setAttribute('y2', q.y);
    };
    const suelta = (e) => {
      if (!e.isPrimary) return;
      tirando = false; window.removeEventListener('pointermove', mueve); window.removeEventListener('pointerup', suelta); window.removeEventListener('pointercancel', suelta);
      if (!hilo) return;
      hilo.remove(); sinClic = true; setTimeout(() => { sinClic = false; }, 0);
      if (e.type === 'pointercancel') return;
      const q = punto(e); const [cerca] = Object.entries(et.bornes).filter(([id]) => id !== de).map(([id, b]) => [id, Math.hypot(b.x - q.x, b.y - q.y)]).sort((x, y) => x[1] - y[1]);
      p.aviso = ''; p.u.cable = undefined;
      if (cerca && cerca[1] <= 28) { if (unir(p, et, de, cerca[0]) || p.puntos) cambio(); } else p.aviso = 'Suelta el cable sobre un borne.';
      pintarEtapa();
    };
    window.addEventListener('pointermove', mueve); window.addEventListener('pointerup', suelta); window.addEventListener('pointercancel', suelta);
  }

  function terminar() {
    const e = M.estrellasPor(p.tropiezos); const antes = avance.niveles[nivel.id]?.e || 0;
    anotar(M.anotarNivel(avance, nivel.id, p.tropiezos)); partidas.delete(nivel.id);
    const hechos = ruta.niveles.filter((n) => avance.niveles[n.id]).map((n) => n.id); const total = ruta.niveles.length; const [x, y, radio] = ESCENAS[ruta.escena].focos[nivel.id];
    app.innerHTML = `<section class="result pr-fin">
        <p class="pr-sobre">Nivel ${i + 1} de ${total} terminado</p><h3 tabindex="-1" id="pr-fin">${esc(nivel.titulo)}</h3>
        <p class="pr-gran">${estrellas(e)}</p>
        <p class="pr-guia">${p.tropiezos ? `Con ${plural(p.tropiezos, 'tropiezo', 'tropiezos')}.${antes > e ? ` Tu mejor marca sigue siendo de ${plural(antes, 'estrella', 'estrellas')}.` : ''}` : 'A la primera y sin pistas.'}</p>
        <div class="pr-fig escena">${lienzo(escena(ruta.escena, hechos, total, antes ? '' : nivel.id), `<circle class="pr-pulso" cx="${x}" cy="${y}" r="${radio}" fill="none" stroke="#ffb020" stroke-width="3"/>`)}</div>
        <p class="pr-guia">${antes ? `Ya estaba en la escena: <b>${esc(nivel.pieza)}</b>.` : `Nuevo en la escena: <b>${esc(nivel.pieza)}</b>.`} ${hechos.length === total ? 'Con esto terminaste la ruta.' : `Van ${hechos.length} de ${total}.`}</p>
        <div class="actions varias">${siguiente ? `<a class="btn" href="#/practica/${siguiente.id}">Nivel ${i + 2}: ${esc(siguiente.titulo)}</a>` : ''}<a class="btn${siguiente ? ' ghost' : ''}" href="#/practica">Ver la ruta completa</a><button type="button" class="ghost" id="pr-otra">Repetir este nivel</button></div></section>
      <section class="result"><h4>Lo que practicaste</h4><ul>${nivel.aprendiste.map((t) => `<li>${conEtiqueta(t)}</li>`).join('')}</ul>
        <h4>Para seguir en la app</h4><p>${nivel.enlaces.map(([r, t]) => `<a class="linkbtn" href="#/${r}">${esc(t)} ›</a>`).join('<br>')}</p></section>
      <p class="disclaimer">Práctica de apoyo, con casos simplificados. En una instalación real manda el texto vigente del RIC y el manual del equipo.</p>`;
    $('#pr-otra').addEventListener('click', () => { vistaNivel(app, { ruta, nivel, i, siguiente }, setTitle); window.scrollTo(0, 0); });
    window.scrollTo(0, 0); $('#pr-fin').focus({ preventScroll: true });
  }
  pintar();
}

function vistaCerrado(app, { ruta, nivel, i }, setTitle) {
  const sig = ruta.niveles.findIndex((n) => !avance.niveles[n.id]);
  app.innerHTML = `<section class="result pr-cer"><p class="pr-sobre">Nivel ${i + 1}</p><h3>${esc(nivel.titulo)}</h3><p>Este nivel se abre cuando terminas el anterior. Si prefieres, puedes abrirlos todos.</p>
    <div class="actions varias"><a class="btn" href="#/practica/${ruta.niveles[sig].id}">Ir al nivel ${sig + 1}</a><button type="button" class="ghost" id="pr-abrir">Abrir todos los niveles</button></div></section>`;
  app.querySelector('#pr-abrir').addEventListener('click', () => { anotar({ ...avance, todos: true }); vistaNivel(app, nivelPorId(nivel.id), setTitle); });
}
