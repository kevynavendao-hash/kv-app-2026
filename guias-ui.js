// Pantallas de normativa complementaria: alumbrado público (TE2), qué norma aplica (NCh 4/2003 o RIC),
// estándares de empalmes por distribuidora y procedimiento de excepción por catástrofe (Ñuble y Biobío 2026).
import * as AP from './alumbrado.js';
import { queNormaAplica, DISTRIBUIDORAS, PAGINA_EMPALMES_SEC, PLAZO_ETAPAS } from './norma.js';
import { abrirExterno } from './nativo.js';
import { planDeclaracion, DESTINOS, GIROS, TRAMITES_TE, PAGINA_EDECLARADOR, INGRESO_EDECLARADOR, CORREO_TE1, DOCS_EDECLARADOR, CHECKLISTS_SEC, CHECK_HABITACIONAL, totalItemsHabitacional, AJUSTES_RI_MT, RECONEXION_RI } from './declarar.js';
import { CHECKS_TE4, totalItemsTE4 } from './check-te4.js';
import { planConexion, capacidadInstalada, TIPOS_SOLICITUD, CASOS, PASOS, EXPEDITIVO, VIGENCIA_SC, PODER_SIMPLE, PORTAL_GC } from './conexion-nb.js';
import { diagramaEmpalme } from './diagramas.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (x, d = 1) => (Number.isFinite(x) ? x.toLocaleString('es-CL', { maximumFractionDigits: d }) : '—');
const num = (v) => { const s = String(v ?? '').trim().replace(',', '.'); if (!s) return null; const x = Number(s); return Number.isFinite(x) ? x : null; };
const KEY = 'ric-calc-v1';
const leerEstado = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const guardarEstado = (k, v) => { const s = leerEstado(); s[k] = v; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sin espacio */ } };
const enlacesExternos = (host) => host.addEventListener('click', (e) => { const a = e.target.closest('a[data-ext]'); if (a) { e.preventDefault(); abrirExterno(a.href); } });
const hoy = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

// ---------- Alumbrado público ----------
export function vistaAlumbrado(app, setTitle) {
  setTitle('Alumbrado público (TE2)');
  const st = { via: 'P', viaM: '4', transito: 'medio', control: 'bueno', peatones: '150', historica: false, claseMAcera: 'M4', criterioC: 'L', espacio: 'plaza',
    disposicion: 'unilateral', flujo: '12000', fu: '40', fm: '0.85', ancho: '7', vano: '30', altura: '8', pavimento: 'R3', checks: {}, ...(leerEstado().alumbrado || {}) };
  const host = document.createElement('div');
  app.replaceChildren(host);
  const seg = (id, ops) => `<div class="seg">${Object.entries(ops).map(([v, t]) => `<button type="button" data-k="${id}" data-v="${v}" class="${st[id] === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const sel = (id, l, ops) => `<label class="field"><span>${l}</span><select data-k="${id}">${Object.entries(ops).map(([v, t]) => `<option value="${esc(v)}" ${st[id] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const inp = (id, l, extra = '') => `<label><span>${l}</span><input data-k="${id}" value="${esc(st[id])}" inputmode="decimal" ${extra}></label>`;

  const clase = () => {
    if (st.via === 'M') { const v = AP.VIAS_M.find((x) => x.id === st.viaM); return v.clases[v.por === 'transito' ? st.transito : st.control]; }
    if (st.via === 'P') return AP.clasePeatonal(num(st.peatones), st.historica, 'DS2');
    if (st.via === 'peatonal') return AP.clasePeatonal(num(st.peatones), st.historica, 'DS51');
    if (st.via === 'acera') return AP.claseAcera(st.claseMAcera, num(st.peatones));
    if (st.via === 'C') return st.criterioC === 'E' ? AP.claseConflictiva(st.claseMAcera) : AP.claseConflictivaM(st.claseMAcera);
    return st.espacio;
  };
  const reqHTML = (c) => {
    if (!c) return '<p class="placeholder">Completa los datos de la vía.</p>';
    const emi = AP.MAX_EMISION[c] ? `<tr><td>Máximo por contaminación lumínica</td><td>${fmt(AP.MAX_EMISION[c], 2)} ${c.startsWith('M') ? 'cd/m²' : 'lux'}</td></tr>` : '';
    const notaEmi = ' Máximo por contaminación lumínica: DS N°1/2022 del MMA, tabla 1.';
    if (c.startsWith('M')) { const r = AP.LUMINANCIAS[c]; return `<table class="kv ap-req"><tr><td>Luminancia media mantenida</td><td>${fmt(r.Lmin, 2)} a ${fmt(r.Lmax, 2)} cd/m²</td></tr>${emi}<tr><td>Uniformidad global U0</td><td>≥ ${fmt(r.U0, 2)}</td></tr><tr><td>Uniformidad longitudinal Ul (calzadas sin intersecciones)</td><td>≥ ${fmt(r.Ul, 2)}</td></tr><tr><td>Incremento de umbral TI</td><td>≤ ${r.TI} %</td></tr><tr><td>Razón de entorno SR (aceras no iluminadas)</td><td>≥ ${fmt(r.SR, 2)}</td></tr></table><small class="min">DS N°2/2014, tabla II. Calzada seca.${notaEmi}</small>`; }
    if (c.startsWith('P')) {
      const r = AP.ILUMINANCIAS_P[c]; const vehicular = st.via === 'P';
      const facial = !vehicular && AP.VERTICAL_P[c];
      return `<table class="kv ap-req"><tr><td>Iluminancia media</td><td>${fmt(r.Emed)} a ${fmt(r.Emax)} lux</td></tr>${emi}<tr><td>Mínima puntual</td><td>${fmt(r.Emin)} lux</td></tr>
        ${facial ? `<tr><td>Vertical mínima (a 1,5 m de altura y 0,5 m de la luminaria)</td><td>${fmt(AP.VERTICAL_P[c])} lux</td></tr><tr><td>Semicilíndrica mínima (a 1,5 m de altura y 0,5 m de la luminaria)</td><td>${fmt(AP.SEMICILINDRICA_P[c])} lux</td></tr>` : ''}
        ${vehicular && ['P1', 'P2', 'P3', 'P4'].includes(c) ? '<tr><td>En un punto a 1,5 m de altura, equidistante entre dos luminarias</td><td>3 lux</td></tr>' : ''}</table>
        ${facial ? `<details><summary><b>Intensidad luminosa máxima (cd/klm)</b></summary><table class="grid"><tr><th>Clase</th><th>70° a 80°</th><th>80° a 90°</th><th>90° o más</th></tr>${AP.INTENSIDADES_G.map(([g, a, b, d, x]) => `<tr><td>${g}</td><td>${a ?? '—'}</td><td>${b}</td><td>${d}${x ? `, ${x}` : ''}</td></tr>`).join('')}</table><small class="min">DS N°51/2015, tabla VI. Ángulos desde la vertical hacia abajo, con la luminaria instalada. La norma de contaminación lumínica es más exigente: 0,49 cd/klm a 90° y 0 sobre 90°.</small></details>` : ''}
        ${c === 'P1' ? '<p class="note">En P1 el reglamento pide 20 lux de media y la norma de contaminación lumínica permite hasta 18. Cuando esta última se aplica, manda ella (DS 2 art. 39 y DS 51 art. 37).</p>' : ''}
        <small class="min">${vehicular ? 'DS N°2/2014, art. 18 b) y tablas III y IV.' : `DS N°51/2015, tablas ${st.via === 'acera' ? 'II' : 'I'}, III, IV y V (vertical y semicilíndrica hasta P3, art. 22).`}${notaEmi}</small>`;
    }
    if (c.startsWith('C')) return `<table class="kv ap-req"><tr><td>Iluminancia promedio mínima mantenida</td><td>${AP.CONFLICTIVAS[c]} lux</td></tr>${emi}<tr><td>Uniformidad media Um</td><td>≥ 0,40</td></tr><tr><td>Razón de entorno SR (aceras no iluminadas)</td><td>≥ ${fmt(AP.LUMINANCIAS.M1.SR, 2)}</td></tr></table><small class="min">DS N°2/2014, arts. 23 y 24, tablas II y VI. Nunca menos que la iluminancia de las vías que llegan al área.${notaEmi}</small>`;
    const r = AP.ESPACIOS[c]; return `<table class="kv ap-req"><tr><td>Iluminancia media mantenida</td><td>${r.Emed} lux</td></tr><tr><td>Mínima</td><td>${r.Emin} lux</td></tr><tr><td>Vertical</td><td>≥ 1/3 de la media (${fmt(r.Emed / 3)} lux)</td></tr><tr><td>Semicilíndrica, según los peatones por hora</td><td>más de 480: 3 lux · 300 a 480: 2 lux · 121 a 299: 1,5 lux</td></tr></table><small class="min">DS N°51/2015, artículos 21 y 22, y tablas I y V.</small>`;
  };
  const calcHTML = (c) => {
    const r = AP.metodoFlujo(st);
    if (!r) return '<p class="placeholder">Ingresa flujo, factor de utilización, ancho y vano.</p>';
    const ev = AP.evaluarClase(c, r.Em, st.pavimento);
    const obj = ev ? (ev.tipo === 'L' ? ev.Enecesaria : ev.objetivo) : null;
    const vmax = obj ? AP.vanoMaximo(st, obj) : null;
    return `<div class="big">${fmt(r.Em)} lux ${ev ? `<span class="${ev.cumple ? 'ap-ok' : 'ap-bad'}">${ev.cumple ? '✓' : '✗'}</span>` : ''}</div>
      <table class="kv">
        <tr><td>Iluminancia media mantenida (n · Φ · FU · FM / (A · S))</td><td>${fmt(r.Em)} lux</td></tr>
        ${ev?.tipo === 'L' ? `<tr><td>Luminancia aproximada (E × Q0 = ${fmt(AP.PAVIMENTOS[st.pavimento].q0, 2)})</td><td>${fmt(ev.valor, 2)} cd/m² (pide ${fmt(ev.objetivo, 2)} a ${fmt(ev.max, 2)})</td></tr>` : ''}
        ${ev && ev.tipo === 'E' ? `<tr><td>Exigencia de ${esc(c)}</td><td>${fmt(ev.objetivo)} lux${ev.max ? ` a ${fmt(ev.max)} lux` : ''}</td></tr>` : ''}
        ${ev?.sobre ? '<tr><td colspan="2" class="ap-bad">Sobrepasa el máximo de la clase: baja el flujo o aumenta el vano (la clase limita también el exceso).</td></tr>' : ''}
        ${ev?.sobreEmision ? `<tr><td colspan="2" class="ap-bad">Sobrepasa el máximo de la norma de contaminación lumínica para ${esc(c)}: ${fmt(ev.maxEmision, 2)} ${ev.tipo === 'L' ? 'cd/m²' : 'lux'} (DS N°1/2022 del MMA, tabla 1).</td></tr>` : ''}
        ${ev?.tipo === 'L' && !['R2', 'R3'].includes(st.pavimento) ? '<tr><td colspan="2" class="ap-bad">Para el proyecto solo se consideran los pavimentos R2 o R3 (DS 2, art. 32.4.4 e)).</td></tr>' : ''}
        ${vmax ? `<tr><td>Vano máximo para cumplir</td><td>${fmt(vmax)} m</td></tr>` : ''}
        ${r.AH ? `<tr><td>Relación A/H</td><td>${fmt(r.AH, 2)} → FU mínimo ${fmt(r.fuMin)} % <span class="${r.fuOk ? 'ap-ok' : 'ap-bad'}">${r.fuOk ? '✓' : '✗'}</span></td></tr>` : ''}
        <tr><td>Factor de mantenimiento</td><td>${fmt(num(st.fm), 2)} <span class="${r.fmOk ? 'ap-ok' : 'ap-bad'}">${r.fmOk ? '✓' : '✗ debe ser 0,85 o más'}</span></td></tr>
      </table>
      <p class="note">El método del flujo da la iluminancia media para prediseñar. La memoria TE2 exige el cálculo punto por punto con software (Dialux, Relux u otro) y la matriz fotométrica certificada de la luminaria, con uniformidades, TI y SR.</p>`;
  };
  const checklist = (tipo) => AP.MEMORIA_TE2[tipo].map(([k, t]) => `<label class="chk"><input type="checkbox" data-chk="${tipo}-${k}" ${st.checks[`${tipo}-${k}`] ? 'checked' : ''}> <span>${k.length === 1 ? `<b>${k})</b> ` : ''}${esc(t)}</span></label>`).join('');

  const render = () => {
    const c = clase();
    host.innerHTML = `<form class="calc" autocomplete="off" onsubmit="return false">
      <p class="note">Alumbrado de vías vehiculares (DS N°2/2014) y peatonales (DS N°51/2015) en bienes nacionales de uso público. Se declara con el trámite TE2 y solo lo puede declarar un instalador clase A o B. El alumbrado exterior de un terreno privado, como un condominio o un estacionamiento, va con TE1 (R.E. SEC N°43.184/2026).</p>
      <h3>1. Clase de alumbrado</h3>
      ${seg('via', { P: 'Vía sin separación', M: 'Vía con separación', C: 'Área conflictiva', peatonal: 'Vía peatonal o acera', acera: 'Acera junto a vía M', esp: 'Plaza, pasarela…' })}
      ${st.via === 'M' ? `${sel('viaM', 'Tipo de vía (DS 2, tabla I)', Object.fromEntries(AP.VIAS_M.map((v) => [v.id, v.texto])))}
        ${AP.VIAS_M.find((v) => v.id === st.viaM).por === 'transito' ? sel('transito', 'Tránsito', AP.TRANSITO_M) : sel('control', 'Control de tránsito', AP.CONTROL)}` : ''}
      ${(st.via === 'P' && !st.historica) || st.via === 'peatonal' || st.via === 'acera' ? `<div class="g2">${inp('peatones', 'Peatones por hora')}${st.via === 'acera' ? `<label><span>Clase de la vía vehicular</span><select data-k="claseMAcera">${['M1', 'M2', 'M3', 'M4', 'M5'].map((m) => `<option ${st.claseMAcera === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>` : ''}</div>` : ''}
      ${st.via === 'P' || st.via === 'peatonal' ? `<label class="chk"><input type="checkbox" data-k="historica" ${st.historica ? 'checked' : ''}> <span>Junto a inmuebles de una zona de conservación histórica (${st.via === 'P' ? 'P5 con cualquier tránsito peatonal' : 'P5 con menos de 60 peatones por hora'})</span></label>` : ''}
      ${st.via === 'C' ? `<label class="field"><span>Clase M de la vía que llega al área</span><select data-k="claseMAcera">${['M1', 'M2', 'M3', 'M4', 'M5'].map((m) => `<option ${st.claseMAcera === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label>${seg('criterioC', { L: 'Con luminancia (art. 22)', E: 'Con iluminancia (art. 23)' })}<small class="min">Áreas conflictivas (DS 2, art. 21): cruces de flujos (rampas, rotondas), intersecciones con vías de menor estándar y vías de una pista. Van una clase sobre la vía que llega: primero con luminancia (M4 pasa a M3; M1 sigue en M1). Solo si por razones técnicas no se puede, como en tramos cortos o con poca visibilidad, se usa la iluminancia de la clase C (M4 pasa a C3). El nivel es único: no se puede instalar nada que lo reduzca (art. 25).</small>` : ''}
      ${st.via === 'esp' ? sel('espacio', 'Espacio', Object.fromEntries(Object.entries(AP.ESPACIOS).map(([k, v]) => [k, v.texto]))) : ''}
      <div class="result"><div class="big">${c ? esc(c) : '—'}</div>${reqHTML(c)}</div>
      <h3>2. Prediseño por el método del flujo</h3>
      ${sel('disposicion', 'Disposición de los postes', AP.DISPOSICIONES)}
      <div class="g2">${inp('flujo', 'Flujo de la luminaria (lm)')}${inp('fu', 'Factor de utilización (%)')}</div>
      <div class="g2">${inp('ancho', 'Ancho de calzada A (m)')}${inp('vano', 'Vano entre postes S (m)')}</div>
      <div class="g2">${inp('altura', 'Altura de montaje H (m)')}${inp('fm', 'Factor de mantenimiento')}</div>
      ${c && c.startsWith('M') ? sel('pavimento', 'Pavimento (DS 2, tabla V)', Object.fromEntries(Object.entries(AP.PAVIMENTOS).map(([k, v]) => [k, v.texto]))) : ''}
      <small class="min">En tresbolillo, S es la distancia entre luminarias consecutivas (alternadas). En pareado y axial se cuentan 2 luminarias por vano. El FU sale de la curva de utilización del fabricante.</small>
      <div class="result">${calcHTML(c)}</div>
      <h3>3. Lo que debe traer la memoria de cálculo del TE2</h3>
      <p class="note">Puntos 4.2.3 y 4.2.4 de la R.E. SEC N°43.184/2026, que desde el 26-11-2026 reemplaza a la N°29.935/2019. Va aparte de la memoria explicativa o junto con ella, pero bien identificada.</p>
      ${seg('memo', { vehicular: 'Vías vehiculares', peatonal: 'Peatonal y reunión' })}
      <div class="recq">${checklist(st.memo || 'vehicular')}</div>
      <p class="note">Adjunta también el certificado de aprobación o conformidad de contaminación lumínica de las luminarias que tengan protocolo de certificación vigente (R.E. SEC N°43.184/2026, 4.2.5) y el anexo de luminarias y lámparas (marca, modelo y codificación). Verifica el certificado, sello o código QR de cada una en sec.cl/sello-sec.</p>
      <h3>Eficiencia y mantención</h3>
      <ul class="note">
        <li>Encendido y apagado con fotocelda, reloj de ciclo diario u otro sistema que evite horas de más (DS 2 art. 29 y DS 51 art. 26).</li>
        <li>En horas de poco uso se puede pasar a una clase menor, reduciendo el flujo hasta 50 %, si se cumplen los demás parámetros de esa clase (DS 2 arts. 27 y 28; DS 51 arts. 24 y 25). En las vías con separación el mismo DS 2 se cruza: el art. 27 lo permite y el art. 18 a) no deja instalar nada que baje la luminancia de la clase. Consulta a la SEC antes de proyectarlo ahí.</li>
        <li>Programa de mantenimiento preventivo desde la puesta en servicio (DS 2 arts. 34 y 35; DS 51 arts. 32 y 33). Quien haga la mantención avisa a la distribuidora con 5 días hábiles de anticipación.</li>
      </ul>
      <h3>Contaminación lumínica (DS N°1/2022 del MMA)</h3>
      <ul class="note">
        <li>Reemplazó al DS N°43/2012 y rige en todo el país desde el 19-10-2024.</li>
        <li>Las luminarias peatonales, vehiculares e industriales no emiten hacia arriba: hasta 0,49 cd/klm a 90° y 0 sobre 90° (art. 5 N°1).</li>
        <li>Luz azul (380 a 499 nm): hasta 7 % de la radiancia visible, o 1 % en las áreas de protección especial (art. 5 N°3).</li>
        <li>El tope de 2.700 K (2.200 K en las áreas de protección especial) es solo para la luz blanca del alumbrado ornamental y decorativo, que además se apaga de 00:00 a 07:00 (art. 6).</li>
        <li>En las áreas de protección especial se exige a lo nuevo desde el 19-10-2024. En el resto del país, desde el 19-10-2026; si el titular es una municipalidad, en los proyectos adjudicados desde el 19-10-2029, prorrogable 12 meses (DS N°55/2026 del MMA). Lo ya instalado cumple al recambiarse (lo municipal fuera de esas áreas, en el primer recambio después del 19-10-2029); en las áreas protegidas hay además plazos máximos (art. 11).</li>
      </ul>
    </form>`;
  };
  const save = () => guardarEstado('alumbrado', st);
  host.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (b) { st[b.dataset.k] = b.dataset.v; save(); const y = window.scrollY; render(); window.scrollTo(0, y); } });
  host.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.chk) { st.checks[t.dataset.chk] = t.checked; save(); return; }
    if (t.dataset.k && (t.tagName === 'SELECT' || t.type === 'checkbox')) { st[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value; save(); const y = window.scrollY; render(); window.scrollTo(0, y); }
  });
  host.addEventListener('input', (e) => {
    const t = e.target; if (!t.dataset.k || t.tagName === 'SELECT' || t.type === 'checkbox') return;
    st[t.dataset.k] = t.value; save();
    const pos = t.selectionStart; const k = t.dataset.k; const y = window.scrollY;
    render(); window.scrollTo(0, y);
    const el = host.querySelector(`input[data-k="${k}"]`); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch { /* no aplica */ } }
  });
  render();
}

// ---------- ¿NCh 4/2003 o RIC? ----------
export function vistaNormaAplica(app, setTitle) {
  setTitle('¿NCh 4/2003 o RIC?');
  const st = { obra: 'nueva', permiso: 'otorgado', fecha: '', caducado: false, etapas: false, inicioEtapa: 'si', mop: false, fechaMOP: '', ...(leerEstado().normaAplica || {}) };
  const host = document.createElement('div');
  app.replaceChildren(host);
  const seg = (id, ops) => `<div class="seg">${Object.entries(ops).map(([v, t]) => `<button type="button" data-k="${id}" data-v="${v}" class="${st[id] === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const render = () => {
    const r = queNormaAplica({ ...st, hoy: hoy() });
    const dias = Math.round((new Date(PLAZO_ETAPAS) - new Date(hoy())) / 86400000); // días de calendario
    host.innerHTML = `<form class="calc" autocomplete="off" onsubmit="return false">
      <p class="note">Los pliegos RIC del DS N°8 rigen desde el 12-07-2021. Esta guía resume cuándo un proyecto aún puede terminarse con la NCh Elec. 4/2003, según los oficios de la SEC.</p>
      ${dias >= 0 ? `<p class="warn">Proyectos por etapas: ${dias === 0 ? 'hoy vence el plazo del' : dias === 1 ? 'queda 1 día para el' : `quedan ${dias} días para el`} ${PLAZO_ETAPAS.split('-').reverse().join('-')}. Las etapas sin inicio de obras a esa fecha pasan a los RIC (oficio 338253).</p>` : ''}
      <label class="field"><span>¿Qué vas a declarar?</span></label>${seg('obra', { nueva: 'Obra nueva', modificacion: 'Modificación o ampliación' })}
      ${st.obra === 'nueva' ? `<label class="field"><span>Permiso de edificación</span></label>${seg('permiso', { otorgado: 'Otorgado', solicitado: 'Solo solicitado', ninguno: 'No tiene' })}
        ${st.permiso !== 'ninguno' ? `<label class="field"><span>Fecha en que se ${st.permiso === 'solicitado' ? 'ingresó la solicitud a la DOM' : 'otorgó el permiso'}</span><input type="date" data-k="fecha" value="${esc(st.fecha)}"></label>
          <label class="chk"><input type="checkbox" data-k="caducado" ${st.caducado ? 'checked' : ''}> Las obras no se iniciaron en 3 años o estuvieron paralizadas 3 años (permiso caducado)</label>
          <label class="chk"><input type="checkbox" data-k="etapas" ${st.etapas ? 'checked' : ''}> El permiso dice que es un proyecto por etapas</label>
          ${st.etapas ? `<label class="field"><span>¿La etapa que declaras ya tiene inicio de obras (trazados y excavaciones)?</span></label>${seg('inicioEtapa', { si: 'Sí', no: 'Todavía no' })}` : ''}`
        : `<label class="chk"><input type="checkbox" data-k="mop" ${st.mop ? 'checked' : ''}> Es una obra pública exenta de permiso (cárcel, aeropuerto, obra portuaria, APR, etc.)</label>
          ${st.mop ? '<label class="field"><span>Fecha del decreto o certificado presupuestario, certificado de suficiencia o adjudicación</span><input type="date" data-k="fechaMOP" value="' + esc(st.fechaMOP) + '"></label>' : ''}`}` : ''}
      <section class="result">${r ? `<div class="big">${r.norma === 'NCh4' ? 'NCh Elec. 4/2003' : 'Pliegos RIC (DS N°8)'}</div>
        <p>${esc(r.motivo)}</p>
        ${r.aviso ? `<p class="warn">${esc(r.aviso)}</p>` : ''}
        ${r.docs.length ? `<h4>Adjunta al TE1</h4><ul>${r.docs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        <small class="min">📘 ${r.refs.map(esc).join(' · ')}</small>
        <p class="min"><a href="#/declarar">🗂️ Ver qué pide el TE1 en el e-Declarador</a></p>` : '<p class="placeholder">Ingresa la fecha.</p>'}</section>
      <p class="disclaimer">Guía de apoyo basada en los oficios SEC 9677 y 89015 (2021), 100543 (2021), 120076 (2022), 291953 (2025) y 338253 (2026). Ante dudas de un caso puntual, consulta a la SEC.</p>
    </form>`;
  };
  const save = () => guardarEstado('normaAplica', st);
  const rr = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };
  host.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (b) { st[b.dataset.k] = b.dataset.v; save(); rr(); } });
  host.addEventListener('change', (e) => { const t = e.target; if (t.dataset.k) { st[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value; save(); rr(); } });
  render();
}

// ---------- Empalmes por distribuidora ----------
export function vistaEmpalmes(app, setTitle) {
  setTitle('Empalmes por distribuidora');
  const host = document.createElement('div');
  app.replaceChildren(host);
  host.innerHTML = `<p class="intro">Según el RIC N°01, punto 5.1, el empalme se construye según las normas vigentes y, donde no existan, según el estándar constructivo de cada distribuidora, que debe ser de libre acceso en su sitio web y en sus oficinas. Elige tu distribuidora para abrir su estándar oficial (siempre la versión vigente).</p>
    <form class="calc" onsubmit="return false"><label class="field"><span>Buscar distribuidora</span><input id="dq" type="search" placeholder="Ej: CGE, Enel, Frontel"></label></form>
    <details class="dg-det"><summary>📐 Dónde va la caja de empalme y a qué altura (RIC N°01)</summary>${diagramaEmpalme()}</details>
    <div class="dist-lista" id="dl"></div>
    <p class="disclaimer">Enlaces tomados de la <a href="${PAGINA_EMPALMES_SEC}" data-ext>página de la SEC</a>. Si alguno no abre, revisa ahí el enlace actualizado.</p>`;
  const lista = host.querySelector('#dl'); const q = host.querySelector('#dq');
  const pintar = () => { const t = q.value.trim().toLowerCase(); lista.innerHTML = DISTRIBUIDORAS.filter((d) => !t || d.nombre.toLowerCase().includes(t)).map((d) => `<a href="${esc(d.url)}" data-ext><span><b>${esc(d.nombre)}</b><small>${d.pdf ? 'Estándar de empalmes BT y MT (PDF)' : 'Estándares constructivos de empalmes'}</small></span><span>›</span></a>`).join('') || '<p class="placeholder">No encontré esa distribuidora.</p>'; };
  q.addEventListener('input', pintar);
  enlacesExternos(host);
  pintar();
}

// ---------- Catástrofe Ñuble y Biobío ----------
const ALIMENTADORES_EMERG = [['Hasta 30 m', '—', 'Concéntrico 2×4 mm²'], ['Hasta 50 m', '1', 'Concéntrico 2×6 mm²'], ['Hasta 100 m', '2', 'Preensamblado Al 2×16 mm²'], ['Hasta 150 m', '3', 'Preensamblado Al 2×16 mm²'], ['Hasta 200 m', '4', 'Preensamblado Al 2×25 mm²']];
export function vistaCatastrofe(app, setTitle) {
  setTitle('Catástrofe Ñuble y Biobío');
  app.innerHTML = `<p class="intro">Procedimiento de excepción de la SEC (REX N°37.325 del 20-01-2026) para energizar viviendas de emergencia y viviendas dañadas por los incendios en Ñuble y Biobío. Solo uso habitacional. <b>Rige hasta el 31-12-2026.</b></p>
    <div><a class="hero verif-hero" href="#/verificacion/nueva?tipo=emergF"><span class="ic">🏕️</span><span><b>Anexo F: pruebas mínimas</b><small>Checklist de vivienda de emergencia con PDF y coordenada UTM.</small></span></a>
    <a class="hero verif-hero" href="#/verificacion/nueva?tipo=emergE"><span class="ic">🔥</span><span><b>Anexo E: certificado apta para energización</b><small>Para viviendas existentes con daños menores, con PDF para firmar.</small></span></a></div>
    <details open><summary><b>Caso 1 · Daños mayores: empalme provisional y faena</b></summary><ul class="note">
      <li>La distribuidora habilita un empalme provisional con una instalación de emergencia para faena, con el Anexo B firmado por el propietario.</li>
      <li>Un instalador autorizado la declara como TE1 "Proceso Catástrofe" (Anexo C), con plano o croquis de ubicación y de la instalación.</li>
      <li>Suministro provisional por 18 meses como máximo, renovable una vez por igual plazo (pedido por un instalador en el e-Declarador). Pasa a definitivo con el TE1 de la instalación definitiva (DS 8, art. 16).</li></ul></details>
    <details><summary><b>Caso 2 · Daños mayores: vivienda de emergencia</b></summary><ul class="note">
      <li>La constructora o el instalador ejecuta según el estándar base (Anexo A, I).</li>
      <li>El instalador hace las pruebas del Anexo F. Si cumple, declara el TE1 "Proceso Catástrofe" dentro de <b>5 días hábiles</b> desde las pruebas y la conexión, y avisa a la distribuidora.</li>
      <li>Si no cumple o hay riesgo, deja la vivienda desconectada e informa a SENAPRED.</li></ul></details>
    <details><summary><b>Caso 3 · Daños menores</b></summary><ul class="note">
      <li>Diagnóstico y reparación hechos o supervisados por un instalador autorizado.</li>
      <li>El instalador emite el certificado del Anexo E. La distribuidora tiene <b>10 días hábiles</b> desde que lo recibe para dejar el empalme definitivo.</li></ul></details>
    <details><summary><b>Estándar de la vivienda de emergencia (Anexo A, I)</b></summary><ul class="note">
      <li>4 centros de iluminación mínimo (2 interiores, baño y exterior), interruptores propios, circuito exclusivo de 10 A y tierra en todos los centros. Baño IPX4, exterior IPX5; nada en el volumen 2 (0,6 m de la ducha).</li>
      <li>4 enchufes dobles o triples mínimo (3 en la vivienda, 1 en el baño) en circuito exclusivo de 10 A, o 16 A con módulos 10/16 A.</li>
      <li>Moldura o tubo de 16 mm mínimo; prohibido tubo no metálico al sol salvo que esté aprobado y marcado para eso.</li>
      <li>Unipolares con colores RIC: 1,5 mm² en iluminación y 2,5 mm² en enchufes (THHN, H07V-U, H07Z1-U o RV-K).</li>
      <li>TDA de 8 puestos: general 20 A curva C, diferencial 2×25 A 30 mA, iluminación 10 A (B o C), enchufes 10 o 16 A (C), barras de distribución y de tierra. Se permite rotular con lápiz permanente.</li>
      <li>Barra copperweld 5/8" × 1 m con tierra de protección y de servicio de 4 mm², neutralización (TN-S) antes del diferencial, camarilla accesible y chicote para medir.</li>
      <li>Caja de conexión exterior IP54 de 100 × 100 mm o más, bajo el alero y fuera del alcance de niños; conductor RV-K de 4 mm² (F, N y T) desde el TDA con 20 cm dentro de la caja.</li></ul></details>
    <details><summary><b>Empalme provisional e instalación de faena (Anexo A, II)</b></summary><ul class="note">
      <li>Empalme A-6 con automático de 25 A curva C o D, en estándar definitivo pero conectado como provisional, a no más de 15 m del acceso.</li>
      <li>Poste de 5 m: madera de 6" o fierro de 3" (redondo o cuadrado, 3 mm de espesor, tapa soldada y pintura anticorrosiva), enterrado 1 m con hormigón. Caja metálica aterrizada.</li>
      <li>Faena en el mismo poste: tablero intemperie y 2 enchufes dobles. Opción a: general 16 A C + diferencial 2×25 A 30 mA y enchufes 10/16 A. Opción b: un 10 A C por enchufe + diferencial general 2×25 A 30 mA. Conexiones de 2,5 mm² mínimo.</li>
      <li>Misma puesta a tierra que la vivienda de emergencia (barra 5/8" × 1 m, 4 mm², TN-S).</li></ul></details>
    <details><summary><b>Alimentadores aéreos (Anexo A, III)</b></summary>
      <table class="grid"><tr><th>Largo</th><th>Postes</th><th>Conductor</th></tr>${ALIMENTADORES_EMERG.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>
      <ul class="note"><li>Postes de paso de madera de 6" o metálicos de 3" × 3 mm, enterrados 1 m con hormigón, altura libre de 5 m.</li>
      <li>Conductor a 4 m del suelo como mínimo (4,5 m con tránsito de camiones; 3 m junto a un muro sin ventanas). Llegada a la fachada a 3 m o con mástil.</li>
      <li>Sobre 200 m: un poste cada 50 m o fracción y sección por caída de tensión. Hasta 4 alimentadores por poste dentro de una misma propiedad.</li></ul></details>
    <details><summary><b>TE1 "Proceso Catástrofe" (Anexo C)</b></summary><ul class="note">
      <li>En "Información adicional emergencia" marca "Sí" en procedimiento especial, indica si te contrató la distribuidora o un particular y qué distribuidora energiza.</li>
      <li>"Conectado a": Vivienda provisoria de emergencia o Instalación de emergencia para faena. Cada vivienda cuenta como una instalación.</li>
      <li>Potencias de climatización, computación, subestación, generación y respaldo van en 0.</li>
      <li>Adjunta solo el plano o croquis (con coordenadas si es rural y sin número) y el Anexo F. No se exige el valor de la puesta a tierra ni los datos del instrumento.</li></ul></details>
    <p class="disclaimer">Resumen del procedimiento publicado por la SEC. Revisa siempre el documento oficial vigente.</p>`;
}

// ---------- Preparar TE1, TE2 o TE3 en e-Declarador ----------
const LINK_ADJ = { 'Planos en DWG o PDF, con diagrama unilineal y cuadro de datos del sistema': '#/instalacion-fv', 'Informe Visual de Instalación y Verificación (IVIV): fotos georreferenciadas de la instalación terminada': '#/iviv/nuevo', 'Memoria explicativa en PDF (desde 10 kW)': '#/memoria', 'Memoria explicativa': '#/memoria', 'Informe de verificación inicial': '#/verificacion/nueva?tipo=inicial', 'Informe de puesta a tierra': '#/verificacion/nueva?tipo=spt' };
export function vistaDeclarar(app, setTitle) {
  setTitle('Preparar declaración SEC');
  const st = { tramite: 'TE1', potencia: '', destino: '', giro: '', edificio: false, reunion: false, explosivos: false, empalmeMT: false, nch4: false, fechaDoc: '', viviendaSocial: false, profesional: false, generacion: false, apoyo: false, solar: false, clase: '', chk: {}, gda: true, potInversa: false, bess: false, kwh: '', quimica: 'litio', te4tipo: 'fv', chk4: {}, ...(leerEstado().declarar || {}) };
  st.chk = st.chk || {}; st.chk4 = st.chk4 || {};
  const host = document.createElement('div');
  app.replaceChildren(host);
  const seg = (id, ops) => `<div class="seg">${Object.entries(ops).map(([v, t]) => `<button type="button" data-k="${id}" data-v="${v}" class="${st[id] === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const chk = (k, t) => `<label class="chk"><input type="checkbox" data-k="${k}" ${st[k] ? 'checked' : ''}> ${t}</label>`;
  const sel = (k, lista, ph) => `<select data-k="${k}"><option value="">${ph}</option>${lista.map((x) => `<option ${st[k] === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  const render = () => {
    const r = planDeclaracion(st);
    const t = st.tramite;
    host.innerHTML = `<form class="calc" autocomplete="off" onsubmit="return false">
      <p class="note">Revisa qué te va a preguntar el e-Declarador y qué archivos debes tener listos antes de empezar, según los instructivos SEC para declarar con los pliegos RIC (DS N°8).</p>
      <label class="field"><span>Trámite</span></label>${seg('tramite', { TE1: 'TE1 Interior', TE2: 'TE2 Alumbrado', TE3: 'TE3 Cerco', TE4: 'TE4 Generación' })}
      ${t !== 'TE3' ? `<label class="field"><span>${t === 'TE4' ? 'Potencia del generador (kW)' : 'Potencia declarada (kW)'}</span><input inputmode="decimal" data-k="potencia" value="${esc(st.potencia)}" placeholder="Ej: 12"></label>` : ''}
      ${t !== 'TE2' && t !== 'TE4' ? `<label class="field"><span>Destino de la propiedad</span>${sel('destino', DESTINOS, 'Vivienda, comercio u otro no listado')}</label>` : ''}
      ${t === 'TE1' ? `<label class="field"><span>Giro específico</span>${sel('giro', GIROS, 'Elige el giro')}</label>
        ${chk('edificio', 'Edificio o conjunto habitacional')}${chk('reunion', 'Local de reunión de personas')}${chk('explosivos', 'Tiene ambientes explosivos')}${chk('empalmeMT', 'Conectada por empalme de media tensión')}${chk('generacion', 'Tiene generación propia (grupo electrógeno u otra)')}
        ${chk('nch4', 'Se diseñó con la NCh Elec. 4/2003 (tiene permiso o solicitud anterior al 12-07-2021)')}
        ${st.nch4 ? `<label class="field"><span>Fecha del permiso o solicitud</span><input type="date" data-k="fechaDoc" value="${esc(st.fechaDoc)}"></label><p class="min"><a href="#/norma-aplica">⚖️ Revisar si de verdad aplica la NCh 4/2003</a></p>` : ''}
        ${chk('viviendaSocial', 'Proyecto de vivienda social')}${chk('profesional', 'Declaro como profesional (arquitecto o constructora)')}` : ''}
      ${t === 'TE2' ? `${chk('apVehicular', 'Alumbra vías vehiculares')}${chk('apPeatonal', 'Alumbra veredas, vías peatonales, plazas o pasarelas')}${chk('empalmeMT', 'Alguna luminaria o circuito sale de un empalme MT')}${chk('apoyo', 'Hay luminarias en postes de la distribuidora')}${chk('solar', 'Luminarias LED solares (autoenergizadas)')}<p class="min"><a href="#/alumbrado">🛣️ Clases y memoria de alumbrado</a></p>` : ''}
      ${t === 'TE4' ? `${chk('gda', 'Hice la solicitud de conexión en la plataforma GDA')}<p class="min"><a href="#/conexion-nb">🔆 Ver plazos y formularios de la conexión net billing</a></p>${chk('potInversa', 'Tiene protección de potencia inversa')}${chk('empalmeMT', 'Conectado a empalme de media tensión')}${chk('bess', 'Tiene almacenamiento en baterías')}
        ${st.bess ? `<label class="field"><span>Capacidad de las baterías (kWh)</span><input inputmode="decimal" data-k="kwh" value="${esc(st.kwh)}" placeholder="Ej: 10"></label>${seg('quimica', { litio: 'Litio', plomo: 'Plomo ácido' })}` : ''}
        <p class="min"><a href="#/instalacion-fv">☀️ Calcular el sistema FV</a> · <a href="#/iviv/nuevo">📸 Hacer el IVIV</a></p>` : ''}
      ${(t === 'TE1' && st.explosivos) || t === 'TE2' || t === 'TE4' || (t !== 'TE2' && t !== 'TE4' && st.destino === 'Ambientes explosivos') ? `<label class="field"><span>Tu clase de instalador</span></label>${seg('clase', { A: 'A', B: 'B', C: 'C', D: 'D' })}` : ''}
      <section class="result">
        <div class="big">${esc(TRAMITES_TE[t])}</div>
        ${r.avisos.filter((a) => a.tipo === 'error').map((a) => `<p class="warn">⛔ ${esc(a.texto)}</p>`).join('')}
        <h4>📎 Adjuntos</h4><ul class="decl-adj">${r.adjuntos.map((a) => `<li class="${a.obligatorio ? 'si' : 'no'}"><b>${a.obligatorio ? '✅' : '➖'} ${LINK_ADJ[a.nombre] && a.obligatorio ? `<a href="${LINK_ADJ[a.nombre]}">${esc(a.nombre)}</a>` : esc(a.nombre)}</b><small>${esc(a.motivo)}</small></li>`).join('')}</ul>
        <h4>📝 Lo que te pregunta el formulario</h4><table class="ap-req">${r.campos.map((c) => `<tr><td>Paso ${c.paso} · ${esc(c.campo)}</td><td>${esc(c.valor)}</td></tr>`).join('')}</table>
        ${r.avisos.filter((a) => a.tipo !== 'error').map((a) => `<p class="${a.tipo === 'warn' ? 'warn' : 'note'}">${esc(a.texto)}</p>`).join('')}
      </section>
      ${t === 'TE4' && st.empalmeMT ? `<details class="decl-chk"><summary><b>⚡ Ajustes de la protección RI en MT</b></summary>
        <p class="note">Si el fabricante no declara los ajustes en MT, el instalador puede hacer una declaración jurada simple con: los ajustes del inversor o RI centralizada, el manual del fabricante (en español o inglés) con las páginas donde aparecen, que la RI integrada tiene contraseña o la centralizada estará sellada (art. 5-13), el tiempo de detección de isla de máximo 2 s (art. 5-14), la reconexión gradual (art. 5-16) y el rango de factor de potencia (art. 5-18).</p>
        <table class="ap-req"><tr><td><b>Rango</b></td><td><b>Tiempo de despeje</b></td></tr>${AJUSTES_RI_MT.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
        <p class="min">${esc(RECONEXION_RI)}</p></details>` : ''}
      ${t === 'TE4' ? (() => { const k = st.te4tipo in CHECKS_TE4 ? st.te4tipo : 'fv'; const ck = CHECKS_TE4[k]; const marc = st.chk4[k] || {}; const tot = totalItemsTE4(k); const ok = Object.values(marc).filter(Boolean).length; return `<details class="decl-chk" ${st.te4abierto ? 'open' : ''}><summary><b>✔️ Autorrevisión: checklist SEC del TE4</b> <small>${ok} de ${tot}</small></summary>
        ${seg('te4tipo', { fv: 'FV string o central', micro: 'Microinversor', cogen: 'Cogeneración', gral: 'Otras ERNC' })}
        <p class="note">Puntos que revisa la SEC al pre-fiscalizar un TE4 (${esc(ck.titulo)}, planilla ${ck.version}). Las referencias citan la numeración RGR de esa versión.</p>
        ${ck.secciones.map(([tit, it]) => `<h4>${esc(tit)}</h4>${it.map(([id, tx, ref]) => `<label class="chk"><input type="checkbox" data-chk4="${id}" ${marc[id] ? 'checked' : ''}> <span class="pre"><b>${id}</b> ${esc(tx)}${ref ? `<small class="min">${esc(ref)}</small>` : ''}</span></label>`).join('')}`).join('')}
        <button type="button" class="btn ghost" data-a="limpiar4">Desmarcar todo</button></details>`; })() : ''}
      ${t === 'TE1' && !st.nch4 ? (() => { const tot = totalItemsHabitacional(); const ok = Object.values(st.chk).filter(Boolean).length; return `<details class="decl-chk"><summary><b>✔️ Autorrevisión: checklist SEC de casa habitacional (DS 8)</b> <small>${ok} de ${tot}</small></summary>
        <p class="note">Son los mismos puntos que revisa la SEC en la fiscalización de un TE1 habitacional. Márcalos antes de declarar.</p>
        ${CHECK_HABITACIONAL.map(([n, tit, it]) => `<h4>${n}. ${esc(tit)}</h4>${it.map(([id, tx, ref]) => `<label class="chk"><input type="checkbox" data-chk="${id}" ${st.chk[id] ? 'checked' : ''}> <span><b>${id}</b> ${esc(tx)}${ref ? ` <small class="min">${esc(ref)}</small>` : ''}</span></label>`).join('')}`).join('')}
        <button type="button" class="btn ghost" data-a="limpiar">Desmarcar todo</button></details>`; })() : ''}
      <section class="decl-links"><h4>🔗 Enlaces oficiales SEC</h4>
        <a class="hero" href="${INGRESO_EDECLARADOR}" data-ext><span class="ic">🖥️</span><span><b>Ingresar al e-Declarador</b><small>Con tu RUT y contraseña de la SEC</small></span></a>
        <div class="dist-lista">${(CHECKLISTS_SEC[t === 'TE1' && st.nch4 ? 'TE1N4' : t] || []).map(([n, u]) => `<a href="${esc(u)}" data-ext><span><b>Checklist ${esc(n)}</b><small>${t === 'TE1' ? (st.nch4 ? 'TE1 NCh 4/2003' : 'TE1 DS 8') : t} · el que usa la SEC al revisar (${/\.xls$/.test(u) ? 'Excel' : 'PDF'})</small></span><span>›</span></a>`).join('')}
        ${DOCS_EDECLARADOR.map((x) => `<a href="${esc(x.url)}" data-ext><span><b>${esc(x.t)}</b><small>PDF de la SEC</small></span><span>›</span></a>`).join('')}
        <a href="${PAGINA_EDECLARADOR}" data-ext><span><b>Página e-Declarador de la SEC</b><small>Registro, pasos y todos los checklists</small></span><span>›</span></a></div>
        <p class="min">Consultas sobre los formularios: <b>${CORREO_TE1}</b></p></section>
      <p class="disclaimer">Basado en los instructivos SEC de declaración TE1, TE2 y TE3 bajo los RIC, el instructivo para TE1 con NCh 4/2003, el Manual del Usuario Declarador (13-01-2022), el RIC N°18 6.2.1 y la R.E. 12.397/2016. El e-Declarador puede cambiar: si algo no calza, manda lo que pida la plataforma.</p>
    </form>`;
  };
  const save = () => guardarEstado('declarar', st);
  const rr = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };
  host.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (b) { st[b.dataset.k] = b.dataset.v; save(); rr(); } });
  host.addEventListener('click', (e) => { if (e.target.closest('[data-a="limpiar"]')) { st.chk = {}; save(); rr(); } if (e.target.closest('[data-a="limpiar4"]')) { st.chk4[st.te4tipo] = {}; save(); rr(); } });
  host.addEventListener('toggle', (e) => { if (e.target.matches?.('details.decl-chk') && e.target.querySelector('[data-chk4]')) { st.te4abierto = e.target.open; save(); } }, true);
  host.addEventListener('change', (e) => { const c = e.target.dataset.chk4; if (c) { const k = st.te4tipo; st.chk4[k] = st.chk4[k] || {}; st.chk4[k][c] = e.target.checked; save(); const d = e.target.closest('details'); const sm = d?.querySelector('summary small'); if (sm) sm.textContent = `${Object.values(st.chk4[k]).filter(Boolean).length} de ${totalItemsTE4(k)}`; } });
  host.addEventListener('change', (e) => { const c = e.target.dataset.chk; if (c) { st.chk[c] = e.target.checked; save(); const sm = host.querySelector('.decl-chk summary small'); if (sm) sm.textContent = `${Object.values(st.chk).filter(Boolean).length} de ${totalItemsHabitacional()}`; } });
  host.addEventListener('change', (e) => { const t = e.target; if (t.dataset.k && t.dataset.k !== 'potencia' && t.dataset.k !== 'kwh') { st[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value; save(); rr(); } });
  host.addEventListener('input', (e) => { const t = e.target; if (t.dataset.k === 'potencia' || t.dataset.k === 'kwh') { const k = t.dataset.k; st[k] = t.value.replace(',', '.'); save(); const pos = t.selectionStart; rr(); const i = host.querySelector(`[data-k="${k}"]`); i.focus(); try { i.setSelectionRange(pos, pos); } catch { /* */ } } });
  enlacesExternos(host);
  render();
}

// ---------- Proceso de conexión net billing (Ley 21.118 y DS N°57/2019) ----------
export function vistaConexionNB(app, setTitle) {
  setTitle('Conexión net billing');
  const st = { tipo: 'individual', rsi: false, fv: true, red: 'BT', kwMod: '', kwInv: '', iny: '', cip: '', iep: '', empalmeKw: '', pctTrafo: '', pctAlim: '', inversor: true, conSuministro: false, modRed: false, redesNuevas: false, rural: false, tercero: false, sinFines: false, ...(leerEstado().conexionNB || {}) };
  const host = document.createElement('div');
  app.replaceChildren(host);
  const seg = (id, ops) => `<div class="seg">${Object.entries(ops).map(([v, t]) => `<button type="button" data-k="${id}" data-v="${v}" class="${String(st[id]) === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const chk = (k, t) => `<label class="chk"><input type="checkbox" data-k="${k}" ${st[k] ? 'checked' : ''}> ${t}</label>`;
  const inp = (k, t, ph) => `<label class="field"><span>${t}</span><input inputmode="decimal" data-k="${k}" value="${esc(st[k])}" placeholder="${ph}"></label>`;
  const render = () => {
    const kw = capacidadInstalada(num(st.kwMod), num(st.kwInv));
    const d = { ...st, kw, iny: num(st.iny), cip: num(st.cip), iep: num(st.iep), empalmeKw: num(st.empalmeKw), pctTrafo: num(st.pctTrafo), pctAlim: num(st.pctAlim) };
    const p = planConexion(d);
    const ex = p.expeditivo;
    host.innerHTML = `<p class="intro">Trámite con la distribuidora para inyectar excedentes (Ley 20.571 y Ley 21.118, reglamento DS N°57/2019). Va antes y después del TE4. Se hace en línea en el portal Generación Ciudadana de la SEC.</p>
    <form class="calc" autocomplete="off" onsubmit="return false">
      <label class="field"><span>Tipo de solicitud</span><select data-k="tipo">${Object.entries(TIPOS_SOLICITUD).map(([k, v]) => `<option value="${k}" ${st.tipo === k ? 'selected' : ''}>${esc(v.t)}</option>`).join('')}</select></label>
      <label class="field"><span>Conexión</span></label>${seg('red', { BT: 'Baja tensión', MT: 'Media tensión' })}
      ${inp('kwMod', 'Potencia de los módulos o generadores (kW)', 'Ej: 6,6')}
      ${inp('kwInv', 'Potencia del inversor (kW)', 'Ej: 6')}
      ${kw ? `<p class="note">Capacidad instalada: <b>${fmt(kw, 2)} kW</b> (la menor entre generadores e inversor, nota 6 del formulario SC).</p>` : ''}
      ${inp('empalmeKw', 'Capacidad del empalme (kW)', 'Ej: 8,8')}
      ${chk('fv', 'Es fotovoltaico')}${chk('inversor', 'Se conecta por inversor')}
      ${chk('rsi', 'Ya tengo la Respuesta a la Solicitud de Información (RSI)')}
      ${st.rsi ? `${inp('cip', 'CIP informada (kW)', 'Ej: 10')}${inp('iep', 'IEP informada (kW)', 'Ej: 10')}${inp('iny', 'Inyección que pedirás (kW)', 'Ej: 6')}` : ''}
      ${st.red === 'BT' ? inp('pctTrafo', 'Generación en el transformador, contando la tuya (% de su capacidad)', 'Ej: 8') : inp('pctAlim', 'Generación en el alimentador, contando la tuya (% de su capacidad)', 'Ej: 5')}
      ${chk('conSuministro', 'Pido a la vez el suministro o el aumento de empalme')}
      ${st.tipo === 'habitacional' ? chk('modRed', 'Para darle suministro hay que modificar la red o diseñar redes nuevas') : ''}
      ${chk('rural', 'La comuna es de densidad muy baja para la distribuidora (norma técnica de distribución)')}${chk('tercero', 'Firma un tercero por el propietario (instalador o representante)')}${chk('sinFines', 'Persona jurídica sin fines de lucro')}
      <section class="result">
        <div class="big">${p.caso ? `Caso ${p.caso} · ${p.dias} días hábiles` : d.rsi ? 'Falta la CIP' : 'Caso 3 o 4'}</div>
        ${p.caso ? `<p>${esc(CASOS[p.caso].t)}</p>` : ''}
        ${p.avisos.map((a) => `<p class="warn">${esc(a)}</p>`).join('')}
        <h4>${ex.seguro ? '✅ Cumple los criterios del proceso expeditivo' : ex.cumple ? '❔ Proceso expeditivo: faltan datos' : '⚠️ No cumple el proceso expeditivo'}</h4>
        ${ex.seguro ? '' : `<ul>${(ex.cumple ? ex.faltan.map((f) => `Falta ${f}.`) : ex.fallas).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`}
        <h4>Formularios</h4><ul>${p.formularios.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
        <h4>Adjuntos de la SC</h4><ul>${p.adjuntos.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
        <h4>Antecedentes de la NC (art. 27)</h4><ul>${p.adjuntosNC.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
        <p class="note">💰 ${esc(p.pago)}</p>
        <p class="min"><a href="#/declarar">🗂️ Preparar el TE4</a></p>
        <p class="min"><a href="#/v2g">🔁 Si el que inyecta es un vehículo eléctrico (V2G)</a></p>
      </section>
    </form>
    <details><summary><b>Etapas del proceso</b></summary><ol class="note">${PASOS.map(([k, t, x]) => `<li><b>${esc(k)} · ${esc(t)}.</b> ${esc(x)}</li>`).join('')}</ol></details>
    <details><summary><b>Vigencias y prórrogas</b></summary><ul class="note">${VIGENCIA_SC.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>
    <details><summary><b>Criterios del proceso expeditivo</b></summary><ul class="note">${EXPEDITIVO.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><p class="note">Todos deben cumplirse a la vez (norma técnica de conexión 2019, «Proceso Expeditivo»). Aunque no se cumplan, la distribuidora puede usarlo según las características del EG y de la red. Si estás en BT con un transformador de uso exclusivo, se te aplican las exigencias de un EG conectado en MT.</p></details>
    <details><summary><b>Casos y plazos de respuesta a la SC</b></summary><table class="grid"><tr><th>Caso</th><th>Días hábiles</th><th>Cuándo</th></tr>${Object.entries(CASOS).map(([k, c]) => `<tr><td>${k}</td><td>${k === '4' ? '20 (30 con densidad muy baja)' : c.dias}</td><td>${esc(c.t)}</td></tr>`).join('')}</table></details>
    <details><summary><b>Poder simple</b></summary><ul class="note">${PODER_SIMPLE.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>
    <div class="dist-lista"><a href="${PORTAL_GC}" data-ext><span><b>Portal Generación Ciudadana (SEC)</b><small>Formularios, trámite en línea e instaladores</small></span><span>›</span></a></div>
    <p class="disclaimer">Resumen del reglamento DS N°57/2019, de la norma técnica de conexión de 2019 y de la plataforma de la SEC. Los artículos citados sin otra norma son del DS N°57. Los números de formulario y de anexo son los de los formularios en PDF de la SEC; en la plataforma se llenan en línea.</p>`;
  };
  const save = () => guardarEstado('conexionNB', st);
  const rr = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };
  host.addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (b) { st[b.dataset.k] = b.dataset.v; save(); rr(); } });
  host.addEventListener('change', (e) => { const t = e.target; if (t.dataset.k) { st[t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value; save(); rr(); } });
  enlacesExternos(host);
  render();
}
