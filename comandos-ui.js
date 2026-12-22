// Pantallas de "Esquemas de comandos": biblioteca de esquemas, checklist de protecciones, guía de fallas y tablas.
import * as K from './comandos.js';
import { svgFuerza, svgMando, svgSimbolo, svgSimboloFuerza, SIMBOLOS_FUERZA, COLOR } from './comandos-svg.js';
import * as SIM from './simulador-mando.js';

const fmt = (x, d = 2) => (x == null || !Number.isFinite(x) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }));
const num = (s) => { const n = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ref = (t) => `<p class="ref">📘 ${t}</p>`;
const secL = (s) => (s == null ? 'Sobre la mayor de la tabla' : `${fmt(s)} mm²`);

const STORE = 'comandos-v1';
const st = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
const guardar = () => { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch { /* sin almacenamiento */ } };

const NIVELES = { 1: 'Básicos', 2: 'Intermedios', 3: 'Avanzados' };

export function rutaComandos(app, sub, { setTitle }) {
  if (!sub) return indice(app, setTitle);
  if (sub === 'checklist') return checklist(app, setTitle);
  if (sub === 'fallas') return fallas(app, setTitle);
  if (sub === 'tablas') return tablas(app, setTitle);
  const e = K.esquema(sub);
  if (e) return ficha(app, e, setTitle);
  location.hash = '#/comandos';
}

function indice(app, setTitle) {
  setTitle('Esquemas de comandos');
  const grupos = Object.entries(NIVELES).map(([n, t]) => {
    const items = K.ESQUEMAS.filter((e) => String(e.nivel) === n);
    return `<h2 class="grupo-h">${t}</h2><div class="tiles">${items.map((e) => `<a class="tile" href="#/comandos/${e.id}"><span class="ic">${e.icon}</span><b>${e.titulo}</b><small>${e.sub}</small></a>`).join('')}</div>`;
  }).join('');
  app.innerHTML = `<p class="intro">Circuitos de fuerza y mando de motores adaptados a Chile: red de 380/220 V 50 Hz, colores del RIC N°04 y protecciones del RIC N°07. Cada esquema explica su lógica paso a paso, cómo probarlo y cómo dimensionarlo.</p>
    <div class="atajos">
      <a href="#/comandos/checklist"><span class="ic">✅</span><b>Checklist de protecciones</b><small>Lo que exige el RIC a tu motor</small></a>
      <a href="#/comandos/fallas"><span class="ic">🩺</span><b>Guía de fallas</b><small>Síntoma, causa y cómo medir</small></a>
      <a href="#/comandos/tablas"><span class="ic">📋</span><b>Tablas y símbolos</b><small>Ajustes típicos y simbología</small></a>
    </div>
    ${grupos}
    <section class="result">
      <h4>Claves RIC para motores</h4>
      <ul><li><b>Red:</b> 380 V entre fases y 220 V fase-neutro, 50 Hz.</li>
        <li><b>Colores:</b> L1 azul, L2 negro, L3 rojo, neutro blanco y tierra de protección verde o verde/amarillo.</li>
        <li><b>Conductores:</b> en mm² con las tablas del RIC N°04, con capacidad de 1,25 × In para motores en régimen permanente y mínimo 2,5 mm² sobre 3 HP.</li>
        <li><b>Protecciones:</b> automático y guardamotor dedicados desde 3 A, diferencial en todo motor y asimetría desde 5 HP. La protección de cortocircuito debe soportar la partida según su curva.</li></ul>
      ${ref('RIC N°04, 5.32; RIC N°07, 5.4.11, 5.5 y 5.6.')}
    </section>
    <p class="disclaimer">Esquemas de referencia para aprender y armar tableros. Revisa siempre el manual de cada equipo y el pliego vigente.</p>`;
}

function leyendaColores() {
  const c = (css, n, borde) => `<span class="cmd-sw" style="background:${css};${borde ? 'border:1px solid #8a96a1' : ''}"></span>${n}`;
  return `<p class="cmd-leyenda">${c(COLOR.L1, 'L1')} ${c(COLOR.L2, 'L2')} ${c(COLOR.L3, 'L3')} ${c('#fff', 'N', true)} <span class="cmd-sw" style="background:repeating-linear-gradient(135deg,${COLOR.PE} 0 5px,#f2d100 5px 10px)"></span>PE</p>`;
}

function ficha(app, e, setTitle) {
  setTitle(e.titulo);
  const fuerza = svgFuerza(e.fuerza, { titulo: 'Circuito de fuerza' });
  const mando = svgMando(e.mando, { titulo: 'Circuito de mando' });
  const v = st[`dim-${e.id}`] ||= { unidad: 'HP', V: e.sistema === 'mono' ? '220' : '380', fs: 'si' };
  const fallasRel = e.fallas.map(K.falla).filter(Boolean);
  app.innerHTML = `<section class="result">
      <p class="note"><b>Para qué sirve:</b> ${e.aplicacion}</p>
      ${leyendaColores()}
      <h4>Fuerza</h4><div class="cmd-svg">${fuerza}</div>
      <h4>Mando</h4><div class="cmd-svg">${mando}</div>
      <p class="note">Desliza el dibujo hacia el lado si no cabe en la pantalla. NA = normalmente abierto, NC = normalmente cerrado. Los números junto a cada contacto son sus bornes.</p>
      <p><a class="btn" href="#sim" data-ir-sim>▶ Probarlo en el simulador</a></p>
    </section>
    ${htmlSimulador(e)}
    <section class="result"><h4>Cómo funciona</h4><ol>${e.logica.map((p) => `<li>${p}</li>`).join('')}</ol></section>
    <section class="result"><h4>Dimensionar para tu motor</h4>
      <div class="seg" id="dim-u">${['kW', 'HP', 'A'].map((u) => `<button type="button" data-u="${u}" class="${v.unidad === u ? 'on' : ''}">${u === 'A' ? 'Corriente de placa' : u}</button>`).join('')}</div>
      <label class="field"><span>${v.unidad === 'A' ? 'Corriente de placa In (A)' : `Potencia en el eje (${v.unidad})`}</span><input id="dim-p" inputmode="decimal" value="${esc(v.p ?? '')}"></label>
      ${v.unidad !== 'A' ? `<label class="field"><span>Tensión (V)</span><input id="dim-v" inputmode="decimal" value="${esc(v.V)}"><small>Sin corriente de placa se usan los valores típicos de catálogo (4 polos). Con la placa en la mano, usa su corriente.</small></label>` : ''}
      <label class="field"><span>Factor de servicio ≥ 1,15</span><div class="seg" id="dim-fs">${[['si', 'Sí'], ['no', 'No']].map(([k, l]) => `<button type="button" data-fs="${k}" class="${v.fs === k ? 'on' : ''}">${l}</button>`).join('')}</div></label>
      <div id="dim-res"></div>
      <p class="note">Para caída de tensión, curva de partida y tipo de cable usa la calculadora completa: <a href="#/motor">Motor: cable y protecciones</a>.</p>
    </section>
    <section class="result"><h4>Protecciones que exige el RIC</h4><table class="kv cmd-prot">${K.PROTECCIONES_RIC.map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join('')}</table>
      <p class="note">Para revisar un motor punto por punto: <a href="#/comandos/checklist">Checklist de protecciones</a>.</p></section>
    <section class="result"><h4>Materiales</h4><table class="kv cmd-prot">${e.materiales.map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join('')}</table></section>
    <section class="result"><h4>Prueba antes de entregar</h4><ol>${e.pruebas.map((p) => `<li>${p}</li>`).join('')}</ol>
      <h4>Errores comunes</h4><ul>${e.errores.map((p) => `<li>${p}</li>`).join('')}</ul></section>
    <section class="result"><h4>Si algo falla</h4><ul>${fallasRel.map((f) => `<li><a href="#/comandos/fallas?f=${f.id}" data-falla="${f.id}">${f.icon} ${f.titulo}</a></li>`).join('')}</ul></section>`;

  const res = app.querySelector('#dim-res');
  const calcular = () => {
    guardar();
    const P = num(v.p);
    if (!P) { res.innerHTML = '<p class="placeholder">Ingresa la potencia o la corriente.</p>'; return; }
    let In = null; let hp = null; let fuente = '';
    if (v.unidad === 'A') { In = P; fuente = 'corriente de placa'; } else {
      const kW = v.unidad === 'HP' ? P * 0.746 : P;
      hp = kW / 0.746;
      const tabla = e.sistema === 'mono' ? K.TIPICOS_220_MONO : K.TIPICOS_380;
      const fila = tabla.find(([k]) => k >= kW - 1e-6);
      const V0 = e.sistema === 'mono' ? 220 : 380;
      const Vn = num(v.V) || V0;
      In = fila ? fila[2] * (fila[0] ? kW / fila[0] : 1) * (V0 / Vn) : null;
      fuente = fila ? `típica de catálogo (${fmt(fila[0])} kW a ${V0} V)` : '';
      if (!In) { res.innerHTML = '<p class="warn">Fuera de la tabla típica: usa la corriente de placa.</p>'; return; }
    }
    const r = K.dimensionar({ In, sistema: e.sistema, partida: e.partida, fs115: v.fs === 'si', hp });
    const yd = e.partida === 'yd';
    res.innerHTML = `<div class="big">In ≈ ${fmt(In, 1)} A</div>
      <table class="kv">
      ${fuente ? `<tr><td>Corriente usada</td><td>${fuente}</td></tr>` : ''}
      <tr><td>${yd ? 'Relé térmico F2 en el triángulo' : 'Ajuste del guardamotor'}</td><td>${fmt(r.Iterm, 1)} A${yd ? ' (In/√3)' : ''}</td></tr>
      <tr><td>Ajuste máximo (5.6.1.2)</td><td>${fmt(r.ajusteMax, 1)} A (× ${fmt(r.factor)})</td></tr>
      <tr><td>Rango del ${yd ? 'térmico' : 'guardamotor'}</td><td>${r.rango ? `${fmt(r.rango[0])} a ${fmt(r.rango[1])} A` : '–'}</td></tr>
      ${yd ? `<tr><td>KM1 y KM2 (AC-3)</td><td>${r.contactor ?? '–'} A c/u</td></tr><tr><td>KM3 estrella (AC-3)</td><td>${r.contactorEstrella ?? '–'} A</td></tr>` : `<tr><td>Contactor KM (AC-3)</td><td>${r.contactor ? `${r.contactor} A o más` : '–'}</td></tr>`}
      <tr><td>Automático Q1 dedicado</td><td>${r.Iaut ? `${r.Iaut} A curva D` : 'Sobre 250 A'}</td></tr>
      <tr><td>Conductor (1,25 × In = ${fmt(r.Icond, 1)} A)</td><td>${secL(r.S)}</td></tr>
      <tr><td>Conductor de protección</td><td>${secL(r.Spe)}</td></tr>
      ${e.sistema === 'tri' ? `<tr><td>Relé de asimetría</td><td>${r.asimetria ? 'Obligatorio (≥ 5 HP)' : hp == null ? 'Obligatorio si es ≥ 5 HP' : 'Si el motor es crítico'}</td></tr>` : ''}
      </table>
      <p class="note">Conductor de cobre 90 °C en ducto (método B1) a 30 °C, sin caída de tensión. ${hp != null && hp > 3 ? 'Sobre 3 HP el mínimo es 2,5 mm² (5.5.1). ' : ''}El guardamotor se ajusta a la corriente de placa${yd ? ' de fase (In/√3)' : ''}, nunca sobre el máximo.</p>
      ${ref('RIC N°07, 5.4.11, 5.5.1, 5.5.2, 5.6.1.2, 5.6.1.3, 5.6.2.8 y 5.6.2.9. RIC N°04, tabla 4.4.')}`;
  };
  app.querySelector('#dim-u').addEventListener('click', (ev) => { const b = ev.target.closest('[data-u]'); if (!b) return; v.unidad = b.dataset.u; guardar(); const y = window.scrollY; ficha(app, e, setTitle); window.scrollTo(0, y); });
  app.querySelector('#dim-fs').addEventListener('click', (ev) => { const b = ev.target.closest('[data-fs]'); if (!b) return; v.fs = b.dataset.fs; app.querySelectorAll('#dim-fs button').forEach((x) => x.classList.toggle('on', x === b)); calcular(); });
  app.querySelector('#dim-p').addEventListener('input', (ev) => { v.p = ev.target.value; calcular(); });
  app.querySelector('#dim-v')?.addEventListener('input', (ev) => { v.V = ev.target.value; calcular(); });
  calcular();
  app.querySelector('[data-ir-sim]')?.addEventListener('click', (ev) => { ev.preventDefault(); app.querySelector('#sim')?.scrollIntoView({ behavior: 'smooth' }); });
  iniciarSimulador(app.querySelector('#sim'), e);
}

// ---------- Simulador ----------
const NOMBRE_SENSOR = { boya: 'Boya', presion: 'Presostato', temperatura: 'Termostato', flujo: 'Flujostato', final: 'Final de carrera' };

function htmlSimulador(e) {
  const c = SIM.controles(e);
  const b = (attrs, html, cls = '') => `<button type="button" class="sim-b ${cls}" ${attrs}>${html}</button>`;
  const grupo = (titulo, items) => (items.length ? `<div class="sim-g"><h5>${titulo}</h5><div class="sim-fila">${items.join('')}</div></div>` : '');
  const puls = c.pulsadores.map((p) => b(`data-puls="${p.tag}"`, `<b>${p.tag}</b><small>${esc(p.txt)}</small>`, p.parada ? 'rojo' : 'verde'));
  const emer = c.emergencias.map((p) => b(`data-emer="${p.tag}"`, `<b>${p.tag}</b><small>${esc(p.txt)}</small>`, 'emer'));
  const sel = c.selectores.map((x) => `<div class="sim-sel"><b>${x.tag}</b><div class="seg" data-sel="${x.tag}">${x.pos.map((n, i) => `<button type="button" data-pos="${i}">${esc(n)}</button>`).join('')}</div></div>`);
  const sen = c.sensores.map((x) => b(`data-sen="${x.tag}"`, `<b>${x.tag}</b><small>${NOMBRE_SENSOR[x.a] || ''}: ${esc(x.txt)}</small><i></i>`, 'sensor'));
  const fallas = [
    ...c.protecciones.map((x) => b(`data-disp="${x.tag}"`, `<b>${x.tag}</b><small>${x.tipo === 'termico' ? 'Relé térmico' : 'Guardamotor'}</small><i></i>`, 'falla')),
    ...(c.red ? [b('data-red', '<b>KF1</b><small>Falta de fase</small><i></i>', 'falla')] : []),
    ...(c.nivel ? [b('data-agua', '<b>Pozo</b><small>Sin agua</small><i></i>', 'falla')] : []),
  ];
  return `<section class="result sim" id="sim">
    <h4>▶ Simulador del mando</h4>
    <p class="note">Toca los pulsadores (abajo o en el mismo dibujo) y mira por dónde llega la tensión: lo que está en <b class="sim-vivo">naranjo</b> tiene 220 V. Las bobinas energizadas se pintan y los contactos se dibujan como están en ese momento. Los temporizadores duran ${SIM.T_TIMER} s.</p>
    <div class="sim-mot" id="sim-mot"></div>
    ${c.porton ? '<div class="sim-porton"><span>S4 cerrado</span><div class="pista"><div class="hoja" id="sim-hoja"></div></div><span>S3 abierto</span></div>' : ''}
    <div class="cmd-svg sim-svg" id="sim-svg"></div>
    <div class="sim-ctl">
      ${grupo('Pulsadores (mantén apretado)', puls)}
      ${grupo('Emergencia', emer)}
      ${grupo('Selector', sel)}
      ${grupo('Sensores', sen)}
      ${grupo('Provocar una falla', fallas)}
      <div class="sim-g"><h5>Red</h5><div class="sim-fila">${b('data-luz', '<b>Luz</b><small>Cortar la luz</small><i></i>', 'falla')}${b('data-reini', '<b>↺</b><small>Empezar de nuevo</small>')}</div></div>
    </div>
    <h5>Lo que pasó</h5><ol class="sim-log" id="sim-log"></ol>
  </section>`;
}

function iniciarSimulador(sec, e) {
  if (!sec) return;
  let s = SIM.nuevoEstado(e);
  let reloj = null;
  let apretado = null;
  const c = SIM.controles(e);
  const pintar = () => {
    const sim = {
      luz: s.luz, ramas: s.ramas,
      cerrado: (el) => SIM.cerrado(el, s), actuado: (el) => (el.a === 'aux' && /^Q/.test(el.tag) ? !!s.disparados[el.tag] : SIM.actuado(el, s)),
      on: (tag) => s.cargas.has(tag),
      avance: (tag) => (s.bobinas[tag] && s.desde[tag] != null ? Math.min(1, (s.t - s.desde[tag]) / SIM.T_TIMER) : 0),
    };
    sec.querySelector('#sim-svg').innerHTML = svgMando(e.mando, { titulo: 'Simulador', sim });
    sec.querySelector('#sim-mot').innerHTML = SIM.motores(e, s).map((m) => `<div class="sim-motor ${m.estado}"><span class="rotor${m.sentido < 0 ? ' izq' : ''}">M</span><div><b>${m.tag}</b><small>${esc(m.txt)}</small></div></div>`).join('')
      + (s.oscila ? '<div class="sim-motor corto"><span class="rotor">!</span><div><b>Vibra</b><small>El circuito no se estabiliza</small></div></div>' : '');
    const hoja = sec.querySelector('#sim-hoja');
    if (hoja) hoja.style.width = `${Math.round(s.pos * 100)}%`;
    sec.querySelectorAll('[data-puls]').forEach((x) => x.classList.toggle('on', !!s.pulsados[x.dataset.puls]));
    sec.querySelectorAll('[data-emer]').forEach((x) => x.classList.toggle('on', !!s.enclavados[x.dataset.emer]));
    sec.querySelectorAll('[data-sel]').forEach((x) => x.querySelectorAll('[data-pos]').forEach((bt) => bt.classList.toggle('on', Number(bt.dataset.pos) === (s.selector[x.dataset.sel] ?? 0))));
    sec.querySelectorAll('[data-sen]').forEach((x) => x.classList.toggle('on', !!s.sensores[x.dataset.sen]));
    sec.querySelectorAll('[data-disp]').forEach((x) => x.classList.toggle('on', !!s.disparados[x.dataset.disp]));
    sec.querySelector('[data-red]')?.classList.toggle('on', s.fallaRed);
    sec.querySelector('[data-agua]')?.classList.toggle('on', !s.agua);
    sec.querySelector('[data-luz]')?.classList.toggle('on', !s.luz);
    sec.querySelector('#sim-log').innerHTML = s.eventos.map((x) => `<li>${x.t > 0 ? `<span>${fmt(x.t, 1)} s</span> ` : ''}${esc(x.txt)}</li>`).join('') || '<li class="min">Toca un pulsador para empezar.</li>';
    if (!reloj && SIM.enMovimiento(e, s)) {
      reloj = setInterval(() => {
        if (!document.body.contains(sec)) { clearInterval(reloj); reloj = null; return; }
        SIM.avanzar(e, s, 0.1);
        if (!SIM.enMovimiento(e, s)) { clearInterval(reloj); reloj = null; }
        pintar();
      }, 100);
    }
  };
  const accion = (a) => { SIM.accionar(e, s, a); pintar(); };
  const soltar = () => { if (apretado) { const t = apretado; apretado = null; accion({ tipo: 'pulsar', tag: t, valor: false }); } };
  const apretar = (tag) => { soltar(); apretado = tag; accion({ tipo: 'pulsar', tag, valor: true }); };
  const ctrl = new AbortController();
  window.addEventListener('pointerup', soltar, { signal: ctrl.signal });
  window.addEventListener('pointercancel', soltar, { signal: ctrl.signal });
  window.addEventListener('hashchange', () => { ctrl.abort(); if (reloj) clearInterval(reloj); reloj = null; }, { signal: ctrl.signal });
  sec.addEventListener('pointerdown', (ev) => {
    const p = ev.target.closest('[data-puls]');
    const t = ev.target.closest('.sim-toca');
    if (p) { ev.preventDefault(); apretar(p.dataset.puls); return; }
    if (!t) return;
    const tag = t.dataset.tag;
    if (t.dataset.a === 'pulsador') { ev.preventDefault(); apretar(tag); } else if (t.dataset.a === 'emergencia') accion({ tipo: 'emergencia', tag });
    else if (t.dataset.a === 'selector') { const x = c.selectores.find((y) => y.tag === tag); accion({ tipo: 'selector', tag, valor: ((s.selector[tag] ?? 0) + 1) % x.pos.length }); } else if (t.dataset.a !== 'final' || !c.porton) accion({ tipo: 'sensor', tag });
  });
  // Con teclado (Enter o espacio) el pulsador da un pulso corto
  sec.addEventListener('click', (ev) => {
    const g = (sel) => ev.target.closest(sel);
    if (g('[data-puls]') && ev.detail === 0) { const tag = g('[data-puls]').dataset.puls; apretar(tag); setTimeout(soltar, 300); return; }
    if (g('[data-emer]')) accion({ tipo: 'emergencia', tag: g('[data-emer]').dataset.emer });
    else if (g('[data-sel] [data-pos]')) accion({ tipo: 'selector', tag: g('[data-sel]').dataset.sel, valor: Number(g('[data-pos]').dataset.pos) });
    else if (g('[data-sen]')) accion({ tipo: 'sensor', tag: g('[data-sen]').dataset.sen });
    else if (g('[data-disp]')) accion({ tipo: 'disparo', tag: g('[data-disp]').dataset.disp });
    else if (g('[data-red]')) accion({ tipo: 'red' });
    else if (g('[data-agua]')) accion({ tipo: 'agua' });
    else if (g('[data-luz]')) accion({ tipo: 'luz' });
    else if (g('[data-reini]')) { s = SIM.nuevoEstado(e); pintar(); }
  });
  sec.addEventListener('contextmenu', (ev) => { if (ev.target.closest('[data-puls], .sim-toca')) ev.preventDefault(); });
  pintar();
}

// ---------- Checklist de protecciones ----------
export function evaluarMotor({ PkW, In, sistema = 'tri', fs115 = true, partida = 'directa', limiteKW = null, ajuste = null }) {
  const hp = PkW != null ? PkW / 0.746 : null;
  const items = [];
  const add = (id, txt, estado, det, r) => items.push({ id, txt, estado, det, ref: r });
  add('aut', 'Automático (termomagnético) dedicado al motor', In == null || In >= 3 ? 'exige' : 'recomendado',
    In == null ? 'Exigido desde 3 A de corriente nominal.' : In >= 3 ? `In = ${fmt(In, 1)} A ≥ 3 A: exigido.` : 'Bajo 3 A no es exigencia, pero el circuito debe tener protección de cortocircuito.', '5.4.11 y 5.6.2.1');
  add('gm', 'Guardamotor dedicado', In == null || In >= 3 ? 'exige' : 'recomendado', 'Protege contra sobrecarga y cortocircuito y debe actuar en cada conductor activo.', '5.4.11, 5.6.1.9 y 5.6.2.6');
  add('dif', 'Protector diferencial', 'exige', 'Todo motor debe tenerlo.', '5.6.2.9');
  if (sistema === 'tri') {
    add('asim', 'Protección de asimetría (falta de fase)', hp == null ? 'revisar' : hp >= 5 ? 'exige' : 'recomendado',
      hp == null ? 'Obligatoria desde 5 HP.' : hp >= 5 ? `${fmt(hp, 1)} HP ≥ 5 HP: obligatoria.` : 'Bajo 5 HP solo si el motor o la carga es crítica.', '5.6.2.8');
  }
  if (In != null) {
    const yd = partida === 'yd';
    const Iref = yd ? In / Math.sqrt(3) : In;
    const max = Iref * (fs115 ? 1.25 : 1.15);
    const ok = ajuste == null ? null : ajuste <= max + 1e-9 && ajuste >= Iref * 0.9;
    add('ajuste', `Ajuste del ${yd ? 'relé térmico en el triángulo' : 'guardamotor o relé térmico'}`, ajuste == null ? 'exige' : ok ? 'cumple' : 'no-cumple',
      `Ajustar a ${fmt(Iref, 1)} A${yd ? ' (In/√3)' : ''}; máximo ${fmt(max, 1)} A (× ${fs115 ? '1,25' : '1,15'}).${ajuste != null ? ` Ajuste actual ${fmt(ajuste, 1)} A: ${ok ? 'correcto' : ajuste > max ? 'demasiado alto, no protege' : 'muy bajo, va a disparar sin motivo'}.` : ''}`, yd ? '5.6.1.2 y 5.6.1.3' : '5.6.1.2');
    add('cond', 'Conductor a 1,25 × In', 'exige', `Capacidad mínima ${fmt(In * 1.25, 1)} A${hp != null && hp > 3 ? ' y sección mínima 2,5 mm² (sobre 3 HP)' : ''}.`, '5.5.1 y 5.5.2');
  }
  if (sistema === 'tri' && partida === 'directa') {
    let estado; let det;
    if (PkW == null) { estado = 'revisar'; det = 'Indica la potencia para saber si puede partir directo.'; } else if (limiteKW != null) {
      estado = PkW <= limiteKW ? 'cumple' : 'no-cumple';
      det = PkW <= limiteKW ? `${fmt(PkW, 1)} kW ≤ ${fmt(limiteKW, 1)} kW informado por la distribuidora: puede partir directo.` : `${fmt(PkW, 1)} kW supera el límite de ${fmt(limiteKW, 1)} kW: usa estrella-triángulo, partidor suave o variador.`;
    } else if (PkW <= 3) { estado = 'cumple'; det = 'Hasta 3 kW siempre se permite: la distribuidora no puede fijar un límite menor.'; } else { estado = 'revisar'; det = `Sobre 3 kW la distribuidora fija el límite de partida directa en su zona. Consúltalo (o ingrésalo arriba) antes de instalar.`; }
    add('directa', 'Partida directa permitida', estado, det, '5.6.3.2 y 5.6.3.3');
  }
  add('desc', 'Interruptor que desconecta motor y partidor', 'exige', 'A la vista del partidor, accesible y que corte todos los conductores activos.', '5.6.3.9 a 5.6.3.12');
  add('mando', 'Protección y seccionamiento del mando', 'exige', 'Protección de cortocircuito del circuito de control (salvo dentro del partidor) e interruptor que lo separe.', '5.6.4.3 y 5.6.4.7');
  add('rearr', 'Sin rearranque peligroso al volver la luz', 'exige', 'Pulsadores con autorretención o relé de falta de tensión cuando la partida espontánea puede causar accidentes.', '5.6.3.14');
  add('tierra', 'Carcasa del motor a tierra de protección', 'exige', 'Conductor verde o verde/amarillo hasta la carcasa.', 'RIC N°06 y RIC N°04, 5.32');
  return items;
}

const ESTADO = { exige: ['Exigido', 'warn'], cumple: ['Cumple', 'ok'], 'no-cumple': ['No cumple', 'bad'], recomendado: ['Recomendado', ''], revisar: ['Revisar', 'warn'] };

function checklist(app, setTitle) {
  setTitle('Checklist de protecciones');
  const v = st.check ||= { sistema: 'tri', unidad: 'HP', fs: 'si', partida: 'directa', marc: {} };
  const seg = (id, ops) => `<div class="seg" data-seg="${id}">${ops.map(([k, l]) => `<button type="button" data-v="${k}" class="${v[id] === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const inp = (id, label, hint) => `<label class="field"><span>${label}</span><input data-in="${id}" inputmode="decimal" value="${esc(v[id] ?? '')}">${hint ? `<small>${hint}</small>` : ''}</label>`;
  app.innerHTML = `<form class="calc" autocomplete="off">
      <p class="note">Ingresa los datos de placa y revisa lo que el RIC N°07 exige a ese motor. Marca cada punto cuando lo compruebes en terreno.</p>
      <label class="field"><span>Sistema</span>${seg('sistema', [['tri', 'Trifásico 380 V'], ['mono', 'Monofásico 220 V']])}</label>
      <label class="field"><span>Potencia en</span>${seg('unidad', [['kW', 'kW'], ['HP', 'HP']])}</label>
      ${inp('P', 'Potencia del motor')}
      ${inp('In', 'Corriente de placa In (A)')}
      <label class="field"><span>Factor de servicio ≥ 1,15</span>${seg('fs', [['si', 'Sí'], ['no', 'No']])}</label>
      ${v.sistema === 'tri' ? `<label class="field"><span>Partida</span>${seg('partida', [['directa', 'Directa'], ['yd', 'Estrella-triángulo'], ['otra', 'Suave o variador']])}</label>` : ''}
      ${inp('aj', 'Ajuste actual del guardamotor o térmico (A), opcional')}
      ${v.sistema === 'tri' && v.partida === 'directa' ? inp('lim', 'Límite de partida directa de la distribuidora (kW), opcional', 'Lo fija cada distribuidora para empalmes en baja tensión; nunca menos de 3 kW (5.6.3.2).') : ''}
    </form><section class="result checklist" id="ck-res"></section>`;
  const res = app.querySelector('#ck-res');
  const pintar = () => {
    guardar();
    const P = num(v.P);
    const PkW = P == null ? null : v.unidad === 'HP' ? P * 0.746 : P;
    const items = evaluarMotor({ PkW, In: num(v.In), sistema: v.sistema, fs115: v.fs === 'si', partida: v.sistema === 'tri' ? v.partida : 'directa', limiteKW: num(v.lim), ajuste: num(v.aj) });
    const hechos = items.filter((i) => v.marc[i.id]).length;
    res.innerHTML = `<div class="big">${hechos} de ${items.length} revisados</div>
      ${items.map((i) => { const [t, c] = ESTADO[i.estado]; return `<label class="ck"><input type="checkbox" data-ck="${i.id}" ${v.marc[i.id] ? 'checked' : ''}><span><b>${i.txt}</b> <span class="badge ${c}">${t}</span><small class="min">${i.det} 📘 ${i.ref.startsWith('RIC') ? i.ref : `RIC N°07, ${i.ref}`}</small></span></label>`; }).join('')}
      <div class="actions"><button type="button" id="ck-reset" class="ghost">Empezar otro motor</button></div>
      ${ref('RIC N°07, puntos 5.4.11, 5.5, 5.6.1, 5.6.2, 5.6.3 y 5.6.4.')}`;
  };
  app.querySelector('form').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-seg] button'); if (!b) return;
    v[b.closest('[data-seg]').dataset.seg] = b.dataset.v; guardar(); const y = window.scrollY; checklist(app, setTitle); window.scrollTo(0, y);
  });
  app.querySelector('form').addEventListener('input', (ev) => { const k = ev.target.dataset.in; if (!k) return; v[k] = ev.target.value; pintar(); });
  res.addEventListener('change', (ev) => { const k = ev.target.dataset.ck; if (!k) return; v.marc[k] = ev.target.checked; guardar(); pintar(); });
  res.addEventListener('click', (ev) => {
    if (ev.target.id !== 'ck-reset') return;
    if (ev.target.dataset.conf !== '1') { ev.target.dataset.conf = '1'; ev.target.textContent = 'Toca otra vez para borrar los datos'; return; }
    delete st.check; guardar(); checklist(app, setTitle);
  });
  pintar();
}

// ---------- Guía de fallas ----------
function fallas(app, setTitle) {
  setTitle('Guía de fallas');
  const abrir = new URLSearchParams(location.hash.split('?')[1] || '').get('f');
  const marc = st.fallas ||= {};
  app.innerHTML = `<p class="intro">Elige el síntoma. Revisa las causas de la más probable a la menos probable y sigue los pasos con el multímetro y la pinza. Trabaja siempre con el tablero bloqueado y etiquetado cuando midas sin tensión.</p>
    <input id="f-q" placeholder="Buscar síntoma, por ejemplo: zumba, dispara, no para" aria-label="Buscar síntoma">
    <div id="f-lista">${K.FALLAS.map((f) => `<details class="result falla checklist" data-id="${f.id}" ${abrir === f.id ? 'open' : ''}>
      <summary><b>${f.icon} ${f.titulo}</b></summary>
      <h4>Causas probables</h4><ol>${f.causas.map((c) => `<li>${c}</li>`).join('')}</ol>
      <h4>Cómo encontrarla</h4>${f.pasos.map((p, i) => `<label class="ck"><input type="checkbox" data-ck="${f.id}-${i}" ${marc[`${f.id}-${i}`] ? 'checked' : ''}><span>${p}</span></label>`).join('')}
      <p class="ref">📘 ${f.ric}</p>
      <p class="note">Esquemas donde aparece: ${K.ESQUEMAS.filter((e) => e.fallas.includes(f.id)).map((e) => `<a href="#/comandos/${e.id}">${e.titulo}</a>`).join(', ') || '—'}</p>
    </details>`).join('')}</div>
    <section class="result"><h4>Seguridad antes de medir</h4><ul>
      <li>Abre el automático, bloquéalo con candado y tarjeta, comprueba ausencia de tensión con un instrumento probado, pon a tierra las fases antes de tocarlas y delimita la zona.</li>
      <li>Usa guantes y lentes, y un multímetro categoría CAT III 600 V o superior en tableros.</li>
      <li>El condensador de un motor monofásico o de un banco puede quedar cargado: descárgalo antes de tocar.</li>
      <li>Solo mide con tensión lo indispensable y con una mano, sin apoyarte en partes metálicas.</li></ul>
      ${ref('RIC N°17, 6.3.2 (5 reglas de oro).')}</section>
    <p class="note">¿La falla es de la casa y no del motor? Ve a <a href="#/fallas-casa">Fallas domiciliarias</a>.</p>`;
  if (abrir) setTimeout(() => app.querySelector(`[data-id="${abrir}"]`)?.scrollIntoView({ block: 'start' }), 0);
  app.querySelector('#f-q').addEventListener('input', (ev) => {
    const q = ev.target.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    app.querySelectorAll('.falla').forEach((d) => { d.hidden = q && !d.textContent.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q); });
  });
  app.addEventListener('change', (ev) => { const k = ev.target.dataset?.ck; if (!k) return; marc[k] = ev.target.checked; guardar(); });
}

// ---------- Tablas y simbología ----------
function tablas(app, setTitle) {
  setTitle('Tablas y símbolos');
  const fila = (kW, hp, In, sistema) => {
    const r = K.dimensionar({ In, sistema, hp });
    return `<tr><td><b>${fmt(kW)}</b> / ${fmt(hp)}</td><td>${fmt(In, 1)}</td><td>${r.rango ? `${fmt(r.rango[0])}–${fmt(r.rango[1])}` : '–'}</td><td>${r.contactor ?? '–'}</td><td>${r.Iaut ?? '–'} D</td><td>${fmt(r.S)}</td></tr>`;
  };
  const cab = '<tr><th>kW / HP</th><th>In (A)</th><th>Guardamotor (A)</th><th>KM AC-3 (A)</th><th>Autom. (A)</th><th>mm²</th></tr>';
  const sim = [
    [{ t: 'na', a: 'pulsador', tag: 'S1', pins: '13-14' }, 'Pulsador de partida (NA)', 'S'], [{ t: 'nc', a: 'pulsador', tag: 'S0', pins: '11-12' }, 'Pulsador de parada (NC)', 'S'],
    [{ t: 'nc', a: 'emergencia', tag: 'S9', pins: '11-12' }, 'Parada de emergencia, hongo con enclavamiento', 'S'], [{ t: 'na', a: 'selector', tag: 'S5', pins: '13-14' }, 'Selector (mantiene la posición)', 'S'],
    [{ t: 'na', a: 'aux', tag: 'KM1', pins: '13-14' }, 'Contacto auxiliar NA (13-14, 43-44)', 'KM'], [{ t: 'nc', a: 'aux', tag: 'KM1', pins: '21-22' }, 'Contacto auxiliar NC (21-22)', 'KM'],
    [{ t: 'bobina', tag: 'KM1' }, 'Bobina de contactor o relé (A1-A2)', 'KM, KA'], [{ t: 'bobina', a: 'timer', tag: 'KT1' }, 'Bobina de temporizador a la conexión (caja con X)', 'KT'],
    [{ t: 'na', a: 'timer', tag: 'KT1', pins: '67-68' }, 'NA temporizado a la conexión (17-18, 67-68)', 'KT'], [{ t: 'nc', a: 'timer', tag: 'KT1', pins: '55-56' }, 'NC temporizado a la conexión (55-56)', 'KT'],
    [{ t: 'nc', a: 'termico', tag: 'F2', pins: '95-96' }, 'Contacto NC del relé térmico (95-96), unido a su bimetal', 'F'], [{ t: 'na', a: 'termico', tag: 'F2', pins: '97-98' }, 'Contacto NA de señal del relé térmico (97-98)', 'F'],
    [{ t: 'na', a: 'aux', tag: 'Q2', pins: '13-14' }, 'Auxiliar del guardamotor: cerrado mientras está conectado', 'Q'], [{ t: 'na', a: 'aux', tag: 'Q2', pins: '97-98' }, 'Contacto de señal de disparo del guardamotor (97-98)', 'Q'], [{ t: 'na', a: 'boya', tag: 'B1', pins: '13-14' }, 'Interruptor de nivel (boya)', 'B'],
    [{ t: 'nc', a: 'presion', tag: 'B2', pins: '11-12' }, 'Presostato', 'B'], [{ t: 'na', a: 'temperatura', tag: 'B3', pins: '13-14' }, 'Termostato', 'B'],
    [{ t: 'nc', a: 'final', tag: 'S3', pins: '11-12' }, 'Final de carrera', 'S, B'], [{ t: 'na', a: 'asimetria', tag: 'KF1', pins: '11-14' }, 'Relé de asimetría o de control de fases', 'KF'],
    [{ t: 'piloto', color: 'verde', tag: 'H1' }, 'Luz piloto', 'H'], [{ t: 'sirena', tag: 'H4' }, 'Sirena o bocina', 'H'],
  ];
  app.innerHTML = `<section class="result"><h4>Motores trifásicos 380 V, partida directa</h4>
      <div class="cmd-scroll"><table class="grid">${cab}${K.TIPICOS_380.map(([k, h, i]) => fila(k, h, i, 'tri')).join('')}</table></div>
      <h4>Motores monofásicos 220 V</h4>
      <div class="cmd-scroll"><table class="grid">${cab}${K.TIPICOS_220_MONO.map(([k, h, i]) => fila(k, h, i, 'mono')).join('')}</table></div>
      <p class="note">Corrientes típicas de catálogo para 4 polos: <b>son orientativas</b>, usa siempre la de placa. Conductor de cobre 90 °C en ducto (B1) a 30 °C, a 1,25 × In, mínimo 2,5 mm² sobre 3 HP. Automático dedicado curva D al calibre normalizado sobre 1,25 × In: comprueba que no opere en la partida. En estrella-triángulo el térmico y KM1/KM2 van a In/√3 y KM3 a In/3.</p>
      ${ref('RIC N°07, 5.5 y 5.6; RIC N°04, tabla 4.4.')}</section>
    <section class="result"><h4>Categorías de empleo de contactores (IEC 60947-4-1)</h4>
      <table class="grid"><tr><th>Categoría</th><th>Uso</th></tr>
      <tr><td><b>AC-1</b></td><td>Cargas resistivas (calefactores). No sirve para elegir contactores de motor.</td></tr>
      <tr><td><b>AC-3</b></td><td>Motores jaula de ardilla: partir y parar en marcha. Es la que se usa para estos esquemas.</td></tr>
      <tr><td><b>AC-4</b></td><td>Motores con impulsos, frenado a contramarcha o inversión en marcha: el contactor dura mucho menos, sobredimensiónalo.</td></tr>
      <tr><td><b>AC-15</b></td><td>Contactos auxiliares que manejan bobinas de 220 V CA.</td></tr></table></section>
    <section class="result"><h4>Simbología de mando</h4>
      <div class="cmd-sim">${sim.map(([el, t, l]) => `<div>${svgSimbolo(el)}<span>${t}<small>Letra: ${l}</small></span></div>`).join('')}</div>
      <h4>Simbología de fuerza</h4>
      <div class="cmd-sim">${SIMBOLOS_FUERZA.map(([p, t, l]) => `<div>${svgSimboloFuerza(p)}<span>${t}<small>Letra: ${l}</small></span></div>`).join('')}</div>
      <p class="note">Cada polo lleva sus bornes: 1, 3, 5 (y N) entrada de la red, arriba; 2, 4, 6 (y N) salida hacia el motor, abajo. La línea de trazos es el enlace mecánico: todos los polos abren y cierran juntos. El punto negro marca dónde se unen dos conductores; donde se cruzan sin punto no hay conexión.</p>
      <p class="note">Símbolos según IEC 60617 en versión simplificada, que es la que usa el RIC N°18 para planos. Letras según IEC 81346. Más detalle de bornes y letras en <a href="#/motor-conexiones">Conexiones y planos de mando</a>.</p></section>
    <section class="result"><h4>Colores de pilotos y pulsadores (IEC 60204-1)</h4>
      <table class="grid"><tr><th>Color</th><th>Piloto</th><th>Pulsador</th></tr>
      <tr><td>🔴 Rojo</td><td>Emergencia o peligro</td><td>Parada y emergencia</td></tr>
      <tr><td>🟡 Amarillo / ámbar</td><td>Condición anormal (sobrecarga, falta de fase)</td><td>Intervención en condición anormal</td></tr>
      <tr><td>🟢 Verde</td><td>Condición normal, en marcha</td><td>Partida</td></tr>
      <tr><td>🔵 Azul</td><td>Acción obligatoria</td><td>Rearme</td></tr>
      <tr><td>⚪ Blanco</td><td>Información general</td><td>Partida (alternativa)</td></tr></table></section>
    <section class="result"><h4>Colores de conductores en Chile</h4>${leyendaColores()}
      <p class="note">Fuerza: L1 azul, L2 negro, L3 rojo, neutro blanco, protección verde o verde/amarillo. En el mando de estos esquemas la fase es L1 (azul) y el retorno es el neutro (blanco).</p>
      ${ref('RIC N°04, 5.32.')}</section>`;
}

