// Pantalla "Memoria de cálculo" para proyectos industriales y comerciales.
import * as M from './memoria.js';
import { AMPACIDAD, METODOS, TIPOS_CABLE } from './data.js';
import { esNativo, guardarArchivo, compartirArchivo } from './nativo.js';
import { generarPDFMemoria, nombreArchivoMemoria } from './pdf-memoria.js';
import * as QH from './que-hacer.js';
import { TIEMPOS_DESPEJE } from './seguridad.js';
import { montarGuardarFicha } from './ficha-ui.js';
import * as LL from './llevar.js';
import * as MC from './malla-comun.js';
import * as RU from './memoria-ric-ui.js';
import * as FB from './fabricantes.js';
import { ikTableros, paraCurvas, selectividadTableros } from './memoria-ric.js';
import * as PS from './pasos.js';
import { unilinealArbol } from './unilineal-arbol.js';
import { exportarSvgPng } from './exportar-svg.js';
import { svgBanco } from './banco-esquema.js';
import { svgSelectividad } from './calcs-protecciones.js';
import { htmlVerificacion } from './ric02.js';
import { botonEjemplo, marcarEjemplo } from './ejemplos-ui.js';
import { montarVistaMalla, geometriaDesdeMemoria } from './malla-vista.js';
import * as AR from './armador.js';
import * as AU from './armador-ui.js';
import { crearCotizacionCon } from './cotizaciones.js';
import { tipoTrabajoDe } from './cotizacion.js';

const fmt = (x, d = 2) => (x == null || Number.isNaN(x) || !Number.isFinite(x) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ok = (b, si = 'Cumple', no = 'No cumple') => `<span class="badge ${b ? 'ok' : 'bad'}">${b ? si : no}</span>`;
const ref = (t) => `<p class="ref">📘 ${t}</p>`;
const secTxt = (s) => (s == null ? '–' : `${fmt(s)} mm²`);

const RHO = [['0.0225', '0,0225 Ω·mm²/m: cobre en servicio (IEC 60364-5-52)'], ['0.0221', '0,0221 a 90 °C (RV-K, XLPE)'], ['0.0206', '0,0206 a 70 °C (THHN, PVC)'], ['0.018', '0,018 en frío (da menos caída que la real)'], ['0.017241', '0,0172 a 20 °C (IACS)']];
const FP_OBJ = [['0.93', '0,93 (mínimo inductivo)'], ['0.95', '0,95'], ['0.97', '0,97']];
const abiertos = new Set(['info', 'tipo', 'tab', 't-0', 'res']);
// Orden de las secciones en la memoria completa (el paso a paso las toma de a grupos, pasos.js)
const ORDEN = ['info', 'tipo', 'desc', 'datos', 'tab', 'fp', 'cc', 'sel', 'bd', 'dist', 'ilum', 'ti', 'esp', 'et', 'res'];
const ICONO_ESTADO = { ok: '✅', listo: '🟦', falta: '⚠️', nocumple: '❌', revisar: '🔁' };
const TEXTO_ESTADO = { ok: 'Guardado en la memoria', listo: 'Completo, falta guardarlo', falta: 'Falta información', nocumple: 'Hay algo que no cumple', revisar: 'Cambió un paso anterior: revisa y vuelve a guardar' };

// opciones.pasos: «Proyecto paso a paso», la misma memoria mostrada de a un paso (pasos.js)
export function vistaMemoria(host, state, save, setTitle, opciones = {}) {
  const PASOS = !!opciones.pasos;
  setTitle(PASOS ? 'Proyecto paso a paso' : 'Memoria de cálculo');
  // Contenedor propio: sus eventos se van con él al cambiar de pantalla
  const app = document.createElement('div');
  host.replaceChildren(app);
  state.memoria ??= M.memoriaVacia();
  const m = () => state.memoria;
  // La malla es una sola por proyecto (la misma del SEV y de paso y contacto); el ejemplo usa la suya
  if (!m()._ej && (m().tierra?.electrodo || 'malla') === 'malla') MC.traerComun(state, 'memoria', m().tierra);
  let ultimo = null;
  let vistaMalla = null;
  // Paso a la vista (solo en «Proyecto paso a paso») y qué parte de cada tablero muestra
  const paso = () => PS.pasoPorId(state.pasoActual);
  const parte = () => (PASOS ? paso().parte : undefined);

  const get = (p) => p.split('.').reduce((o, k) => (o == null ? o : o[k]), m());
  const set = (p, v) => {
    const ks = p.split('.'); const k = ks.pop();
    const o = ks.reduce((a, x) => a[x], m());
    o[k] = v;
    if (m()._ej) { m()._ej = false; marcarEjemplo(app, null); }
  };

  const inp = (label, p, opts = {}) => `<label${opts.cls ? ` class="${opts.cls}"` : ''}><span>${label}</span><input data-p="${p}" ${opts.txt ? '' : 'inputmode="decimal"'} value="${esc(get(p))}" autocomplete="off"${opts.ph ? ` placeholder="${esc(opts.ph)}"` : ''}></label>`;
  const sel = (label, p, opciones, extra = '') => {
    const v = String(get(p) ?? '');
    return `<label><span>${label}</span><select data-p="${p}" ${extra}>${opciones.map(([k, l]) => `<option value="${esc(k)}"${v === String(k) ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
  };
  const area = (label, p, ph = '') => `<label class="memo-area"><span>${label}</span><textarea data-p="${p}" rows="3"${ph ? ` placeholder="${esc(ph)}"` : ''}>${esc(get(p))}</textarea></label>`;
  const det = (id, titulo, cuerpo, cls = '') => `<details class="memo-sec ${cls}" data-s="${id}"${abiertos.has(id) || (PASOS && paso().secciones.includes(id)) ? ' open' : ''}><summary>${titulo}</summary>${cuerpo}</details>`;

  const h = () => ({ m, inp, sel, det, area, esc, fmt, ok });
  let mas500 = '';
  const ids500 = () => (ultimo?.tab?.tableros || []).filter((t) => (t.alim.Id || 0) > 500).map((t) => t.id).join(',');

  const DIF_OPC = [['', 'Automático (30 mA)'], ['10', '10 mA'], ['30', '30 mA'], ['300', '300 mA'], ['no', 'Sin diferencial']];
  // Tipo del diferencial según la componente continua del circuito (RIC N°11, 17.4.2.5; RIC N°05, 7.8.3)
  const TIPO_DIF_OPC = [['', 'Sin indicar'], ['A', 'A'], ['B', 'B'], ['A o B', 'A o B']];
  // RIC N°02 de un tablero: sus diferenciales (6.2.6) y la lista de lo que cumple, no cumple y debe llevar
  function htmlRic02Tablero(id) {
    const p = prots().find((x) => x.id === id);
    if (!p) return '';
    const difs = p.difs || [];
    const tabla = difs.length ? `<table class="grid memo-t"><tr><th>Diferencial</th><th>Circuitos</th><th>Σ In aut. A</th><th>General A</th><th>In dif. A</th><th>6.2.6</th></tr>
      ${difs.map((g) => `<tr><td>${g.nombre}${g.manual ? '' : '*'} · ${g.polos}P ${g.sens} mA${g.tipoDif ? ` tipo ${esc(g.tipoDif)}` : ''}</td><td>${g.keys.map((j) => esc(p.circuitos[j]?.nombre || '')).join(', ')}${g.masDe3 ? ' ⚠️' : ''}</td><td>${fmt(g.suma, 0)}</td><td>${g.InArriba ?? '–'}</td><td>${g.In ?? '–'}${g.escrito ? '' : '*'}</td><td>${g.ok ? '✅' : '❌'}</td></tr>`).join('')}</table>
      <p class="tref">* Propuesto por la app. Cumple si la In del diferencial es igual o mayor que la general de arriba, o que la suma de los automáticos que dependen de él (RIC N°02, 6.2.6). Máximo 3 circuitos por diferencial (RIC N°10, 5.1.3.7). Tipo A con cargas no lineales, como LED o computadores, y tipo B si la carga puede no tener paso por cero (RIC N°05, 7.8.3). El diferencial, el grupo, su In y su tipo se cambian en cada circuito.</p>` : '';
    return `<h4>Diferenciales y RIC N°02</h4>${tabla}${htmlVerificacion(p.ric02, esc, { titulo: `Revisión del RIC N°02: ${p.nombre}` })}`;
  }
  const htmlRic02Inst = () => htmlVerificacion(PS.ric02Instalacion(ultimo), esc, { titulo: 'RIC N°02: tablero general (6.5.1 y 6.5.2)' });

  // Neutro del alimentador trifásico (RIC N°04, 5.3; RIC N°03, 6.4)
  const NEUTRO = [['', 'Con LED, computadores o variadores: 50 % mayor que la fase'], ['igual', 'Cargas lineales, o filtros en cada carga: igual a la fase'], ['sin', 'Sin neutro']];
  const filaNeutro = (t, a) => (t.tablero.fases === '1' || a.S == null ? '' : `<tr><td>Neutro${a.kN > 1 ? ', 50 % mayor que la fase (RIC N°04, 5.3)' : a.kN ? ', igual a la fase (RIC N°03, 6.4.2 o 6.4.3 b)' : ''}</td><td>${!a.kN ? 'sin neutro' : a.Sn ? secTxt(a.Sn) : 'sobre la mayor de la tabla'}</td></tr>`);

  // Ambiente explosivo (RIC N°12, 11.1.5): qué conductores van con 15 % menos de capacidad
  const CLASIF = [['', 'Sí: capacidad × 0,85'], ['no', 'No, va completo fuera']];
  const selClasif = (label, p) => (M.esExplosivo(m()) ? sel(label, p, CLASIF, 'data-re') : '');

  function htmlTablero(t, i) {
    const p = `tableros.${i}`;
    const otros = m().tableros.filter((o, j) => j !== i);
    const metodos = Object.keys(AMPACIDAD[t.tipo] || AMPACIDAD[90]).map((k) => [k, METODOS[k]]);
    const metodosC = ['B1', ...Object.keys(AMPACIDAD[PS.cableCircuitos(t).tipo]).filter((k) => k !== 'B1')].map((k) => [k, METODOS[k]]);
    const cableC = !(t.circuitos || []).length ? '' : `<div class="g2">${sel('Cable de los circuitos', `${p}.tipoC`, Object.entries(TIPOS_CABLE).map(([k, v]) => [k, v.replace('Servicio ', '')]), 'data-re')}${sel('Método de los circuitos', `${p}.metodoC`, metodosC)}${selClasif('Circuitos por áreas clasificadas', `${p}.clasifC`)}</div>
      <p class="tref">Con ellos se calcula la capacidad Iz de cada circuito (Ib ≤ In ≤ Iz).</p>`;
    const pt = parte();
    const circs = (t.circuitos || []).map((c, j) => {
      const q = `${p}.circuitos.${j}`;
      const nom = esc(c.nombre || 'Circuito');
      const cant = M.n(c.cant, 1) > 1 ? `${M.n(c.cant, 1)} × ` : '';
      if (pt === 'alim') {
        return `<div class="item memo-c"><p class="pp-c">${cant}${nom}</p><div class="g2 g3c">${inp('L (m)', `${q}.L`, { ph: 'al punto más lejano' })}${inp('S (mm²)', `${q}.S`)}</div></div>`;
      }
      if (pt === 'prot') {
        const rc = ultimo?.tab?.tableros.find((x) => x.id === t.id)?.circ[j];
        const sug = rc ? PS.inSugerido(rc.I) : null;
        const pd = prots().find((x) => x.id === t.id)?.circuitos[j]?.dif;
        return `<div class="item memo-c"><p class="pp-c">${cant}${nom}${rc ? ` <small>· Ib ${fmt(rc.I, 1)} A</small>` : ''}</p><div class="g2">${inp('Automático In (A)', `${q}.In`, { ph: sug ? `${sug} (sugerido)` : '' })}${sel('Curva', `${q}.curva`, (FB.modelo(t.modeloCirc)?.curvas || ['C', 'B', 'D']).map((x) => [x, x]))}</div>
          <div class="g2 g3c">${sel('Diferencial', `${q}.dif`, DIF_OPC)}${inp('Grupo dif.', `${q}.difG`, { ph: pd ? `${pd.nombre} (auto)` : '–' })}${inp('In dif. (A)', `${q}.difIn`, { ph: pd?.In ? `${pd.In} (6.2.6)` : '' })}${sel('Tipo dif.', `${q}.difTipo`, TIPO_DIF_OPC)}</div></div>`;
      }
      return `<div class="item memo-c">
        <div class="rec-h"><input data-p="${q}.nombre" value="${esc(c.nombre)}" placeholder="Circuito o equipo" autocomplete="off"><button type="button" class="del" data-del-c="${i}.${j}" aria-label="Quitar circuito">✕</button></div>
        <div class="g4 memo-g">
          ${inp('Circuitos', `${q}.cant`)}${inp('Centros', `${q}.centros`)}${inp('W c/u', `${q}.W`)}${inp('FP', `${q}.fp`)}
          ${inp('η', `${q}.eta`)}${sel('Fases', `${q}.fases`, [['1', '1 F'], ['3', '3 F']])}${pt === 'cargas' ? '' : `${inp('L (m)', `${q}.L`, { ph: 'opc.' })}${inp('S (mm²)', `${q}.S`, { ph: 'opc.' })}${sel('Diferencial', `${q}.dif`, DIF_OPC)}${inp('Grupo dif.', `${q}.difG`, { ph: 'auto' })}`}
        </div></div>`;
    }).join('');
    const desdeSel = `<label><span>Se alimenta desde</span><select data-p="${p}.desde" data-desde>
          <option value="">Empalme (alimentador)</option>${otros.map((o) => `<option value="${esc(o.id)}"${t.desde === o.id ? ' selected' : ''}>${esc(o.nombre || 'Tablero')}</option>`).join('')}</select></label>`;
    if (pt === 'cargas') {
      const cuerpoC = `<div class="rec memo-tab">
        <div class="rec-h"><input data-p="${p}.nombre" value="${esc(t.nombre)}" placeholder="Nombre del tablero" autocomplete="off"><button type="button" class="del" data-del-t="${i}" aria-label="Quitar tablero">✕</button></div>
        <div class="g2">${desdeSel}${sel('Alimentador', `${p}.fases`, [['3', 'Trifásico'], ['1', 'Monofásico']])}${inp('Factor de demanda', `${p}.fd`)}</div>
        <p class="tref">Factor de demanda según el tipo de consumo (RIC N°03). "Circuitos" = cuántos circuitos iguales. W c/u = potencia por centro (en motores, la del eje). η = rendimiento (1 si no es motor).</p>
        <h4>Circuitos</h4>${circs}
        <button type="button" class="add" data-add-c="${i}">+ Circuito</button>
        <div class="result memo-r" id="rt-${i}"></div></div>`;
      return det(`t-${i}`, `<span data-tn="${i}">${esc(t.nombre || 'Tablero')}</span>`, cuerpoC, 'memo-sub');
    }
    if (pt === 'alim' || pt === 'prot') {
      const campos = pt === 'alim'
        ? `<div class="g2">${inp('Largo alimentador (m)', `${p}.L`)}${sel('Cable', `${p}.tipo`, Object.entries(TIPOS_CABLE).map(([k, v]) => [k, v.split(' (')[0]]), 'data-re')}
          ${sel('Secciones', `${p}.serie`, [['mm2', 'mm² (RV-K, RZ1-K)'], ['awg', 'AWG (THHN)']])}</div>
          ${sel('Método de instalación (tabla 4.4)', `${p}.metodo`, metodos)}
          <div class="g2 g3c">${inp('Temp. (°C)', `${p}.temp`)}${inp('f. agrup. fa', `${p}.fa`)}${inp('f. terreno fs', `${p}.fs`)}</div>
          ${sel('Neutro, si es trifásico', `${p}.neutro`, NEUTRO)}
          ${selClasif('Alimentador por áreas clasificadas (RIC N°12, 11.1.5)', `${p}.clasif`)}
          <div class="g2">${inp('Ic = factor × In', `${p}.kc`, { ph: '1,25' })}${inp('Disyuntor (A)', `${p}.Id`, { ph: 'automático' })}${inp('Sección mínima (mm²)', `${p}.Smin`, { ph: t.desde ? '2,5' : '4' })}</div>
          <p class="tref">fa: RIC N°04, 6.2.4 y 6.2.5 (cables juntos en bandeja o ducto). fs: solo enterrados. Factor 1,25 para motores (RIC N°07); 1 si no hay motores. Sección mínima: escribe la que vas a instalar si es mayor que la calculada. L y S de cada circuito son para su caída de tensión y para la Ik mínima al final (paso 6).</p>
          <h4>Circuitos: largo y sección</h4>${cableC}${circs}`
        : `<div class="g2">${inp('Disyuntor del alimentador (A)', `${p}.Id`, { ph: `${ultimo?.tab?.tableros.find((x) => x.id === t.id)?.alim.Id ?? ''} (paso 3)` })}</div>
          ${RU.camposTablero(h(), p, t, ultimo?.tab?.tableros.find((x) => x.id === t.id)?.alim.Id || 0)}
          <h4>Automáticos de los circuitos</h4>
          <p class="tref">Si lo dejas vacío se usa el sugerido: el primero normalizado mayor o igual que la corriente del circuito (10 A como mínimo). Revisa que corresponda al uso (RIC N°10).</p>${circs}`;
      const cuerpoA = `<div class="rec memo-tab">${campos}<div class="result memo-r" id="rt-${i}"></div></div>`;
      return det(`t-${i}`, `<span data-tn="${i}">${esc(t.nombre || 'Tablero')}</span>`, cuerpoA, 'memo-sub');
    }
    const cuerpo = `<div class="rec memo-tab">
      <div class="rec-h"><input data-p="${p}.nombre" value="${esc(t.nombre)}" placeholder="Nombre del tablero" autocomplete="off"><button type="button" class="del" data-del-t="${i}" aria-label="Quitar tablero">✕</button></div>
      <div class="g2">
        ${desdeSel}
        ${sel('Alimentador', `${p}.fases`, [['3', 'Trifásico'], ['1', 'Monofásico']])}
        ${inp('Factor de demanda', `${p}.fd`)}${inp('Largo alimentador (m)', `${p}.L`)}
        ${sel('Cable', `${p}.tipo`, Object.entries(TIPOS_CABLE).map(([k, v]) => [k, v.split(' (')[0]]), 'data-re')}
        ${sel('Secciones', `${p}.serie`, [['mm2', 'mm² (RV-K, RZ1-K)'], ['awg', 'AWG (THHN)']])}
      </div>
      ${sel('Método de instalación (tabla 4.4)', `${p}.metodo`, metodos)}
      <div class="g2 g3c">${inp('Temp. (°C)', `${p}.temp`)}${inp('f. agrup. fa', `${p}.fa`)}${inp('f. terreno fs', `${p}.fs`)}</div>
      ${sel('Neutro, si es trifásico', `${p}.neutro`, NEUTRO)}
      ${selClasif('Alimentador por áreas clasificadas (RIC N°12, 11.1.5)', `${p}.clasif`)}
      <div class="g2">${inp('Ic = factor × In', `${p}.kc`, { ph: '1,25' })}${inp('Disyuntor (A)', `${p}.Id`, { ph: 'automático' })}${inp('Sección mínima (mm²)', `${p}.Smin`, { ph: t.desde ? '2,5' : '4' })}</div>
      ${RU.camposTablero(h(), p, t, ultimo?.tab?.tableros.find((x) => x.id === t.id)?.alim.Id || 0)}
      <p class="tref">fa: RIC N°04, 6.2.4 y 6.2.5 (cables juntos en bandeja o ducto). fs: solo enterrados (resistividad térmica del suelo). Factor 1,25 para motores (RIC N°07); 1 si no hay motores. Deja el disyuntor vacío para elegirlo automáticamente. Sección mínima: escribe la que vas a instalar si es mayor que la calculada.</p>
      ${t.nota ? `<p class="tref">ℹ️ ${esc(t.nota)}</p>` : ''}
      <h4>Circuitos</h4>
      <p class="tref">"Circuitos" = cuántos circuitos iguales. W c/u = potencia por centro (en motores, la del eje). η = rendimiento (1 si no es motor). L y S son opcionales, para la caída del circuito.</p>
      ${cableC}${circs}
      <button type="button" class="add" data-add-c="${i}">+ Circuito</button>
      <div class="result memo-r" id="rt-${i}"></div>
    </div>`;
    return det(`t-${i}`, `<span data-tn="${i}">${esc(t.nombre || 'Tablero')}</span>`, cuerpo, 'memo-sub');
  }

  function render() {
    const y = window.scrollY;
    const d = m().datos || (m().datos = { ...M.DATOS_DEFECTO });
    m().info ??= { proyecto: '', cliente: '', direccion: '', autor: '' };
    m().cc ??= M.memoriaVacia().cc; m().bandeja ??= M.memoriaVacia().bandeja; m().tierra ??= M.memoriaVacia().tierra;
    m().canalizaciones ??= [];
    RU.completar(m()); m().tableros.forEach((t) => { t.barras ??= {}; });
    ultimo ??= M.calcularMemoria(m()); mas500 = ids500();
    const cc = m().cc; const ti = m().tierra; const malla = (ti.electrodo || 'malla') === 'malla';
    const sec = {};
    sec['info'] = det('info', 'Proyecto', `<div class="g2">${inp('Proyecto', 'info.proyecto', { txt: true })}${inp('Propietario o cliente', 'info.cliente', { txt: true })}${inp('RUT del propietario', 'info.rutCliente', { txt: true })}${inp('Dirección', 'info.direccion', { txt: true })}${inp('Proyectista', 'info.autor', { txt: true })}${inp('Licencia SEC (clase)', 'info.licencia', { txt: true, ph: 'A, B, C o D' })}${inp('RUT del proyectista', 'info.rutAutor', { txt: true })}</div>`);
    sec['tipo'] = RU.htmlTipo(h());
    sec['desc'] = RU.htmlDescripcion(h());
    sec['datos'] = det('datos', '1. Datos generales', `<div class="g2">${inp('Tensión entre fases (V)', 'datos.V')}${inp('Tensión fase-neutro (V)', 'datos.Vf')}${inp('Frecuencia (Hz)', 'datos.f')}${sel('FP a lograr', 'datos.fpObj', FP_OBJ)}</div>
        <div class="g2">${sel('Resistividad del cobre para caída de tensión', 'datos.rho', RHO)}${inp('Reactancia de los cables x (mΩ/m)', 'datos.x', { ph: '0,08' })}</div>
        <p class="tref">La caída se calcula con ΔV = k · I · L · (ρ / S · cos φ + x · sen φ) (IEC 60364-5-52, anexo G), con el cos φ de cada circuito y de cada alimentador. ρ = 0,0225 es el cobre a su temperatura de servicio (1,25 veces el valor a 20 °C).</p>
        <label class="chk"><input type="checkbox" data-p="datos.ric14" ${d.ric14 ? 'checked' : ''}> Edificio obligado por el RIC N°14 (caída máxima de 2 % en alimentadores y 3 % en cada ramal; revisa el resto en <a href="#/ric14">Eficiencia energética</a>)</label>
        <label class="chk"><input type="checkbox" data-p="datos.ric02especial" ${d.ric02especial ? 'checked' : ''}> Aeropuerto, hotel de más de 300 habitaciones, espectáculos para más de 1.000 personas, centro comercial de más de 2.000 m², edificio de oficinas de gran altura o ambiente explosivo: diferencial general de 300 mA en cada tablero de distribución (RIC N°02, 6.6.4)</label>
        <label class="chk"><input type="checkbox" data-p="datos.banco" ${d.banco !== false ? 'checked' : ''}> Banco de condensadores en el tablero general (el alimentador desde el empalme se calcula con el FP corregido)</label>`);
    sec['tab'] = det('tab', PASOS ? `${paso().icon} ${paso().titulo}: tableros` : '2. Cuadro de cargas y alimentadores', `${m().tableros.map(htmlTablero).join('')}${!PASOS || parte() === 'cargas' ? '<button type="button" class="add" id="mm-add-t">+ Tablero</button>' : ''}`);
    sec['fp'] = det('fp', '3. Factor de potencia', '<div class="result memo-r" id="r-fp"></div>');
    const ccFuente = `${sel('Datos de partida', 'cc.modo', [['transformador', 'Transformador propio (red MT y transformador)'], ['empalme', 'Ik en el empalme (la informa la distribuidora)']], 'data-re')}
        ${cc.modo === 'empalme'
          ? `<div class="g2">${inp('Ik en el empalme (kA)', 'cc.IkEmp', { ph: 'ej. 5' })}${sel('Sistema', 'cc.fases', [['3', 'Trifásico'], ['1', 'Monofásico']])}</div>
            <p class="tref">Pide la Ik a la distribuidora. En monofásico se usa la tensión fase-neutro y los cables cuentan ida y vuelta.</p>`
          : `<div class="g2">${inp('Tensión de la red MT (kV)', 'cc.Ured')}${inp('Ik de la red MT (kA)', 'cc.Ikred')}${inp('Transformador (kVA)', 'cc.Str')}${inp('Tensión de cortocircuito ucc (%)', 'cc.ucc')}${inp('Pérdidas en el cobre (W)', 'cc.Pcu')}${inp('Tensión secundaria (V)', 'cc.U2')}</div>`}`;
    sec['fuente'] = det('fuente', 'Cortocircuito que informa la distribuidora', `${ccFuente}
        <p class="tref">Pide a la distribuidora la corriente de cortocircuito en el punto de empalme (aparece en la factibilidad de suministro). Con ella se calcula la Ik de cada tablero en el paso 5. Si el empalme es en media tensión con transformador propio, usa la Ik o la potencia de cortocircuito de la red MT que informa la compañía.</p>`);
    sec['cc'] = det('cc', PASOS ? '💥 Cortocircuito' : '4. Cortocircuito', `${ccFuente}
        ${sel('Factor de tensión c', 'cc.c', [['1.05', '1,05 (Ik máxima, IEC 60909)'], ['1', '1,00']])}
        ${sel('Riesgo de arco: despeje de la protección de aguas arriba', 'cc.tArco', [['', 'No calcular'], ...TIEMPOS_DESPEJE.filter(([k]) => k !== 'otro')])}
        <h4>Cables ${cc.modo === 'empalme' ? 'desde el empalme' : 'desde el transformador'}</h4>
        ${(cc.tramos || []).map((t, j) => `<div class="item"><div class="rec-h"><input data-p="cc.tramos.${j}.nombre" value="${esc(t.nombre)}" placeholder="Tramo" autocomplete="off"><button type="button" class="del" data-del="cc.tramos.${j}" aria-label="Quitar">✕</button></div>
          <div class="g2 g3c">${inp('L (m)', `cc.tramos.${j}.L`)}${inp('S (mm²)', `cc.tramos.${j}.S`)}${inp('x (mΩ/m)', `cc.tramos.${j}.x`)}</div></div>`).join('')}
        <button type="button" class="add" data-add="cc.tramos">+ Tramo de cable</button>
        <div id="r-tramo"></div>
        <div class="result memo-r" id="r-cc"></div>`);
    sec['sel'] = det('sel', 'Selectividad de protecciones', `<div class="result memo-r" id="r-sel"></div>${area('Nota (opcional)', 'selectividadNota', 'Selectividad entre la protección general y los circuitos, ajustes, tablas del fabricante')}`);
    sec['bd'] = det('bd', '5. Canalizaciones y bandeja', `<h4>Canalizaciones</h4>
        ${(m().canalizaciones || []).map((c, j) => `<div class="item"><div class="rec-h"><input data-p="canalizaciones.${j}.nombre" value="${esc(c.nombre)}" placeholder="Tramo o circuito" autocomplete="off"><button type="button" class="del" data-del="canalizaciones.${j}" aria-label="Quitar">✕</button></div>
          <div class="g2">${inp('Conductores', `canalizaciones.${j}.conductor`, { txt: true })}${inp('Ducto o bandeja', `canalizaciones.${j}.ducto`, { txt: true })}${inp('Largo (m)', `canalizaciones.${j}.largo`)}${inp('Tipo', `canalizaciones.${j}.tipo`, { txt: true })}</div></div>`).join('')}
        <button type="button" class="add" data-add="canalizaciones">+ Canalización</button>
        <p class="tref">El diámetro de cada ducto se verifica con la calculadora "Ducto y llenado" (tablas 4.17 a 4.21 del RIC N°04). El que une el medidor con el primer tablero debe permitir ampliar al doble la sección instalada y ser de 32 mm o más (RIC N°01, 7.15).</p>
        <h4>Bandeja portaconductores</h4>
        <div class="g2">${inp('Ancho (mm)', 'bandeja.ancho')}${inp('Alto (mm)', 'bandeja.alto')}</div>
        ${(m().bandeja.cables || []).map((c, j) => `<div class="item"><div class="rec-h"><input data-p="bandeja.cables.${j}.nombre" value="${esc(c.nombre)}" placeholder="Cable" autocomplete="off"><button type="button" class="del" data-del="bandeja.cables.${j}" aria-label="Quitar">✕</button></div>
          <div class="g2">${inp('Diámetro exterior (mm)', `bandeja.cables.${j}.D`)}${inp('Cantidad', `bandeja.cables.${j}.n`)}</div></div>`).join('')}
        <button type="button" class="add" data-add="bandeja.cables">+ Cable</button>
        <div class="result memo-r" id="r-bd"></div>`);
    sec['dist'] = RU.htmlDistancias(h());
    sec['ilum'] = RU.htmlIluminacion(h());
    sec['ti'] = det('ti', '6. Puesta a tierra', `${sel('Electrodo', 'tierra.electrodo', Object.entries(M.ELECTRODOS), 'data-re')}
        <label class="chk"><input type="checkbox" data-p="tierra.subestacion" ${ti.subestacion ? 'checked' : ''}> La instalación tiene subestación propia (exige 5 Ω, RIC N°06, 6.7.3)</label>
        <label class="chk"><input type="checkbox" data-p="tierra.cond62" ${ti.cond62 ? 'checked' : ''}> Esquema TN-S (neutralización) que cumple el punto 6.2 del RIC N°06: tierra de servicio hasta 80 Ω</label>
        <p class="min">6.2.1: hasta 10 kW, general omnipolar, alimentadores con diferencial de 300 mA y todos los circuitos con 30 mA. 6.2.2: disyuntor omnipolar y protección contra sobretensiones permanentes (UNE-EN 50550) y transitorias (IEC 61643-11) en todos los tableros.</p>
        <h4>Medición de resistividad${malla ? '' : ' (opcional)'}</h4>
        ${RU.camposMedicion(h())}
        ${(ti.med || []).map((f, j) => `<div class="memo-fila">${ti.metodo === 'wenner' ? '' : inp(j ? '' : 'n', `tierra.med.${j}.n`)}${inp(j ? '' : 'a (m)', `tierra.med.${j}.a`)}${inp(j ? '' : 'R (Ω)', `tierra.med.${j}.R`)}<button type="button" class="del" data-del="tierra.med.${j}" aria-label="Quitar">✕</button></div>`).join('')}
        <button type="button" class="add" data-add="tierra.med">+ Medición</button>
        ${malla ? `<h4>Capas del terreno (de la curva patrón)</h4>
        <p class="tref">Espesor y resistividad de cada capa. La última es de espesor infinito; escribe ∞ si su resistividad es infinita. Puedes obtenerlas con <a href="#/sev">Sondeo eléctrico vertical (SEV)</a>, que ajusta las curvas y las trae aquí.</p>
        ${(ti.capas || []).map((c, j) => `<div class="memo-fila">${inp(`E${j + 1} (m)`, `tierra.capas.${j}.E`, { ph: j === ti.capas.length - 1 ? '∞' : '' })}${inp(`ρ${j + 1} (Ω·m)`, `tierra.capas.${j}.rho`, { txt: true })}<button type="button" class="del" data-del="tierra.capas.${j}" aria-label="Quitar">✕</button></div>`).join('')}
        <button type="button" class="add" data-add="tierra.capas">+ Capa</button>
        <h4>Malla</h4>
        <div class="g2">${inp('Largo A (m)', 'tierra.A')}${inp('Ancho B (m)', 'tierra.B')}${inp('Profundidad he (m)', 'tierra.he')}${inp('Retícula (m)', 'tierra.ret')}
          ${inp('Conductor (mm²)', 'tierra.Sc', { ph: 'automático' })}${sel('Uniones', 'tierra.union', Object.entries(M.UNIONES).map(([k, u]) => [k, u.nombre]))}
          ${inp('Tiempo de falla (s)', 'tierra.t')}${inp('Corriente de falla (kA)', 'tierra.If', { ph: 'Ik calculada' })}
          ${inp('ρ equivalente manual (Ω·m)', 'tierra.rhoManual', { ph: 'opcional' })}${sel('Tensión de seguridad VS', 'tierra.VS', [['50', '50 V (seco)'], ['24', '24 V (húmedo)']])}
          ${inp('I0 de la protección (A)', 'tierra.I0', { ph: 'ej. 0,03' })}
          ${ti.subestacion ? `${inp('Capa superficial ρs (Ω·m)', 'tierra.rhoS', { ph: 'gravilla: 3000' })}${inp('Espesor de la capa (m)', 'tierra.hs', { ph: '0,1' })}
          ${inp('Factor de división Sf', 'tierra.Sf', { ph: '1 (sin dato)' })}${inp('X/R en la falla', 'tierra.XR', { ph: 'para Df' })}${inp('Factor de decremento Df', 'tierra.Df', { ph: 'con X/R o 1' })}` : ''}
          ${inp('Barras verticales (cantidad)', 'tierra.nB', { ph: '0' })}${inp('Largo de cada barra (m)', 'tierra.Lr', { ph: '3' })}</div>
        <p class="tref">Las barras van en el perímetro, primero en las esquinas, y se suman a la resistencia con Schwarz (IEEE Std 80, ec. 53 a 56). Barra de 5/8" (15,9 mm).</p>
        <div id="mm-malla-vista"></div>`
        : `<h4>Electrodo</h4>
        <div class="g2">${inp('Resistividad del terreno ρ (Ω·m)', 'tierra.rhoManual', { ph: 'medida o tabla 6.2' })}${ti.electrodo === 'placa' ? inp('Perímetro de la placa (m)', 'tierra.Pe') : inp('Largo L (m)', 'tierra.Le')}
          ${sel('Tensión de seguridad VS', 'tierra.VS', [['50', '50 V (seco)'], ['24', '24 V (húmedo)']])}${inp('I0 de la protección (A)', 'tierra.I0', { ph: 'ej. 0,03' })}</div>
        <p class="tref">Usa la resistividad medida (Wenner o Schlumberger a una separación parecida al largo del electrodo) o un valor de la tabla 6.2. Con diferencial, I0 es su sensibilidad.</p>`}
        ${RU.camposTierra(h())}
        <div class="result memo-r" id="r-ti"></div>`);
    sec['esp'] = RU.htmlEspeciales(h());
    sec['et'] = RU.htmlEspecificaciones(h());
    sec['res'] = det('res', 'Resumen y PDF', `<div class="result memo-r" id="r-res"></div>
        <div id="mm-llevar"></div>
        <p class="aviso-ref">⚠️ Antes de generar el PDF, revisa los datos y resultados: la app puede tener errores y el documento lo firmas tú.</p>
        <div class="actions"><button type="button" id="mm-pdf">Guardar PDF</button><button type="button" id="mm-share" class="ghost">Compartir</button></div>
        <p class="note" id="mm-msg"></p>
        <div id="mm-ficha"></div>`);
    const cabeza = `<p class="intro">Memoria de cálculo de proyectos industriales, comerciales y de viviendas: cuadro de cargas, factor de potencia, alimentadores, caída de tensión, cortocircuito, canalizaciones y puesta a tierra. También puedes traer un proyecto desde Nueva instalación.</p>
      <div class="actions">${botonEjemplo('taller', 'Cargar ejemplo: taller', !!m()._ej, 'id="mm-ej"', true, 'Ejemplo cargado: taller')}<button type="button" id="mm-nuevo" class="ghost">Empezar de cero</button></div>
      <p class="note" id="mm-aviso">${m().origen === 'instalacion' ? '📥 Proyecto traído desde Nueva instalación. Si lo cambias allá, vuelve a tocar "Abrir en Memoria de cálculo".' : ''}</p>`;
    app.innerHTML = `<div class="memo${PASOS ? ' pp' : ''}">
      ${PASOS ? htmlPasos(sec, cabeza) : cabeza + ORDEN.map((k) => sec[k] || '').join('')}
      <p class="disclaimer">Herramienta de apoyo. Revisa los valores contra el pliego vigente y los datos de placa de cada equipo.</p>
    </div>`;
    window.scrollTo(0, y);
    vistaMalla = malla ? montarVistaMalla(app.querySelector('#mm-malla-vista'), 'memoria') : null;
    montarGuardarFicha(app.querySelector('#mm-ficha'), {
      state, save, tipo: 'memoria', datos: () => m(), sugerido: () => m().info?.cliente,
      titulo: () => `Memoria${m().info?.proyecto ? `: ${m().info.proyecto}` : ' de cálculo'}`,
      resumen: () => { const P = ultimo?.tab?.P; return P > 0 ? `${fmt(P / 1000, 1)} kW de demanda` : ''; },
    });
    actualizar();
  }

  // ---------- Resultados ----------
  function htmlTabRes(t) {
    const a = t.alim; const d = ultimo.tab.datos;
    const pt = parte();
    if (pt === 'prot') return htmlProtTablero(t);
    const filas = t.circ.map((c) => `<tr><td>${c.cant > 1 ? `${c.cant} × ` : ''}${esc(c.nombre || 'Circuito')}<br><small>${c.tri ? '3F' : '1F'} · FP ${fmt(c.fp)}${c.eta < 1 ? ` · η ${fmt(c.eta)}` : ''}</small></td>
      <td>${fmt(c.P / 1000, 2)}</td><td>${fmt(c.I, 2)}</td><td>${fmt(c.Q / 1000, 2)}</td><td>${c.pctTotal == null ? '–' : `${fmt(c.pctTotal, 2)}${c.cumpleCirc === false ? ' ⚠️' : ''}`}</td></tr>`).join('');
    const bajo250 = M.enchufesBajo250(m().tableros.find((x) => x.id === t.id)?.circuitos || []);
    const aviso250 = bajo250.map((x) => `<p class="warn-s">⚠️ Revisar: ${esc(M.avisoEnchufe250(x))}</p>`).join('');
    const tabla = (t.circ.length ? `<table class="grid memo-t"><tr><th>Circuito</th><th>P kW</th><th>I A</th><th>Q kvar</th><th>ΔV total %</th></tr>${filas}
      <tr class="tot"><td>Instalado</td><td>${fmt(t.Pinst / 1000, 2)}</td><td></td><td>${fmt(t.Qinst / 1000, 2)}</td><td></td></tr></table>
      <p class="tref">P es la potencia absorbida (W c/u × centros / η). I por circuito; los "n ×" se suman n veces al tablero. La caída usa la misma fórmula que la calculadora Caída de tensión: ΔV = k · I · L · (ρ / S · cos φ + x · sen φ), con k = √3 en trifásico y 2 en monofásico.</p>` : '<p class="placeholder">Agrega circuitos, o deja el tablero vacío si solo alimenta a otros.</p>') + aviso250;
    if (pt === 'cargas') {
      return `${tabla}<table class="kv"><tr><td>Potencia de demanda${t.hijos.length ? ' (incluye tableros que alimenta)' : ''}</td><td>${fmt(t.Pd / 1000, 2)} kW</td></tr>
        <tr><td>FP del tablero</td><td>${fmt(a.fpReal, 3)}</td></tr>
        <tr><td>In = P / (${a.U === d.V && t.tablero.fases !== '1' ? '√3 · ' : ''}${fmt(a.U, 0)} V · FP)</td><td>${fmt(a.In, 1)} A</td></tr></table>
        <p class="tref">Pasa al paso 3: con esta corriente se elige el disyuntor y la sección del alimentador.</p>`;
    }
    const avisos = [];
    if (!a.ftValido) avisos.push('Temperatura fuera de la tabla 4.7 (5 a 60 °C): se usó ft = 1.');
    if (a.Id == null && a.In > 0) avisos.push('La corriente supera el disyuntor más grande de la lista.');
    if (a.S == null && a.Id != null) avisos.push('Ninguna sección de la tabla 4.4 alcanza para ese método: divide en conductores en paralelo o cambia el método.');
    if (a.IdBajo) avisos.push(`El disyuntor elegido (${a.Id} A) es menor que Ic = ${fmt(a.Ic, 1)} A.`);
    if (a.porCaida) avisos.push(`Sección aumentada de ${secTxt(a.Scap)} a ${secTxt(a.S)} para no pasar del ${t.limAlim} % acumulado.`);
    return `${tabla}
      <table class="kv">
        <tr><td>Potencia de demanda${t.hijos.length ? ' (incluye tableros que alimenta)' : ''}</td><td>${fmt(t.Pd / 1000, 2)} kW</td></tr>
        <tr><td>FP del alimentador${a.fp > a.fpReal + 1e-6 ? ' (corregido por el banco)' : ''}</td><td>${fmt(a.fp, 3)}</td></tr>
        <tr><td>In = P / (${a.U === d.V && t.tablero.fases !== '1' ? '√3 · ' : ''}${fmt(a.U, 0)} V · FP)</td><td>${fmt(a.In, 1)} A</td></tr>
        <tr><td>Ic = ${fmt(a.kc)} · In</td><td>${fmt(a.Ic, 1)} A</td></tr>
        <tr><td>Disyuntor${a.IdManual ? ' (elegido)' : ''}</td><td>${a.Id ?? '–'} A</td></tr>
        <tr><td>It = ${a.Id ?? '–'} / (ft ${fmt(a.ft)} · fa ${fmt(a.fa)} · fs ${fmt(a.fs)}${a.fEx < 1 ? ` · ${fmt(a.fEx)} por ambiente explosivo` : ''})</td><td>${fmt(a.It, 1)} A</td></tr>
        <tr><td>Sección (tabla 4.4: ${a.It4_4 ?? '–'} A)</td><td>${secTxt(a.S)}</td></tr>
        ${filaNeutro(t, a)}
        <tr><td>Caída del alimentador</td><td>${fmt(a.pct, 2)} %</td></tr>
        <tr><td>Caída acumulada hasta el tablero</td><td>${fmt(t.pctAcum, 2)} % ${ok(t.cumple3, `≤ ${t.limAlim} %`, `> ${t.limAlim} %`)}</td></tr>
      </table>
      ${RU.resTablero(ultimo, t, ikTableros(ultimo), fmt, ok)}
      ${avisos.map((x) => `<p class="warn-s">⚠️ ${x}</p>`).join('')}
      ${pt === 'alim' ? '' : htmlRic02Tablero(t.id)}
      ${!t.cumple3 ? QH.caja({
    que: `la caída acumulada desde el empalme hasta este tablero es ${fmt(t.pctAcum, 2)} % y el máximo para alimentadores y subalimentadores es ${t.limAlim} %${t.limAlim === 2 ? ' (RIC N°14)' : ''}. ${t.pctAcum - a.pct >= t.limAlim - 1e-9 ? 'Los tramos de aguas arriba ya llegan al límite, así que este alimentador no lo puede arreglar solo.' : ''}`,
    pasos: [
      t.pctAcum - a.pct >= t.limAlim - 1e-9 ? '<b>Primero corrige los alimentadores de aguas arriba</b> (el tablero que alimenta a este): subir su sección baja la caída de todo lo que cuelga de él.' : `<b>Sube la sección de este alimentador</b> (hoy ${secTxt(a.S)}): la app la aumenta sola hasta el máximo de la tabla; si ya está ahí, pon conductores en paralelo o divide la carga.`,
      `Acorta el recorrido (hoy ${fmt(M.n(t.tablero.L))} m) o lleva el tablero más cerca del empalme.`,
      'Revisa el factor de demanda y que las cargas estén bien repartidas entre las fases.',
    ],
    ref: t.limAlim === 2 ? 'RIC N°03, punto 5.1.3, y RIC N°14, punto 5.1.' : 'RIC N°03, punto 5.1.3.',
  }) : ''}`;
  }

  // ---------- Paso 6: protecciones de cada tablero ----------
  let protCache = null;
  const prots = () => (protCache ??= PS.proteccionesTableros(m(), ultimo));
  const tS = (t) => (t == null ? '–' : Number.isFinite(t) ? `${fmt(t, 2)} s` : '> 1 h');
  function htmlProtTablero(t) {
    const p = prots().find((x) => x.id === t.id);
    if (!p) return '';
    const TN = PS.esquemaTN(m());
    const desc = `${p.modelo ? `${esc(p.modelo.nombre)} ` : ''}${p.tipo === 'mccb' ? `${p.modelo ? '' : 'caja moldeada '}${p.In ?? '–'} A (Im ${fmt(p.Im, 0)} A)` : `${p.curva}${p.In ?? '–'}`}`;
    const sc = p.selCirc;
    const TS = { total: 'total', parcial: 'parcial', nula: 'no hay' };
    const filaSel = sc?.s ? `<tr><td>Selectividad con el automático mayor (${esc(sc.circuito)}, ${sc.B.curva}${sc.B.In})</td><td>${TS[sc.s.tipo]}${sc.s.Is ? ` hasta ${sc.s.Is < 1000 ? `${fmt(sc.s.Is, 0)} A` : `${fmt(sc.s.Is / 1000, 2)} kA`}` : sc.s.tipo === 'total' && sc.s.hastaPdc ? ' (hasta el poder de corte)' : ''}${sc.s.fuente ? ' 🏷️' : ' (curvas típicas)'}</td></tr>` : '';
    const filas = p.circuitos.map((c) => `<tr><td>${c.cant > 1 ? `${c.cant} × ` : ''}${esc(c.nombre)}</td><td>${fmt(c.Ib, 1)}</td><td>${c.curva}${c.In ?? '–'}${c.sugerido ? '*' : ''}</td><td>${c.Iz == null ? '–' : fmt(c.Iz, 0)}${c.sobrecargaOk === false ? ' ❌' : ''}</td>
      <td>${c.IkMin == null ? '–' : fmt(c.IkMin * 1000, 0)}</td><td>${c.t == null ? '–' : `${tS(c.t)}${c.corteOk === false ? ' ❌' : c.corteOk ? ' ✅' : ''}`}</td></tr>`).join('');
    const ImMax = p.tipo === 'mccb' && p.corteOk === false && p.IkMin ? Math.floor((p.IkMin * 1000) / 1.2 / 10) * 10 : null;
    return `<table class="kv">
        <tr><td>Protección del alimentador</td><td>${desc}</td></tr>
        <tr><td>Ib ≤ In ≤ Iz: ${fmt(p.Ib, 1)} ≤ ${p.In ?? '–'} ≤ ${fmt(p.Iz, 1)} A</td><td>${p.sobrecargaOk == null ? '–' : ok(p.sobrecargaOk)}</td></tr>
        <tr><td>Ik máxima en la barra (paso 5)</td><td>${p.Ik == null ? '–' : `${fmt(p.Ik, 2)} kA · ip ${fmt(p.ip, 2)} kA`}</td></tr>
        <tr><td>Poder de corte de sus protecciones${p.pdcInfo?.origen === 'catalogo' ? `<br><small>${RU.textoOrigenPdc(p.pdcInfo, fmt)}</small>` : ''}</td><td>${p.pdc ? `${fmt(p.pdc, 1)} kA ${ok(p.pdcOk, `≥ ${fmt(p.Ik, 2)} kA`)}` : `mínimo ${p.pdcMin == null ? '–' : fmt(p.pdcMin, 1)} kA`}</td></tr>
        ${filaSel}
        <tr><td>Ik mínima al llegar al tablero (falla a tierra)</td><td>${p.IkMin == null ? '–' : `${fmt(p.IkMin * 1000, 0)} A`}</td></tr>
        <tr><td>Tiempo de apertura con esa corriente</td><td>${p.t == null ? '–' : `${tS(p.t)} ${TN ? ok(p.corteOk, `≤ ${fmt(p.tLim, 1)} s`, `> ${fmt(p.tLim, 1)} s`) : ''}`}${p.magnetico ? ' (magnético)' : ''}</td></tr>
      </table>
      ${p.pdcInfo?.fil ? `<p class="tref">🏷️ Filiación: con la general ${esc(p.modelo?.nombre || '')} de ${p.In} A, los ${esc(p.modeloCirc?.nombre || '')} cortan hasta ${fmt(p.pdcInfo.pdcCircFil, 1)} kA (${esc(p.pdcInfo.fil.fuente)}).</p>` : ''}
      ${sc?.s?.fuente ? `<p class="tref">🏷️ ${esc(sc.s.fuente)}.</p>` : sc?.fab?.motivo && p.modelo && p.modeloCirc ? `<p class="tref">${esc(sc.fab.motivo)}</p>` : ''}
      ${ImMax ? QH.caja({ que: `con la falla mínima al llegar al ${esc(t.nombre)} (${fmt(p.IkMin * 1000, 0)} A) la caja moldeada no alcanza su disparo magnético y el térmico tarda ${tS(p.t)}.`, pasos: [`<b>Baja el disparo magnético Im a ${fmt(ImMax, 0)} A o menos</b> (con la tolerancia de +20 % todavía dispara con ${fmt(p.IkMin * 1000, 0)} A).`, 'O sube la sección del alimentador o acórtalo: sube la Ik mínima.', 'Revisa después la selectividad con la protección de aguas arriba.'], ref: 'RIC N°05, 8.7.6.2 y tabla 5.1 (0,4 s con 220 V a tierra).' }) : ''}
      ${p.soloIEC || p.circuitos.some((c) => c.soloIEC) ? '<p class="tref">Entre 0,4 y 5 s: la IEC 60364-4-41 (411.3.2.3) lo admite en alimentadores y en circuitos de más de 32 A, pero el RIC N°05 no recoge esa excepción para el esquema TN.</p>' : ''}
      ${filas ? `<table class="grid memo-t"><tr><th>Circuito</th><th>Ib A</th><th>Prot.</th><th>Iz A</th><th>Ik mín A</th><th>Abre en</th></tr>${filas}</table>
      <p class="tref">* Automático sugerido (no escrito). Iz: tabla 4.4 del RIC N°04 con el cable de los circuitos (${PS.textoCableCircuitos(p.cableC)}; se elige ${PASOS ? 'en el paso 3' : 'arriba, en este tablero'}), sin factor de agrupamiento. Ik mínima al final del circuito con su largo y sección del paso 3 (sin largo, no se calcula). ${TN ? 'Esquema TN: con una falla a tierra la protección debe abrir en 0,4 s o menos (RIC N°05, 8.7.6.2 y tabla 5.1, 220 V a tierra).' : 'Esquema TT: la protección contra contactos indirectos la dan los diferenciales; el tiempo queda como dato.'}</p>` : ''}
      ${htmlRic02Tablero(t.id)}`;
  }

  function htmlCurvas() {
    const ik = ikTableros(ultimo);
    const pares = selectividadTableros(ultimo, ik).filter((x) => x.A.In && x.B.In);
    if (!pares.length) return '';
    const txtSel = (s) => (s.tipo === 'total' ? 'selectividad total' : s.tipo === 'parcial' ? `selectividad parcial hasta ${fmt(s.Is / 1000, 2)} kA` : 'sin selectividad');
    const hayFab = pares.some((x) => x.s?.fuente);
    return `<h4>Curvas tiempo-corriente</h4>${pares.map((x) => `<p class="pp-c">${esc(x.arriba)} (arriba, naranjo) y ${esc(x.abajo)} (abajo, azul)${x.s ? ` · ${txtSel(x.s)}${x.s.fuente ? ` según el fabricante 🏷️ (curvas típicas: ${txtSel(x.curvas)})` : ''}` : ''}</p>
      ${svgSelectividad({ A: paraCurvas(x.A), B: paraCurvas(x.B), Ik: (x.Ik || 0) * 1000, Is: x.s?.Is, fmt })}`).join('')}
      <p class="tref">Las bandas son las curvas típicas de IEC 60898-1 e IEC 60947-2.${hayFab ? ' 🏷️ Donde hay marca y modelo de la misma marca, el resultado sale de la tabla de selectividad del fabricante, que manda sobre las curvas.' : ' Elige marca y modelo en cada tablero para usar las tablas del fabricante.'}</p>`;
  }

  // Paso 5: lo que pasa al paso 6 (Ik máxima para el poder de corte, Ik mínima para el corte por falla)
  function htmlIkTableros() {
    const ps = prots().filter((p) => p.Ik != null);
    if (!ps.length) return '';
    return `<h4>Cortocircuito en cada tablero</h4><table class="grid memo-t"><tr><th>Tablero</th><th>Ik máx kA</th><th>ip kA</th><th>Poder de corte mín.</th><th>Ik mín A</th></tr>
      ${ps.map((p) => `<tr><td>${'· '.repeat(p.nivel)}${esc(p.nombre)}</td><td>${fmt(p.Ik, 2)}</td><td>${fmt(p.ip, 2)}</td><td>${p.pdcMin == null ? '–' : fmt(p.pdcMin, 1)} kA</td><td>${p.IkMin == null ? '–' : fmt(p.IkMin * 1000, 0)}</td></tr>`).join('')}</table>
      <p class="tref">Ik máxima trifásica con c = 1,05 y conductor frío (para el poder de corte). Ik mínima de la falla a tierra con c = 0,95 y conductor caliente (ρ 0,0225), ida por la fase y vuelta por la tierra de protección mínima (RIC N°06, anexo 6.7), al llegar a cada tablero (para comprobar que su protección abre a tiempo); hasta el tablero general la vuelta es por el neutro. IEC 60909-0. Pasan al paso 6.</p>`;
  }

  // Unilineal con los números de la memoria (pasos 2, 3, 5 y 6)
  function htmlUnilineal() {
    if (!ultimo?.tab?.tableros.length) return '';
    const u = PS.unilinealDesdeMemoria(m(), ultimo, prots());
    return `<h4>Diagrama unilineal</h4><div class="unifilar-wrap">${unilinealArbol(u.d, u.r, { origen: 'la memoria de cálculo', escala: 1 })}</div>
      <div class="actions"><button type="button" class="ghost" id="pp-uni-png">🖼️ Guardar como imagen</button></div><p class="note"></p>`;
  }

  // Armado de cada tablero (riel DIN, peines y cables), con los circuitos y protecciones de la memoria
  const tablerosArm = () => (ultimo?.tab?.tableros.length ? AR.tablerosDesdeMemoria(m(), ultimo, prots()) : []);
  const htmlArmado = () => AU.htmlArmador(tablerosArm(), m().armador || {});
  const ctxArm = {
    store: () => (m().armador ??= {}), tableros: tablerosArm, guardar: () => { save(); actualizar(); },
    cotizar: (as) => {
      const id = crearCotizacionCon({ tipoTrabajo: tipoTrabajoDe({ tipo: m().tipoInstalacion }),
        descripcion: `${m().info?.proyecto ? `${m().info.proyecto}. ` : ''}Suministro, armado y conexionado de ${as.length > 1 ? `${as.length} tableros` : `el ${as[0].nombre}`} según el RIC N°02, con el dibujo del armado y el diagrama unilineal en el PDF.`,
        items: AU.itemsCotizacion(as), tableros: as, unilineales: [AU.unilinealMemoria(m(), ultimo)] });
      location.hash = `#/cotizaciones/${id}`;
    },
  };

  function htmlTramoRaiz() {
    const f = PS.tramoRaizFalta(m(), ultimo);
    if (!f || !ultimo.cc) return '';
    return `<p class="warn-s">⚠️ Los tramos de cable no incluyen el alimentador del tablero general (${fmt(f.L, 1)} m en ${fmt(f.S, 1)} mm², del paso 3). La memoria suma los alimentadores de los subtableros, pero el del tablero general va aquí.</p>
      <div class="actions"><button type="button" class="ghost" id="pp-tramo">↳ Usar el alimentador del tablero general como tramo</button></div>`;
  }

  // ---------- Proyecto paso a paso ----------
  function htmlPasos(sec, cabeza) {
    const P = paso();
    const idx = PS.PASOS.findIndex((x) => x.id === P.id);
    const ant = PS.PASOS[idx - 1]; const sig = PS.PASOS[idx + 1];
    return `<p class="intro">Diseña la instalación en orden, desde el primer cálculo hasta el último. Cada paso usa lo que calculaste en los anteriores y llena su sección de la memoria. Es la misma memoria de la pantalla <a href="#/memoria">Memoria de cálculo</a>: puedes ir y volver.</p>
      <div class="actions">${botonEjemplo('taller', 'Ver con ejemplo: taller', !!m()._ej && m()._ejId !== 'local', 'id="mm-ej"', false, 'Ejemplo: taller')}${botonEjemplo('local', 'Ver con ejemplo: local comercial', m()._ejId === 'local', 'id="mm-ej-local"', false, 'Ejemplo: local comercial')}<button type="button" id="mm-nuevo" class="ghost">Empezar de cero</button></div>
      <p class="note" id="mm-aviso"></p>
      <ol class="pp-nav" id="pp-nav"></ol>
      <section class="pp-paso">
        <h3>${P.icon} Paso ${idx + 1} de ${PS.PASOS.length}: ${P.titulo}</h3>
        <p class="tref">${P.que} <br>📘 ${P.ref}</p>
        <div id="pp-entradas"></div>
        <div id="pp-estado"></div>
        ${P.secciones.map((k) => sec[k] || '').join('')}
        <div id="pp-vista"></div>
        <div class="actions pp-acc">
          ${ant ? `<button type="button" class="ghost" data-paso="${ant.id}">← ${ant.corto}</button>` : ''}
          <button type="button" id="pp-guardar">✓ Guardar en la memoria${sig ? ` y seguir: ${sig.corto} →` : ''}</button>
        </div>
        <p class="note" id="pp-msg"></p>
      </section>`;
  }

  let navX = 0; let centrarNav = true;
  // Tras cambiar de paso, deja la franja de pasos donde estaba en la pantalla (o arriba, bajo la barra, si no se veía)
  function irAPaso(id, top) {
    state.pasoActual = id; save(); centrarNav = true; render();
    const nav = app.querySelector('#pp-nav'); if (!nav) return;
    const bar = document.querySelector('.bar')?.offsetHeight || 0;
    const ahora = nav.getBoundingClientRect().top;
    const meta = top != null && top >= bar && top < window.innerHeight - 80 ? top : bar + 6;
    window.scrollTo(0, Math.max(0, window.scrollY + ahora - meta));
  }
  function actualizarPasos() {
    const est = PS.estadoPasos(m(), ultimo);
    const put = (id, html) => { const el = app.querySelector(id); if (el) el.innerHTML = html; };
    const P = paso();
    const nav = app.querySelector('#pp-nav');
    // La franja de pasos se redibuja: conserva su desplazamiento horizontal y, al cambiar de paso, deja el paso elegido a la vista
    const x0 = nav ? nav.scrollLeft || navX : 0;
    put('#pp-nav', est.map((e) => `<li><button type="button" data-paso="${e.id}" class="${e.id === P.id ? 'act' : ''} pp-${e.estado}" title="${TEXTO_ESTADO[e.estado]}"><span class="pp-n">${e.n}</span><span class="pp-t">${e.corto}</span><span class="pp-e">${ICONO_ESTADO[e.estado]}</span></button></li>`).join(''));
    if (nav) {
      nav.scrollLeft = x0;
      const act = nav.querySelector('button.act');
      if (centrarNav && act) {
        const r = act.getBoundingClientRect(); const rn = nav.getBoundingClientRect();
        if (r.left < rn.left || r.right > rn.right) nav.scrollLeft += r.left - rn.left - (rn.width - r.width) / 2;
      }
      navX = nav.scrollLeft; centrarNav = false;
      nav.onscroll = () => { navX = nav.scrollLeft; };
    }
    const e = est.find((x) => x.id === P.id);
    const ent = PS.entradas(P.id, m(), ultimo);
    put('#pp-entradas', ent.length ? `<details class="pp-ent"${ent.length <= 3 ? ' open' : ''}><summary>Datos que vienen de los pasos anteriores</summary><table class="kv">${ent.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></details>` : '');
    const lis = [
      ...e.problemas.map((x) => `<li>❌ ${esc(x)}</li>`),
      ...e.faltan.map((x) => `<li>⚠️ Falta: ${x.texto} <small>(${x.ref})</small></li>`),
      ...e.avisos.map((x) => `<li>ℹ️ ${esc(x)}</li>`),
    ];
    put('#pp-estado', `<div class="pp-est pp-${e.estado}"><b>${ICONO_ESTADO[e.estado]} ${TEXTO_ESTADO[e.estado]}</b>${e.guardado ? ` <small>(guardado el ${new Date(e.guardado.fecha).toLocaleDateString('es-CL')})</small>` : ''}${lis.length ? `<ul>${lis.join('')}</ul>` : ''}</div>`);
    const vista = [];
    if (['cargas', 'conductores', 'fp', 'cc', 'prot'].includes(P.id)) vista.push(htmlUnilineal());
    if (P.id === 'prot') vista.push(htmlArmado(), htmlRic02Inst(), htmlCurvas());
    if (P.id === 'cc') vista.unshift(htmlIkTableros());
    put('#pp-vista', vista.join(''));
    return est;
  }

  function htmlFP() {
    const r = ultimo.tab; const f = r.fp; const d = r.datos;
    if (!(r.P > 0)) return '<p class="placeholder">Completa el cuadro de cargas.</p>';
    if (!d.banco && f.cumple) {
      return `<div class="big">FP ${fmt(f.fp, 3)} ${ok(true, '≥ 0,93')}</div>
        <table class="kv"><tr><td>P de demanda</td><td>${fmt(r.P / 1000, 2)} kW</td></tr><tr><td>Q</td><td>${fmt(r.Q / 1000, 2)} kvar</td></tr><tr><td>S = √(P² + Q²)</td><td>${fmt(f.S / 1000, 2)} kVA</td></tr></table>
        <p class="note">El factor de potencia cumple el mínimo de 0,93 inductivo que la norma técnica de distribución pide en el empalme (art. 3-10): no se requiere banco de condensadores.</p>`;
    }
    return `<div class="big">FP ${fmt(f.fp, 3)} ${ok(f.cumple, '≥ 0,93', '< 0,93')}</div>
      ${!d.banco ? '<p class="warn-s">⚠️ El FP es menor que 0,93: marca el banco de condensadores en Datos generales o corrige las cargas.</p>' : ''}
      <table class="kv">
        <tr><td>P de demanda en el empalme</td><td>${fmt(r.P / 1000, 2)} kW</td></tr>
        <tr><td>Q</td><td>${fmt(r.Q / 1000, 2)} kvar</td></tr>
        <tr><td>S = √(P² + Q²)</td><td>${fmt(f.S / 1000, 2)} kVA</td></tr>
        <tr><td>Qc para FP ${fmt(d.fpObj)}</td><td>${fmt(f.Qc / 1000, 2)} kvar</td></tr>
        <tr><td>Qc mínimo para FP 0,93</td><td>${fmt(f.Qc93 / 1000, 2)} kvar</td></tr>
        <tr><td>Condensador por fase, triángulo</td><td>${fmt(f.Ctri, 1)} µF</td></tr>
        <tr><td>Condensador por fase, estrella</td><td>${fmt(f.Cest, 1)} µF</td></tr>
      </table>
      ${htmlBanco()}
      <p class="formula">Qc = P · (tan φ1 − tan φ2)<br>C (triángulo) = Qc / (3 · V² · ω)<br>C (estrella) = Qc / (V² · ω), con ω = 2π · ${fmt(d.f, 0)}</p>
      <p class="note">Potencia instalada (sin factor de demanda): ${fmt(r.Pinst / 1000, 2)} kW y ${fmt(r.Qinst / 1000, 2)} kvar. En motores la potencia es la absorbida (P eje / η), igual que la reactiva.</p>
      ${QH.qhFP({ fp: f.fp, Qc93: f.Qc93, Qc: f.Qc, fpObj: d.fpObj, V: d.V, conBanco: d.banco })}`;
  }

  // Banco normalizado y su circuito desde el tablero general (RIC N°07, 6.2.4 a 6.2.6); también va en el unilineal
  function htmlBanco() {
    const b = PS.bancoMemoria(ultimo);
    if (!b) return '';
    const nomTG = ultimo.tab.tableros.find((t) => t.id === b.tablero)?.nombre || 'tablero general';
    return `<h4>Banco de condensadores en el ${esc(nomTG)}</h4>
      <table class="kv">
        <tr><td>Banco normalizado</td><td>${fmt(b.kvar, 1)} kvar (calculado ${fmt(b.Qc, 1)} kvar) → FP ${fmt(b.fpFinal, 3)}${b.capacitivo ? ' capacitivo' : ''}</td></tr>
        <tr><td>Tipo</td><td>${b.automatico && b.escalones ? `Automático, ${b.escalones.pasos.length} escalones: ${b.escalones.pasos.map((x) => fmt(x, 1)).join(' + ')} kvar, con regulador` : 'Fijo'}</td></tr>
        <tr><td>Corriente nominal In = Q / (√3 · V)</td><td>${fmt(b.In, 1)} A</td></tr>
        <tr><td>Conductor y desconexión ≥ 135 % de In</td><td>${fmt(b.I135, 1)} A</td></tr>
        <tr><td>Protección en cada fase</td><td>${b.prot ? `3×${b.prot} A curva ${b.curva}` : '–'}</td></tr>
        <tr><td>Conductor (tabla 4.4, método del ${esc(nomTG)})</td><td>${b.S ? `3×${fmt(b.S, 2)} mm² + T · Iz ${fmt(b.Iz, 0)} A` : 'ninguna sección alcanza'}</td></tr>
      </table>
      ${!b.finalCumple && !b.escalones ? `<p class="warn-s">⚠️ El banco normalizado más chico sobrecompensa: el FP quedaría en ${fmt(b.fpFinal, 3)} capacitivo y la norma técnica de distribución pide 0,95 o más (art. 3-10). Con esta demanda no pongas más de ${fmt(b.Qmax, 1)} kvar.</p>` : ''}
      <div class="unifilar-wrap">${svgBanco({ ...b, pasos: b.automatico && b.escalones ? b.escalones.pasos : null })}</div>
      <p class="tref">RIC N°07, 6.2.4 (conductores ≥ 135 % de la corriente nominal), 6.2.5 (protección de sobrecorriente en cada conductor activo, tan baja como sea posible) y 6.2.6 (desconexión de todas las fases a la vez, ≥ 135 %). Curva D por la corriente de conexión del banco. Resistencias de descarga a 75 V en 3 minutos (6.2.2), carcasa a tierra (6.1.3) y conexión a través de resistencias de inserción (6.1.4), que trae el contactor para condensadores. Aparece en el diagrama unilineal.</p>`;
  }

  function htmlArco() {
    const a = ultimo.arco;
    if (!a?.length) return '';
    const dist = (x) => (x >= 1000 ? `${fmt(x / 1000, 2)} m` : `${fmt(x, 0)} mm`);
    return `<h4>⚡ Riesgo de arco en cada punto (a 455 mm, despeje ${fmt(a[0].t, 2)} s)</h4>
      <table class="grid memo-t"><tr><th>Punto</th><th>cal/cm²</th><th>Límite de arco</th><th>Ropa mínima</th></tr>
      ${a.map((p) => `<tr><td>${esc(p.nombre)}</td><td>${fmt(p.E, 2)}</td><td>${dist(p.AFB)}</td><td>${p.rating ? `${p.rating} cal/cm²` : p.nivel === 0 ? 'Sin arc rating' : 'Desenergizar'}</td></tr>`).join('')}</table>
      <p class="note">Doughty-Neal o Lee (NFPA 70E, anexo D), como referencia; bajo 16 kA la app toma el mayor de los dos métodos. Son los datos para la etiqueta de cada tablero; revisa el detalle y el EPP en <a href="#/arco-energia">Energía incidente por arco</a>.</p>`;
  }

  function htmlCC() {
    const r = ultimo.cc;
    if (!r) return `<p class="placeholder">${m().cc?.modo === 'empalme' ? 'Ingresa la Ik en el empalme que informa la distribuidora.' : 'Ingresa los datos del transformador.'}</p>`;
    const cab = r.cables.map((c) => `<tr><td>${esc(c.nombre)} (${fmt(c.L)} m, ${fmt(c.S)} mm²)</td><td>${fmt(c.R, 2)}</td><td>${fmt(c.X, 2)}</td></tr>`).join('');
    const puntos = `<h4>Corriente de cortocircuito en cada punto</h4>
      <table class="kv">${r.puntos.map((p) => `<tr><td>${esc(p.nombre)}</td><td>${fmt(p.Ik, 2)} kA</td></tr>`).join('')}</table>`;
    if (r.modo === 'empalme') {
      return `<div class="big">Ik = ${fmt(r.Ik3, 2)} kA</div>
      <table class="grid memo-t"><tr><th>Elemento</th><th>R mΩ</th><th>X mΩ</th></tr>
        <tr><td>Red hasta el empalme (Ik ${fmt(r.IkEmp, 2)} kA)</td><td>0</td><td>${fmt(r.Zup, 2)}</td></tr>
        ${cab}<tr class="tot"><td>Total (Z = ${fmt(r.Z, 2)} mΩ)</td><td>${fmt(r.R, 2)}</td><td>${fmt(r.X, 2)}</td></tr></table>
      ${puntos}
      <p class="formula">Z red = c · U / (${r.tri ? '√3 · ' : ''}Ik empalme)<br>R cable = ${r.tri ? '' : '2 · '}ρ · L / S (ρ = 0,018) · X cable = ${r.tri ? '' : '2 · '}x · L<br>Ik = c · U / (${r.tri ? '√3 · ' : ''}Z), U = ${fmt(r.U, 0)} V</p>
      <p class="note">${r.tri ? 'Cortocircuito trifásico.' : 'Cortocircuito fase-neutro: los cables se cuentan ida y vuelta.'} El poder de corte de cada protección debe ser mayor que la Ik del punto donde se instala.</p>
      <p class="note">Protección o limitador del empalme: poder de corte de ${fmt(1.2 * r.IkEmp, 2)} kA o más, 1,2 veces la Ik de ese punto (RIC N°01, 8.2), y la curva más lenta de operación, salvo que un estudio de coordinación y selectividad respalde otra (8.1).</p>`;
    }
    return `<div class="big">Ik3 = ${fmt(r.Ik3, 2)} kA</div>
      <table class="grid memo-t"><tr><th>Elemento</th><th>R mΩ</th><th>X mΩ</th></tr>
        <tr><td>Red (Sk = ${fmt(r.Skred / 1e6, 1)} MVA)</td><td>${fmt(r.Rred, 2)}</td><td>${fmt(r.Xred, 3)}</td></tr>
        <tr><td>Transformador (Z = ${fmt(r.Zt, 2)} mΩ, I2 = ${fmt(r.I2, 1)} A)</td><td>${fmt(r.Rt, 2)}</td><td>${fmt(r.Xt, 2)}</td></tr>
        ${cab}<tr class="tot"><td>Total (Z = ${fmt(r.Z, 2)} mΩ)</td><td>${fmt(r.R, 2)}</td><td>${fmt(r.X, 2)}</td></tr></table>
      <h4>Corriente de cortocircuito en cada punto</h4>
      <table class="kv">${r.puntos.map((p) => `<tr><td>${esc(p.nombre)}</td><td>${fmt(p.Ik, 2)} kA</td></tr>`).join('')}</table>
      <p class="formula">X red = U2² / Sk · Z transf. = ucc · U2² / S · R transf. = Pcu / (3 · I2²)<br>X transf. = √(Z² − R²) · R cable = ρ · L / S (ρ = 0,018) · X cable = x · L<br>Ik3 = c · U2 / (√3 · Z)</p>
      <p class="note">X es la reactancia (parte imaginaria de Z). El poder de corte de cada protección debe ser mayor que la Ik del punto donde se instala.</p>`;
  }

  function htmlBD() {
    const r = ultimo.bd;
    if (!r) return '<p class="placeholder">Ingresa las medidas de la bandeja y los cables.</p>';
    return `<div class="big">${fmt(r.pct, 1)} % ${ok(r.cumple, '≤ 40 %', '> 40 %')}</div>
      <table class="grid memo-t"><tr><th>Cable</th><th>Ø mm</th><th>Cant.</th><th>mm²</th></tr>
        ${r.filas.map((f) => `<tr><td>${esc(f.nombre)}</td><td>${fmt(f.D)}</td><td>${fmt(f.cant, 0)}</td><td>${fmt(f.total, 1)}</td></tr>`).join('')}
        <tr class="tot"><td colspan="3">Área ocupada</td><td>${fmt(r.ocupada, 1)}</td></tr></table>
      <table class="kv"><tr><td>Área útil</td><td>${fmt(r.util, 0)} mm²</td></tr><tr><td>40 % del área útil</td><td>${fmt(r.limite, 0)} mm²</td></tr></table>
      <p class="formula">Área de cada cable = π · (D / 2)²</p>
      ${QH.qhBandeja({ ocupada: r.ocupada, util: r.util, pct: r.pct, ancho: M.n(m().bandeja?.ancho), alto: M.n(m().bandeja?.alto) })}
      <p class="note">Si la bandeja es metálica, adentro va un conductor de protección desnudo, común a los circuitos, según el cortocircuito y de 8,37 mm² como mínimo (7.10.27).</p>
      ${ref('RIC N°04, punto 7.10.19 (en molduras y bandejas livianas, 7.7.9): los cables no ocupan más del 40 % de la sección de la bandeja.')}`;
  }

  // Malla que no cumple: tamaño que sí cumple, con la misma retícula, profundidad y conductor
  function qhMalla(r, t) {
    const malos = r.criterios.filter((c) => !c.cumple);
    if (!malos.length) return '';
    const Rmax = Math.min(...malos.map((c) => c.max));
    const A = M.n(t.A); const B = M.n(t.B);
    const g = M.mallaParaCumplir({ A, B, he: M.n(t.he, 0.6), s: M.n(t.ret, 1), Sc: r.Sc, rho: M.n(t.rhoManual), capas: t.capas || [], Rmax, nB: r.nB, Lr: r.Lr });
    const extra = [g ? `<b>Agranda la malla a ${fmt(g.A, 1)} × ${fmt(g.B, 1)} m</b> (hoy ${fmt(A, 1)} × ${fmt(B, 1)} m) con la misma retícula: queda en ${fmt(g.R, 2)} Ω${g.rho !== r.rho ? ` (ρeq ${fmt(g.rho, 1)} Ω·m para esa área)` : ''}. Es lo que más baja la resistencia.`
      : 'Ni agrandando cada lado 4 veces se llega al valor: combina la malla con barras verticales profundas o busca un terreno de menor resistividad.',
    'Agregar barras verticales en el perímetro de la malla, sobre todo si las capas profundas tienen menor resistividad, también la baja.',
    'Achicar la retícula baja poco la resistencia: sirve más para las tensiones de paso y contacto.'];
    return QH.qhTierra({ tipo: 'malla', rho: r.rho, R: r.R, criterios: r.criterios, extra });
  }

  function htmlTI() {
    const r = ultimo.ti; const t = m().tierra;
    const partes = [];
    if (r.med.length) {
      partes.push(`<h4>Resistividad aparente</h4><table class="grid memo-t"><tr><th>n</th><th>L m</th><th>R Ω</th><th>ρa Ω·m</th></tr>
        ${r.med.map((f) => `<tr><td>${fmt(f.n)}</td><td>${fmt(f.L)}</td><td>${fmt(f.R, 3)}</td><td>${fmt(f.rho, 0)}</td></tr>`).join('')}</table>
        <p class="formula">ρa = π · n · (n + 1) · a · R</p>
        <p class="note">Con estos valores se dibuja la curva en papel bilogarítmico y se empalma con las curvas patrón (Orellana-Mooney) para obtener las capas.</p>`);
    }
    if (r.by) {
      const b = r.by;
      partes.push(`<h4>Resistividad equivalente (Burgsdorf-Yakobs)</h4>
        <table class="kv"><tr><td>r = √(S / π)</td><td>${fmt(b.r, 3)} m</td></tr><tr><td>r0 = √(r² − he²)</td><td>${fmt(b.r0, 3)} m</td></tr><tr><td>q = √(2 · r · (r + he))</td><td>${fmt(b.q, 3)} m</td></tr></table>
        <table class="grid memo-t"><tr><th>Capa</th><th>h m</th><th>V</th><th>F</th><th>ρ Ω·m</th></tr>
        ${b.filas.map((f, i) => `<tr><td>${i + 1}</td><td>${Number.isFinite(f.h) ? fmt(f.h) : '∞'}</td><td>${fmt(f.V, 4)}</td><td>${fmt(f.F, 4)}</td><td>${Number.isFinite(f.rho) ? fmt(f.rho, 1) : '∞'}</td></tr>`).join('')}</table>
        <p class="formula">V = √(½ · [(q² + h² + r0²) − √((q² + h² + r0²)² − 4 · q² · r0²)])<br>F = √(1 − (V / r0)²)<br>ρeq = Fn / Σ ((Fi − Fi−1) / ρi)</p>
        ${b.valido ? `<div class="big">ρeq = ${fmt(b.rhoEq, 2)} Ω·m</div>` : `<p class="warn">La malla es muy chica para esa profundidad: su radio equivalente r = ${fmt(b.r, 2)} m tiene que ser mayor que he = ${fmt(M.n(t.he, 0.6), 2)} m. Agranda la malla o entiérrala menos.</p>`}
        <p class="note">Se calcula con todos los decimales: como V es casi igual a r0, redondear V cambia mucho F.</p>`);
    }
    if (r.ond) {
      partes.push(`<h4>Sección del conductor (Onderdonk)</h4>
        ${t.subestacion && !n0(t.If) ? '<p class="warn-s">⚠️ Con subestación propia, la corriente que fija la sección de la malla es la falla fase-tierra en media tensión que informa la distribuidora, no la Ik3 de baja tensión. Escríbela en «Corriente de falla».</p>' : ''}
        <table class="kv"><tr><td>Corriente de falla</td><td>${fmt(r.If / 1000, 2)} kA${n0(t.If) ? '' : ' (Ik3 calculada)'}</td></tr><tr><td>K (Tm ${r.ond.Tm} °C, Ta 40 °C)</td><td>${fmt(r.ond.K, 2)}</td></tr>
        <tr><td>Tiempo de falla (máx. 0,5 s, RIC N°06, 8.8)</td><td>${fmt(r.tFalla, 2)} s${r.tExcede ? ` ${ok(false)}` : ''}</td></tr>
        <tr><td>Smin = K · I · √t / 1973</td><td>${fmt(r.ond.Smin, 2)} mm²</td></tr><tr><td>Mínimo RIC N°06, 8.7</td><td>25 mm²</td></tr><tr><td>Conductor usado</td><td>${fmt(r.Sc, 1)} mm²${r.Sc < Math.max(25, r.ond.Smin) ? ` ${ok(false)}` : ''}</td></tr></table>
        ${r.tExcede ? '<p class="warn-s">⚠️ El tiempo de exposición a la corriente de falla nunca puede ser superior a 0,5 segundos (RIC N°06, 8.8). Ajusta la protección para que despeje antes y corrige el tiempo de falla.</p>' : ''}
        <p class="note">Usa la corriente de falla a tierra. Si la dejas vacía se usa la Ik3 del cortocircuito, que es una aproximación.</p>
        ${r.Sc < Math.max(25, r.ond.Smin) ? QH.caja({ que: `el conductor de la malla (${fmt(r.Sc, 1)} mm²) es menor que ${r.ond.Smin > 25 ? `lo que pide la corriente de falla (${fmt(r.ond.Smin, 2)} mm²)` : 'el mínimo de 25 mm² para conductores desnudos de electrodos'}: con la falla se podría fundir o cortar la unión, y la malla quedaría inútil.`, pasos: [`<b>Usa conductor de cobre desnudo de ${r.ond.Snorm ? `${fmt(r.ond.Snorm)} mm²` : 'mayor sección'} o más</b>.`, 'Si la corriente de falla es alta, uniones exotérmicas (soportan más temperatura que las de compresión o pernos, y bajan la sección necesaria).'], ref: 'RIC N°06, punto 8.7 (mínimo 25 mm²).' }) : ''}`);
    }
    if (r.sw) {
      const s = r.sw;
      partes.push(`<h4>Resistencia de la malla (Schwarz)</h4>
        <table class="kv"><tr><td>Largo total del conductor L</td><td>${fmt(r.L, 1)} m</td></tr><tr><td>d = √(4 · Sc / π) / 1000</td><td>${fmt(s.d, 5)} m</td></tr>
        <tr><td>K1 = 1,43 − 2,3 · he / √S − 0,044 · A / B</td><td>${fmt(s.K1, 3)}</td></tr><tr><td>K2 = 5,5 − 8 · he / √S + (0,15 − he / √S) · A / B</td><td>${fmt(s.K2, 3)}</td></tr></table>
        <p class="formula">${s.R2 ? 'R1' : 'R'} = ρeq / (π · L) · (ln(2L / √(he · d)) + K1 · L / √S − K2)</p>
        ${s.R2 ? `<table class="kv"><tr><td>R1, solo la malla</td><td>${fmt(s.R1, 2)} Ω</td></tr><tr><td>R2, ${s.nB} barras de ${fmt(s.Lr, 2)} m</td><td>${fmt(s.R2, 2)} Ω</td></tr><tr><td>Rm, mutua malla-barras</td><td>${fmt(s.Rm, 2)} Ω</td></tr></table>
        <p class="formula">R2 = ρ / (2π · nB · Lr) · (ln(4Lr / b) − 1 + 2K1 · Lr / √S · (√nB − 1)²)<br>Rm = ρ / (π · L) · (ln(2L / Lr) + K1 · L / √S − K2 + 1)<br>R = (R1 · R2 − Rm²) / (R1 + R2 − 2Rm)</p>` : ''}
        <div class="big">R = ${fmt(s.R, 2)} Ω</div>
        <table class="kv">${r.criterios.map((c) => `<tr><td>${c.texto}</td><td>${fmt(c.max, 1)} Ω ${ok(c.cumple)}</td></tr>`).join('')}</table>
        <p class="note">El límite de 5 Ω corresponde a la tierra de servicio cuando la instalación tiene subestación propia. Para la tierra de protección manda RTP ≤ VS / I0; con diferencial, I0 es su sensibilidad.</p>
        ${qhMalla(r, t)}`);
    } else if (r.electrodo !== 'malla') {
      if (r.R != null) {
        const f = { pica: 'R = ρ / L', placa: 'R = 0,8 · ρ / P', horizontal: 'R = 2 · ρ / L' }[r.electrodo];
        partes.push(`<h4>${M.ELECTRODOS[r.electrodo].split(' (')[0]}</h4><p class="formula">${f}, con ρ = ${fmt(r.rho, 1)} Ω·m</p>
          <div class="big">R = ${fmt(r.R, 2)} Ω</div>
          <table class="kv">${r.criterios.map((c) => `<tr><td>${c.texto}</td><td>${fmt(c.max, 1)} Ω ${ok(c.cumple)}</td></tr>`).join('')}</table>
          <p class="note">Es una estimación (RIC N°06, tabla 6.4). El valor se debe medir al poner en servicio.</p>
          ${QH.qhTierra({ tipo: r.electrodo, rho: r.rho, R: r.R, criterios: r.criterios, L: r.electrodo === 'placa' ? null : r.L, P: M.n(t.Pe) })}`);
      } else partes.push('<p class="placeholder">Ingresa la resistividad del terreno y el largo del electrodo.</p>');
    } else if (!r.by && !r.med.length) {
      partes.push('<p class="placeholder">Ingresa las mediciones, las capas del terreno y las medidas de la malla.</p>');
    } else if (!r.sw) {
      partes.push('<p class="placeholder">Completa largo, ancho, profundidad y retícula de la malla para calcular su resistencia.</p>');
    }
    if (r.pc) {
      const p = r.pc;
      partes.push(`<h4>Tensiones de paso y contacto (IEEE 80, RIC N°06 anexo 6.1)</h4>
        <table class="kv"><tr><td>Corriente por la malla IG = Df · Sf · If</td><td>${fmt(p.ig.Df, 3)} · ${fmt(p.ig.Sf, 2)} · ${fmt(r.If / 1000, 2)} kA = ${fmt(p.ig.IG / 1000, 2)} kA</td></tr><tr><td>Cs (capa superficial${M.n(t.rhoS) > 0 ? ` de ${fmt(M.n(t.rhoS), 0)} Ω·m` : ': sin capa'})</td><td>${fmt(p.tol.Cs, 3)}</td></tr>
        <tr><td>Contacto en la malla Em</td><td>${fmt(p.malla.Em, 0)} V (máx. ${fmt(p.tol.Vcontacto, 0)} V) ${ok(p.cumpleContacto)}</td></tr>
        <tr><td>Paso en la malla Es</td><td>${fmt(p.malla.Es, 0)} V (máx. ${fmt(p.tol.Vpaso, 0)} V) ${ok(p.cumplePaso)}</td></tr>
        <tr><td>GPR = IG · R</td><td>${fmt(p.GPR, 0)} V</td></tr></table>
        <p class="note">Cuerpo de 50 kg (el caso conservador de IEEE 80), falla de ${fmt(M.n(t.t, 0.5), 2)} s. ${p.cumpleContacto && p.cumplePaso ? '' : 'No cumple: '}Revisa el detalle y las soluciones en <a href="#/paso-contacto">Tensiones de paso y contacto</a>.</p>
        ${p.ig.sinSf ? '<p class="tref">Sin factor de división Sf se usa la falla completa: queda del lado seguro, pero pide a la distribuidora la falla fase-tierra, su X/R y el tiempo de despeje.</p>' : ''}
        ${M.n(t.rhoS) > 0 ? '<p class="tref">La capa superficial solo cuenta si se construye y se mantiene (gravilla limpia y drenada): déjalo indicado en el plan de mantenimiento.</p>' : ''}`);
    } else if (r.faltaIfMT && r.sw) {
      partes.push(`<h4>Tensiones de paso y contacto (IEEE 80, RIC N°06 anexo 6.1)</h4>
        <p class="warn-s">⚠️ Para calcularlas falta la corriente de falla fase-tierra en media tensión que entra a la malla (la informa la distribuidora). Escríbela en «Corriente de falla»: la Ik3 de baja tensión no sirve para esto, porque esa corriente vuelve por los conductores y no por el terreno.</p>`);
    }
    return partes.join('');
  }

  function htmlRes() {
    const { tab, cc, bd, ti } = ultimo;
    if (!tab.tableros.length) return '';
    const exHTML = RU.htmlContenido(m(), ultimo, fmt).split('<table')[0];
    return `${exHTML}<table class="grid memo-t"><tr><th>Tablero</th><th>Disyuntor</th><th>Sección</th><th>ΔV acum.</th></tr>
      ${tab.tableros.map((t) => `<tr><td>${'· '.repeat(t.nivel)}${esc(t.nombre)}</td><td>${t.alim.Id ?? '–'} A</td><td>${secTxt(t.alim.S)}</td><td>${fmt(t.pctAcum, 2)} %${t.cumple3 ? '' : ' ⚠️'}</td></tr>`).join('')}</table>
      <table class="kv">
        <tr><td>Potencia instalada</td><td>${fmt(tab.Pinst / 1000, 2)} kW</td></tr>
        <tr><td>Potencia de demanda</td><td>${fmt(tab.P / 1000, 2)} kW</td></tr>
        <tr><td>Factor de potencia</td><td>${fmt(tab.fp.fp, 3)}${tab.fp.Qc > 0 && (tab.datos.banco || !tab.fp.cumple) ? ` → banco de ${fmt(tab.fp.Qc / 1000, 1)} kvar` : ''}</td></tr>
        ${cc ? `<tr><td>Cortocircuito en el último punto</td><td>${fmt(cc.Ik3, 2)} kA</td></tr>` : ''}
        ${bd ? `<tr><td>Ocupación de bandeja</td><td>${fmt(bd.pct, 1)} %</td></tr>` : ''}
        ${ti.R != null ? `<tr><td>Resistencia de puesta a tierra</td><td>${fmt(ti.R, 2)} Ω</td></tr>` : ''}
      </table>`;
  }

  const n0 = (x) => M.n(x) > 0;

  function actualizar() {
    ultimo = M.calcularMemoria(m());
    protCache = null;
    ultimo.tab.tableros.forEach((t) => {
      const i = m().tableros.findIndex((x) => x.id === t.id);
      const el = app.querySelector(`#rt-${i}`);
      if (el) el.innerHTML = htmlTabRes(t);
    });
    const put = (id, html) => { const el = app.querySelector(id); if (el) el.innerHTML = html; };
    if (ids500() !== mas500) { render(); return; }
    const ik = ikTableros(ultimo);
    put('#r-ric', RU.htmlContenido(m(), ultimo, fmt)); put('#r-sel', RU.htmlSelectividad(ultimo, ik, fmt)); put('#r-il', RU.resIluminacion(m(), fmt, ok)); put('#r-cub', RU.resCubicacion(m(), ultimo, fmt));
    put('#r-fp', htmlFP()); put('#r-cc', htmlCC() + htmlArco()); put('#r-bd', htmlBD()); put('#r-ti', htmlTI() + RU.resRPT(m(), fmt, ok)); put('#r-res', htmlRes() + (opciones?.pasos ? '' : htmlRic02Inst() + htmlUnilineal() + htmlArmado())); put('#mm-llevar', htmlLlevar()); put('#r-tramo', htmlTramoRaiz());
    if (PASOS) actualizarPasos();
    vistaMalla?.actualizar(geometriaDesdeMemoria(m().tierra));
    // Nombres de tableros en títulos y listas
    m().tableros.forEach((t, i) => {
      const s = app.querySelector(`[data-tn="${i}"]`); if (s) s.textContent = t.nombre || 'Tablero';
      app.querySelectorAll(`select[data-desde] option[value="${CSS.escape(t.id)}"]`).forEach((o) => { o.textContent = t.nombre || 'Tablero'; });
    });
    save();
  }

  // ---------- Eventos ----------
  const nuevoId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  const NUEVO = {
    'cc.tramos': () => ({ id: nuevoId(), nombre: '', L: '', S: '', x: '0.08' }),
    'bandeja.cables': () => ({ id: nuevoId(), nombre: '', D: '', n: '1' }),
    'tierra.med': () => { const l = m().tierra.med; const a = l[l.length - 1]; return { id: nuevoId(), n: '', a: a?.a || '1', R: '' }; },
    'tierra.capas': () => ({ id: nuevoId(), E: '', rho: '' }),
    canalizaciones: () => ({ id: nuevoId(), nombre: '', conductor: '', ducto: '', largo: '', tipo: '' }),
    ...RU.NUEVOS(nuevoId),
  };

  app.oninput = (e) => {
    const p = e.target.dataset?.p;
    if (!p || e.target.tagName === 'SELECT' || e.target.type === 'checkbox') return;
    set(p, e.target.value);
    if (p.startsWith('tierra.') && MC.esDeMalla('memoria', p.slice(7)) && (m().tierra.electrodo || 'malla') === 'malla') MC.guardarComun(state, 'memoria', m().tierra);
    actualizar();
  };
  // Redibuja dejando en el mismo lugar de la pantalla el control que se acaba de cambiar
  const renderAnclado = (el) => {
    const k = el.dataset.p; const t = el.getBoundingClientRect().top;
    render();
    const n = k && app.querySelector(`[data-p="${CSS.escape(k)}"]`);
    if (n) window.scrollBy(0, n.getBoundingClientRect().top - t);
  };
  app.onchange = (e) => {
    if (AU.cambioArmador(e, ctxArm)) return;
    const p = e.target.dataset?.p;
    if (!p) return;
    if (e.target.type === 'checkbox') { set(p, e.target.checked); if (e.target.hasAttribute('data-re')) renderAnclado(e.target); else actualizar(); return; }
    if (e.target.tagName !== 'SELECT') return;
    set(p, e.target.value);
    if (e.target.hasAttribute('data-re')) {
      if (p.startsWith('tableros.')) {
        const t = m().tableros[Number(p.split('.')[1])];
        if (!(t.metodo in (AMPACIDAD[t.tipo] || {}))) t.metodo = 'B1';
        // Al elegir marca y modelo, el poder de corte pasa a salir del catálogo (se borra el escrito a mano)
        if (/\.modelo(Circ)?$/.test(p) && e.target.value) t.pdc = '';
      }
      renderAnclado(e.target); return;
    }
    actualizar();
  };
  app.addEventListener('toggle', (e) => {
    const s = e.target.dataset?.s; if (!s) return;
    if (e.target.open) abiertos.add(s); else abiertos.delete(s);
  }, true);
  app.onclick = async (e) => {
    if (AU.clickArmador(e, ctxArm)) return;
    const b = e.target.closest('button'); if (!b) return;
    if (m()._ej && (b.id === 'mm-add-t' || b.dataset.add || b.dataset.addC || b.dataset.del || b.dataset.delC || b.dataset.delT)) m()._ej = false;
    const aviso = (t) => { const el = app.querySelector('#mm-aviso'); if (el) el.textContent = t; };
    if (b.id === 'mm-ej') {
      const vacia = m().tableros.every((t) => !(t.circuitos || []).length);
      if (!vacia && !confirmarEn(b, 'Esto reemplaza tus datos. Toca otra vez para confirmar.')) return;
      state.memoria = M.ejemploTaller(); state.memoria._ej = true; state.memoria._ejId = 'taller';
      state.memoria.info = { proyecto: 'Taller metalmecánico (ejemplo)', cliente: '', direccion: '', autor: '' };
      ['info', 'tab', 'res', 'fp', 'cc', 'ti'].forEach((s) => abiertos.add(s));
      render(); aviso('Ejemplo cargado con los datos de la memoria del taller, ya corregidos (P/η, Xtransfo; el tramo empalme a T.G. del cortocircuito usa los 120 mm² que resulta para el alimentador del T.G.; las capas del terreno salen del ajuste de sus mediciones en el módulo SEV). Las cantidades de cables en la bandeja son de ejemplo.');
      return;
    }
    if (b.id === 'mm-ej-local') {
      const vacia = m().tableros.every((t) => !(t.circuitos || []).length);
      if (!vacia && !m()._ej && !confirmarEn(b, 'Esto reemplaza tus datos. Toca otra vez para confirmar.')) return;
      const tt = M.ejemploTaller().tierra;
      state.memoria = PS.ejemploLocal({ med: tt.med, capas: tt.capas, rpt: tt.rpt, rptC: tt.rptC, rptD: '8.5' });
      state.memoria._ej = true; state.memoria._ejId = 'local';
      render(); aviso('Ejemplo completo de un local comercial con empalme en baja tensión: la Ik de 5 kA es la que informaría la distribuidora. Recorre los pasos para ver cómo pasa cada dato. Las mediciones del terreno son las del ejemplo del taller.');
      return;
    }
    if (b.id === 'pp-uni-png') {
      const u = PS.unilinealDesdeMemoria(m(), ultimo, prots());
      exportarSvgPng(unilinealArbol(u.d, u.r, { origen: 'la memoria de cálculo', tinta: '#14202b', fondo: '#ffffff', escala: 1 }), 'unilineal-proyecto.png', 'Diagrama unilineal', b.closest('.actions')?.nextElementSibling);
      return;
    }
    if (b.dataset.paso) {
      const nav = b.closest('#pp-nav'); irAPaso(b.dataset.paso, nav ? nav.getBoundingClientRect().top : null); return;
    }
    if (b.id === 'pp-guardar') {
      const P = paso();
      const e = PS.estadoPasos(m(), ultimo).find((x) => x.id === P.id);
      PS.guardarPaso(m(), ultimo, P.id); save();
      const i = PS.PASOS.findIndex((x) => x.id === P.id);
      const sig = PS.PASOS[i + 1];
      if (sig) { irAPaso(sig.id); aviso(`✓ Paso ${i + 1} guardado en la memoria${e.estado === 'nocumple' || e.estado === 'falta' ? ', pero quedó con observaciones: vuelve a revisarlo' : ''}.`); } else { actualizar(); const el = app.querySelector('#pp-msg'); if (el) el.textContent = '✓ Memoria completa guardada. Genera el PDF en el resumen.'; }
      return;
    }
    if (b.id === 'pp-tramo') { PS.usarTramoRaiz(m(), ultimo); render(); return; }
    if (b.id === 'mm-nuevo') {
      if (!confirmarEn(b, 'Se borran todos los datos. Toca otra vez para confirmar.')) return;
      state.memoria = M.memoriaVacia(); render(); return;
    }
    if (b.id === 'mm-add-t') {
      const ts = m().tableros; const raiz = ts.find((t) => !t.desde);
      ts.push({ id: nuevoId(), nombre: `T.D. ${ts.length}`, desde: raiz?.id || '', fases: '3', fd: '1', L: '', metodo: 'B1', tipo: '90', temp: '30', fa: '1', fs: '1', serie: 'mm2', circuitos: [] });
      abiertos.add(`t-${ts.length - 1}`); render(); return;
    }
    if (b.dataset.addC != null) {
      const t = m().tableros[Number(b.dataset.addC)];
      (t.circuitos ||= []).push({ id: nuevoId(), nombre: '', cant: '1', centros: '1', W: '', fp: '0.93', eta: '1', fases: '1', L: '', S: '' });
      render(); return;
    }
    if (b.dataset.delC != null) {
      const [i, j] = b.dataset.delC.split('.').map(Number);
      m().tableros[i].circuitos.splice(j, 1); render(); return;
    }
    if (b.dataset.delT != null) {
      const i = Number(b.dataset.delT); const t = m().tableros[i];
      if ((t.circuitos || []).length && !confirmarEn(b, '¿Quitar?')) return;
      m().tableros.forEach((o) => { if (o.desde === t.id) o.desde = t.desde || ''; });
      m().tableros.splice(i, 1); render(); return;
    }
    if (b.dataset.add) { get(b.dataset.add).push(NUEVO[b.dataset.add]()); render(); return; }
    if (b.dataset.del) {
      const ks = b.dataset.del.split('.'); const j = Number(ks.pop());
      get(ks.join('.')).splice(j, 1); render(); return;
    }
    if (b.dataset.llevar) {
      const [destino, id] = b.dataset.llevar.split(':');
      const tab = ultimo.tab;
      const datos = destino === 'balance-fases' ? LL.balanceDesdeTablero(tab.tableros.find((t) => t.id === id), tab)
        : destino === 'grupo-electrogeno' ? LL.grupoDesdeMemoria(tab) : LL.ric14DesdeMemoria(tab);
      if (!datos) return;
      delete datos.n;
      state[destino] = { ...(state[destino] || {}), ...datos, _ej: false };
      save(); location.hash = `#/${destino}`; return;
    }
    if (b.id === 'mm-pdf' || b.id === 'mm-share') await accionPDF(b.id === 'mm-share' ? 'compartir' : 'guardar');
  };

  // Botones para seguir en otra calculadora con lo calculado aquí
  function htmlLlevar() {
    const tab = ultimo?.tab;
    if (!(tab?.P > 0)) return '';
    const bal = LL.tablerosParaBalance(tab);
    const bs = [
      ...bal.map((t) => `<button type="button" class="chip" data-llevar="balance-fases:${esc(t.id)}">⚖️ Balance de fases del ${esc(t.nombre)} (${LL.balanceDesdeTablero(t, tab).n} cargas)</button>`),
      '<button type="button" class="chip" data-llevar="grupo-electrogeno">🔋 Grupo electrógeno para esta demanda</button>',
      '<button type="button" class="chip" data-llevar="ric14">🌿 Revisar con el RIC N°14 (caídas y exigencias)</button>',
    ];
    return `<h4>Seguir en otra calculadora</h4><p class="tref">Abre la calculadora con los datos de esta memoria: corrientes de los circuitos monofásicos, demanda y factor de potencia, o las caídas calculadas.</p><div class="llevar">${bs.join('')}</div>`;
  }

  // Botón que pide un segundo toque para confirmar (sin diálogos del navegador)
  function confirmarEn(b, texto) {
    if (b.dataset.conf === '1') { delete b.dataset.conf; return true; }
    b.dataset.conf = '1'; const orig = b.textContent; b.textContent = texto;
    setTimeout(() => { if (b.isConnected && b.dataset.conf === '1') { delete b.dataset.conf; b.textContent = orig; } }, 4000);
    return false;
  }

  async function accionPDF(modo) {
    const msg = (t) => { const el = app.querySelector('#mm-msg'); if (el) el.textContent = t; };
    msg('Generando PDF…');
    let blob;
    try { blob = (await generarPDFMemoria(m(), ultimo)).output('blob'); } catch (err) { console.error(err); msg('No se pudo generar el PDF. Abre la app con internet una vez para descargar el generador.'); return; }
    const nombre = nombreArchivoMemoria(m());
    const titulo = 'Memoria de cálculo';
    if (esNativo()) {
      try {
        if (modo === 'compartir') { await compartirArchivo(blob, nombre, titulo); msg('Listo.'); return; }
        await guardarArchivo(blob, nombre);
        msg(`PDF guardado en Mis archivos › Documentos › Calculadoras RIC (${nombre}).`);
      } catch (err) {
        console.error(err);
        try { await compartirArchivo(blob, nombre, titulo); msg('Elige dónde guardar o enviar el PDF.'); } catch { msg('No se pudo guardar el PDF.'); }
      }
      return;
    }
    const file = new File([blob], nombre, { type: 'application/pdf' });
    if (modo === 'compartir' && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: titulo }); msg('Listo.'); return; } catch (err) { if (err.name === 'AbortError') { msg(''); return; } }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    msg(`PDF descargado: ${nombre}`);
  }

  render();
}
