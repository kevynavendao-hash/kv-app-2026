// Interfaz de "Nueva instalación fotovoltaica": un sistema conectado a la red (net billing) según las
// instrucciones técnicas RGR N°01/2024 (trámite TE4) y RGR N°02/2024 (diseño y ejecución) de la SEC.
import * as FV from './fv.js';
import { crearCotizacionCon } from './cotizaciones.js';
import * as MF from './modelos-fv.js';
import { unilinealFVRed, unilinealFVAislada } from './unilineal-fv.js';
import { svgTableroFV } from './tableros-fv.js';
import { htmlVerificacion } from './ric02.js';
import { exportarSvgPng } from './exportar-svg.js';
import * as QH from './que-hacer.js';
import { SECCIONES_MM2 } from './calc.js';
import { botonEjemplo, marcarEjemplo } from './ejemplos-ui.js';

const fmt = (x, d = 2) => (x == null || !Number.isFinite(x) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }));
const num = (v) => {
  if (v == null) return null;
  const s = String(v).trim().replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const coma = (x) => String(x).replace('.', ',');
const ok = (b, si = 'Cumple', no = 'No cumple') => (b == null ? '' : `<span class="badge ${b ? 'ok' : 'bad'}">${b ? si : no}</span>`);
const ref = (t) => `<p class="ref">📘 ${t}</p>`;

const PANEL_TXT = Object.fromEntries(Object.entries(FV.PANEL_DEFECTO).map(([k, v]) => [k, coma(v)]));
const invTxt = (tri) => Object.fromEntries(Object.entries(tri ? FV.INVERSOR_DEFECTO_TRI : FV.INVERSOR_DEFECTO).map(([k, v]) => [k, coma(v)]));
const CAMPOS_INV = ['Vmax', 'mpptMin', 'mpptMax', 'ImaxMppt', 'nMppt'];
// Campos que llena cada modelo de la lista (al editarlos a mano, el modelo vuelve a "escribir a mano")
const DE_MODELO = { panel: FV.CAMPOS_PANEL, inversor: FV.CAMPOS_INVERSOR };
const CLAVE_MODELO = { panel: 'modeloPanel', inversor: 'modeloInv' };

const VACIO = (sistema = 'mono') => ({
  kWhMes: '', ciudad: 'Santiago', hsp: '', lat: '', incl: '', orient: 'N', az: '', cobertura: '100', pr: '80', sistema, Iempalme: '',
  modeloPanel: '', ...PANEL_TXT, modeloInv: '', Pac: '', Iac: '', IscMppt: '', ...invTxt(sistema === 'tri'), inyeccionDC: false,
  Tmin: '-5', Tcel: '70', Tcc: '60', Ldc: '20', Lac: '15', metodoAC: 'B1',
  // Off-grid (ITG RIC N°9.1)
  tipo: 'red', Psim: '', autonomia: '2', Vbanco: '48', quimica: 'litio', VmaxCtrl: '', hspDiseno: '', prA: '70', LacA: '2',
});
// Campos que pueden faltar en un estado guardado con una versión anterior
const DEF_AISLADA = { Tcc: '60', tipo: 'red', Psim: '', autonomia: '2', Vbanco: '48', quimica: 'litio', VmaxCtrl: '', hspDiseno: '', prA: '70', LacA: '2' };

const EJEMPLOS = {
  casa: {
    txt: 'Casa en Santiago que consume 350 kWh al mes, empalme monofásico de 25 A, paneles a 20 m del inversor y tablero a 15 m.',
    datos: { ...VACIO('mono'), kWhMes: '350', ciudad: 'Santiago', Iempalme: '25', Ldc: '20', Lac: '15' },
  },
  aislada: {
    txt: 'Parcela en Chillán sin red que consume 150 kWh al mes y usa como máximo 2,5 kW a la vez, con baterías de litio de 48 V para 2 días.',
    datos: { ...VACIO('mono'), tipo: 'aislada', kWhMes: '150', ciudad: 'Chillán', Psim: '2,5', Vbanco: '48', quimica: 'litio', autonomia: '2', Ldc: '10', LacA: '2' },
  },
  comercio: {
    txt: 'Local comercial en Rancagua que consume 2.400 kWh al mes, empalme trifásico de 63 A, paneles a 35 m del inversor y tablero a 40 m.',
    datos: { ...VACIO('tri'), kWhMes: '2400', ciudad: 'Rancagua', Iempalme: '63', Ldc: '35', Lac: '40', Tmin: '-5' },
  },
};

const TEMPS_MIN = [15, 10, 5, 2, 0, -2, -5, -8, -10, -12, -15, -20, -25];
const METODOS_AC = [['B1', 'Tubería adosada a muro o bandeja'], ['A1', 'Tubería embutida'], ['D1', 'Ducto enterrado'], ['E', 'Cable multiconductor al aire o en escalerilla']];

// Parámetros numéricos para FV.fvInstalacion
// Radiación mensual del Explorador Solar, si se pegó
export const explorador = (s) => { const r = FV.leerMensual(s.es12); return r && !r.error ? r : null; };

export function paramsFV(s) {
  const es = explorador(s);
  const esH = es && s.esPlano !== 'inclinado' ? es.prom : null;
  return {
    hspPlano: es && s.esPlano === 'inclinado' ? es.prom : null,
    kWhMes: num(s.kWhMes), ciudad: s.ciudad === 'otra' ? null : s.ciudad, hsp: esH ?? (s.ciudad === 'otra' ? num(s.hsp) : null), lat: s.ciudad === 'otra' && num(s.lat) != null ? Math.abs(num(s.lat)) : null,
    incl: num(s.incl), az: FV.azimutDe(s.orient || 'N', num(s.az)),
    cobertura: num(s.cobertura) ?? 100, pr: num(s.pr) ?? 80, sistema: s.sistema, Iempalme: num(s.Iempalme),
    panel: { Wp: num(s.Wp), Voc: num(s.Voc), Vmp: num(s.Vmp), Isc: num(s.Isc), Imp: num(s.Imp), coefVoc: num(s.coefVoc), coefP: num(s.coefP), Irev: num(s.Irev), area: num(s.area) },
    inversor: { Pac: num(s.Pac), Iac: num(s.Iac), Vmax: num(s.Vmax), mpptMin: num(s.mpptMin), mpptMax: num(s.mpptMax), ImaxMppt: num(s.ImaxMppt), IscMppt: num(s.IscMppt), nMppt: num(s.nMppt) },
    inyeccionDC: !!s.inyeccionDC, sinSeccInv: !!s.sinSeccInv, Tmin: num(s.Tmin) ?? -5, Tcel: num(s.Tcel) ?? 70, Tcc: num(s.Tcc) ?? 60, Ldc: num(s.Ldc), Lac: num(s.Lac), metodoAC: s.metodoAC || 'B1',
  };
}

// Parámetros numéricos para FV.fvAislada
export function paramsFVAislada(s) {
  const b = paramsFV(s);
  return {
    kWhMes: b.kWhMes, ciudad: b.ciudad, hsp: b.hsp, lat: b.lat, incl: b.incl, az: b.az, panel: b.panel, Tmin: b.Tmin, Tcel: b.Tcel, Tcc: b.Tcc, Ldc: b.Ldc, metodoAC: b.metodoAC,
    Psim: num(s.Psim), autonomia: num(s.autonomia) ?? 2, Vbanco: num(s.Vbanco) ?? 48, quimica: s.quimica || 'litio',
    VmaxCtrl: num(s.VmaxCtrl), hspDiseno: num(s.hspDiseno) ?? (explorador(s) && s.esPlano === 'inclinado' ? explorador(s).min : null), pr: num(s.prA) ?? 70, Lac: num(s.LacA) ?? 2,
  };
}

function resumenES(s) {
  const r = FV.leerMensual(s.es12);
  if (!r) return '';
  if (r.error) return `⚠️ ${r.error}`;
  return `✅ Promedio anual ${fmt(r.prom, 2)} kWh/m² día (${fmt(r.anual, 0)} kWh/m² al año) · mes de menos sol: ${r.mesMin}, ${fmt(r.min, 2)}.${s.esPlano === 'inclinado' ? ' Se usa directo sobre los paneles.' : ' Se proyecta sobre los paneles con su inclinación.'}`;
}

// Pestañas compartidas entre "Nueva instalación" (consumo) y la fotovoltaica
export const pestanasInstalacion = (activa) => `<nav class="tabs" aria-label="Tipo de instalación">
  <a href="#/instalacion" class="${activa === 'consumo' ? 'on' : ''}">🏠 Instalación de consumo</a>
  <a href="#/instalacion-fv" class="${activa === 'fv' ? 'on' : ''}">☀️ Fotovoltaica</a></nav>`;

export function vistaFV(app, state, save, setTitle) {
  state.fv ??= VACIO(state.instalacion?.sistema === 'tri' ? 'tri' : 'mono');
  const s = state.fv;
  for (const [k, v] of Object.entries(DEF_AISLADA)) s[k] ??= v;
  const aislada = () => s.tipo === 'aislada';
  setTitle('Instalación fotovoltaica');
  // Inclinación y orientación que vienen de la calculadora de ángulo
  let desdeAngulo = false;
  if (state.fvDesdeAngulo) {
    const d = state.fvDesdeAngulo;
    Object.assign(s, { ciudad: d.ciudad, incl: d.incl, orient: d.orient || 'N', az: d.az || '' }, d.ciudad === 'otra' ? { lat: d.lat, hsp: d.hsp } : {});
    s._ej = null; delete state.fvDesdeAngulo; save(); desdeAngulo = true;
  }
  const modeloSelect = (tipo, label) => {
    const k = CLAVE_MODELO[tipo];
    const id = s[k] || '';
    const ops = MF.opcionesModelo(state, tipo, tipo === 'inversor' ? s.sistema : null);
    const accion = id.startsWith('u:')
      ? `<div class="modelo-acc"><button type="button" class="ghost" data-borrar-modelo="${tipo}">🗑 Quitar «${esc(MF.nombreModelo(state, tipo, id))}» de mi lista</button></div>`
      : id ? '' : `<div class="modelo-acc"><span>¿Usas seguido este ${tipo}? Guárdalo en tu lista:</span><div class="fila"><input data-nombre-modelo="${tipo}" placeholder="Nombre, ej: ${tipo === 'panel' ? 'Panel X 550 W' : 'Inversor X 5 kW'}" aria-label="Nombre del ${tipo}"><button type="button" data-guardar-modelo="${tipo}">💾 Guardar</button></div><small class="modelo-msg"></small></div>`;
    return { sel: `<label class="field"><span>${label}</span><select data-modelo="${tipo}">${ops.map(([v, l]) => `<option value="${esc(v)}" ${id === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><small>Elige uno de la lista para llenar los datos de su ficha, o escríbelos a mano.</small></label>`, accion };
  };

  const campo = (k, label, extra = {}) => `<label class="field"><span>${label}</span><input data-g="${k}" inputmode="decimal" value="${esc(s[k])}"${extra.ph ? ` placeholder="${esc(extra.ph)}"` : ''}>${extra.hint ? `<small>${extra.hint}</small>` : ''}</label>`;
  const select = (k, label, opciones, hint) => `<label class="field"><span>${label}</span><select data-g="${k}">${opciones.map(([v, l]) => `<option value="${esc(v)}" ${String(s[k]) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>${hint ? `<small>${hint}</small>` : ''}</label>`;

  const render = () => {
    const mp = modeloSelect('panel', 'Modelo de panel');
    const mi = modeloSelect('inversor', `Modelo de inversor ${s.sistema === 'tri' ? 'trifásico' : 'monofásico'}`);
    const pac = num(s.kWhMes) && FV.inversorSugerido(FV.dimensionarPaneles({ kWhMes: num(s.kWhMes) || 0, hsp: FV.ciudad(s.ciudad)?.[2] || num(s.hsp) || 4.5, Wp: num(s.Wp) || 550, pr: (num(s.pr) || 80) / 100, cobertura: num(s.cobertura) || 100 }).kWp);
    app.innerHTML = `${pestanasInstalacion('fv')}
      <label class="field"><span>Tipo de sistema</span><div class="seg">${[['red', '🔌 Conectado a la red (on-grid)'], ['aislada', '🔋 Aislado (off-grid)']].map(([k, l]) => `<button type="button" data-seg="tipo" data-val="${k}" class="${s.tipo === k ? 'on' : ''}">${l}</button>`).join('')}</div></label>
      ${aislada()
    ? `<p class="intro">Sistema fotovoltaico aislado de la red, con baterías. Con el consumo, la potencia que se usa a la vez y el lugar dimensiono los paneles para el mes de menos sol, el controlador de carga, el banco de baterías y el inversor aislado, con sus protecciones de CC y CA según la ITG RIC N°9.1/2021, y dibujo el diagrama unilineal.</p>
      <div class="actions ej3">${botonEjemplo('aislada', 'Ejemplo parcela sin red', s._ej === 'aislada', 'data-ej="aislada"', true)}</div>`
    : `<p class="intro">Sistema fotovoltaico conectado a la red para autoconsumo (net billing). Con el consumo y el lugar dimensiono los paneles, armo los strings para el inversor y te doy los conductores y protecciones de CC y CA según la RGR N°02/2024, lo que pide la SEC para el TE4 y el diagrama unilineal.</p>
      <div class="actions ej3">${[['casa', 'Ejemplo casa'], ['comercio', 'Ejemplo comercio']].map(([k, t]) => botonEjemplo(k, t, s._ej === k, `data-ej="${k}"`)).join('')}</div>`}
      <form class="calc wiz" autocomplete="off">
        <h3>1. Consumo y lugar</h3>
        <div class="g2">
          ${campo('kWhMes', 'Consumo mensual (kWh)', { hint: 'El promedio de los últimos 12 meses de la boleta.' })}
          ${aislada() ? campo('Psim', 'Potencia máxima a la vez (kW)', { hint: 'La suma de lo que puede estar encendido al mismo tiempo. Define el inversor.' }) : campo('cobertura', 'Parte del consumo a cubrir (%)', { hint: '100 % para cubrir el consumo completo en el año.' })}
        </div>
        ${select('ciudad', 'Ciudad', [...FV.CIUDADES.map((c) => [c[0], `${c[0]} (${fmt(c[2], 1)} HSP)`]), ['otra', 'Otra: escribo HSP y latitud']], 'HSP: horas sol pico, la radiación diaria promedio del año. Para un proyecto usa el Explorador Solar del Ministerio de Energía.')}
        ${s.ciudad === 'otra' ? `<div class="g2">${campo('hsp', 'Horas sol pico (kWh/m² día)')}${campo('lat', 'Latitud sur (°)')}</div>` : ''}
        <details class="fv-es"${s.es12 ? ' open' : ''}><summary>📈 Usar la radiación del Explorador Solar</summary>
          <p class="note">Busca tu dirección en el <a href="https://solar.minenergia.cl/exploracion" target="_blank" rel="noopener">Explorador Solar</a> del Ministerio de Energía y copia los 12 valores mensuales de radiación (enero a diciembre). Sirven en kWh/m² al día o al mes. Reemplazan la radiación de la ciudad.</p>
          <label class="field"><span>Radiación mensual, enero a diciembre</span><input data-g="es12" value="${esc(s.es12 || '')}" placeholder="7,9; 7,1; 5,8; 4,1; 2,8; 2,2; 2,5; 3,3; 4,6; 6,0; 7,3; 7,9"></label>
          <label class="field"><span>Los valores son</span><div class="seg">${[['horizontal', 'Plano horizontal (GHI)'], ['inclinado', 'Sobre los paneles (inclinado)']].map(([k, l]) => `<button type="button" data-seg="esPlano" data-val="${k}" class="${(s.esPlano || 'horizontal') === k ? 'on' : ''}">${l}</button>`).join('')}</div></label>
          <p class="min" id="fv-es-res">${resumenES(s)}</p>
        </details>
        ${desdeAngulo ? '<p class="example">📐 Inclinación y orientación traídas de la calculadora de ángulo.</p>' : ''}
        <div class="g2">
          ${aislada() ? campo('incl', 'Inclinación de los paneles (°)', { ph: 'óptima de invierno', hint: 'Vacío usa la inclinación que más capta en junio.' }) : campo('incl', 'Inclinación de los paneles (°)', { ph: 'opcional', hint: 'Con ella y la orientación uso la radiación sobre los paneles. Vacío usa la del plano horizontal.' })}
          ${select('orient', 'Hacia dónde miran', [...FV.ORIENTACIONES.map((o) => [o[0], o[1]]), ['otra', 'Otro azimut']])}
        </div>
        ${s.orient === 'otra' ? campo('az', 'Azimut (° desde el norte, hacia el este)', { hint: 'Norte 0°, este 90°, sur 180°, oeste 270°.' }) : ''}
        <p class="note"><a href="#/fv-angulo">📐 Calcular el ángulo y ver cuánto se pierde según el techo</a></p>
        ${aislada() ? `<div class="g2">
          ${campo('hspDiseno', 'Horas sol pico de junio sobre los paneles', { ph: 'estimación', hint: 'Del Explorador Solar (mes de menos sol, en el plano de los paneles). Vacío uso una estimación conservadora.' })}
          ${campo('prA', 'Rendimiento del sistema PR (%)', { hint: 'Temperatura, cables, controlador y suciedad. Típico 65 a 75 % con baterías.' })}
        </div>` : `<label class="field"><span>Empalme</span><div class="seg">${[['mono', 'Monofásico 220 V'], ['tri', 'Trifásico 380 V']].map(([k, l]) => `<button type="button" data-seg="sistema" data-val="${k}" class="${s.sistema === k ? 'on' : ''}">${l}</button>`).join('')}</div></label>
        <div class="g2">
          ${campo('Iempalme', 'Capacidad del empalme (A)', { ph: 'opcional' })}
          ${campo('pr', 'Rendimiento del sistema PR (%)', { hint: 'Pérdidas por temperatura, cables, inversor y suciedad. Típico 75 a 85 %.' })}
        </div>`}
        <h3>2. Panel</h3>
        ${mp.sel}
        ${s.modeloPanel ? '' : '<p class="note">Si no está en la lista, escribe los datos de la ficha técnica del panel. Parte con los de un panel típico de 550 W.</p>'}
        <div class="g2">
          ${campo('Wp', 'Potencia (Wp)')}${campo('area', 'Superficie del panel (m²)')}
          ${campo('Voc', 'Voc (V)')}${campo('Vmp', 'Vmp (V)')}
          ${campo('Isc', 'Isc (A)')}${campo('Imp', 'Imp (A)')}
          ${campo('coefVoc', 'Coef. de Voc (−%/°C)', { hint: 'Sin el signo.' })}${campo('coefP', 'Coef. de Pmáx (−%/°C)', { hint: 'Sin el signo.' })}
          ${campo('Irev', 'Corriente inversa máx. (A)', { hint: '"Maximum series fuse rating".' })}
        </div>
        ${mp.accion}
        ${aislada() ? `<h3>3. Baterías, controlador e inversor aislado</h3>
        <div class="g2">
          ${select('Vbanco', 'Tensión del banco de baterías', FV.TENSIONES_BANCO.map((v) => [String(v), `${v} V`]), '48 V sobre 3 kW: menos corriente y cables más delgados.')}
          ${select('quimica', 'Tipo de batería', [['litio', 'Litio (LFP) con BMS'], ['plomo', 'Plomo ácido (VRLA, gel, AGM)']])}
          ${campo('autonomia', 'Días de autonomía', { hint: 'Días sin sol que deben cubrir las baterías. Típico 1 a 3.' })}
          ${campo('VmaxCtrl', 'Tensión máx. de entrada FV del controlador (V)', { ph: `${FV.vmaxControladorDefecto(num(s.Vbanco) ?? 48)} típico`, hint: 'De la ficha del controlador MPPT (o del inversor con controlador integrado).' })}
        </div>` : `<h3>3. Inversor</h3>
        ${mi.sel}
        ${s.modeloInv ? '' : `<p class="note">Si dejas la potencia en blanco uso un inversor comercial de ${pac ? `${fmt(pac)} kW` : 'la potencia que corresponda'} (paneles hasta 1,25 veces el inversor). Los datos de entrada son de un inversor ${s.sistema === 'tri' ? 'trifásico' : 'monofásico'} típico: cámbialos por los de su ficha.</p>`}
        <div class="g2">
          ${campo('Pac', 'Potencia nominal (kW CA)', { ph: pac ? `${coma(pac)} sugerido` : '' })}${campo('Iac', 'Corriente máx. de salida (A)', { ph: 'opcional', hint: 'Si la dejas en blanco, se calcula con la potencia.' })}
          ${campo('Vmax', 'Tensión máx. de entrada CC (V)')}${campo('nMppt', 'Entradas MPPT')}
          ${campo('mpptMin', 'MPPT mínimo (V)')}${campo('mpptMax', 'MPPT máximo (V)')}
          ${campo('ImaxMppt', 'Corriente máx. de entrada por MPPT (A)', { hint: '"Max. input current per MPPT".' })}${campo('IscMppt', 'Isc máx. por MPPT (A)', { ph: 'opcional', hint: '"Max. short-circuit current". Vacío compara la Isc con la corriente máx. de entrada.' })}
        </div>
        ${mi.accion}
        <label class="chk"><input type="checkbox" data-g="inyeccionDC" ${s.inyeccionDC ? 'checked' : ''}> El inversor puede inyectar más de 1 % de corriente continua a la red (la ficha no lo garantiza)</label>
        <label class="chk"><input type="checkbox" data-g="sinSeccInv" ${s.sinSeccInv ? 'checked' : ''}> El inversor no trae seccionador de CC incorporado (lleva caja de conexión CC con seccionador y DPS)</label>`}
        <h3>4. Temperaturas y distancias</h3>
        <div class="g2">
          ${select('Tmin', 'Temperatura mínima del lugar', TEMPS_MIN.map((t) => [String(t), `${String(t).replace('-', '−')} °C`]), 'En el altiplano y en la Patagonia baja de −10 °C.')}
          ${select('Tcel', 'Temperatura máx. de celda', [60, 65, 70, 75, 80].map((t) => [String(t), `${t} °C`]), 'En verano la celda llega a 65-75 °C.')}
        </div>
        ${select('Tcc', 'Temperatura máx. donde va el cable de CC', FV.FT_CC.map(([t]) => [String(t), `${t} °C`]), 'Baja la capacidad del cable (tabla N°1 de la RGR N°02 y de la ITG RIC N°9.1). Criterio: 60 °C bajo los paneles o en una tubería al sol.')}
        <div class="g2">
          ${aislada() ? campo('Ldc', 'Largo paneles → controlador (m)', { hint: 'Distancia de ida del cable de CC.' }) : campo('Ldc', 'Largo paneles → inversor (m)', { hint: 'Distancia de ida del cable de CC.' })}
          ${aislada() ? campo('LacA', 'Largo inversor → tablero CA (m)', { hint: 'Máximo 2 m (ITG RIC N°9.1, 14.16).' }) : campo('Lac', 'Largo inversor → tablero (m)', { hint: 'Hasta el tablero donde se conecta a la instalación.' })}
        </div>
        ${select('metodoAC', 'Canalización del lado CA', METODOS_AC)}
        <div class="actions"><button type="button" id="calcular">Calcular proyecto</button><button type="button" id="limpiar" class="ghost">Empezar de nuevo</button></div>
      </form>
      <section id="wres"></section>`;
    bind();
  };

  const recalc = (scroll = true) => {
    const out = document.getElementById('wres');
    if (!out) return;
    try {
      const ais = aislada();
      const p = ais ? paramsFVAislada(s) : paramsFV(s);
      const r = ais ? FV.fvAislada(p) : FV.fvInstalacion(p);
      out.innerHTML = ais ? resultadoAislada(r, s, p) : resultado(r, s, p);
      const bc = out.querySelector('#fv-cotizar');
      if (bc) bc.onclick = () => {
        // El diagrama unilineal fotovoltaico va en el PDF de la cotización
        // y el armado de los tableros FV (caja CC, tablero CC del banco y tablero CA)
        let uni = null;
        try { uni = { titulo: 'Diagrama unilineal fotovoltaico', svg: (ais ? unilinealFVAislada : unilinealFVRed)(r, p, { tinta: '#14202b', fondo: '#ffffff', escala: 1 }) }; } catch (err) { console.error(err); }
        let tabs = [];
        try { tabs = dibujosTablerosFV(r); } catch (err) { console.error(err); }
        const id = ais
          ? crearCotizacionCon({ tipoTrabajo: 'Sistema fotovoltaico aislado (off-grid)', descripcion: FV.descripcionCotizacionFVAislada(r), items: FV.materialesFVAislada(r), unilineales: [uni, ...tabs] })
          : crearCotizacionCon({ tipoTrabajo: 'Sistema fotovoltaico (TE4)', descripcion: FV.descripcionCotizacionFV(r), items: FV.materialesFV(r), unilineales: [uni, ...tabs] });
        location.hash = `#/cotizaciones/${id}`;
      };
      out.querySelectorAll('[data-fvtab-png]').forEach((b) => {
        b.onclick = () => {
          const t = FV.tablerosFV(r)[Number(b.dataset.fvtabPng)]; if (!t) return;
          exportarSvgPng(svgTableroFV(t, { fondo: '#ffffff' }), `tablero-fv-${t.id}.png`, `Armado: ${t.nombre}`, out.querySelector('#fvtab-msg'));
        };
      });
      const bi = out.querySelector('#unifilar-img');
      if (bi) bi.onclick = () => {
        const dibujar = ais ? unilinealFVAislada : unilinealFVRed;
        exportarSvgPng(dibujar(r, p, { tinta: '#14202b', fondo: '#ffffff', escala: 1 }), ais ? 'unilineal-fv-aislada.png' : 'unilineal-fv.png', 'Diagrama unilineal fotovoltaico', out.querySelector('#unifilar-msg'));
      };
    } catch (err) { console.error(err); out.innerHTML = '<p class="warn">Revisa los datos ingresados.</p>'; }
    if (scroll) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  function bind() {
    const form = app.querySelector('form');
    form.addEventListener('input', (e) => {
      const t = e.target;
      if (t.type === 'checkbox' || t.tagName === 'SELECT' || !t.dataset.g) return;
      s[t.dataset.g] = t.value; s._ej = null; marcarEjemplo(app, null);
      if (t.dataset.g === 'es12') { const x = app.querySelector('#fv-es-res'); if (x) x.textContent = resumenES(s); }
      // Si cambia un dato del modelo elegido, ya no es ese modelo: queda "escrito a mano"
      for (const tipo of ['panel', 'inversor']) {
        const k = CLAVE_MODELO[tipo];
        if (s[k] && DE_MODELO[tipo].includes(t.dataset.g)) { s[k] = ''; const sel = form.querySelector(`[data-modelo="${tipo}"]`); if (sel) sel.value = ''; }
      }
      save();
    });
    form.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.modelo) {
        const tipo = t.dataset.modelo;
        s[CLAVE_MODELO[tipo]] = t.value;
        if (t.value) MF.aplicarModelo(state, tipo, t.value, s);
        s._ej = null; marcarEjemplo(app, null); save(); keepScroll(render); return;
      }
      if (!t.dataset.g) return;
      s[t.dataset.g] = t.type === 'checkbox' ? t.checked : t.value; s._ej = null; marcarEjemplo(app, null); save();
      if (t.tagName === 'SELECT') keepScroll(render);
      else if (t.dataset.g === 'sinSeccInv' && document.getElementById('wres')?.children.length) recalc(false);
    });
    form.addEventListener('click', (e) => {
      const g = e.target.closest('button[data-guardar-modelo]');
      if (g) {
        const tipo = g.dataset.guardarModelo;
        const r = MF.guardarModelo(state, tipo, form.querySelector(`[data-nombre-modelo="${tipo}"]`)?.value, s);
        if (r.error) { const m = g.closest('.modelo-acc').querySelector('.modelo-msg'); if (m) m.textContent = r.error; return; }
        s[CLAVE_MODELO[tipo]] = r.id; save(); keepScroll(render); return;
      }
      const d = e.target.closest('button[data-borrar-modelo]');
      if (d) {
        if (d.dataset.confirmar !== '1') { d.dataset.confirmar = '1'; d.textContent = 'Toca otra vez para quitarlo de tu lista'; return; }
        const tipo = d.dataset.borrarModelo;
        MF.borrarModelo(state, tipo, s[CLAVE_MODELO[tipo]]); s[CLAVE_MODELO[tipo]] = ''; save(); keepScroll(render); return;
      }
      const b = e.target.closest('button[data-seg]'); if (!b) return;
      if (b.dataset.seg === 'esPlano') { s.esPlano = b.dataset.val; save(); keepScroll(render); if (num(s.kWhMes)) recalc(false); return; }
      if (b.dataset.seg !== 'sistema') return;
      const antes = s.sistema; s.sistema = b.dataset.val;
      // Si el inversor tiene los datos típicos del otro sistema, o un modelo de la lista del otro sistema, cambia a los típicos del nuevo
      const tipicoAntes = invTxt(antes === 'tri');
      const modelo = MF.buscarModelo(state, 'inversor', s.modeloInv);
      if (antes !== s.sistema && modelo?.fase && modelo.fase !== s.sistema) Object.assign(s, { modeloInv: '', Pac: '', Iac: '', IscMppt: '' }, invTxt(s.sistema === 'tri'));
      else if (antes !== s.sistema && CAMPOS_INV.every((k) => num(s[k]) === num(tipicoAntes[k]))) Object.assign(s, invTxt(s.sistema === 'tri'));
      s._ej = null; marcarEjemplo(app, null); save(); keepScroll(render);
    });
    // Tipo de sistema (está fuera del formulario)
    app.querySelectorAll('button[data-seg="tipo"]').forEach((b) => {
      b.onclick = () => { if (s.tipo === b.dataset.val) return; s.tipo = b.dataset.val; s._ej = null; marcarEjemplo(app, null); save(); keepScroll(render); if (num(s.kWhMes)) recalc(false); };
    });
    app.querySelectorAll('[data-ej]').forEach((b) => {
      b.onclick = () => { state.fv = structuredClone(EJEMPLOS[b.dataset.ej].datos); state.fv._ej = b.dataset.ej; save(); vistaFV(app, state, save, setTitle); setTimeout(() => document.getElementById('calcular')?.click(), 0); };
    });
    document.getElementById('calcular').onclick = () => recalc();
    document.getElementById('limpiar').onclick = () => { state.fv = VACIO(s.sistema); save(); vistaFV(app, state, save, setTitle); };
  }

  function keepScroll(fn) { const y = window.scrollY; fn(); window.scrollTo(0, y); }
  render();
  if (num(s.kWhMes)) recalc(false);
}

function resultado(r, s, p = paramsFV(s)) {
  const ej = s._ej ? `<p class="example">💡 Ejemplo: ${EJEMPLOS[s._ej].txt}</p>` : '';
  if (r.faltan) return `<div class="result">${ej}<p class="placeholder">Falta ${r.faltan.join(' y ')}.</p></div>`;
  if (r.error) return `<div class="result falt">${ej}<h3>No se puede armar el sistema</h3><p>${esc(r.error)}</p>
    ${r.dim ? `<p class="note">Con este consumo se necesitan ${r.dim.n} paneles (${fmt(r.dim.kWp)} kWp).</p>` : ''}</div>`;
  const { cfg, invr, prot, ac, panel, inv, exig } = r;
  const izCC = (S) => FV.capacidadCC(S, { T: r.Tcc });
  const tri = ac.tri;
  const cfgTxt = `${cfg.m} entrada${cfg.m > 1 ? 's' : ''} MPPT × ${cfg.Np} string${cfg.Np > 1 ? 's' : ''} × ${cfg.Ns} paneles`;
  const memoria = r.P >= 10;
  return `
  <div class="result">
    ${ej}
    <h3>Resumen</h3>
    <div class="big">${fmt(r.kWp)} kWp · ${cfg.total} paneles</div>
    <table class="kv">
      <tr><td>Paneles</td><td>${cfg.total} × ${fmt(panel.Wp, 0)} Wp${cfg.total > r.dim.n ? ` <small>(${r.dim.n} necesarios, se completa el string)</small>` : ''}</td></tr>
      <tr><td>Inversor</td><td>${fmt(r.Pac)} kW ${tri ? 'trifásico' : 'monofásico'}${s.Pac ? '' : ' (sugerido)'}</td></tr>
      <tr><td>Relación kWp / kW del inversor</td><td>${fmt(invr.ratio)} ${ok(invr.ok.ratio, 'Adecuada', 'Revisar')}</td></tr>
      <tr><td>Producción estimada</td><td>${fmt(r.prodMes, 0)} kWh al mes · ${fmt(r.prodAnual, 0)} kWh al año</td></tr>
      <tr><td>Cubre del consumo</td><td>${fmt(r.cubre, 0)} %</td></tr>
      <tr><td>Superficie de techo (solo paneles)</td><td>${fmt(r.area, 1)} m²</td></tr>
      ${r.plano ? `<tr><td>Posición de los paneles</td><td>${fmt(r.plano.incl, 0)}° mirando al ${FV.nombreOrientacion(r.plano.az).toLowerCase()}</td></tr>
      <tr><td>Pérdida frente a la mejor posición (${fmt(r.plano.optimo, 0)}° al norte)</td><td>${fmt(r.plano.perdida, 1)} % ${ok(r.plano.perdida < 10, r.plano.perdida < 3 ? 'Poca' : 'Moderada', 'Alta')}</td></tr>
      <tr><td>Horas sol pico sobre los paneles</td><td>${fmt(r.hsp, 2)} kWh/m² día <small>(${fmt(r.hspH, 1)} en horizontal)</small></td></tr>`
    : `${r.ang ? `<tr><td>Inclinación óptima anual</td><td>${fmt(r.ang.anual, 0)}° mirando al norte</td></tr>` : ''}
      <tr><td>Horas sol pico usadas</td><td>${fmt(r.hsp, 1)} kWh/m² día <small>(plano horizontal)</small></td></tr>`}
    </table>
    ${r.empalmeExcedido ? `<p class="warn-s">La corriente del inversor (${fmt(ac.I, 1)} A) supera la capacidad del empalme (${fmt(num(s.Iempalme))} A). Hay que aumentar el empalme o usar un inversor más chico. Si crece solo por la generación, el aumento va con el mismo TE4, sin TE1, y el empalme lleva una protección general para la inyección permitida y, aguas abajo, un termomagnético para el consumo del tamaño del empalme actual, otro para la generación y un relé de potencia inversa ajustado a 10 s y 1 kVA (RGR N°01/2024, 5.6; RGR N°02/2024, 19.9.2 y anexo N°10).</p>` : ''}
    ${exig.sobreLimite ? '<p class="warn-s">Sobre 300 kW no aplica la generación distribuida para autoconsumo (net billing).</p>' : ''}
    <p class="note">La producción es una estimación con radiación promedio y PR de ${fmt(num(s.pr) ?? 80, 0)} %. ${r.plano ? 'Ya considera la inclinación y la orientación de los paneles; las sombras la reducen.' : 'Usa la radiación horizontal: si indicas la inclinación y la orientación de los paneles, la calculo sobre su plano (con el óptimo suele dar unos 10 % más y se necesitan menos paneles). Las sombras la reducen.'}</p>
  </div>

  <div class="result">
    <h3>Trámite TE4 en la SEC</h3>
    <div class="big"><span class="badge ${memoria ? 'bad' : 'ok'}">Memoria explicativa ${memoria ? 'obligatoria' : 'no obligatoria'}</span></div>
    <p>Potencia considerada: <b>${fmt(r.P)} kW</b> (la del inversor, o los kWp si son menos). Documentos para la comunicación de energización:</p>
    <ul>${r.docs.map((d) => `<li>${esc(d.doc)}.</li>`).join('')}</ul>
    <p class="note">La declara un instalador autorizado clase A o B. Con microinversores de hasta 60 V en corriente continua también la clase C, sin alimentadores de más de 100 m, y la clase D, con un conductor principal de menos de 10 m y hasta 10 kW (6.1). Con baterías, solo clase A o B (6.2).</p>
    <p><a class="linkbtn" href="#/iviv/nuevo">📸 Armar el informe IVIV con fotos y GPS ›</a></p>
    <p><a class="linkbtn" href="#/verificacion/nueva?tipo=fvRed">☀️ Hacer el informe de ensayos y mediciones del generador (RGR N°02, punto 24) ›</a></p>
    <p class="note">¿Sistema aislado de la red (off-grid)? Elige <b>🔋 Aislado (off-grid)</b> arriba. Como no se conecta a la red no tiene empalme y, según el oficio SEC 132215/2022 no se exige la protección mínima de 25 A del empalme de vivienda (RIC N°10, 5.2.1), y la protección general y las de cada circuito se ajustan a la capacidad de la fuente de generación. Se diseña según la instrucción técnica RIC N°9.1 de sistemas fotovoltaicos aislados. <a href="#/verificacion/nueva?tipo=fvAislada">🔋 Hacer la verificación FV aislada (ITG 9.1, 18.3)</a></p>
    ${ref('RGR N°01/2024, tabla N°1 y puntos 6.1 y 6.2 (quién declara), 7.3 (documentos) y 8.2 (check list).')}
  </div>

  <div class="result">
    <h3>Strings e inversor</h3>
    <div class="big">${cfgTxt}</div>
    <table class="kv">
      <tr><td>Paneles por string permitidos</td><td>${invr.NsMin} a ${invr.NsMax}</td></tr>
      <tr><td>Voc del string en frío (${String(fmt(num(s.Tmin) ?? -5)).replace('-', '−')} °C) ≤ ${fmt(inv.Vmax, 0)} V del inversor</td><td>${fmt(invr.VocFrio, 0)} V ${ok(invr.ok.vmax)}</td></tr>
      <tr><td>Voc en frío ≤ ${fmt(FV.VMAX_CC, 0)} V, el máximo en CC de la RGR N°02 (5.7)</td><td>${fmt(invr.VocFrio, 0)} V ${ok(invr.ok.limite)}</td></tr>
      <tr><td>Vmp en calor (${fmt(num(s.Tcel) ?? 70)} °C) ≥ ${fmt(inv.mpptMin, 0)} V</td><td>${fmt(invr.VmpCalor, 0)} V ${ok(invr.ok.mpptMin)}</td></tr>
      <tr><td>Vmp en frío ≤ ${fmt(inv.mpptMax, 0)} V</td><td>${fmt(invr.VmpFrio, 0)} V ${ok(invr.ok.mpptMax)}</td></tr>
      ${invr.ok.operacion == null ? '' : `<tr><td>Corriente de trabajo por MPPT (${cfg.Np} × Impp) ≤ ${fmt(inv.ImaxMppt)} A</td><td>${fmt(invr.Iop, 1)} A ${ok(invr.ok.operacion, 'Bien', 'Recorta')}</td></tr>`}
      <tr><td>Cortocircuito por MPPT (${cfg.Np} × Isc) ≤ ${fmt(inv.IscMppt || inv.ImaxMppt)} A${inv.IscMppt ? '' : ' <small>(corriente máx.)</small>'}</td><td>${fmt(invr.Ient, 1)} A ${ok(invr.ok.corriente)}</td></tr>
    </table>
    ${invr.ok.operacion === false ? `<p class="warn-s">La corriente de trabajo de cada MPPT pasa la máxima del inversor: el inversor la limita y en las horas de más sol se pierde algo de energía.</p>` : ''}
    ${QH.qhInversor({ r: invr, Ns: cfg.Ns, Np: cfg.Np, Isc: panel.Isc, IscMppt: inv.IscMppt, ImaxMppt: inv.ImaxMppt, Wp: panel.Wp, Pac: r.Pac })}
    <p class="note">El inversor debe estar autorizado por la SEC (IEC 62109-1 y 62109-2 o UL 1741), con protección anti-isla (IEC 62116) y detección e interrupción de arco eléctrico (AFCI, IEC 63027 o UL 1699B). Desde el 1 de enero de 2026 la SEC solo acepta inversores con AFCI integrado en el TE4: las autorizaciones de inversores sin AFCI vencieron el 31 de diciembre de 2025 (REX N°33.038/2025). Un inversor sin AFCI solo se acepta como proyecto especial aprobado antes por la SEC (punto 5.13), con un AFCI externo, justificación técnica, planos y especificaciones de esa protección.${exig.modbus ? ' Sobre 5 kW por inversor (o sobre 20 kW sumando varios inversores) debe tener comunicación Modbus (RTU, TCP/IP o RS485) o IEC 61850.' : ''}</p>
    <p class="note">Con la puesta a tierra en TN o TT también lleva un monitor de corriente residual (RCMU), que puede venir en el inversor (IEC 62109-2) o ir aparte (IEC 62020 e IEC 60755). El inversor se desconecta de inmediato si pasa de 300 mA, o de 30 mA de falla en el lado de CC (14.2).${exig.sobre100 ? ' <b>Sobre 100 kW</b> se agregan un equipo gestor de datos que se comunica con los inversores (5.14) y la protección RI centralizada (15.1 a).' : ''}</p>
    ${exig.afciLargo ? '<p class="warn-s">Entre el AFCI y el último módulo no puede haber más de 80 m de conductor de CC, salvo que el fabricante acredite más.</p>' : ''}
    ${ref(`RGR N°02/2024 (V11, con REX N°33.038/2025), puntos 5.7, 9, 10, 12 y 14.2${exig.sobre100 ? ', y 5.14 y 15.1' : ''}.`)}
  </div>

  <div class="result">
    <h3>Lado de corriente continua</h3>
    <div class="big">Cable solar ${fmt(r.Sdc)} mm²${r.Ssalida ? ` · de la caja al inversor ${fmt(r.Ssalida)} mm²` : ''}</div>
    <table class="kv">
      <tr><td>Corriente máxima del string (1,25 · Isc)</td><td>${fmt(prot.Imax, 2)} A</td></tr>
      <tr><td>Conductor para 1,25 · corriente máxima, a ${fmt(r.Tcc)} °C</td><td>${fmt(prot.Icable, 1)} A ≤ ${fmt(izCC(r.Sdc), 1)} A ${ok(izCC(r.Sdc) >= prot.Icable)}</td></tr>
      ${r.Ssalida ? `<tr><td>Par de la caja al inversor, junta ${cfg.Np} strings: ${fmt(r.Ssalida)} mm²</td><td>${fmt(prot.IcableArreglo, 1)} A ≤ ${fmt(izCC(r.Ssalida), 1)} A ${ok(izCC(r.Ssalida) >= prot.IcableArreglo)}</td></tr>` : ''}
      ${r.dc ? `<tr><td>Caída de tensión${r.Ssalida ? ' de la caja al inversor' : ''} (${fmt(r.Ldc)} m) &lt; ${fmt(FV.CAIDA_DC_MAX, 1)} %</td><td>${fmt(r.dc.pct)} % ${ok(r.dc.cumple)}</td></tr>` : '<tr><td>Caída de tensión</td><td>Indica el largo paneles → inversor</td></tr>'}
      <tr><td>Voc máxima del string</td><td>${fmt(prot.VocMax, 0)} V</td></tr>
      <tr><td>Protección por string</td><td>${prot.requiereFusibles ? `Fusible gPV ${prot.fusible ?? '–'} A, ${prot.tensionFusible ?? '–'} V CC ${ok(prot.fusibleOk, 'Cumple', 'Supera Irev')}` : `No obligatoria (${cfg.Np === 1 ? 'un string por entrada' : '2 strings por entrada, directo al inversor'})`}</td></tr>
      <tr><td>Seccionador bajo carga CC</td><td>${prot.seccionador ?? '–'} A, ${fmt(prot.VocMax, 0)} V CC o más</td></tr>
      <tr><td>Descargador (DPS) tipo 2 en CC</td><td>Ucpv ≥ ${fmt(prot.VocMax, 0)} V</td></tr>
    </table>
    ${r.dc ? QH.qhCaidaDC({ pct: r.dc.pct, L: r.Ldc, S: r.Ssalida ?? r.Sdc, nec: r.dc.nec }) : ''}
    ${r.Ssalida ? '<p class="note">El punto 10.2 vuelve a multiplicar por 1,25 la suma de las corrientes máximas de los strings en el circuito de salida, y el 11.17 pide otro 1,25 para el conductor: en total 1,95 · ΣIsc. Criterio: se toma esa lectura literal, que es la más exigente. El largo de CC se cuenta desde la caja, que va lo más cerca posible de los paneles (9.11).</p>' : ''}
    ${prot.requiereFusibles ? QH.qhFusibleFV({ fusible: prot.fusible, fusibleMin: prot.fusibleMin, Irev: panel.Irev ?? 20, Np: cfg.Np }) : ''}
    ${notaCapacidadCC(r.Tcc)}
    <ul class="small">
      <li>Cable H1Z2Z2-K (UNE-EN 50618) de cobre estañado, 1 kV CA y 1,8 kV CC; positivo <b>rojo</b>, negativo <b>negro</b> y tierra verde o verde/amarillo.</li>
      <li>Mínimo 2,5 mm² en conductores activos y 4 mm² en el de tierra (2,5 mm² si va canalizado).</li>
      <li>Canalizado según RIC N°04, nunca directo sobre el techo; tubería no metálica al sol solo si está aprobada para radiación UV. El cableado de CC no pasa por tableros de CA. Entre la bandeja o la caja de derivación y el inversor puede quedar sin canalizar un tramo de 40 cm como máximo, protegido de los rayos UV (9.2).</li>
      <li>Positivo y negativo pueden ir juntos en la misma canalización solo si es tubería metálica, o en canalización no metálica si el inversor tiene detección e interrupción de arco (AFCI) y se cumplen las restricciones del punto 11.4 (REX N°33.038/2025, punto 11.3).</li>
      ${prot.requiereFusibles ? '<li>Caja de conexión (junction box) con seccionador bajo carga, DPS tipo 2 y fusibles o interruptores de CC en los polos positivo y negativo de cada string; IP65 (IP54 bajo techo) y resistente a UV (9.9). El seccionador se acciona desde fuera de la caja, o la caja lleva contratapa, y su posición abierta o cerrada va marcada en forma indeleble (9.10).</li>' : '<li>El inversor necesita un medio de desconexión en CC: se acepta el que trae el inversor string (6.3). Si no lo trae, va una caja de conexión IP65 (IP54 bajo techo) con seccionador bajo carga y DPS tipo 2.</li>'}
      <li>Fusibles gPV según IEC 60269-6 y portafusibles según IEC 60947-3; protecciones de CC en un tablero de CC, separado del de CA.</li>
    </ul>
    ${ref('RGR N°02/2024, puntos 9.2, 9.5 a 9.13, 10.1, 10.2, 11.1 a 11.25 y 14.5 a 14.13.')}
  </div>

  <div class="result">
    <h3>Lado de corriente alterna</h3>
    <div class="big">${ac.In ? `${ac.polos}P ${ac.In} A` : '–'} · ${ac.S ? `${fmt(ac.S)} mm²` : '–'}</div>
    <table class="kv">
      <tr><td>Corriente máxima del inversor</td><td>${fmt(ac.I, 1)} A${s.Iac ? '' : ' (calculada)'}</td></tr>
      <tr><td>Diseño 1,25 · I</td><td>${fmt(ac.Idis, 1)} A</td></tr>
      <tr><td>Interruptor general termomagnético</td><td>${ac.polos === 4 ? 'Tetrapolar' : 'Bipolar'} ${ac.In ?? '–'} A</td></tr>
      <tr><td>Protector diferencial</td><td>${ac.polos}P ${ac.InDif ?? '–'} A, ${ac.IDn ?? '–'} mA tipo ${ac.tipoDif}</td></tr>
      <tr><td>Conductor (RIC N°04 tabla 4.4, 90 °C, método ${esc(ac.metodo)})</td><td>${ac.S ? `${fmt(ac.S)} mm² · soporta ${fmt(ac.Iz, 0)} A` : '–'}</td></tr>
      ${ac.caida ? `<tr><td>Caída de tensión (${fmt(ac.L)} m) &lt; 3 %</td><td>${fmt(ac.caida.pct)} % ${ok(ac.cumpleCaida)}</td></tr>` : ''}
      <tr><td>Conductor de protección</td><td>${fmt(ac.Spe)} mm²</td></tr>
    </table>
    ${ac.caida && ac.cumpleCaida === false ? QH.qhCaida({ sistema: ac.tri ? 'tri' : 'mono', V: ac.V, I: ac.I, L: ac.L, S: ac.S, pct: ac.caida.pct, pctMax: 3, lista: SECCIONES_MM2, tramo: 'circuito del inversor' }) : ''}
    <ul class="small">
      <li>Diferencial de ${ac.IDn} mA como máximo para ${r.P <= 5 ? 'hasta 5 kW' : r.P <= 10 ? 'más de 5 y hasta 10 kW' : 'más de 10 y hasta 300 kW'}. Tipo ${ac.tipoDif}${ac.tipoDif === 'B' ? ' porque el inversor puede inyectar más de 1 % de CC' : ' si el inversor inyecta 1 % de CC o menos; si inyecta más, tipo B'}. Uno por circuito fotovoltaico.</li>
      <li>Aunque el fabricante del inversor recomiende un diferencial menos sensible (de más mA), manda el máximo de la RGR. Los disparos intempestivos se evitan eligiendo bien el tipo (A o B) y con selectividad, nunca subiendo los mA (REX N°33.038/2025, punto 14.16).</li>
      <li>El interruptor general debe ser manual, con indicador On-Off visible y capacidad de ruptura mayor que el cortocircuito que informe la distribuidora en el punto de conexión.</li>
      <li>La caída entre el empalme y la protección RI debe ser menor a 3 %: si el tablero está lejos del empalme, súmale la caída de ese tramo.</li>
      ${exig.tableroFV ? '<li><b>El inversor está a más de 30 m de sus protecciones de CA:</b> instala un tablero de distribución fotovoltaica cerca del inversor.</li>' : ''}
      <li>La conexión a la instalación de consumo se hace en un tablero, a través de barras. La generación total no puede superar la capacidad del alimentador entre el tablero general y el empalme.</li>
      <li><b>Si te conectas a un tablero existente</b>, todos sus circuitos llevan diferencial (en instalaciones inscritas antes del DS N°8, solo los de enchufes), sus protecciones protegen a sus conductores y el tablero no tiene puntos calientes: se revisa a la vista hasta 10 kW y con termografía sobre 10 kW (19.4).</li>
      <li><b>Si no lo intervienes</b>, va un tablero general nuevo entre el medidor y la instalación, con tres protecciones: la general, bipolar o tetrapolar, y la de la instalación de consumo, las dos de la capacidad del empalme, más la general del fotovoltaico (19.5.2). Si la instalación se declaró antes de 2003 y no tiene diferencial, agrega uno de 30 mA como máximo para el consumo (19.5.3).</li>
    </ul>
    ${ref('RGR N°02/2024 (V11, con REX N°33.038/2025), puntos 11, 14.16, 19.4 y 19.5.')}
  </div>

  <div class="result">
    <h3>Diagrama unilineal de referencia</h3>
    <div class="unifilar-wrap">${unilinealFVRed(r, p)}</div>
    <p class="min">Desliza el diagrama para verlo completo.</p>
    <p class="note">Desde el empalme hasta los paneles: medidor bidireccional e interruptor del empalme, puesta a tierra T.P. y T.S., tablero con la general y la neutralización TN-S, interruptor de desconexión con la red y diferencial del circuito FV${ac.tableroFV ? ', tablero fotovoltaico junto al inversor (está a más de 30 m)' : ''}, inversor, conductores de CA y CC, caja de conexión CC y strings. Las rayas indican la cantidad de conductores. Antes de presentarlo completa el poder de ruptura (kA), las curvas, las marcas y modelos y los valores medidos de tierra.</p>
    <div class="actions"><button type="button" id="unifilar-img" class="ghost">🖼 Guardar o compartir imagen</button></div>
    <p id="unifilar-msg" class="note"></p>
    ${ref('RGR N°01/2024, punto 7.3.2.1 f) (diagrama unilineal del TE4) y anexo 2.1. RGR N°02/2024, anexos 1 y 2 (diagramas tipo). RIC N°18, anexo 18.3 (simbología). RIC N°05, 6.4.3 (TN-S).')}
  </div>
${htmlTablerosFV(r)}

  <div class="result">
    <h3>Montaje, tierra y rotulación</h3>
    <ul class="small">
      <li><b>Paneles:</b> todos con las mismas características y la misma orientación (8.7). Si el techo obliga a dos orientaciones, cada una va a su propia entrada MPPT (8.8 a) y se justifica en ${r.P >= 10 ? 'la memoria explicativa' : 'los planos'}. Conectores tipo MC4, sin mezclar marcas entre macho y hembra (9.1). A menos de 10 km de la costa, módulos con la IEC 61701 (8.6 y 7.14).</li>
      <li><b>Estacionamiento techado o a nivel de terreno:</b> canalizaciones que resistan golpes, tuberías con impacto grado 4 y compresión grado 5 o bandejas IK08 (7.9). En el estacionamiento va señalizada la altura máxima, con elementos que protejan la estructura (7.10); en terreno, un medio que impida el acceso a personas ajenas, salvo en sectores agrícolas hasta 5 kW (7.11).</li>
      <li><b>Inversor:</b> en un lugar de fácil acceso, entre 0,60 y 2,0 m de altura, con 15 cm libres a cada lado. No en baños, cocinas ni dormitorios, ni donde haya riesgo de inundación o explosión. A la intemperie solo con IP55 o más y protegido del sol directo.</li>
      <li><b>Techumbre:</b> ${r.P >= 30 ? 'desde 30 kW va con infraestructura de acceso, pasillo técnico, cuerda de vida y vía de tránsito (7.8), y la estructura cumple la NCh 433 o la NCh 2369 (7.2)'
    : r.P >= 10 ? 'de 10 a menos de 30 kW va con infraestructura de acceso y cuerda de vida (7.7); si comparte el techo con otros proyectos y suman 30 kW o más, también con pasillo técnico y vía de tránsito (7.8)'
    : 'bajo 10 kW no se piden infraestructura de acceso ni cuerda de vida (7.7), salvo que comparta el techo con otros proyectos y sumen 30 kW o más (7.8)'}. Se exime solo si el techo tiene 5° o menos, su cubierta es rígida, resistente y transitable y permite desplazarse en forma segura, respaldado con planos, memoria e IVIV (7.8). Si el generador con su inversor pesa el 10 % o más del peso sísmico de la estructura, va memoria de cálculo sin importar la potencia (7.2).</li>
      <li><b>Puesta a tierra:</b> según RIC N°06. Toda la estructura de los paneles (7.6), carcasas y partes metálicas a la tierra de protección; sin transformador (sin separación galvánica) el lado CC queda con el esquema de la instalación, que en una vivienda es TN-S (RIC N°10, 5.2 f). No uses cañerías de agua o gas como tierra.</li>
      <li><b>Rotulación:</b> placa "PRECAUCIÓN: ESTA PROPIEDAD CUENTA CON UN SISTEMA DE GENERACIÓN FOTOVOLTAICA" en el medidor (mínimo 70 × 40 mm, letra de 5 mm); señalética de peligro cerca de los paneles y en las cajas de paso; placa en el tablero fotovoltaico con corriente, tensión de operación y tensión máxima en CC, potencia máxima en CA y si opera en isla; strings numerados en ambos extremos; procedimiento de apagado de emergencia junto al inversor (letra de 6 mm).</li>
    </ul>
    ${ref('RGR N°02/2024, puntos 7.2, 7.6 a 7.11, 7.14, 8.6 a 8.8, 9.1, 12, 17 y 18.2 a 18.13.')}
  </div>

  <div class="result">
    <h3>Materiales</h3>
    <table class="kv">${FV.materialesFV(r).filter((i) => i.grupo === 'mat').map((i) => `<tr><td>${esc(i.desc)}</td><td>${fmt(i.cant, 0)} ${esc(i.unidad)}</td></tr>`).join('')}</table>
    <div class="actions"><button type="button" id="fv-cotizar">🧾 Crear cotización con estos materiales</button></div>
    <p class="note">La cotización queda con los materiales, la mano de obra y el trámite TE4; solo te falta poner los precios y el cliente.</p>
  </div>
  <p class="aviso-ref">⚠️ Resultados y diagrama referenciales: pueden tener errores. Compruébalos siempre con las fichas técnicas y la RGR vigente antes de usarlos.</p>
  <p class="disclaimer">Propuesta preliminar para orientar el proyecto. Revisa las fichas técnicas del panel y del inversor y la versión vigente de las instrucciones técnicas RGR. El proyecto lo debe firmar un instalador eléctrico autorizado.</p>`;
}

// De dónde sale la capacidad del cable de CC
const notaCapacidadCC = (T, aislada = false) => `<p class="note">Capacidad del cable de CC: la ${aislada ? 'ITG RIC N°9.1' : 'RGR N°02'} pide canalizarlo según el RIC N°04 y aplicar el factor por temperatura de su tabla N°1 (11.1 y ${aislada ? '11.22' : '11.23'}), ${fmt(FV.factorTempCC(T))} a ${fmt(T)} °C. Criterio: se usa la tabla 4.4 del RIC N°04 a 90 °C con el método B1 (tubería o bandeja con tapa).</p>`;

// Armado de los tableros FV (FV.tablerosFV): dibujo, revisión con la RGR N°02 o la ITG RIC N°9.1 y el RIC N°02, y materiales
function htmlTablerosFV(r) {
  const ts = FV.tablerosFV(r);
  if (!ts.length) return '';
  const ais = !!r.aislada;
  const sinCaja = !ais && !r.cajaCC
    ? `<p class="note"><b>Sin caja de conexión CC:</b> ${r.cfg.Np === 1 ? 'hay un string por entrada MPPT' : 'hay 2 strings por entrada MPPT y su suma no pasa la corriente inversa del módulo ni la capacidad del cable'}, así que los strings llegan directo al inversor sin fusibles (RGR N°02, 9.5.1 y 9.8) y el medio de desconexión en CC es el del inversor (6.3). Revisa en su ficha que lo traiga, y también el DPS. Si el inversor no trae seccionador de CC, marca esa opción en el paso 3 y se agrega la caja.</p>` : '';
  const fuente = (t) => (t.id === 'ca' ? `${ais ? 'ITG RIC N°9.1' : 'RGR N°02'}, RIC N°02 (tableros) y RIC N°04, 5.32 (colores).` : ais ? 'ITG RIC N°9.1/2021 (sistemas fotovoltaicos aislados).' : 'RGR N°02/2024 y checklist TE4 de la SEC (4.14 a 4.16, 5.9, 5.15, 5.19, 5.25 y 5.26).');
  return `
  <div class="result">
    <h3>Armado de los tableros</h3>
    <p class="note">Vista frontal de cada tablero con sus equipos en riel DIN, la barra de tierra y los cables con sus colores. Va en el PDF de la cotización y sus equipos quedan en los materiales.</p>
    ${sinCaja}
    ${ts.map((t, i) => `<h4>${esc(t.nombre)}</h4>
    <p class="min">${esc(t.sub)} · ${t.filas.length} riel${t.filas.length > 1 ? 'es' : ''} de ${t.porFila} módulos, ${fmt(t.usado, 1)} ocupados · aprox. ${t.dims.ancho} × ${t.dims.alto} mm</p>
    <div class="armado-wrap">${svgTableroFV(t)}</div>
    ${htmlVerificacion(t.avisos, esc, { titulo: `Revisión: ${t.id === 'ca' ? (ais ? 'ITG RIC N°9.1 y RIC N°02' : 'RGR N°02 y RIC N°02') : ais ? 'ITG RIC N°9.1' : 'RGR N°02'}`, fuente: fuente(t) })}
    <details class="arm-cuadro"><summary>Materiales de este tablero (${t.materiales.length})</summary><table class="kv">${t.materiales.map((m) => `<tr><td>${esc(m.desc)}</td><td>${fmt(m.cant, 0)} ${esc(m.unidad)}</td></tr>`).join('')}</table></details>
    <div class="actions"><button type="button" class="ghost" data-fvtab-png="${i}">🖼 Guardar imagen</button></div>`).join('')}
    <p id="fvtab-msg" class="note"></p>
    ${ref(ais ? 'ITG RIC N°9.1/2021, puntos 6.3, 9, 13, 14, 15 y 16. RIC N°02 (tableros) y RIC N°04, 5.32 (colores).' : 'RGR N°02/2024, puntos 6.3, 9.5.1, 9.8 a 9.13, 11.2, 11.17, 11.25, 14.5 a 14.18, 14.21, 14.22 y 18. RIC N°02 (tableros de CA) y RIC N°04, 5.32 (colores).')}
  </div>`;
}

// Dibujos de los tableros FV para el PDF de la cotización (van junto al unilineal)
function dibujosTablerosFV(r) {
  return FV.tablerosFV(r).map((t) => ({
    titulo: `Armado: ${t.nombre}`,
    svg: svgTableroFV(t, { fondo: '#ffffff' }),
    pie: `${t.sub}. ${t.filas.length} riel${t.filas.length > 1 ? 'es' : ''} de ${t.porFila} módulos, gabinete aprox. ${t.dims.ancho} x ${t.dims.alto} mm. Dibujo referencial del armado; ${t.cc ? 'positivo rojo, negativo negro y tierra verde/amarillo' : 'cables según RIC N°04, 5.32'}.`,
  }));
}

function resultadoAislada(r, s, p) {
  const ej = s._ej ? `<p class="example">💡 Ejemplo: ${EJEMPLOS[s._ej].txt}</p>` : '';
  if (r.faltan) return `<div class="result">${ej}<p class="placeholder">Falta ${r.faltan.join(' y ')}.</p></div>`;
  if (r.error) return `<div class="result falt">${ej}<h3>No se puede armar el sistema</h3><p>${esc(r.error)}</p></div>`;
  const { cfg, panel, prot, ac } = r;
  const izCC = (S) => FV.capacidadCC(S, { T: r.Tcc });
  const bat = r.quimica === 'litio' ? 'litio (LFP) con BMS' : 'plomo ácido';
  return `
  <div class="result">
    ${ej}
    <h3>Resumen</h3>
    <div class="big">${fmt(r.kWp)} kWp · ${cfg.total} paneles · ${fmt(r.kWhBanco, 1)} kWh de baterías</div>
    <table class="kv">
      <tr><td>Consumo de diseño</td><td>${fmt(r.Edia, 1)} kWh al día</td></tr>
      <tr><td>Horas sol pico de junio sobre los paneles</td><td>${fmt(r.hsp, 2)}${s.hspDiseno ? '' : ' <small>(estimación conservadora)</small>'}${r.incl != null ? ` · ${fmt(r.incl, 0)}° al ${FV.nombreOrientacion(r.az).toLowerCase()}` : ''}</td></tr>
      <tr><td>Paneles</td><td>${cfg.total} × ${fmt(panel.Wp, 0)} Wp <small>(${cfg.Np} string${cfg.Np > 1 ? 's' : ''} de ${cfg.Ns})</small></td></tr>
      <tr><td>Producción en junio</td><td>${fmt(r.prodDiaInvierno, 1)} kWh al día ${ok(r.prodDiaInvierno >= r.Edia - 1e-9, 'Cubre', 'No cubre')}</td></tr>
      <tr><td>Banco de baterías</td><td>${bat}, ${r.Vbanco} V · ${fmt(Math.ceil(r.Ah), 0)} Ah (${fmt(r.kWhBanco, 1)} kWh)</td></tr>
      <tr><td>Controlador de carga MPPT</td><td>${r.controladorA ?? '–'} A a ${r.Vbanco} V <small>(carga ${fmt(r.Ictrl, 1)} A)</small></td></tr>
      <tr><td>Inversor aislado</td><td>${r.Pinv ? `${fmt(r.Pinv)} kW, 220 V 50 Hz` : '–'}</td></tr>
    </table>
    ${r.avisos.map((a) => `<p class="warn-s">${esc(a)}</p>`).join('')}
    ${r.prodDiaInvierno < r.Edia - 1e-9 ? QH.caja({
    que: `en junio, el mes de menos sol, los paneles producen ${fmt(r.prodDiaInvierno, 1)} kWh al día y el consumo es ${fmt(r.Edia, 1)} kWh: en invierno las baterías se irán descargando y el sistema se cortará.`,
    pasos: [`<b>Usa ${Math.ceil((cfg.total * r.Edia) / r.prodDiaInvierno - 1e-9)} paneles o más</b> (hoy ${cfg.total}), armados en strings de ${r.NsMin} a ${r.NsMax}.`, 'O baja el consumo de diseño (equipos más eficientes, menos horas de uso) o agrega un generador de respaldo para el invierno.', 'Inclinar más los paneles (cerca de la latitud + 10 a 15°) aumenta la producción de invierno.'],
    ref: 'ITG RIC N°9.1/2021, puntos 12 y 13 (dimensionamiento de sistemas aislados).',
  }) : ''}
    <p class="note">Se dimensiona para el mes de menos sol (junio), con ${fmt(r.autonomia)} día${r.autonomia === 1 ? '' : 's'} de autonomía y una descarga de ${fmt(r.dod * 100, 0)} % de las baterías${r.quimica === 'plomo' ? ' (en plomo ácido conviene no pasar del 50 % para alargar su vida)' : ''}. La radiación es una estimación: para un proyecto usa el Explorador Solar del Ministerio de Energía y escribe las horas sol pico de junio sobre los paneles.</p>
    ${ref('ITG RIC N°9.1/2021, puntos 12 y 13. RGR N°06/2024, anexo D (profundidad de descarga).')}
  </div>

  <div class="result">
    <h3>Lado de corriente continua</h3>
    <table class="kv">
      <tr><td>Voc del string en frío ≤ ${fmt(r.VmaxCtrl, 0)} V del controlador</td><td>${fmt(r.VocFrio, 0)} V ${ok(r.VocFrio <= r.VmaxCtrl)}</td></tr>
      ${r.VmaxCtrl > FV.VMAX_CC ? `<tr><td>Voc en frío ≤ ${fmt(FV.VMAX_CC, 0)} V, el máximo en CC de la ITG (5.3)</td><td>${fmt(r.VocFrio, 0)} V ${ok(r.VocFrio <= FV.VMAX_CC)}</td></tr>` : ''}
      <tr><td>Vmp en calor sobre la carga del banco (≈ ${fmt(1.2 * r.Vbanco, 0)} V)</td><td>${fmt(r.VmpCalor, 0)} V ${ok(r.VmpCalor >= 1.2 * r.Vbanco)}</td></tr>
      <tr><td>Isc del arreglo ×1,25 (contra la Isc máx. del controlador)</td><td>${fmt(r.IscArreglo, 1)} A</td></tr>
      <tr><td>${r.Ssalida ? `Cable de la caja CC al controlador <small>(junta ${cfg.Np} strings)</small>` : 'Cable de los paneles'}</td><td>${fmt(r.Ssalida ?? r.Sdc)} mm² H1Z2Z2-K${r.dc ? ` · caída ${fmt(r.dc.pct)} %` : ''}</td></tr>
      ${r.Ssalida ? `<tr><td>Cable de cada string a la caja CC</td><td>${fmt(r.Sdc)} mm² H1Z2Z2-K</td></tr>` : ''}
      <tr><td>Corriente del cable${r.Ssalida ? ' que junta los strings' : ''} y su capacidad a ${fmt(r.Tcc)} °C</td><td>${fmt(prot.IcableArreglo, 1)} A ≤ ${fmt(izCC(r.Ssalida ?? r.Sdc), 1)} A ${ok(izCC(r.Ssalida ?? r.Sdc) >= prot.IcableArreglo)}</td></tr>
      <tr><td>Protección de cada string, en + y −</td><td>Fusible gPV ${prot.fusible ?? '–'} A, ${prot.tensionFusible ?? '–'} V CC ${ok(prot.fusibleOk, 'Cumple', 'No cumple')}</td></tr>
      <tr><td>Seccionador bajo carga y DPS tipo 2</td><td>${prot.seccionador ?? '–'} A, ≥ ${fmt(prot.VocMax, 0)} V CC</td></tr>
      <tr><td>Protección controlador → barra CC</td><td>${r.protCtrl ?? '–'} A CC · ${r.Sctrl ? `${fmt(r.Sctrl)} mm²` : '–'}</td></tr>
      <tr><td>Protección del banco de baterías</td><td>${r.protBat ?? '–'} A CC con seccionador · ${r.Sbat ? `${fmt(r.Sbat)} mm²` : '–'}</td></tr>
      <tr><td>Protección barra CC → inversor</td><td>${r.protInv ?? '–'} A CC · ${r.Sinv ? `${fmt(r.Sinv)} mm²` : '–'} <small>(${r.Ibat ? fmt(r.Ibat, 0) : '–'} A a plena carga)</small></td></tr>
      ${r.LmaxInv && r.LmaxCtrl ? `<tr><td>Largo máximo de los cables del banco, con caída menor a 1,5 %</td><td>${fmt(r.LmaxInv, 1)} m al inversor · ${fmt(r.LmaxCtrl, 1)} m al controlador</td></tr>` : ''}
    </table>
    ${r.VocFrio > r.VmaxCtrl || r.VmpCalor < 1.2 * r.Vbanco ? QH.caja({
      que: r.VocFrio > r.VmaxCtrl ? `en frío la tensión del string (${fmt(r.VocFrio, 0)} V) supera la entrada máxima del controlador (${fmt(r.VmaxCtrl, 0)} V): lo puede dañar.` : `en verano la tensión de trabajo del string (${fmt(r.VmpCalor, 0)} V) queda muy cerca de la del banco: el controlador MPPT no alcanza a cargarlo bien.`,
      pasos: [r.NsMin <= r.NsMax ? `<b>Arma strings de ${r.NsMin} a ${r.NsMax} paneles</b> (hoy ${cfg.Ns}).` : '', 'O usa un controlador con mayor tensión de entrada FV.'],
      ref: 'RGR N°02/2024: tensión de los equipos igual o mayor que la tensión máxima del sistema fotovoltaico. Rango del controlador según su ficha.',
    }) : ''}
    ${QH.qhFusibleFV({ fusible: prot.fusible, fusibleMin: prot.fusibleMin, Irev: panel.Irev ?? 20, Np: cfg.Np, aislada: true, ok: prot.fusibleOk })}
    ${notaCapacidadCC(r.Tcc, true)}
    <ul class="small">
      <li>En un sistema aislado los fusibles o disyuntores de CC van siempre en la conexión de los paneles, el controlador, las baterías y el inversor, también con uno o dos strings (14.3). La excepción de hasta dos strings sin fusibles es de la RGR N°02 y solo vale para sistemas conectados a la red.</li>
      <li>Fusibles gPV (IEC 60269-6), interruptores y seccionadores de CC (IEC 60947-2 o 60947-3) capaces de cortar arcos en CC; DPS tipo 2 (IEC 61643-11). Lado CC con aislamiento clase II (14.4 a 14.9).</li>
      <li>El seccionador de la caja se acciona desde fuera, o la caja lleva contratapa, y su posición abierta o cerrada va marcada en forma indeleble (9.7).</li>
      <li>Elementos de seccionamiento para desconectar el controlador, las baterías y el inversor de todas sus fuentes a la vez (6.3).</li>
      <li>Protecciones de CC en un tablero de CC y las de CA en uno de CA; hasta 3 kW pueden ir en un solo tablero, separadas y rotuladas CC y CA (14.12).</li>
      <li>El controlador va lo más cerca posible de las baterías, nunca encima de ellas salvo que el fabricante lo permita (13.5).</li>
      <li>Los cables del banco tienen su propio límite de caída, 1,5 % (RGR N°06, 10.7). Si quedan más largos que lo indicado, sube la sección. <a href="#/bess">Revisa la ubicación y las demás exigencias del banco ›</a></li>
    </ul>
    ${ref('ITG RIC N°9.1/2021, puntos 5.3, 6.3, 9, 11.17, 11.22, 13 y 14. RGR N°06/2024, puntos 10 y 13 (baterías).')}
  </div>

  <div class="result">
    <h3>Lado de corriente alterna</h3>
    <table class="kv">
      <tr><td>Corriente del inversor</td><td>${ac ? fmt(ac.I, 1) : '–'} A</td></tr>
      <tr><td>Interruptor general termomagnético</td><td>Bipolar ${ac?.In ?? '–'} A, manual y con indicador On-Off (14.19)</td></tr>
      <tr><td>Protector diferencial</td><td>2P ${ac?.InDif ?? '–'} A, máximo 300 mA, tipo ${esc(r.tipoDif)}</td></tr>
      <tr><td>Conductor inversor → tablero</td><td>${ac?.S ? `${fmt(ac.S)} mm² · tierra ${fmt(ac.Spe)} mm²` : '–'}</td></tr>
    </table>
    <ul class="small">
      <li>El general y el diferencial van en el tablero de distribución, a no más de 2 m del inversor (14.16).</li>
      <li>La caída de tensión entre el inversor y el punto más desfavorable del consumo tiene que ser menor a 3 % (11.19): es más exigente que el 5 % del RIC N°03 para una instalación con empalme.</li>
      <li>Esquema TN-S: el neutro de salida del inversor se une a la tierra de protección solo en ese tablero, antes de los diferenciales (ITG 15.5, RIC N°05 6.4.3). Estructuras, controlador, inversor y tableros a la T.P.</li>
      <li>Sin empalme no se exige la protección mínima de 25 A de vivienda: la general y los circuitos se ajustan a la capacidad del inversor (oficio SEC 132.215/2022). Los circuitos de consumo siguen el RIC N°10 (diferencial de 30 mA en viviendas).</li>
    </ul>
    <p><a class="linkbtn" href="#/verificacion/nueva?tipo=fvAislada">🔋 Hacer la verificación FV aislada (ITG 9.1, 18.3) ›</a></p>
    ${ref('ITG RIC N°9.1/2021, puntos 11.19, 14.10 a 14.19 y 15.')}
  </div>

  <div class="result">
    <h3>Montaje y rotulación</h3>
    <ul class="small">
      <li><b>Paneles:</b> todos con las mismas características y la misma orientación, salvo que cada orientación vaya a su propia entrada MPPT (8.8 y 8.9 a). Sin sombras directas (8.10) y sin sobresalir del techo (6.2). A menos de 10 km de la costa, módulos con la IEC 61701 (8.7 y 7.13).</li>
      <li><b>Techumbre:</b> de 10 a menos de 30 kW, estructura de acceso y cuerda de vida (7.7); desde 30 kW, también pasillo técnico y vía de tránsito (7.8).</li>
      <li><b>A nivel de terreno:</b> un medio que impida el acceso a personas ajenas y que no dé sombra, salvo en sectores agrícolas hasta 5 kW (7.10). Donde haya riesgo de golpes, tuberías con impacto grado 4 y compresión grado 5, o bandejas IK08 (7.9).</li>
      <li><b>Inversor:</b> de fácil acceso para el técnico (12.4), entre 0,60 y 2,0 m de altura, salvo dentro de un gabinete, y con 15 cm libres a cada lado (12.8). No en baños, cocinas ni dormitorios, ni donde haya riesgo de inundación o explosión (12.6).</li>
      <li><b>Controlador de carga:</b> en un lugar seco, sin riesgo de explosión y con 10 cm libres en todas direcciones, o lo que pida el fabricante si es más (13.6).</li>
      <li><b>A la intemperie</b>, el inversor y el controlador solo con IP55 o más y protegidos del sol directo; dentro de una sala basta IP20 (12.7 y 13.7).</li>
      <li><b>Rotulación:</b> señalética cerca de los paneles (16.2), aviso de peligro en las cajas de conexión y de paso (16.4 y 16.10), placa en los tableros con tensión, corriente, potencia máxima, grado IP y si hay baterías o generador (16.5), strings numerados (16.11) y los procedimientos de encendido y de apagado de emergencia en los tableros donde se hacen (16.13).</li>
    </ul>
    ${ref('ITG RIC N°9.1/2021, puntos 6.2, 7.7 a 7.10, 7.13, 8.7 a 8.10, 12.4 a 12.8, 13.6, 13.7 y 16.')}
  </div>

  <div class="result">
    <h3>Diagrama unilineal de referencia</h3>
    <div class="unifilar-wrap">${unilinealFVAislada(r, p)}</div>
    <p class="min">Desliza el diagrama para verlo completo.</p>
    <p class="note">De los paneles a los consumos: strings, caja de conexión CC, controlador de carga, barra CC con el banco de baterías y sus protecciones, inversor aislado, tablero CA con la general, la neutralización TN-S y el diferencial, y la puesta a tierra. No hay empalme ni medidor. Antes de presentarlo completa el poder de ruptura (kA), las curvas, las marcas y modelos y los valores medidos de tierra.</p>
    <div class="actions"><button type="button" id="unifilar-img" class="ghost">🖼 Guardar o compartir imagen</button></div>
    <p id="unifilar-msg" class="note"></p>
    ${ref('ITG RIC N°9.1/2021, anexo 7 (arquitectura T2I) y puntos 14 a 16. RIC N°18, anexo 18.3 (simbología). RIC N°05, 6.4.3 (TN-S).')}
  </div>
${htmlTablerosFV(r)}

  <div class="result">
    <h3>Materiales</h3>
    <table class="kv">${FV.materialesFVAislada(r).filter((i) => i.grupo === 'mat').map((i) => `<tr><td>${esc(i.desc)}</td><td>${fmt(i.cant, 0)} ${esc(i.unidad)}</td></tr>`).join('')}</table>
    <div class="actions"><button type="button" id="fv-cotizar">🧾 Crear cotización con estos materiales</button></div>
  </div>
  <p class="aviso-ref">⚠️ Resultados y diagrama referenciales: pueden tener errores. Compruébalos siempre con las fichas técnicas y la ITG RIC N°9.1 vigente antes de usarlos.</p>
  <p class="disclaimer">Propuesta preliminar para orientar el proyecto. El proyecto lo debe firmar un instalador eléctrico autorizado.</p>`;
}
