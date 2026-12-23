import * as C from './calc.js';
import * as D from './data.js';
import { vistaAsistente } from './asistente.js';
import { vistaBuscador } from './buscador.js';
import { vistaMemoria } from './memoria-ui.js';
import * as PP from './puente-proyecto.js';
import { guiaMedicion, NOTA_RIC_MEDICION } from './medicion.js';
import { rutaCotizaciones, destinoAtras } from './cotizaciones.js';
import { esNativo, iniciarNativo, versionNueva, abrirExterno, APK_URL, esPlay, gestionarSuscripcion } from './nativo.js';
import * as FV from './fv.js';
import * as REF from './referencias.js';
import * as QH from './que-hacer.js';
import { vistaBiblioteca } from './biblioteca.js';
import { vistaHistorial, guardarEnHistorial, detalleDatos } from './historial.js';
import { montarGuardarFicha } from './ficha-ui.js';
import * as FI from './filas.js';
import { rutaClientes, datosParaBuscar } from './cotizaciones.js';
import { indice as indiceBuscar, buscarEnApp, TITULOS_GRUPO } from './buscar-app.js';
import { vistaFV } from './fv-ui.js';
import { vistaRespaldo } from './respaldo.js';
import * as MF from './modelos-fv.js';
import * as M from './motores.js';
import { htmlPlacas } from './bornes.js';
import * as EV from './ev.js';
import * as BESS from './bess.js';
import { rutaCobros } from './cobros-ui.js';
import { rutaBodega, leerBodega, guardarBodega } from './bodega-ui.js';
import { rutaCompras, subCompras } from './compras-ui.js';
import { alertas as alertasBodega } from './bodega.js';
import { rutaVerificacion } from './verificacion-ui.js';
import { rutaPartidas } from './partidas-ui.js';
import { rutaComandos } from './comandos-ui.js';
import { rutaIVIV } from './iviv-ui.js';
import { rutaFallasCasa } from './fallas-casa-ui.js';
import { rutaZonas } from './zonas-ui.js';
import { rutaEsquemas, esquemaPlegado } from './esquemas-ui.js';
import { ESQUEMAS } from './esquemas.js';
import { rutaRedes } from './redes-ui.js';
import { REDES } from './redes.js';
import { rutaPractica } from './practica-ui.js';
import { ZONAS } from './zonas.js';
import { calcsTerreno, refsTerreno, subCalendario } from './calcs-terreno.js';
import { calcsProtecciones } from './calcs-protecciones.js';
import * as MC from './malla-comun.js';
import { calcsRespaldo } from './calcs-respaldo.js';
import { calcsCalidad } from './calcs-calidad.js';
import { calcsCctv } from './calcs-cctv.js';
import { calcsElectrodos } from './calcs-electrodos.js';
import { calcsBandejas } from './calcs-bandejas.js';
import { calcsGrupoMotores } from './calcs-grupo.js';
import { calcsV2G } from './calcs-v2g.js';
import { calcsMedico } from './calcs-medico.js';
import * as DG from './diagramas.js';
import { calcsAutomatizacion, refsAutomatizacion } from './automatizacion-ui.js';
import { calcsFundamentos, refsFundamentos } from './fundamentos-ui.js';
import { refsTableros } from './tableros-ui.js';
import { calcsSeguridad, refsSeguridad } from './seguridad-ui.js';
import { calcsCompensacion } from './compensacion-ui.js';
import { rutaPermisos } from './permisos-ui.js';
import { vistaManual, seccionAyuda } from './manual.js';
import * as INI from './inicio.js';
import { svgIcono } from './iconos.js';
import { textoDuctoMedidor } from './instalacion.js';
import { vistaSEV } from './sev-ui.js';
import { botonEjemplo, marcarEjemplo } from './ejemplos-ui.js';
import { vistaAlumbrado, vistaNormaAplica, vistaEmpalmes, vistaCatastrofe, vistaDeclarar, vistaConexionNB } from './guias-ui.js';

const $ = (s, el = document) => el.querySelector(s);
const fmt = (x, d = 2) => (x == null || Number.isNaN(x) || !Number.isFinite(x) ? '–' : Number(x).toLocaleString('es-CL', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const num = (v) => {
  if (v == null) return null;
  const s = String(v).trim().replace(/\s/g, '').replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};
const secLabel = (s) => `${fmt(s)} mm²${D.AWG[s] ? ` (${D.AWG[s]} ${s > 120 ? 'kcmil' : 'AWG'})` : ''}`;
// Con calibres AWG se muestra primero el calibre: "12 AWG (3,31 mm²)"
const secLabelC = (s, calibre) => (calibre === 'awg' && D.AWG[s] ? `${D.AWG[s]} ${s > 120 ? 'kcmil' : 'AWG'} (${fmt(s)} mm²)` : secLabel(s));
const calibreField = { id: 'calibre', label: 'Calibres', type: 'seg', options: [['mm2', 'mm² (IEC)'], ['awg', 'AWG / kcmil']], def: 'mm2' };
// Modelos de panel e inversor: un select que llena los datos de la ficha y una fila para guardar los propios
const escH = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const modeloField = (tipo, extra = {}) => ({
  id: tipo === 'panel' ? 'modeloPanel' : 'modeloInv', label: tipo === 'panel' ? 'Panel' : 'Inversor', type: 'select', modelo: tipo, def: '',
  options: () => MF.opcionesModelo(state, tipo),
  hint: `Elige un modelo para llenar los datos de su ficha, o escríbelos a mano. Son valores referenciales: revisa la ficha del ${tipo === 'panel' ? 'panel' : 'inversor'} que compras.`,
  ...extra,
});
const guardarField = (de) => ({ id: `guardar-${de}`, type: 'guardarModelo', de });
const opcionesCalibre = (v) => C.listaCalibres(v.calibre).map((x) => [String(x), secLabelC(x, v.calibre)]);
// Si cambia la lista de calibres, deja la sección elegida en la más cercana hacia arriba
const ajustarSeccion = (raw, lista) => {
  const S = Number(raw.S);
  if (!lista.includes(S)) raw.S = String(lista.find((x) => x >= S - 1e-9) ?? lista[lista.length - 1]);
};
// Caída de tensión: cobre, aluminio o preensamblado de aluminio
const MATERIALES = { cu: 'Cobre', al: 'Aluminio', pre: 'Preensamblado Al' };
const RHO_OPC = {
  cu: [['0.0225', '0,0225 Ω·mm²/m en servicio (IEC 60364-5-52)'], ['0.0206', '0,0206 a 70 °C'], ['0.0221', '0,0221 a 90 °C'], ['0.018', '0,018 en frío (da menos caída que la real)'], ['0.017241', '0,0172 a 20 °C']],
  al: [['0.036', '0,036 Ω·mm²/m en servicio (IEC 60364-5-52)'], ['0.034', '0,034 a 70 °C'], ['0.0362', '0,0362 a 90 °C (XLPE)'], ['0.028', '0,028 en frío (da menos caída que la real)'], ['0.02826', '0,0283 a 20 °C']],
};
const listaCaida = (v) => (v.material === 'al' ? C.SECCIONES_AL : v.material === 'pre' ? C.PREENSAMBLADO.map(([x]) => x) : C.listaCalibres(v.calibre));
const labelCaida = (x, v) => (v.material === 'al' ? `${fmt(x)} mm² Al` : v.material === 'pre' ? C.PREENSAMBLADO.find(([y]) => y === x)?.[1] ?? `${fmt(x)} mm²` : secLabelC(x, v.calibre));
const ok = (b, si = 'Cumple', no = 'No cumple') => `<span class="badge ${b ? 'ok' : 'bad'}">${b ? si : no}</span>`;
const ref = (t) => `<p class="ref">📘 ${t}</p>`;
const NOTA_CORDON = '<p class="note">La tabla 4.5 es la de los cordones y cables de uso móvil y solo da su capacidad al aire (método E: colgado, en bandeja perforada o escalerilla) y sin sol directo (nota c). Criterio: si va dentro de una tubería, caso que el RIC no trae, elige «Servicio 70 °C» de la tabla 4.4 con el método B1 en monofásico o A1 en trifásico.</p>';

// Caída DC: sección mínima que cumple la caída (< 1,5 %) y la corriente, con la caída de las secciones vecinas
function sugerenciaSeccionDC(v, r) {
  const S = Number(v.S);
  const nec = r.nec;
  if (!nec.S) return `<p class="warn">Ninguna sección hasta 120 mm² deja la caída bajo ${fmt(FV.CAIDA_DC_MAX, 1)} %: acorta el tramo, pon más módulos en serie o lleva el inversor más cerca.</p>`;
  const lista = FV.SECCIONES_FV;
  const i = lista.indexOf(Math.max(nec.S, S));
  const filas = lista.slice(Math.max(0, i - 3), Math.min(lista.length, i + 2)).map((s) => {
    const c = FV.caidaDC({ L: v.L, I: r.I, V: r.V, S: s, rho: Number(v.rho) || 0.0206 });
    const Iz = FV.capacidadCC(s, { canal: v.canal || 'tubo', T: v.Tcc || FV.TCABLE_CC });
    const bien = c.pct < FV.CAIDA_DC_MAX && Iz >= r.Idis - 1e-9;
    return `<tr class="${s === S ? 'sel' : ''}"><td>${fmt(s)} mm²${s === nec.S ? ' · <b>mínima</b>' : ''}${s === S ? ' · elegida' : ''}</td><td>${fmt(c.pct)} % · ${fmt(Iz, 1)} A ${ok(bien, 'Sí', 'No')}</td></tr>`;
  }).join('');
  const limita = nec.porCorriente > nec.porCaida ? 'la corriente (1,25 · corriente máxima)' : nec.Smin > 2.5 ? `la caída (${fmt(nec.Smin, 2)} mm² calculados)` : 'el mínimo de 2,5 mm²';
  const txt = S === nec.S ? 'Es la que elegiste.'
    : S < nec.S ? `Con ${fmt(S)} mm² no cumple.`
    : `Con ${fmt(S)} mm² cumples con holgura y pierdes menos energía; ${fmt(nec.S)} mm² también cumple.`;
  return `<div class="sugerencia"><p><b>Sección mínima: ${fmt(nec.S)} mm²</b>, la fija ${limita}. ${txt}</p>
    ${S !== nec.S ? `<div class="actions"><button type="button" class="ghost" data-usar-seccion="${nec.S}">Usar ${fmt(nec.S)} mm²</button></div>` : ''}
    <table class="kv"><tr><td><b>Sección</b></td><td><b>Caída · capacidad · cumple</b></td></tr>${filas}</table></div>`;
}

// ---------- Definición de campos ----------
const TEMPS_MIN = [15, 10, 5, 2, 0, -2, -5, -8, -10, -12, -15, -20, -25].map((x) => [String(x), `${String(x).replace('-', '−')} °C`]);
const sistemaField = { id: 'sistema', label: 'Sistema', type: 'seg', options: [['mono', 'Monofásico'], ['tri', 'Trifásico']], def: 'mono' };
const sistemaTri = { ...sistemaField, def: 'tri' };
const opts = (obj) => Object.entries(obj).map(([k, v]) => [k, typeof v === 'string' ? v : v.nombre]);

const CALCS = [
  {
    id: 'basicos', icon: '⚡', titulo: 'Corriente y potencia', sub: 'A, kW, kVAr, kVA y cos φ, mono y trifásico',
    fields: [
      sistemaField,
      { id: 'V', label: 'Tensión (V)', hint: 'Mono: fase-neutro (220). Tri: entre fases (380).', def: '220' },
      { id: 'P', label: 'Potencia activa P (W)' },
      { id: 'Q', label: 'Potencia reactiva Q (VAr)' },
      { id: 'S', label: 'Potencia aparente S (VA)' },
      { id: 'fp', label: 'Factor de potencia (cos φ)' },
      { id: 'I', label: 'Corriente (A)' },
    ],
    nota: 'Ingresa los datos que tengas y deja el resto en blanco: con dos de ellos (por ejemplo P y cos φ, P y Q, S y P, o la corriente y la tensión con el cos φ) se calculan los demás. Si solo pones la potencia activa, se toma cos φ = 1.',
    ejemplo: { sistema: 'tri', V: '380', P: '15000', fp: '0,9' },
    ejemploTxt: 'Taller con 15 kW trifásicos a 380 V y cos φ 0,9.',
    calc(v) {
      const r = C.trianguloPotencias(v);
      if (!r) return null;
      if (r.error) return `<p class="warn">${r.error}</p>`;
      const dado = (c) => (r.dados.includes(c) ? ' <small>(dato)</small>' : '');
      const pot = (x, u) => (x >= 1000 ? `${fmt(x / 1000, 3)} k${u}` : `${fmt(x, 1)} ${u}`);
      const k = v.sistema === 'tri' ? '√3 · ' : '';
      const filas = [
        ['Potencia activa P', pot(r.P, 'W'), 'P'],
        ['Potencia reactiva Q', pot(r.Q, 'VAr'), 'Q'],
        ['Potencia aparente S', pot(r.S, 'VA'), 'S'],
        ['Factor de potencia cos φ', `${fmt(r.fp, 3)} (φ = ${fmt(r.phi, 1)}°)`, 'fp'],
      ];
      if (r.I != null) filas.push(['Corriente I', `${fmt(r.I)} A`, 'I']);
      if (r.V != null) filas.push(['Tensión V', `${fmt(r.V, 1)} V`, 'V']);
      const principal = r.I != null && !r.dados.includes('I') ? `${fmt(r.I)} A` : pot(r.S, 'VA');
      return `<div class="big">${principal}</div>
        <table class="kv">${filas.map(([n, x, c]) => `<tr><td>${n}</td><td>${x}${dado(c)}</td></tr>`).join('')}</table>
        <p class="formula">S = √(P² + Q²)<br>cos φ = P / S<br>S = ${k}V · I</p>
        ${r.supuestoFp ? '<p class="note">Sin cos φ ni potencia reactiva se tomó cos φ = 1 (carga resistiva).</p>' : ''}
        ${r.incoherente ? '<p class="warn">Los datos ingresados no calzan entre sí (sobran datos o alguno está mal). Revisa o deja en blanco los que quieras calcular.</p>' : ''}
        ${r.I == null ? '<p class="note">Ingresa la tensión para calcular la corriente.</p>' : ''}`;
    },
  },
  {
    id: 'ohm', icon: 'Ω', titulo: 'Ley de Ohm', sub: 'V, I, R y P',
    fields: [
      { id: 'V', label: 'Tensión V (V)' }, { id: 'I', label: 'Corriente I (A)' },
      { id: 'R', label: 'Resistencia R (Ω)' }, { id: 'P', label: 'Potencia P (W)' },
    ],
    nota: 'Ingresa dos valores cualesquiera y deja los otros en blanco.',
    ejemplo: { V: '220', P: '2000' }, ejemploTxt: 'Calefactor resistivo de 2.000 W a 220 V.',
    calc(v) {
      const r = C.leyOhm(v);
      if (!r) return null;
      return `<table class="kv"><tr><td>V</td><td>${fmt(r.V)} V</td></tr><tr><td>I</td><td>${fmt(r.I)} A</td></tr>
        <tr><td>R</td><td>${fmt(r.R, 3)} Ω</td></tr><tr><td>P</td><td>${fmt(r.P)} W</td></tr></table>
        <p class="note">Válido para cargas resistivas (cos φ = 1).</p>`;
    },
  },
  {
    id: 'caida', icon: '📉', titulo: 'Caída de tensión', sub: 'RIC N°03 · 3% y 5%',
    fields: [
      sistemaField,
      { id: 'tramo', label: 'Tramo', type: 'seg', options: [['alim', 'Alimentador (3%)'], ['total', 'Hasta punto final (5%)']], def: 'alim' },
      { id: 'V', label: 'Tensión (V)', hint: 'Mono: 220 V. Tri: 380 V entre fases.', def: '220' },
      { id: 'I', label: 'Corriente (A)' },
      { id: 'L', label: 'Largo del tramo (m)', hint: 'Distancia de ida, la fórmula ya considera el retorno.' },
      { id: 'material', label: 'Conductor', type: 'seg', options: Object.entries(MATERIALES), def: 'cu' },
      { ...calibreField, show: (v) => (v.material || 'cu') === 'cu' },
      { id: 'S', label: 'Sección del conductor', type: 'select', options: (v) => listaCaida(v).map((x) => [String(x), labelCaida(x, v)]), def: '2.5' },
      { id: 'fp', label: 'Factor de potencia (cos φ)', def: '1' },
      { id: 'rho', label: 'Resistividad', type: 'select', options: (v) => RHO_OPC[(v.material || 'cu') === 'cu' ? 'cu' : 'al'], def: '0.0225' },
      { id: 'X', label: 'Reactancia (Ω/km)', hint: '0,08 en cables (IEC 60364-5-52) y 0,1 en preensamblado. Solo pesa si el cos φ es menor que 1.', def: '0,08' },
    ],
    ajustar(raw) {
      const mat = raw.material || 'cu';
      ajustarSeccion(raw, listaCaida(raw));
      const rhos = RHO_OPC[mat === 'cu' ? 'cu' : 'al'].map(([k]) => k);
      if (!rhos.includes(raw.rho)) raw.rho = rhos[0];
      if (raw._mat !== mat) { // el preensamblado va con reactancia de línea aérea
        if (mat === 'pre' && (!raw.X || raw.X === '0' || raw.X === '0,08')) raw.X = '0,1';
        else if (raw._mat === 'pre' && raw.X === '0,1') raw.X = '0,08';
        raw._mat = mat;
      }
    },
    ejemplo: { sistema: 'mono', tramo: 'total', V: '220', I: '16', L: '35', S: '2.5', fp: '1', rho: '0.0225', X: '0,08' },
    ejemploTxt: 'Circuito de enchufes de 16 A, a 35 m del tablero, en 2,5 mm².',
    calc(v) {
      if (!v.V || !v.I || !v.L || !v.S) return null;
      const pctMax = v.tramo === 'alim' ? 3 : 5;
      const mat = v.material || 'cu';
      const r = C.caidaTension(v);
      const nec = C.seccionPorCaida({ ...v, pctMax, lista: listaCaida(v) });
      const necCu = mat === 'cu' ? null : C.seccionPorCaida({ ...v, rho: C.RHO_CAIDA_CU, pctMax, lista: C.SECCIONES_MM2 });
      const formula = v.sistema === 'tri' ? 'ΔV = √3 · I · L · (R·cos φ + X·sen φ)' : 'ΔV = 2 · I · L · (R·cos φ + X·sen φ)';
      return `<div class="big">${fmt(r.pct)} % ${ok(r.pct <= pctMax)}</div>
        <table class="kv"><tr><td>Caída ΔV</td><td>${fmt(r.dV)} V</td></tr>
        <tr><td>Tensión en el extremo</td><td>${fmt(r.Vfinal)} V</td></tr>
        <tr><td>Límite</td><td>${pctMax} % = ${fmt((v.V * pctMax) / 100)} V</td></tr>
        <tr><td>Sección mínima por caída</td><td>${nec.porReactancia ? 'ninguna alcanza: la reactancia del cable sola ya pasa el límite. Acorta el tramo o sube la tensión' : `${fmt(nec.Smin)} mm² → usar ${nec.Snorm ? labelCaida(nec.Snorm, v) : mat === 'pre' ? 'sobre 3×95 mm²: usa dos líneas o cobre' : `sobre ${fmt(listaCaida(v).at(-1))} mm²`}`}</td></tr>
        ${necCu ? `<tr><td>Lo mismo en cobre</td><td>${necCu.Snorm ? `${fmt(necCu.Snorm)} mm²` : 'sobre 300 mm²'}</td></tr>` : ''}</table>
        <p class="formula">${formula}, con R = ρ / S</p>
        ${mat !== 'cu' ? `<p class="note">El aluminio conduce cerca del 61 % de lo que conduce el cobre: para la misma caída necesita unas 1,6 veces la sección. En líneas aéreas de baja tensión se permiten conductores aislados de aluminio, como el preensamblado, y la unión con el cobre de la instalación se hace con conectores bimetálicos.</p>` : ''}
        ${QH.qhCaida({ ...v, S: Number(v.S), rho: Number(v.rho) || C.RHO_CAIDA_CU, X: v.X || 0, fp: v.fp || 1, pct: r.pct, pctMax, lista: listaCaida(v), label: (x) => labelCaida(x, v), tramo: v.tramo === 'alim' ? 'alimentador' : 'recorrido hasta el punto más lejano' })}
        ${ref(`RIC N°03, punto 5.1.3: máximo 3% en alimentadores y subalimentadores, y 5% total hasta el punto más desfavorable.${mat !== 'cu' ? ' RIC N°04, puntos 7.3.1 y 7.3.2 (aluminio en líneas aéreas y conectores bimetálicos).' : ''}`)}`;
    },
  },
  {
    id: 'conductor', icon: '🧵', titulo: 'Sección de conductor', sub: 'RIC N°04 · Tablas 4.4 a 4.7',
    fields: [
      sistemaField,
      { id: 'uso', label: 'Uso', type: 'select', options: [['circuito', 'Circuito de iluminación (mín. 1,5 mm²)'], ['enchufes', 'Circuito de enchufes o mixto (mín. 2,5 mm²)'], ['subalimentador', 'Subalimentador (mín. 2,5 mm²)'], ['alimentador', 'Alimentador (mín. 4 mm²)'], ['motor3hp', 'Motor sobre 3 HP (mín. 2,5 mm²)']], def: 'circuito' },
      { id: 'I', label: 'Corriente de diseño (A)', hint: 'Para motores usa 1,25 × In (calculadora de motores).' },
      { id: 'V', label: 'Tensión (V)', def: '220' },
      { id: 'L', label: 'Largo (m)' },
      { id: 'fp', label: 'Factor de potencia', def: '1' },
      { id: 'pctMax', label: 'Caída máxima permitida (%)', type: 'select', options: [['3', '3% (alimentador)'], ['5', '5% (total)']], def: '3' },
      { id: 'tipo', label: 'Tipo de cable', type: 'select', options: D.TIPOS_CABLE_CORDON, def: '70' },
      { id: 'metodo', label: 'Método de instalación', type: 'select', options: (v) => Object.keys(D.AMPACIDAD[v.tipo || 70]).map((k) => [k, D.METODOS[k]]), def: 'B1' },
      { id: 'temp', label: 'Temperatura ambiente (°C)', hint: 'En D1/D2 usa la temperatura del suelo.', def: '30' },
      { id: 'nConductores', label: 'Conductores activos en el ducto', hint: 'El neutro de un circuito trifásico y la tierra no se cuentan.', def: '2' },
      { id: 'explosivo', label: '¿Pasa por un área con riesgo de explosión?', type: 'seg', options: [['no', 'No'], ['si', 'Sí']], def: 'no', hint: 'Por ejemplo, estación de servicio, pinturas o polvo combustible. La capacidad del conductor se baja un 15 % (RIC N°12, 11.1.5 y 12.3.3).' },
      calibreField,
    ],
    ejemplo: { sistema: 'tri', uso: 'alimentador', I: '45', V: '380', L: '60', fp: '0,9', pctMax: '3', tipo: '90', metodo: 'B1', temp: '35', nConductores: '3' },
    ejemploTxt: 'Alimentador trifásico de 45 A, 60 m, THHN en ducto adosado, 35 °C.',
    calc(v) {
      if (!v.I || !v.V || !v.L) return null;
      const lista = C.listaCalibres(v.calibre);
      const sl = (x) => secLabelC(x, v.calibre);
      const r = C.dimensionarConductor({ ...v, tipo: Number(v.tipo), fEx: v.explosivo === 'si' ? C.F_EXPLOSIVO : 1, rho: C.RHO_CAIDA_CU, X: C.X_CAIDA, lista });
      const tab = D.tablaIz(v.tipo);
      if (!r.porCorriente) return `<p class="warn">Ninguna sección de la tabla ${tab} alcanza esa corriente con estas condiciones. Revisa método, temperatura o usa conductores en paralelo.</p>`;
      const Sn = r.S ? C.seccionNormalizada(1.5 * r.S, lista) : null;
      return `<div class="big">${sl(r.S)}</div>
        <table class="kv">
        <tr><td>Por capacidad de corriente</td><td>${sl(r.porCorriente.S)}</td></tr>
        <tr><td>Por caída de tensión (${v.pctMax}%)</td><td>${r.porCaida.Snorm ? sl(r.porCaida.Snorm) : `sobre ${sl(lista.at(-1))}`}</td></tr>
        <tr><td>Mínimo reglamentario</td><td>${fmt(r.minimo)} mm²</td></tr>
        <tr><td>It tabla ${tab}</td><td>${fmt(r.cap.It)} A</td></tr>
        <tr><td>fn (tabla 4.6) · ft (tabla 4.7)</td><td>${fmt(r.cap.fn)} · ${fmt(r.cap.ft)}</td></tr>
        ${r.cap.fEx < 1 ? `<tr><td>Ambiente explosivo (RIC N°12, 11.1.5)</td><td>× ${fmt(r.cap.fEx)}</td></tr>` : ''}
        <tr><td>Capacidad corregida Ic</td><td>${fmt(r.cap.Ic)} A</td></tr>
        <tr><td>Caída con esta sección</td><td>${fmt(r.caida.pct)} %</td></tr>
        ${v.sistema === 'tri' && v.uso !== 'motor3hp' ? `<tr><td>Neutro con LED, computadores o variadores sin filtros: 50 % mayor que la fase (RIC N°04, 5.3)</td><td>${Sn ? sl(Sn) : `sobre ${sl(lista.at(-1))}`}</td></tr>` : ''}
        <tr><td>Conductor de protección</td><td>${sl(r.Spe)}</td></tr></table>
        <p class="formula">Ic = It · fn · ft${r.cap.fEx < 1 ? ' · 0,85' : ''} ≥ I</p>
        ${ref(`RIC N°04 tablas ${tab}, 4.6 y 4.7, punto 6.2.6. RIC N°04 punto 5.4 y RIC N°03 punto 5.1.2 (mínimos). RIC N°06 anexo 6.7 (protección).${r.cap.fEx < 1 ? ' RIC N°12 punto 11.1.5 (y 12.3.3 en islas de combustible).' : ''}`)}
        ${tab === '4.5' ? NOTA_CORDON : ''}
        ${v.metodo === 'F' && r.cap.ft !== 1 ? '<p class="note">Criterio: la tabla 4.7 no nombra el método F. Se usa la columna de los métodos en aire (A1, A2, B1, B2 y E), porque también va al aire.</p>' : ''}
        ${v.sistema === 'tri' && v.uso !== 'motor3hp' ? '<p class="note">El neutro va igual a la fase si el circuito trifásico solo tiene cargas lineales (calefacción, incandescentes, fuerza) o filtros de armónicos en cada carga (RIC N°03, 6.4.2 y 6.4.3 b). Más detalle en <a href="#/armonicos">Armónicos y neutro</a>.</p>' : ''}
        <p class="note">La protección del circuito debe quedar entre la corriente de diseño y Ic (usa la calculadora de protecciones).</p>`;
    },
  },
  {
    id: 'demanda', icon: '🏠', titulo: 'Demanda de alimentadores', sub: 'RIC N°03 · Tablas 3.1 y 3.2',
    fields: [
      { id: 'modo', label: 'Caso', type: 'seg', options: [['uno', 'Un consumidor'], ['conjunto', 'Conjunto de viviendas']], def: 'uno' },
      { id: 'tipo', label: 'Tipo de consumidor', type: 'select', options: opts(D.DEMANDA), def: 'casa', show: (v) => v.modo === 'uno' },
      { id: 'kW', label: 'Potencia instalada de alumbrado (kW)', show: (v) => v.modo === 'uno' },
      { id: 'n', label: 'Número de viviendas', show: (v) => v.modo === 'conjunto' },
      { id: 'kWPorVivienda', label: 'Demanda por vivienda (kW)', show: (v) => v.modo === 'conjunto' },
      { id: 'V', label: 'Tensión (V) para calcular corriente', def: '220' },
      sistemaField,
    ],
    ejemplo: { modo: 'uno', tipo: 'casa', kW: '12', V: '220', sistema: 'mono' },
    ejemploTxt: 'Casa con 12 kW instalados de alumbrado y enchufes.',
    calc(v) {
      let total, html;
      if (v.modo === 'uno') {
        if (!v.kW) return null;
        const r = C.demandaAlumbrado(v);
        total = r.total;
        html = `<table class="grid"><tr><th>Tramo (kW)</th><th>Factor</th><th>Demanda</th></tr>${r.detalle.map((d) => `<tr><td>${fmt(d.desde)} a ${fmt(d.hasta)}</td><td>${fmt(d.f)}</td><td>${fmt(d.dem)} kW</td></tr>`).join('')}</table>
          <p>Factor global: ${fmt(r.factorGlobal, 3)}</p>`;
      } else {
        if (!v.n || !v.kWPorVivienda) return null;
        const r = C.demandaViviendas(v);
        total = r.total;
        html = `<p>Factor de simultaneidad Fs = ${fmt(r.fs, 3)}</p>`;
      }
      const I = C.corrienteDesdePotencia({ P: total * 1000, V: v.V || 220, fp: 1, sistema: v.sistema });
      return `<div class="big">${fmt(total)} kW</div>${html}
        <p>Corriente de demanda: <b>${fmt(I)} A</b></p>
        ${ref('RIC N°03, puntos 6.3 y 6.5. No aplicar estos factores a subalimentadores ni circuitos finales.')}`;
    },
  },
  {
    id: 'proteccion', icon: '🛡️', titulo: 'Protecciones y curvas', sub: 'RIC N°10 · N°05',
    fields: [
      { id: 'tipoCirc', label: 'Tipo de circuito', type: 'select', options: [['ilum', 'Iluminación'], ['enchufes', 'Enchufes'], ['general', 'Protección general'], ['electronica', 'Electrónica'], ['motor', 'Motor (guardamotor)']], def: 'ilum' },
      { id: 'P', label: 'Potencia del circuito (W)', hint: 'Se le suma 10% de reserva (RIC N°10, 5.1.4.1).' },
      { id: 'V', label: 'Tensión (V)', def: '220' },
      { id: 'Iz', label: 'Capacidad corregida del conductor Ic (A), opcional' },
      { id: 'Pcentro', label: 'Potencia por centro (W)', hint: '100 W por luminaria si no se conoce; 250 W por enchufe.', def: '100' },
    ],
    ejemplo: { tipoCirc: 'enchufes', P: '2500', V: '220', Iz: '21', Pcentro: '250' },
    ejemploTxt: 'Circuito de enchufes de 2.500 W en 2,5 mm² B1 (Ic 21 A).',
    calc(v) {
      if (!v.P || !v.V) return null;
      const r = C.circuitoAlumbrado(v);
      const curva = { ilum: 'B', enchufes: 'C', general: 'D', electronica: 'Z', motor: 'MA' }[v.tipoCirc];
      const rg = r.In ? C.rangoDisparo({ curva, In: r.In }) : null;
      const cen = r.In && v.Pcentro ? C.centrosMaximos({ In: r.In, V: v.V, Pcentro: v.Pcentro }) : null;
      const cumpleIz = v.Iz == null ? null : r.In <= v.Iz;
      return `<div class="big">${r.In ?? '–'} A · curva ${curva}</div>
        <table class="kv"><tr><td>Potencia + 10%</td><td>${fmt(r.Preq)} W</td></tr>
        <tr><td>Corriente de diseño Ib</td><td>${fmt(r.Ib)} A</td></tr>
        ${cumpleIz == null ? '' : `<tr><td>In ≤ Ic del conductor</td><td>${ok(cumpleIz)}</td></tr>`}
        ${rg ? `<tr><td>Disparo magnético curva ${curva}</td><td>${fmt(rg.Imin)} a ${fmt(rg.Imax)} A</td></tr>` : ''}
        ${cen ? `<tr><td>Centros máximos (90% de capacidad)</td><td>${cen.n} de ${fmt(v.Pcentro)} W</td></tr>` : ''}
        <tr><td>Diferencial</td><td>30 mA por circuito, máx. 3 circuitos por diferencial</td></tr></table>
        <p class="note">${D.CURVAS[curva].uso} (referencia del RIC N°10, 5.1.4.2; la curva final sale del estudio de selectividad). ${'BCD'.includes(curva) ? 'Rango de disparo según IEC 60898-1.' : 'La IEC 60898-1 solo define las curvas B, C y D: este rango es el típico de los fabricantes, confírmalo en el catálogo.'}</p>
        ${cumpleIz === false ? QH.qhProteccionConductor({ In: r.In, Ic: v.Iz, Ib: r.Ib, maxIn: [...D.PROTECCIONES].reverse().find((x) => x <= v.Iz + 1e-9) ?? null }) : ''}
        ${ref('RIC N°10 puntos 5.1.3.7, 5.1.4.1, 5.1.4.2, 5.1.4.4 a 5.1.4.6. RIC N°05 punto 7.8.')}`;
    },
  },
  {
    id: 'tt', icon: '🔌', titulo: 'Diferencial y tierra (TN-S o TT)', sub: 'RIC N°05 y N°19 · tensión de contacto y bucle de falla',
    fields: [
      { id: 'esquema', label: 'Esquema de conexión a tierra', type: 'seg', options: [['tns', 'TN-S (neutralización)'], ['tt', 'TT (otros casos)']], def: 'tns', hint: 'En viviendas siempre TN-S (RIC N°10, 5.2 f). TT solo en instalaciones que no son vivienda o en casas antiguas hechas con la NCh 4/2003.' },
      { id: 'Zs', label: 'Impedancia del bucle de falla Zs (Ω)', hint: 'Medida con instrumento IEC 61557-3 entre fase y tierra de protección (RIC N°19, 7.6.6).', show: (v) => v.esquema !== 'tt' },
      { id: 'disp', label: 'Protección que debe cortar la falla', type: 'seg', options: [['dif', 'Diferencial'], ['aut', 'Automático']], def: 'dif', show: (v) => v.esquema !== 'tt' },
      { id: 'doble', label: 'Protección diferencial', type: 'seg', options: [['no', 'Solo la del circuito'], ['si', 'Doble: circuito y principal']], def: 'no', hint: 'Doble: además del diferencial del circuito hay uno principal de 300 mA o menos. Así el bucle puede llegar a 80 Ω (RIC N°19, 7.6.6.4).', show: (v) => v.esquema !== 'tt' && v.disp !== 'aut' },
      { id: 'curva', label: 'Curva del automático', type: 'select', options: [['B', 'B'], ['C', 'C'], ['D', 'D']], def: 'C', show: (v) => v.esquema !== 'tt' && (v.disp === 'aut' || v.doble !== 'si') },
      { id: 'In', label: 'Corriente nominal del automático (A)', hint: 'El del mismo circuito: con él se busca el bucle máximo en la tabla 19.2.1 del RIC N°19.', show: (v) => v.esquema !== 'tt' && (v.disp === 'aut' || v.doble !== 'si') },
      { id: 'RA', label: 'Resistencia de tierra RA (Ω)', show: (v) => v.esquema === 'tt' },
      { id: 'ZsTT', label: 'Impedancia del bucle de falla Zs (Ω), opcional', hint: 'Si la mediste. En TT debe ser inferior a 80 Ω (RIC N°19, anexo 19.2); sin ese dato se compara RA, que es parte del bucle.', show: (v) => v.esquema === 'tt' },
      { id: 'Ia', label: 'Sensibilidad del diferencial (mA)', type: 'select', options: [['30', '30 mA'], ['100', '100 mA'], ['300', '300 mA'], ['500', '500 mA']], def: '30', show: (v) => v.esquema === 'tt' || v.disp !== 'aut' },
      { id: 'UL', label: 'Tensión de contacto límite UL', type: 'select', options: [['50', '50 V (lugares secos)'], ['24', '24 V (lugares húmedos)']], def: '50', show: (v) => v.esquema === 'tt' || v.disp !== 'aut' },
    ],
    ejemplo: { esquema: 'tns', Zs: '1,2', disp: 'dif', doble: 'no', curva: 'C', In: '16', Ia: '30', UL: '50' }, ejemploTxt: 'Vivienda TN-S: bucle de 1,2 Ω medido en un enchufe, circuito con automático C16 y diferencial de 30 mA.',
    calc(v) {
      const tabla = `<h4>Tiempos máximos de desconexión (Tabla 5.1)</h4>
        <table class="grid"><tr><th>U0</th><th>CA (s)</th><th>CC (s)</th></tr>${D.TIEMPOS_DESCONEXION.map((t) => `<tr><td>${t.u0}</td><td>${fmt(t.ca)}</td><td>${fmt(t.cc)}</td></tr>`).join('')}</table>`;
      if (v.esquema === 'tt') {
        if (v.RA == null || !v.Ia) return null;
        const r = C.verificarTT({ RA: v.RA, Ia: v.Ia / 1000, UL: Number(v.UL) || 50, Zs: v.ZsTT });
        return `<div class="big">${fmt(r.Ut)} V ${ok(r.cumple)}</div>
          <table class="kv"><tr><td>Tensión de contacto RA × Ia (RIC N°05, 8.7.7.3)</td><td>${fmt(r.Ut)} V, máx. ${fmt(v.UL)} V ${ok(r.cumpleUL)}</td></tr>
          <tr><td>${v.ZsTT > 0 ? 'Bucle de falla Zs' : 'RA, que es parte del bucle de falla'} (RIC N°19, anexo 19.2)</td><td>${fmt(r.bucle, 1)} Ω, menos de ${C.ZS_80} Ω ${ok(r.cumpleBucle)}</td></tr>
          <tr><td>RA máxima admisible</td><td>${r.RAmaxUL < C.ZS_80 ? `${fmt(r.RAmaxUL, 1)} Ω` : `menos de ${C.ZS_80} Ω (la fórmula sola daría ${fmt(r.RAmaxUL, 0)} Ω)`}</td></tr></table>
          ${QH.qhTT({ RA: v.RA, Ia: v.Ia / 1000, UL: Number(v.UL) || 50, Zs: v.ZsTT })}
          ${DG.diagramaEsquemaTierra({ esquema: 'tt' })}
          <p class="note">En TT las masas van a una tierra separada de la del neutro, y la protección contra contactos indirectos la dan los diferenciales de 30 mA o menos (8.7.7.4). Las viviendas no usan TT: usan TN-S (RIC N°10, 5.2 f).</p>
          ${tabla}${ref('RIC N°05, puntos 5.8, 6.5 y 8.7.7. RIC N°19, 7.6.5.3 y anexo 19.2 (bucle inferior a 80 Ω en TT). Tensión de seguridad 50 V CA en lugares secos y 24 V CA en húmedos.')}`;
      }
      if (v.Zs == null) return null;
      const nota = `<p class="note">En TN-S (neutralización) una falla a masa es un cortocircuito por el conductor de protección. Neutro y tierra de protección van separados en toda la instalación y se unen solo en el electrodo y en el tablero principal, con bajadas independientes; los diferenciales siempre van aguas abajo de esa unión (RIC N°05, 6.4.3 y 8.7.6.6). Usa diferenciales de 30 mA o menos (8.7.6.3).</p>`;
      if (v.disp === 'aut') {
        const t = v.In ? C.zsMaxAutomatico({ curva: v.curva || 'C', In: v.In }) : null;
        if (!t) return null;
        const cumple = v.Zs <= t.ZsMax;
        return `<div class="big">Zs ${fmt(v.Zs, 2)} Ω ${ok(cumple)}</div>
          <table class="kv"><tr><td>Disparo magnético curva ${v.curva || 'C'} (Ia = ${C.IA_TABLA_19_2_1[v.curva || 'C']} × ${fmt(v.In)} A)</td><td>${fmt(t.Ia, 0)} A</td></tr>
          <tr><td>Zs máxima (220 V / Ia, tabla 19.2.1)</td><td>${fmt(t.ZsMax, 2)} Ω</td></tr>
          <tr><td>Corriente de falla a 220 V (220 / Zs), la que compara la tabla</td><td>${fmt(220 / v.Zs, 0)} A</td></tr>
          <tr><td>Corriente proyectada Ipcc = 220 × 1,06 / Zs (RIC N°19, informativa)</td><td>${fmt((220 * 1.06) / v.Zs, 0)} A</td></tr></table>
          ${QH.qhTNaut({ Zs: v.Zs, curva: v.curva || 'C', In: v.In })}
          <p class="note">Mide Zs en la última toma de cada circuito (RIC N°19, procedimiento de impedancia de bucle). Si no cumple, revisa conexiones y sección del conductor de protección; el diferencial de 30 mA del circuito sigue siendo obligatorio (RIC N°10, 5.2 c).</p>
          ${nota}${DG.diagramaEsquemaTierra({ esquema: 'tns' })}${tabla}${ref('RIC N°19, 7.6.2, 7.6.6 y tabla 19.2.1. RIC N°05, 6.4 y 8.7.6. RIC N°10, 5.2 f.')}`;
      }
      if (!v.Ia) return null;
      const Ia = v.Ia / 1000;
      const doble = v.doble === 'si' && v.Ia <= 300;
      const r = C.verificarTNDif({ Zs: v.Zs, Ia, UL: Number(v.UL) || 50, doble, curva: v.curva || 'C', In: v.In });
      return `<div class="big">Zs ${fmt(v.Zs, 2)} Ω ${r.cumple == null ? '<span class="warn-s">falta el automático</span>' : ok(r.cumple)}</div>
        <table class="kv"><tr><td>Zs × IΔn con ${v.Ia} mA (RIC N°05, 8.7.6.2)</td><td>${fmt(r.Ut)} V, máx. ${fmt(v.UL)} V ${ok(r.cumpleUL)}</td></tr>
        <tr><td>Bucle máximo (RIC N°19, ${doble ? '7.6.6.4, doble protección diferencial' : `tabla 19.2.1${v.In ? `, ${v.curva || 'C'}${fmt(v.In)}` : ''}`})</td><td>${r.lim == null ? 'escribe el automático del circuito' : `${fmt(r.lim, 2)} Ω ${ok(r.cumpleBucle)}`}</td></tr>
        ${r.Ipcc ? `<tr><td>Corriente de falla fase–tierra Ipcc = 220 × 1,06 / Zs</td><td>${fmt(r.Ipcc, 0)} A</td></tr>` : ''}</table>
        ${QH.qhTNdif({ Zs: v.Zs, Ia, UL: Number(v.UL) || 50, lim: r.lim, tabla: r.tabla })}
        <p class="note">Con 30 mA la fórmula del RIC N°05 aceptaría más de 1.600 Ω, pero el RIC N°19 pide que el bucle cumpla la tabla 19.2.1 del automático. Si hay doble protección diferencial (la del circuito y la principal, de 300 mA o menos) se acepta hasta 80 Ω (7.6.6.4).</p>
        ${nota}
        ${DG.diagramaEsquemaTierra({ esquema: 'tns' })}
        ${tabla}${ref('RIC N°05, puntos 6.4, 6.7.1.2 y 8.7.6. RIC N°10, 5.2 f. RIC N°19, 7.6.2, 7.6.6, anexo 19.2 y tabla 19.2.1.')}`;
    },
  },
  {
    id: 'tierra', icon: '🌍', titulo: 'Puesta a tierra', sub: 'RIC N°06 · Wenner, electrodos',
    fields: [
      { id: 'modo', label: 'Calcular', type: 'seg', options: [['rho', 'Resistividad medida'], ['electrodo', 'Resistencia del electrodo']], def: 'rho' },
      { id: 'metodo', label: 'Método de medición', type: 'seg', options: [['wenner', 'Wenner'], ['schl', 'Schlumberger']], def: 'wenner', show: (v) => v.modo === 'rho' },
      { id: 'a', label: 'Separación a (m)', hint: 'Wenner: distancia entre electrodos. Schlumberger: entre electrodos de potencial.', show: (v) => v.modo === 'rho' },
      { id: 'n', label: 'Factor n (Schlumberger)', hint: 'Distancia electrodo de corriente a potencial = n · a.', show: (v) => v.modo === 'rho' && v.metodo === 'schl' },
      { id: 'R', label: 'Lectura del telurómetro R (Ω)', show: (v) => v.modo === 'rho' },
      { id: 'tipo', label: 'Tipo de electrodo', type: 'select', options: [['pica', 'Barra o pica vertical'], ['placa', 'Placa enterrada'], ['horizontal', 'Conductor horizontal enterrado']], def: 'pica', show: (v) => v.modo === 'electrodo' },
      { id: 'rho', label: 'Resistividad del terreno ρ (Ω·m)', type: 'combo', options: D.RESISTIVIDAD_MEDIA.map((x) => [String(x.rho), `${x.rho} · ${x.nombre}`]), show: (v) => v.modo === 'electrodo' },
      { id: 'L', label: 'Longitud L (m)', show: (v) => v.modo === 'electrodo' && v.tipo !== 'placa' },
      { id: 'P', label: 'Perímetro de la placa (m)', show: (v) => v.modo === 'electrodo' && v.tipo === 'placa' },
      { id: 'I0', label: 'Corriente de operación de la protección I0 (A), opcional', hint: 'Para verificar RTP = VS / I0. Con diferencial usa su sensibilidad.', show: (v) => v.modo === 'electrodo' },
      { id: 'VS', label: 'Tensión de seguridad VS', type: 'seg', options: [['50', '50 V (lugar seco)'], ['24', '24 V (lugar húmedo)']], def: '50', hint: 'RIC N°06, 7.3 y RIC N°05, 5.8.', show: (v) => v.modo === 'electrodo' && v.I0 > 0 },
    ],
    ejemplo: { modo: 'electrodo', tipo: 'pica', rho: '50', L: '1,5', I0: '0,3' },
    ejemploTxt: 'Barra Copperweld de 1,5 m en terreno cultivable, diferencial de 300 mA.',
    calc(v) {
      if (v.modo === 'rho') {
        const guia = guiaMedicion(v.metodo) + ref(NOTA_RIC_MEDICION);
        const rho = !v.a || !v.R ? null : v.metodo === 'wenner' ? C.resistividadWenner(v) : v.n ? C.resistividadSchlumberger(v) : null;
        if (rho == null) return `<p class="placeholder">Ingresa la separación y la lectura para calcular. Abajo tienes cómo hacer la medición.</p>${guia}`;
        const f = v.metodo === 'wenner' ? 'ρ = 2 · π · a · R' : 'ρ = π · n · (n + 1) · a · R';
        return `<div class="big">${fmt(rho, 1)} Ω·m</div><p class="formula">${f}</p>
          <p class="note">Esta es la resistividad aparente a una profundidad aproximada a la separación. Repite con varias separaciones (sondeo eléctrico vertical, anexo 6.6) y alas de hasta 100 m, e interprétalas en <a href="#/sev">Sondeo eléctrico vertical (SEV)</a>.</p>
          ${tablaSuelos()}${guia}`;
      }
      if (!v.rho || (v.tipo === 'placa' ? !v.P : !v.L)) return null;
      const R = C.resistenciaElectrodo(v);
      const f = { pica: 'R = ρ / L', placa: 'R = 0,8 · ρ / P', horizontal: 'R = 2 · ρ / L' }[v.tipo];
      const VS = Number(v.VS) || 50;
      const rtp = v.I0 ? C.resistenciaProteccionMax({ VS, I0: v.I0 }) : null;
      return `<div class="big">${fmt(R, 1)} Ω</div><p class="formula">${f}</p>
        <table class="kv"><tr><td>Tierra de servicio ≤ 20 Ω</td><td>${ok(R <= 20)}</td></tr>
        <tr><td>Tierra de servicio ≤ 80 Ω (casos del punto 6.2)</td><td>${ok(R <= 80)}</td></tr>
        ${rtp ? `<tr><td>Tierra de protección: RTP máx. = ${VS} V / I0 (7.3)</td><td>${fmt(rtp, 1)} Ω ${ok(R <= rtp)}</td></tr>` : ''}</table>
        ${rtp > 80 ? '<p class="note">En esquema TT, además, el bucle de falla completo debe ser inferior a 80 Ω y esta tierra es parte de él (RIC N°19, anexo 19.2).</p>' : ''}
        <p class="note">Es una estimación. El valor real se debe medir al poner en servicio (RIC N°06, 8.14 y 9.2).</p>
        ${QH.qhTierra({ tipo: v.tipo, rho: v.rho, R, L: v.L, P: v.P, criterios: [{ id: 'servicio', max: 20, cumple: R <= 20 }, ...(rtp ? [{ id: 'proteccion', max: rtp, cumple: R <= rtp, texto: 'RTP' }] : [])] })}
        ${ref('RIC N°06, tabla 6.4, puntos 6.1, 6.2 y 7.3.')}`;
    },
  },
  {
    id: 'motor', grupo: 'motores', icon: '⚙️', titulo: 'Motor: cable y protecciones', sub: 'RIC N°07 · In, conductor, guardamotor, contactor',
    fields: [
      sistemaTri,
      { id: 'unidad', label: 'Potencia en', type: 'seg', options: [['kW', 'kW'], ['HP', 'HP']], def: 'kW' },
      { id: 'Pot', label: 'Potencia del motor (en el eje)' },
      { id: 'V', label: 'Tensión (V)', def: '380' },
      { id: 'fp', label: 'Factor de potencia', def: '0,85' },
      { id: 'eta', label: 'Rendimiento (%)', def: '88' },
      { id: 'Iplaca', label: 'Corriente de placa (A), opcional', hint: 'Si la conoces, se usa en lugar de la calculada (RIC N°07, 5.3.1).' },
      { id: 'regimen', label: 'Régimen', type: 'select', options: [['permanente', 'Permanente'], ...opts(D.FACTORES_MOTOR)], def: 'permanente' },
      { id: 'periodo', label: 'Período de funcionamiento', type: 'select', options: D.PERIODOS_MOTOR.map((p, i) => [String(i), p]), def: '0', show: (v) => v.regimen !== 'permanente' },
      { id: 'fs', label: 'Factor de servicio ≥ 1,15', type: 'seg', options: [['si', 'Sí'], ['no', 'No']], def: 'si' },
      { id: 'partida', label: 'Tipo de partida', type: 'select', options: Object.entries(M.PARTIDAS).map(([k, p]) => [k, p.nombre]), def: 'directa', show: (v) => v.sistema === 'tri' },
      { id: 'kIa', label: 'Corriente de partida directa (veces In)', hint: 'En la placa aparece como Ia/In o IA/IN. Si no está, 6 a 8 es lo habitual.', def: '7' },
      { id: 'L', label: 'Largo del cable al motor (m), opcional', hint: 'Para elegir la sección por caída de tensión.' },
      { id: 'tipo', label: 'Tipo de cable', type: 'select', options: opts(D.TIPOS_CABLE), def: '90' },
      { id: 'metodo', label: 'Método de instalación', type: 'select', options: (v) => Object.keys(D.AMPACIDAD[v.tipo || 90]).map((k) => [k, D.METODOS[k]]), def: 'B1' },
      { id: 'temp', label: 'Temperatura ambiente (°C)', def: '30' },
    ],
    ejemplo: { sistema: 'tri', unidad: 'HP', Pot: '10', V: '380', fp: '0,85', eta: '88', regimen: 'permanente', fs: 'si', partida: 'directa', kIa: '7', L: '40', tipo: '90', metodo: 'B1', temp: '30' },
    ejemploTxt: 'Bomba de 10 HP trifásica a 380 V, partida directa, a 40 m del tablero.',
    calc(v) {
      if ((!v.Pot && !v.Iplaca) || !v.V) return null;
      const PkW = v.Pot ? (v.unidad === 'HP' ? v.Pot * 0.746 : v.Pot) : null;
      const In = v.Iplaca || C.corrienteMotor({ PkW, V: v.V, fp: v.fp || 0.85, eta: (v.eta || 100) / 100, sistema: v.sistema });
      const c = C.conductorMotor({ In, regimen: v.regimen, periodo: Number(v.periodo || 0) });
      const s = C.protectorSobrecarga({ In, fs115: v.fs === 'si' });
      const hp = PkW ? PkW / 0.746 : null;
      const yd = v.sistema === 'tri' && v.partida === 'yd';
      const kIa = v.kIa || 7;
      const Ia = In * kIa;
      // Elementos del partidor: en estrella-triángulo el térmico y los contactores llevan In/√3
      const et = yd ? M.elementosEstrellaTriangulo({ In }) : null;
      const Iterm = yd ? et.termico : In;
      const rango = M.rangoTermico(Iterm);
      const k1 = M.contactorAC3(yd ? et.linea : In);
      const k3 = yd ? M.contactorAC3(et.estrella) : null;
      // Automático dedicado (5.4.11): sobre la corriente del conductor y que no opere en la partida (5.6.2.1)
      const Iref = c.Idis ?? In * 1.25;
      const Iaut = D.PROTECCIONES.find((x) => x >= Iref - 1e-9) ?? null;
      const IaPartida = yd ? Ia / 3 : Ia;
      const curva = Iaut && IaPartida * 1.2 < 10 * Iaut ? 'D' : 'D o K, revisar';
      // Sección del cable
      const tipo = Number(v.tipo || 90);
      const Icond = c.Idis ?? In * 1.25;
      const p = { sistema: v.sistema, I: Icond, V: v.V, L: v.L, fp: v.fp || 0.85, pctMax: 3, tipo, metodo: v.metodo, temp: v.temp ?? 30, nConductores: v.sistema === 'tri' ? 3 : 2, rho: C.RHO_CAIDA_CU, X: C.X_CAIDA, uso: hp != null && hp > 3 ? 'motor3hp' : 'circuito' };
      let cable = '';
      if (v.L) {
        const r = C.dimensionarConductor({ ...p, I: Icond });
        const caidaIn = r.S ? C.caidaTension({ ...p, I: In, S: r.S }) : null;
        const caidaIa = r.S ? C.caidaTension({ ...p, I: IaPartida, S: r.S, fp: 0.35 }) : null;
        cable = r.S ? `<tr><td>Sección del cable (corriente y caída ≤ 3 %)</td><td>${secLabel(r.S)}</td></tr>
          <tr><td>Caída a plena carga con esa sección</td><td>${fmt(caidaIn.pct)} %</td></tr>
          <tr><td>Caída del cable en la partida (aprox.)</td><td>${fmt(caidaIa.pct, 1)} % ${caidaIa.pct > 10 ? '<span class="warn-s">alta</span>' : ''}</td></tr>` : '<tr><td>Sección del cable</td><td>Sobre la mayor de la tabla</td></tr>';
      } else {
        const r = C.seccionPorCorriente(p);
        const Smin = hp != null && hp > 3 ? 2.5 : 1.5;
        const S = r ? Math.max(r.S, Smin) : null;
        cable = `<tr><td>Sección por corriente</td><td>${S ? secLabel(S) : 'Sobre la mayor de la tabla'}</td></tr>`;
      }
      return `<div class="big">In = ${fmt(In)} A</div>
        <table class="kv"><tr><td>Corriente para el conductor</td><td>${c.Idis == null ? 'Factor no definido' : `${fmt(c.Idis)} A (× ${fmt(c.factor)})`}</td></tr>
        ${cable}
        ${hp != null && hp > 3 ? '<tr><td>Sección mínima (> 3 HP)</td><td>2,5 mm²</td></tr>' : ''}
        <tr><td>Corriente de partida ${yd ? 'en estrella' : 'directa'}</td><td>${fmt(IaPartida, 0)} A</td></tr></table>
        <h4>Protecciones y partidor</h4>
        <table class="kv">
        <tr><td>Relé térmico o guardamotor: ajuste</td><td>${fmt(Iterm)} A${yd ? ' (In/√3)' : ''}</td></tr>
        <tr><td>Ajuste máximo permitido</td><td>${fmt(Iterm * s.factor)} A (× ${fmt(s.factor)})</td></tr>
        <tr><td>Rango del térmico o guardamotor</td><td>${rango ? `${fmt(rango[0])} a ${fmt(rango[1])} A` : 'Fuera de los rangos comunes'}</td></tr>
        ${yd ? `<tr><td>Contactor de línea y de triángulo (AC-3)</td><td>${k1 ? `${k1} A` : '–'} c/u (${fmt(et.linea)} A)</td></tr>
          <tr><td>Contactor de estrella (AC-3)</td><td>${k3 ? `${k3} A` : '–'} (${fmt(et.estrella)} A)</td></tr>` : `<tr><td>Contactor (categoría AC-3)</td><td>${k1 ? `${k1} A o más` : 'Sobre 630 A'}</td></tr>`}
        <tr><td>Automático dedicado</td><td>${Iaut ? `${Iaut} A curva ${curva}` : 'Sobre 250 A: interruptor en caja moldeada'}</td></tr>
        <tr><td>Diferencial</td><td>Obligatorio (5.6.2.9)</td></tr>
        ${v.sistema === 'tri' ? `<tr><td>Protección de asimetría (falta de fase)</td><td>${hp != null && hp >= 5 ? 'Obligatoria (≥ 5 HP)' : 'Si el motor es crítico'}</td></tr>` : ''}
        ${In >= 3 ? '<tr><td>Termomagnético y guardamotor</td><td>Dedicados al motor (5.4.11)</td></tr>' : ''}</table>
        ${v.L ? '<p class="note">Caída en la partida estimada con cos φ 0,35 y reactancia de 0,08 Ω/km, sin contar la red. Si pasa del 10 %, el motor puede no partir o se apagan otros equipos: sube la sección o usa partida a tensión reducida.</p>' : ''}
        <p class="note">El térmico se ajusta a la corriente de placa (o a la medida si el motor trabaja con menos carga) y nunca sobre el máximo. El contactor se elige por su corriente AC-3 a la tensión de trabajo, no por la corriente térmica (AC-1). Comprueba que la curva del automático no opere durante la partida (5.6.2.2).</p>
        ${yd ? '<p class="note">En estrella-triángulo el térmico va después del contactor de línea, en los conductores que alimentan el triángulo, por eso se ajusta a In/√3 (RIC N°07, 5.6.1.3).</p>' : ''}
        ${v.sistema === 'tri' && PkW && PkW > 3 && v.partida === 'directa' ? '<p class="warn-s">Sobre 3 kW, la distribuidora fija la potencia máxima con partida directa desde un empalme en baja tensión (5.6.3.2). Consulta antes de instalarlo así.</p>' : ''}
        ${ref('RIC N°07, puntos 5.4.11, 5.5.1 a 5.5.3, tabla 7.1, 5.6.1.2, 5.6.1.3, 5.6.2.1, 5.6.2.8, 5.6.2.9 y 5.6.3.2. RIC N°04, tablas 4.4 y 4.7.')}`;
    },
  },
  {
    id: 'motor-eficiencia', grupo: 'motores', icon: '🌿', titulo: 'Eficiencia y clase IE', sub: 'Pérdidas, costo y medición en terreno',
    fields: [
      { id: 'modo', label: 'Calcular', type: 'seg', options: [['placa', 'Con datos de placa'], ['terreno', 'Medir en terreno']], def: 'placa' },
      { id: 'unidad', label: 'Potencia en', type: 'seg', options: [['kW', 'kW'], ['HP', 'HP']], def: 'kW' },
      { id: 'Pot', label: 'Potencia nominal (en el eje)' },
      { id: 'polos', label: 'Polos', type: 'select', options: [['2', '2 polos (~3.000 rpm)'], ['4', '4 polos (~1.500 rpm)'], ['6', '6 polos (~1.000 rpm)']], def: '4' },
      { id: 'eta', label: 'Rendimiento de placa (%)', hint: 'En la placa aparece como η, Eff. o rendimiento, a veces con la clase IE.', show: (v) => v.modo === 'placa' },
      { id: 'carga', label: 'Carga habitual (%)', hint: '100 si trabaja a plena carga.', def: '100', show: (v) => v.modo === 'placa' },
      { id: 'sistema', label: 'Sistema', type: 'seg', options: [['mono', 'Monofásico'], ['tri', 'Trifásico']], def: 'tri', show: (v) => v.modo === 'terreno' },
      { id: 'Vm', label: 'Tensión medida (V)', def: '380', show: (v) => v.modo === 'terreno' },
      { id: 'Im', label: 'Corriente medida (A)', hint: 'Promedio de las tres fases.', show: (v) => v.modo === 'terreno' },
      { id: 'fpm', label: 'Factor de potencia medido', hint: 'Del analizador o pinza vatimétrica. Si mides los kW directo, ponlos abajo.', show: (v) => v.modo === 'terreno' },
      { id: 'Pm', label: 'Potencia medida (kW), opcional', show: (v) => v.modo === 'terreno' },
      { id: 'nPlaca', label: 'Velocidad de placa (rpm)', show: (v) => v.modo === 'terreno' },
      { id: 'nMedida', label: 'Velocidad medida (rpm)', hint: 'Con tacómetro en el eje.', show: (v) => v.modo === 'terreno' },
      { id: 'horas', label: 'Horas de uso al año', hint: '8 h × 5 días × 52 semanas ≈ 2.080 h. Un turno continuo ≈ 8.760 h.', def: '4000' },
      { id: 'precio', label: 'Precio de la energía ($/kWh)', def: '180' },
    ],
    ejemplo: { modo: 'placa', unidad: 'kW', Pot: '15', polos: '4', eta: '89,5', carga: '80', horas: '4000', precio: '180' },
    ejemploTxt: 'Motor antiguo de 15 kW, 4 polos, 89,5 % de rendimiento, trabajando al 80 % de carga.',
    calc(v) {
      if (!v.Pot) return null;
      const PkW = v.unidad === 'HP' ? v.Pot * 0.746 : v.Pot;
      const polos = Number(v.polos || 4);
      const nombreIE = (k) => (k ? `IE${k}` : 'bajo IE1');
      const mins = M.minimosIE({ PkW, polos });
      const tablaIE = mins ? `<h4>Rendimiento mínimo por clase (${fmt(PkW, 2)} kW, ${polos} polos)</h4>
        <table class="kv">${mins.map((x, k) => `<tr><td>IE${k + 1}${['', ' estándar', ' alto', ' premium', ' super premium'][k + 1]}</td><td>${fmt(x, 1)} %</td></tr>`).join('')}</table>` : '<p class="note">La tabla IE cubre de 0,75 a 1.000 kW.</p>';
      if (v.modo === 'terreno') {
        if ((!v.Pm && (!v.Vm || !v.Im || !v.fpm)) || !v.nPlaca || !v.nMedida) return null;
        const r = M.eficienciaTerreno({ sistema: v.sistema, V: v.Vm, I: v.Im, fp: v.fpm, Pin: v.Pm, PkW, polos, nPlaca: v.nPlaca, nMedida: v.nMedida });
        if (r.carga == null) return '<p class="warn">La velocidad de placa debe ser menor que la sincrónica. Revisa los polos.</p>';
        const k = r.eta != null ? M.claseIE({ PkW, polos, eta: r.eta }) : null;
        const costo = r.PinkW * (v.horas || 0) * (v.precio || 0);
        return `<div class="big">η ≈ ${fmt(r.eta, 1)} %</div>
          <table class="kv"><tr><td>Potencia absorbida</td><td>${fmt(r.PinkW, 2)} kW</td></tr>
          <tr><td>Velocidad sincrónica</td><td>${fmt(r.ns, 0)} rpm</td></tr>
          <tr><td>Carga estimada</td><td>${fmt(r.carga * 100, 0)} %</td></tr>
          <tr><td>Potencia en el eje</td><td>${fmt(r.Peje, 2)} kW</td></tr>
          <tr><td>Pérdidas</td><td>${fmt(r.perd, 2)} kW</td></tr>
          ${k ? `<tr><td>Equivale a</td><td>${nombreIE(k.clase)}</td></tr>` : ''}
          ${costo ? `<tr><td>Costo de energía al año</td><td>$ ${fmt(costo, 0)}</td></tr>` : ''}</table>
          <p class="formula">Carga = (ns − n medida) / (ns − n placa) · η = P eje / P absorbida</p>
          ${r.carga < 0.5 ? '<p class="warn-s">Trabaja bajo el 50 % de carga: está sobredimensionado. Su rendimiento y factor de potencia bajan. Si se cambia, conviene uno más chico.</p>' : ''}
          ${r.carga > 1.05 ? '<p class="warn-s">Trabaja sobre su potencia nominal. Revisa la corriente de cada fase, la tensión y la temperatura.</p>' : ''}
          ${r.eta != null && (r.eta > 99 || r.eta < 40) ? '<p class="warn">El resultado no es razonable. Revisa las velocidades (mide con el motor caliente y estable) y la potencia absorbida.</p>' : ''}
          <p class="note">El método del deslizamiento es aproximado (± 5 a 10 %): la velocidad de placa tiene tolerancia y cambia con la tensión. Para más precisión usa un analizador de redes.</p>
          ${tablaIE}${ref('Clases IE según IEC 60034-30-1 (50 Hz). Valores referenciales: la clase oficial es la que declara el fabricante.')}`;
      }
      if (!v.eta) return tablaIE;
      const carga = (v.carga ?? 100) / 100;
      const k = M.claseIE({ PkW, polos, eta: v.eta });
      const r = M.perdidasMotor({ PkW, eta: v.eta, carga, horas: v.horas || 0, precio: v.precio || 0 });
      const ahorros = mins ? [3, 4].filter((c) => mins[c - 1] > v.eta).map((c) => ({ c, ...M.ahorroCambio({ PkW, etaActual: v.eta, etaNuevo: mins[c - 1], carga, horas: v.horas || 0, precio: v.precio || 0 }) })) : [];
      return `<div class="big">${k ? nombreIE(k.clase) : '–'} · ${fmt(v.eta, 1)} %</div>
        <table class="kv"><tr><td>Potencia en el eje</td><td>${fmt(r.Peje, 2)} kW</td></tr>
        <tr><td>Potencia absorbida</td><td>${fmt(r.Pin, 2)} kW</td></tr>
        <tr><td>Pérdidas (calor)</td><td>${fmt(r.perd, 2)} kW</td></tr>
        ${v.horas ? `<tr><td>Energía al año</td><td>${fmt(r.kWhAno, 0)} kWh</td></tr>` : ''}
        ${r.costoAno ? `<tr><td>Costo de energía al año</td><td>$ ${fmt(r.costoAno, 0)}</td></tr><tr><td>De eso, se pierde en calor</td><td>$ ${fmt(r.costoPerd, 0)}</td></tr>` : ''}</table>
        <p class="formula">P absorbida = P eje / η · Pérdidas = P absorbida − P eje</p>
        ${ahorros.length && v.horas && v.precio ? `<h4>Si se cambia por uno más eficiente</h4><table class="kv">${ahorros.map((a) => `<tr><td>A IE${a.c} (${fmt(mins[a.c - 1], 1)} %)</td><td>${fmt(a.kWhAno, 0)} kWh/año · $ ${fmt(a.ahorroAno, 0)}/año</td></tr>`).join('')}</table>
          <p class="note">Divide el precio del motor nuevo por el ahorro al año para saber en cuántos años se paga.</p>` : ''}
        ${carga < 0.5 ? '<p class="warn-s">Bajo el 50 % de carga el rendimiento y el factor de potencia bajan: el motor está sobredimensionado.</p>' : ''}
        <p class="note">El rendimiento de placa es a plena carga. Entre el 75 y el 100 % de carga casi no cambia. Rebobinar un motor suele bajar su rendimiento entre 0,5 y 2 puntos.</p>
        ${tablaIE}${ref('Clases IE según IEC 60034-30-1 (50 Hz). Valores referenciales: la clase oficial es la que declara el fabricante.')}`;
    },
  },
  {
    id: 'motor-velocidad', grupo: 'motores', icon: '🔄', titulo: 'Velocidad, deslizamiento y torque', sub: 'rpm, polos, N·m y variador',
    fields: [
      { id: 'f', label: 'Frecuencia (Hz)', def: '50', hint: 'Red chilena: 50 Hz. Con variador, la frecuencia de salida.' },
      { id: 'n', label: 'Velocidad de placa o medida (rpm)' },
      { id: 'polos', label: 'Polos', type: 'select', options: [['auto', 'Según la velocidad'], ['2', '2'], ['4', '4'], ['6', '6'], ['8', '8']], def: 'auto' },
      { id: 'unidad', label: 'Potencia en', type: 'seg', options: [['kW', 'kW'], ['HP', 'HP']], def: 'kW' },
      { id: 'Pot', label: 'Potencia (en el eje), opcional', hint: 'Para calcular el torque.' },
    ],
    ejemplo: { f: '50', n: '1460', polos: 'auto', unidad: 'kW', Pot: '7,5' }, ejemploTxt: 'Motor de 7,5 kW con 1.460 rpm en la placa.',
    calc(v) {
      if (!v.n || !v.f) return null;
      const polos = v.polos === 'auto' ? M.polosDesdeVelocidad({ n: v.n, f: v.f }) : Number(v.polos);
      if (!polos) return '<p class="warn">No encontré polos para esa velocidad. Elige los polos a mano.</p>';
      const PkW = v.Pot ? (v.unidad === 'HP' ? v.Pot * 0.746 : v.Pot) : null;
      const r = M.velocidadTorque({ f: v.f, polos, n: v.n, PkW });
      const s = r.s * 100;
      return `<div class="big">s = ${fmt(s, 2)} %</div>
        <table class="kv"><tr><td>Polos</td><td>${polos} (${polos / 2} pares)</td></tr>
        <tr><td>Velocidad sincrónica</td><td>${fmt(r.ns, 0)} rpm</td></tr>
        <tr><td>Deslizamiento</td><td>${fmt(r.ns - v.n, 0)} rpm</td></tr>
        ${r.T != null ? `<tr><td>Torque nominal</td><td>${fmt(r.T, 1)} N·m (${fmt(r.Tkgm, 1)} kgf·m)</td></tr>
          <tr><td>Torque de partida en estrella-triángulo</td><td>≈ 1/3 del de partida directa</td></tr>` : ''}</table>
        <p class="formula">ns = 120 · f / p · s = (ns − n) / ns${r.T != null ? ' · T = 9.550 · P(kW) / n' : ''}</p>
        ${s < 0 ? '<p class="warn">La velocidad es mayor que la sincrónica: funciona como generador o los polos no corresponden.</p>' : s > 8 ? '<p class="warn-s">Deslizamiento alto: motor sobrecargado, tensión baja o barras del rotor dañadas (en motores chicos de hasta 1 kW es normal llegar a 6 u 8 %).</p>' : ''}
        <h4>Velocidad con variador de frecuencia</h4>
        <table class="grid"><tr><th>Hz</th><th>rpm aprox.</th></tr>${[25, 30, 40, 50, 60].map((hz) => `<tr><td>${hz}</td><td>${fmt((120 * hz) / polos * (1 - r.s), 0)}</td></tr>`).join('')}</table>
        <p class="note">Bajo unos 25 Hz el ventilador propio del motor enfría menos: con torque constante por mucho rato puede necesitar ventilación forzada. Sobre 50 Hz el torque disponible baja.</p>`;
    },
  },
  {
    id: 'motor-partida', grupo: 'motores', icon: '🚦', titulo: 'Tipo de partida', sub: 'Directa, estrella-triángulo, suave, variador',
    fields: [
      { id: 'In', label: 'Corriente nominal del motor (A)' },
      { id: 'kIa', label: 'Corriente de partida directa (veces In)', hint: 'Ia/In de la placa. Si no está, usa 7.', def: '7' },
      { id: 'lim', label: 'Límite del partidor suave (veces In)', def: '3,5' },
      { id: 'V', label: 'Tensión de la red (V)', def: '380' },
    ],
    ejemplo: { In: '28,5', kIa: '7,2', lim: '3,5', V: '380' }, ejemploTxt: 'Motor de 15 kW a 380 V con 28,5 A de placa e Ia/In = 7,2.',
    calc(v) {
      if (!v.In) return null;
      const r = M.partidaMotor({ In: v.In, kIa: v.kIa || 7, limiteSuave: v.lim || 3.5 });
      const et = M.elementosEstrellaTriangulo({ In: v.In });
      return `<div class="big">Directa: ${fmt(r.Idir, 0)} A</div>
        <table class="grid"><tr><th>Partida</th><th>Corriente</th><th>Torque</th></tr>
        ${r.filas.map((f) => `<tr><td><b>${f.nombre}</b><small class="min">${f.nota}</small></td><td>${fmt(f.Ia, 0)} A<br><small>${fmt(f.Ia / v.In, 1)} × In</small></td><td>${f.id === 'vdf' ? '≥ 100 %' : `${fmt(f.T * 100, 0)} %`}</td></tr>`).join('')}</table>
        <p class="note">Torque como porcentaje del torque de partida directa.</p>
        <h4>Estrella-triángulo: elementos</h4>
        <table class="kv"><tr><td>Contactor de línea (KM1)</td><td>${fmt(et.linea)} A → ${M.contactorAC3(et.linea)} A AC-3</td></tr>
        <tr><td>Contactor de triángulo (KM2)</td><td>${fmt(et.triangulo)} A → ${M.contactorAC3(et.triangulo)} A AC-3</td></tr>
        <tr><td>Contactor de estrella (KM3)</td><td>${fmt(et.estrella)} A → ${M.contactorAC3(et.estrella)} A AC-3</td></tr>
        <tr><td>Relé térmico (en el triángulo)</td><td>${fmt(et.termico)} A</td></tr>
        <tr><td>Placa del motor en red de ${fmt(v.V || 380, 0)} V</td><td>${fmt(v.V || 380, 0)}/${fmt(Math.round(((v.V || 380) * Math.sqrt(3)) / 10) * 10, 0)} V (Δ/Y)</td></tr></table>
        <p class="note">El tiempo en estrella se ajusta hasta que el motor llega a cerca del 80 a 90 % de su velocidad (normalmente 5 a 10 s). KM2 y KM3 nunca deben cerrarse a la vez: llevan enclavamiento eléctrico y, si se puede, mecánico.</p>
        ${ref('RIC N°07, 5.6.3.1 (tipos de partida), 5.6.3.2 (la distribuidora fija la potencia máxima con partida directa, no menos de 3 kW), 5.6.3.5 (el partidor debe poder abrir la corriente de rotor trabado) y 5.6.1.3 (térmico en el triángulo).')}`;
    },
  },
  {
    id: 'motor-fp', grupo: 'motores', icon: '🔋', titulo: 'Condensador para el motor', sub: 'Corregir cos φ · RIC N°07 cap. 6',
    fields: [
      sistemaTri,
      { id: 'unidad', label: 'Potencia en', type: 'seg', options: [['kW', 'kW'], ['HP', 'HP']], def: 'kW' },
      { id: 'Pot', label: 'Potencia del motor (en el eje)' },
      { id: 'eta', label: 'Rendimiento (%)', def: '90' },
      { id: 'fp1', label: 'Factor de potencia actual', hint: 'De la placa o medido.', def: '0,82' },
      { id: 'fp2', label: 'Factor de potencia deseado', def: '0,95' },
      { id: 'V', label: 'Tensión (V)', def: '380' },
      { id: 'I0', label: 'Corriente en vacío (A), opcional', hint: 'Medida con el motor girando desacoplado. Limita el condensador para que el motor no se autoexcite al desconectarlo.' },
    ],
    ejemplo: { sistema: 'tri', unidad: 'kW', Pot: '22', eta: '92', fp1: '0,83', fp2: '0,95', V: '380', I0: '14' },
    ejemploTxt: 'Compresor de 22 kW a 380 V con cos φ 0,83 y 14 A en vacío.',
    calc(v) {
      if (!v.Pot || !v.fp1 || !v.fp2 || !v.V) return null;
      if (v.fp1 >= v.fp2) return '<p class="note">El factor de potencia actual ya es igual o mayor al deseado: no hace falta condensador.</p>';
      const PkW = v.unidad === 'HP' ? v.Pot * 0.746 : v.Pot;
      const r = M.condensadorMotor({ sistema: v.sistema, PkW, eta: v.eta || 100, fp1: v.fp1, fp2: v.fp2, V: v.V, I0: v.I0 });
      const limitado = r.Qmax != null && r.Qc > r.Qmax;
      return `<div class="big">${fmt(r.Quso, 2)} kVAr</div>
        <table class="kv"><tr><td>Calculado para cos φ ${fmt(v.fp2)}</td><td>${fmt(r.Qc, 2)} kVAr</td></tr>
        ${r.Qmax != null ? `<tr><td>Máximo sin autoexcitación (0,9 · Q vacío)</td><td>${fmt(r.Qmax, 2)} kVAr</td></tr>` : ''}
        <tr><td>Factor de potencia final</td><td>${fmt(r.fpFinal, 3)}</td></tr>
        <tr><td>Corriente de línea antes → después</td><td>${fmt(r.Iantes, 1)} → ${fmt(r.Idespues, 1)} A</td></tr>
        <tr><td>Corriente del condensador</td><td>${fmt(r.Ic, 1)} A</td></tr>
        <tr><td>Conductor del condensador (≥ 135 %)</td><td>${fmt(r.IcCond, 1)} A</td></tr>
        ${v.sistema === 'tri' ? `<tr><td>Capacidad por fase en triángulo</td><td>${fmt(r.Cdelta, 1)} µF</td></tr><tr><td>Capacidad por fase en estrella</td><td>${fmt(r.Cestrella, 1)} µF</td></tr>` : `<tr><td>Capacidad</td><td>${fmt(r.Cestrella, 1)} µF</td></tr>`}</table>
        <p class="formula">Qc = P · (tan φ1 − tan φ2), con P = P eje / η</p>
        ${limitado ? '<p class="warn-s">Se limitó al máximo para que el motor no se autoexcite. Si necesitas más, compensa en el tablero general con un banco automático.</p>' : ''}
        ${r.Qmax == null ? '<p class="note">Sin la corriente en vacío no se puede revisar la autoexcitación. Como regla, no pases del 90 % de la reactiva en vacío (aprox. 25 a 35 % de la potencia del motor en kW).</p>' : ''}
        <ul><li>Si el condensador se conecta después del relé térmico, la corriente por el térmico baja: ajústalo a la corriente nueva (${fmt(r.Idespues, 1)} A).</li>
        <li>No conectes condensadores en la salida de un variador ni en motores con partida estrella-triángulo sin un contactor propio.</li>
        <li>El conductor del condensador no puede ser menor que 1/3 de la capacidad del conductor del motor (6.2.4).</li>
        <li>Debe descargarse a 75 V o menos en 3 minutos (6.2.2) y su carcasa metálica va a tierra (6.1.3).</li>
        <li>Se conecta a través de resistencias de inserción (6.1.4). Criterio: las trae incorporadas un contactor para condensadores (AC-6b).</li></ul>
        ${ref('RIC N°07, puntos 6.1.3, 6.1.4, 6.2.2, 6.2.4, 6.2.5 y 6.2.6.')}`;
    },
  },
  {
    id: 'motor-desbalance', grupo: 'motores', icon: '⚖️', titulo: 'Desbalance de tensión y corriente', sub: 'NEMA MG 1 · asimetría RIC N°07',
    fields: [
      { id: 'V1', label: 'Tensión L1-L2 (V)' }, { id: 'V2', label: 'Tensión L2-L3 (V)' }, { id: 'V3', label: 'Tensión L3-L1 (V)' },
      { id: 'I1', label: 'Corriente L1 (A), opcional' }, { id: 'I2', label: 'Corriente L2 (A), opcional' }, { id: 'I3', label: 'Corriente L3 (A), opcional' },
      { id: 'In', label: 'Corriente de placa (A), opcional' },
    ],
    ejemplo: { V1: '382', V2: '374', V3: '389', I1: '27,2', I2: '29,8', I3: '25,9', In: '28,5' }, ejemploTxt: 'Motor de 15 kW medido con multímetro y pinza.',
    calc(v) {
      const dv = M.desbalance([v.V1, v.V2, v.V3]);
      const di = M.desbalance([v.I1, v.I2, v.I3]);
      if (!dv && !di) return null;
      const f = dv ? M.derrateoDesbalance(dv.pct) : null;
      const Imax = di ? Math.max(v.I1, v.I2, v.I3) : null;
      return `${dv ? `<div class="big">Tensión: ${fmt(dv.pct, 2)} % ${ok(dv.pct <= 1, 'Bien', dv.pct <= 2 ? 'Revisar' : 'Alto')}</div>` : ''}
        <table class="kv">${dv ? `<tr><td>Promedio de tensión</td><td>${fmt(dv.prom, 1)} V</td></tr>
        <tr><td>Desviación máxima</td><td>${fmt(dv.dev, 1)} V</td></tr>
        <tr><td>Potencia que puede entregar el motor</td><td>${f == null ? 'No operar (> 5 %)' : `${fmt(f * 100, 0)} %`}</td></tr>
        <tr><td>Aumento de temperatura aprox.</td><td>${fmt(2 * dv.pct ** 2, 0)} %</td></tr>` : ''}
        ${di ? `<tr><td>Desbalance de corriente</td><td>${fmt(di.pct, 1)} % ${ok(di.pct <= 10, 'Bien', 'Alto')}</td></tr><tr><td>Corriente promedio</td><td>${fmt(di.prom, 1)} A</td></tr>` : ''}
        ${di && v.In ? `<tr><td>Fase más cargada vs placa</td><td>${fmt(Imax, 1)} A ${ok(Imax <= v.In * 1.0001, 'Bien', 'Sobre In')}</td></tr>` : ''}</table>
        <p class="formula">% desbalance = desviación máxima respecto al promedio / promedio × 100</p>
        <ul><li>Tensión: hasta 1 % es normal. Sobre 1 % hay que reducir la carga del motor según el factor de arriba y sobre 5 % no se debe operar.</li>
        <li>Un 1 % de desbalance de tensión produce entre 6 y 10 % de desbalance de corriente.</li>
        <li>Si la corriente alta sigue a la misma línea al rotar las conexiones del motor (L1→L2→L3), el problema viene de la red; si sigue al mismo borne, es el motor.</li>
        <li>Revisa reaprietes, contactos del contactor picados, fusibles y cargas monofásicas mal repartidas.</li></ul>
        ${ref('RIC N°07, 5.6.2.8: protección de asimetría obligatoria en motores de 5 HP o más y en motores trifásicos críticos. Factor de reducción según NEMA MG 1.')}`;
    },
  },
  {
    id: 'motor-megger', grupo: 'motores', icon: '🧪', titulo: 'Aislamiento del motor', sub: 'Megger, índice de polarización, bobinas',
    fields: [
      { id: 'Vn', label: 'Tensión nominal del motor (V)', def: '380' },
      { id: 'T', label: 'Temperatura del bobinado (°C)', def: '20', hint: 'Si el motor estuvo detenido, la del ambiente.' },
      { id: 'R30', label: 'Lectura a 30 segundos (MΩ), opcional' },
      { id: 'R1', label: 'Lectura a 1 minuto (MΩ)' },
      { id: 'R10', label: 'Lectura a 10 minutos (MΩ), opcional' },
      { id: 'Ru', label: 'Resistencia de bobina U1-U2 (Ω), opcional', hint: 'Con micro-ohmímetro o multímetro en escala baja. Entre fases si no tienes las 6 puntas.' },
      { id: 'Rv', label: 'Resistencia de bobina V1-V2 (Ω), opcional' },
      { id: 'Rw', label: 'Resistencia de bobina W1-W2 (Ω), opcional' },
    ],
    ejemplo: { Vn: '380', T: '25', R30: '420', R1: '600', R10: '1650', Ru: '1,82', Rv: '1,84', Rw: '1,81' }, ejemploTxt: 'Motor de 380 V medido a 25 °C con megóhmetro de 500 V.',
    calc(v) {
      const db = M.desbalance([v.Ru, v.Rv, v.Rw]);
      if (v.R1 == null && !db) return `<p class="placeholder">Ingresa las lecturas para ver el resultado.</p><p>Tensión de ensayo recomendada: <b>${M.tensionEnsayoMotor(v.Vn || 380)}</b></p>`;
      const r = M.evaluarAislamientoMotor({ Vn: v.Vn || 380, R1: v.R1, R30: v.R30, R10: v.R10, T: v.T ?? 40 });
      return `${r.R40 != null ? `<div class="big">${fmt(r.R40, 1)} MΩ a 40 °C ${ok(r.cumple, 'Cumple', 'Bajo')}</div>` : ''}
        <table class="kv"><tr><td>Tensión de ensayo</td><td>${r.ensayo}</td></tr>
        ${r.R40 != null ? `<tr><td>Mínimo recomendado a 40 °C</td><td>${fmt(r.minimo)} MΩ</td></tr>` : ''}
        ${r.DAR != null ? `<tr><td>Índice de absorción DAR (1 min / 30 s)</td><td>${fmt(r.DAR, 2)} · ${r.nivelDAR}</td></tr>` : ''}
        ${r.IP != null ? `<tr><td>Índice de polarización IP (10 min / 1 min)</td><td>${fmt(r.IP, 2)} · ${r.nivelIP} ${ok(r.IP >= 2, 'OK', 'Bajo')}</td></tr>` : ''}
        ${db ? `<tr><td>Desbalance de resistencia de bobinas</td><td>${fmt(db.pct, 1)} % ${ok(db.pct <= 2, 'Bien', db.pct <= 5 ? 'Revisar' : 'Falla')}</td></tr>` : ''}</table>
        <p class="formula">R40 = R · 0,5^((40 − T) / 10) · IP = R10min / R1min</p>
        ${(v.Vn || 380) >= 1000 && r.R40 != null ? `<p class="note">Los 100 MΩ son para bobinas preformadas fabricadas desde 1970 aproximadamente. En un motor más antiguo, IEEE 43 recomienda kV + 1 = ${fmt((v.Vn || 380) / 1000 + 1, 1)} MΩ.</p>` : ''}
        ${r.ipNoAplica ? '<p class="note">Sobre 5.000 MΩ el IP puede no ser representativo: basta con el valor de 1 minuto.</p>' : ''}
        ${r.cumple === false ? '<p class="warn">Aislamiento bajo: no energices. Seca el motor (horno, resistencia calefactora o baja tensión) y vuelve a medir. Si no sube, va a rebobinado.</p>' : ''}
        <ul><li>IP menor a 2 o DAR menor a 1,25 indica humedad, suciedad o aislamiento envejecido.</li>
        <li>Desbalance de bobinas sobre 2 % indica espiras en corto, conexión floja o bobina cortada (sobre 5 % es falla).</li>
        <li>Desconecta el motor del variador, partidor suave y condensadores antes de medir. Mide cada fase contra carcasa y entre fases si tiene las 6 puntas.</li>
        <li>Al terminar, descarga el bobinado a tierra al menos 4 veces el tiempo que duró la prueba.</li>
        <li>Anota temperatura y lecturas en la ficha: lo que más sirve es comparar con las mediciones anteriores del mismo motor.</li></ul>
        ${ref('Criterios de IEEE 43-2013 (aislamiento de máquinas rotatorias); el RIC no fija un mínimo para el bobinado. Para circuitos de la instalación usa la calculadora de resistencia de aislamiento (RIC N°19, tabla 19.1).')}`;
    },
  },
  {
    id: 'motor-mono', grupo: 'motores', icon: '🌀', titulo: 'Motor monofásico: condensador', sub: 'Probar µF de partida y marcha',
    fields: [
      { id: 'tipoC', label: 'Condensador', type: 'seg', options: [['marcha', 'De marcha (permanente)'], ['partida', 'De partida']], def: 'marcha' },
      { id: 'Cn', label: 'Capacidad de la etiqueta (µF)', hint: 'Si dice un rango, por ejemplo 108-130 µF, pon el valor del medio.' },
      { id: 'modo', label: 'Medir con', type: 'seg', options: [['capacimetro', 'Capacímetro'], ['vi', 'Tensión y corriente']], def: 'capacimetro' },
      { id: 'Cm', label: 'Capacidad medida (µF)', show: (v) => v.modo === 'capacimetro' },
      { id: 'Vc', label: 'Tensión aplicada (V)', def: '220', show: (v) => v.modo === 'vi' },
      { id: 'Ic', label: 'Corriente por el condensador (A)', show: (v) => v.modo === 'vi' },
      { id: 'f', label: 'Frecuencia (Hz)', def: '50', show: (v) => v.modo === 'vi' },
    ],
    ejemplo: { tipoC: 'marcha', Cn: '30', modo: 'vi', Vc: '220', Ic: '1,85', f: '50' }, ejemploTxt: 'Condensador de marcha de 30 µF de una bomba, probado a 220 V con pinza.',
    calc(v) {
      const Cm = v.modo === 'vi' ? (v.Vc && v.Ic ? M.capacidadMedida({ V: v.Vc, I: v.Ic, f: v.f || 50 }) : null) : v.Cm;
      if (!Cm) return null;
      const tol = v.tipoC === 'marcha' ? [-5, 5] : [-10, 20];
      const dif = v.Cn ? ((Cm - v.Cn) / v.Cn) * 100 : null;
      const bien = dif == null ? null : dif >= tol[0] && dif <= tol[1];
      return `<div class="big">${fmt(Cm, 1)} µF ${bien == null ? '' : ok(bien, 'Bien', 'Cambiar')}</div>
        <table class="kv">${dif != null ? `<tr><td>Diferencia con la etiqueta</td><td>${fmt(dif, 1)} %</td></tr>` : ''}
        <tr><td>Tolerancia habitual</td><td>${tol[0]} % a +${tol[1]} %</td></tr></table>
        ${v.modo === 'vi' ? '<p class="formula">C = I / (2 · π · f · V)</p>' : ''}
        <ul><li>Descarga el condensador con una resistencia (por ejemplo 20 kΩ, 5 W) antes de tocarlo o medirlo.</li>
        <li>${v.tipoC === 'marcha' ? 'El de marcha queda conectado siempre: si baja su capacidad, el motor se calienta, pierde fuerza y zumba.' : 'El de partida solo actúa unos segundos: si está malo, el motor zumba y no arranca, o arranca solo si se le gira el eje con la mano.'}</li>
        <li>Cámbialo por uno de la misma capacidad y de igual o mayor tensión (los de marcha, normalmente 400 o 450 V CA). Si está hinchado, con fuga o huele a quemado, cámbialo aunque mida bien.</li>
        ${v.modo === 'vi' ? '<li>La prueba con tensión dura pocos segundos y con el condensador solo, en serie con un fusible. Hazla con cuidado y fuera del motor.</li>' : ''}
        ${v.tipoC === 'partida' ? '<li>Si el de partida se quema seguido, revisa el interruptor centrífugo o el relé de partida: puede que no esté desconectándolo.</li>' : ''}</ul>`;
    },
  },
  {
    id: 'ducto', icon: '🚇', titulo: 'Ducto y llenado', sub: 'RIC N°04 · Tablas 4.17 a 4.21',
    fields: [
      { id: 'modo', label: 'Calcular', type: 'seg', options: [['tabla', 'Diámetro de ducto'], ['manual', 'Verificar llenado']], def: 'tabla' },
      { id: 'familia', label: 'Tipo de cable', type: 'select', options: [['dom', 'H07V / H07Z1 (domiciliario, tabla 4.17)'], ['fuerza', 'RV-K / RZ1-K (fuerza, tabla 4.19)']], def: 'dom', show: (v) => v.modo === 'tabla' },
      { id: 'S1', label: 'Sección de los conductores (mm²)', type: 'select', options: Object.keys(D.DUCTOS.dom.filas).map((k) => [k, `${k.replace('.', ',')} mm²`]), def: '2.5', show: (v) => v.modo === 'tabla' },
      { id: 'n1', label: 'Cantidad de conductores (incluye neutro y tierra)', def: '3', show: (v) => v.modo === 'tabla' },
      { id: 'S2', label: 'Otra sección, opcional (mm²)', type: 'select', options: [['', 'Ninguna'], ...Object.keys(D.DUCTOS.dom.filas).map((k) => [k, `${k.replace('.', ',')} mm²`])], def: '', show: (v) => v.modo === 'tabla' },
      { id: 'n2', label: 'Cantidad de esa otra sección', show: (v) => v.modo === 'tabla' && v.S2 },
      { id: 'cond', label: '¿Cómo irá el ducto?', type: 'select', options: Object.entries(D.TIPO_DUCTO).map(([k, t]) => [k, t.nombre]), def: 'embutido', show: (v) => v.modo === 'tabla' },
      { id: 'medidor', label: '¿Une el medidor con el primer tablero?', type: 'seg', options: [['no', 'No'], ['si', 'Sí']], def: 'no', hint: 'En ese tramo el tubo debe admitir el doble de la sección instalada y ser de 32 mm o más (RIC N°01, 7.15).', show: (v) => v.modo === 'tabla' },
      { id: 'transito', label: '¿Qué pasa sobre la zanja?', type: 'seg', options: [['peatonal', 'Personas o jardín'], ['vehicular', 'Vehículos']], def: 'peatonal', show: (v) => v.modo === 'tabla' && v.cond === 'subterraneo' },
      { id: 'dDucto', label: 'Diámetro interior del ducto (mm)', show: (v) => v.modo === 'manual' },
      { id: 'c1', label: 'Cantidad de conductores tipo 1', show: (v) => v.modo === 'manual' }, { id: 'd1', label: 'Diámetro exterior tipo 1 (mm)', hint: 'Con aislación. Ver ficha del fabricante o tablas 4.17 a 4.20.', show: (v) => v.modo === 'manual' },
      { id: 'c2', label: 'Cantidad de conductores tipo 2, opcional', show: (v) => v.modo === 'manual' }, { id: 'd2', label: 'Diámetro exterior tipo 2 (mm)', show: (v) => v.modo === 'manual' },
    ],
    ejemplo: { modo: 'tabla', familia: 'dom', S1: '2.5', n1: '6', S2: '1.5', n2: '3', cond: 'embutido' },
    ejemploTxt: 'Dos circuitos de enchufes (F, N, T en 2,5 mm²) y uno de iluminación (1,5 mm²) en el mismo tubo.',
    calc(v) {
      if (v.modo === 'tabla') {
        if (!v.S1 || !v.n1) return null;
        const cables = [{ familia: v.familia, S: v.S1, n: v.n1 }];
        if (v.S2 && v.n2) cables.push({ familia: v.familia, S: v.S2, n: v.n2 });
        const sub = v.cond === 'subterraneo';
        const medidor = v.medidor === 'si';
        const r = medidor ? C.ductoDesdeMedidor(cables, { subterraneo: sub }) : C.dimensionarDucto(cables, { subterraneo: sub });
        if (!r || r.d == null) return `<p class="warn">${medidor && r?.dHoy ? `Ningún ducto de la tabla admite el doble de la sección, como pide el RIC N°01, 7.15 (para la sección de hoy bastaría Ø ${r.dHoy} mm).` : 'Supera el ducto más grande de la tabla.'} Divide en más ductos o usa bandeja.</p>`;
        const activos = cables.reduce((a, c) => a + c.n, 0);
        const td = D.TIPO_DUCTO[v.cond || 'embutido'];
        const tabla = sub ? 'tabla 4.29 (cables RV-K / RZ1-K)' : `tabla ${D.DUCTOS[v.familia].tabla} (cables ${D.DUCTOS[v.familia].cables})`;
        return `<div class="big">Ducto Ø ${r.d} mm</div>
          ${sub && v.familia === 'dom' ? '<p class="warn">Enterrado no se pueden usar H07V, H07Z1 ni THHN. Usa RV-K o RZ1-K; el diámetro se calculó con esos cables.</p>' : ''}
          <table class="kv"><tr><td>Conductores</td><td>${r.n}</td></tr><tr><td>Criterio</td><td>${r.metodo}</td></tr>
          ${sub && !medidor ? '<tr><td>Diámetro mínimo enterrado</td><td>25 mm</td></tr>' : ''}${medidor ? `<tr><td>Solo para la sección de hoy</td><td>Ø ${r.dHoy} mm</td></tr>` : ''}</table>
          ${medidor ? `<p class="note">${textoDuctoMedidor(r, v.S1)}</p>` : ''}
          <h4>Tipo de ducto: ${td.nombre.toLowerCase()}</h4>
          <p>${td.ducto}</p>
          <ul>${td.items.map((x) => `<li>${x}</li>`).join('')}</ul>
          ${DG.svgCorteDucto({ Dint: r.d * 0.82, conductores: cables.map((c) => ({ cantidad: c.n, diametro: D.DUCTOS[sub ? 'fuerza' : c.familia].filas[c.S][0] })), pct: (100 * r.area) / (Math.PI * (r.d * 0.82) ** 2 / 4) })}
          <p class="note">${DG.etiqueta('cri')} El corte es ilustrativo: toma el Ø interior como 0,82 veces el nominal y los diámetros exteriores de la tabla. El diámetro del ducto lo da la tabla, no el dibujo.</p>
          ${sub ? DG.diagramaZanja({ transito: v.transito || 'peatonal', dMm: r.d }) : ''}
          <p class="note">Diámetro nominal del ducto. ${activos > 3 ? 'Con más de 3 conductores activos en el mismo ducto aplica el factor fn de la tabla 4.6 (0,8 de 4 a 6 conductores) a la capacidad de cada conductor. El neutro de un circuito trifásico y la tierra no se cuentan como activos. ' : ''}En lugares de reunión de personas, la tubería no metálica debe ser libre de halógenos (5.5).</p>
          ${ref(`${td.ref}; ${tabla}.${medidor ? ' RIC N°01, punto 7.15.' : ''}`)}`;
      }
      if (!v.dDucto || !v.c1 || !v.d1) return null;
      const cond = [{ cantidad: v.c1, diametro: v.d1 }];
      if (v.c2 && v.d2) cond.push({ cantidad: v.c2, diametro: v.d2 });
      const r = C.ocupacionDucto({ dDucto: v.dDucto, conductores: cond });
      return `<div class="big">${fmt(r.pct, 1)} % ${ok(r.cumple)}</div>
        <table class="kv"><tr><td>Conductores</td><td>${r.n}</td></tr><tr><td>Área ocupada</td><td>${fmt(r.Acond, 1)} mm²</td></tr>
        <tr><td>Área del ducto</td><td>${fmt(r.Aducto, 1)} mm²</td></tr><tr><td>Límite</td><td>${r.limite} %</td></tr></table>
        ${DG.svgCorteDucto({ Dint: v.dDucto, conductores: cond, pct: r.pct, limite: r.limite })}
        <p class="note">Incluye el conductor de tierra. En tuberías de unión de tableros de hasta 1 m se acepta 60%. Sobre 3 conductores activos aplica fn (tabla 4.6).</p>
        ${QH.qhDucto({ Acond: r.Acond, pct: r.pct, limite: r.limite, dDucto: v.dDucto })}
        ${ref('RIC N°04, punto 7.16.1.14 y tabla 4.21.')}`;
    },
  },
  {
    id: 'aislamiento', icon: '🔍', titulo: 'Resistencia de aislamiento', sub: 'RIC N°19 · Tabla 19.1',
    esquemas: ['medir-aislacion'],
    fields: [
      { id: 'id', label: 'Tensión nominal del circuito', type: 'select', options: D.AISLAMIENTO.map((a) => [a.id, a.nombre]), def: 'bt' },
      { id: 'MOhm', label: 'Valor medido (MΩ)' },
      { id: 'L', label: 'Extensión de lo que mediste (m), opcional', hint: 'Sobre 100 m se mide por tramos (RIC N°05, 8.2.2).' },
    ],
    ejemplo: { id: 'bt', MOhm: '0,8', L: '35' }, ejemploTxt: 'Circuito de 220 V y 35 m medido con megóhmetro a 500 V CC.',
    calc(v) {
      if (v.MOhm == null) return null;
      const r = C.verificarAislamiento(v);
      return `<div class="big">${fmt(v.MOhm)} MΩ ${ok(r.cumple)}</div>
        <table class="kv"><tr><td>Tensión de ensayo</td><td>${r.ensayo} V CC</td></tr><tr><td>Mínimo exigido</td><td>≥ ${fmt(r.min)} MΩ</td></tr>
        ${v.L > 100 ? `<tr><td>Tramos a medir por separado (RIC N°05, 8.2.2)</td><td>${Math.ceil(v.L / 100 - 1e-9)} o más, de hasta 100 m</td></tr>` : ''}</table>
        ${v.L > 100 ? `<p class="${r.cumple ? 'note' : 'warn'}">La tabla vale para una extensión de hasta 100 m. Con ${fmt(v.L, 0)} m, separa la instalación en tramos de 100 m o menos y mide cada uno: todos deben llegar a ${fmt(r.min)} MΩ (RIC N°05, 8.2.2).${r.cumple ? ' Criterio: si el conjunto completo ya llega al mínimo, cada tramo por separado también, porque los tramos quedan en paralelo.' : ''}</p>` : '<p class="note">El mínimo vale para una extensión de hasta 100 m. Si es mayor, se separa en tramos de 100 m o menos y cada uno debe cumplirlo (RIC N°05, 8.2.2).</p>'}
        <p class="note">Mide con los aparatos desconectados, entre conductores activos y entre cada uno y tierra.</p>
        ${QH.qhAislamiento({ MOhm: v.MOhm, min: r.min })}
        ${ref('RIC N°19, punto 7.3 y tabla 19.1. RIC N°05, 8.2.')}`;
    },
  },  {
    id: 'cableprot', icon: '🔗', titulo: 'Conductor vs protección', sub: 'RIC N°10 · Ib ≤ In ≤ Ic',
    fields: [
      { id: 'tipo', label: 'Tipo de cable', type: 'select', options: D.TIPOS_CABLE_CORDON, def: '70' },
      { id: 'metodo', label: 'Método de instalación', type: 'select', options: (v) => Object.keys(D.AMPACIDAD[v.tipo || 70]).map((k) => [k, D.METODOS[k]]), def: 'B1' },
      calibreField,
      { id: 'S', label: 'Sección del conductor', type: 'select', options: opcionesCalibre, def: '2.5' },
      { id: 'temp', label: 'Temperatura ambiente (°C)', def: '30' },
      { id: 'nConductores', label: 'Conductores activos en el ducto', hint: 'El neutro de un circuito trifásico y la tierra no se cuentan.', def: '2' },
      { id: 'explosivo', label: '¿Pasa por un área con riesgo de explosión?', type: 'seg', options: [['no', 'No'], ['si', 'Sí']], def: 'no', hint: 'Por ejemplo, estación de servicio, pinturas o polvo combustible. La capacidad del conductor se baja un 15 % (RIC N°12, 11.1.5 y 12.3.3).' },
      { id: 'In', label: 'Protección (A)', type: 'select', options: D.PROTECCIONES.map((x) => [String(x), `${x} A`]), def: '16' },
      { id: 'Ib', label: 'Corriente de diseño Ib (A), opcional', hint: 'Corriente que consume el circuito.' },
    ],
    ejemplo: { tipo: '70', metodo: 'B1', calibre: 'mm2', S: '2.5', temp: '35', nConductores: '6', In: '20', Ib: '14' },
    ajustar(raw) { ajustarSeccion(raw, C.listaCalibres(raw.calibre)); },
    ejemploTxt: 'Dos circuitos de enchufes en el mismo tubo (6 conductores activos), 2,5 mm² con automático de 20 A, a 35 °C.',
    calc(v) {
      if (!v.S || !v.In) return null;
      const S = Number(v.S);
      const fEx = v.explosivo === 'si' ? C.F_EXPLOSIVO : 1;
      const cap = C.capacidadCorregida({ S, tipo: Number(v.tipo), metodo: v.metodo, temp: v.temp ?? 30, nConductores: v.nConductores || 2, fEx });
      const tab = D.tablaIz(v.tipo);
      if (!cap) return `<p class="warn">La tabla ${tab} no tiene esa sección para este método o temperatura.</p>`;
      const maxIn = [...D.PROTECCIONES].reverse().find((x) => x <= cap.Ic + 1e-9) ?? null;
      const sl = (x) => secLabelC(x, v.calibre);
      const minS = C.listaCalibres(v.calibre).find((s) => { const c = C.capacidadCorregida({ S: s, tipo: Number(v.tipo), metodo: v.metodo, temp: v.temp ?? 30, nConductores: v.nConductores || 2, fEx }); return c && c.Ic >= v.In; }) ?? null;
      const okCable = v.In <= cap.Ic + 1e-9;
      const okIb = v.Ib == null ? null : v.Ib <= v.In;
      return `<div class="big">${okCable && okIb !== false ? 'Bien coordinado' : 'No coordina'} ${ok(okCable && okIb !== false, 'Cumple', 'Revisar')}</div>
        <table class="kv"><tr><td>Capacidad del conductor Ic</td><td>${fmt(cap.Ic)} A</td></tr>
        <tr><td>It tabla ${tab} · fn · ft</td><td>${fmt(cap.It)} A · ${fmt(cap.fn)} · ${fmt(cap.ft)}</td></tr>
        ${fEx < 1 ? `<tr><td>Ambiente explosivo (RIC N°12, 11.1.5)</td><td>× ${fmt(fEx)}</td></tr>` : ''}
        <tr><td>In ${fmt(v.In)} A ≤ Ic</td><td>${ok(okCable)}</td></tr>
        ${okIb == null ? '' : `<tr><td>Ib ${fmt(v.Ib)} A ≤ In</td><td>${ok(okIb)}</td></tr>`}
        <tr><td>Protección máxima para este conductor</td><td>${maxIn ? `${maxIn} A` : 'Ninguna de la serie'}</td></tr>
        <tr><td>Sección mínima para ${fmt(v.In)} A</td><td>${minS ? sl(minS) : 'Sobre la mayor de la tabla'}</td></tr></table>
        <p class="formula">Ib ≤ In ≤ Ic, con Ic = It · fn · ft${fEx < 1 ? ' · 0,85' : ''}</p>
        ${QH.qhProteccionConductor({ In: v.In, Ic: cap.Ic, Ib: v.Ib, maxIn, minS: minS ? sl(minS) : null })}
        ${ref(`RIC N°10, 5.1.3.4 (la protección debe ser adecuada a la capacidad del conductor). RIC N°03, 5.2.2. RIC N°04, tablas ${tab}, 4.6 y 4.7.${fEx < 1 ? ' RIC N°12, 11.1.5 (y 12.3.3 en islas de combustible).' : ''}`)}
        ${tab === '4.5' ? NOTA_CORDON : ''}`;
    },
  },
  {
    id: 'fv-paneles', grupo: 'fv', icon: '🔆', titulo: 'Paneles según consumo', sub: 'kWh/mes → kWp y N° de paneles',
    fields: [
      { id: 'kWhMes', label: 'Consumo mensual promedio (kWh)', hint: 'Promedio de las boletas de los últimos 12 meses.' },
      { id: 'ciudad', label: 'Ciudad', type: 'select', options: FV.CIUDADES.map((c) => [c[0], `${c[0]} · ${fmt(c[2], 1)} HSP`]), def: 'Santiago' },
      { id: 'hsp', label: 'Horas sol pico (kWh/m²·día), opcional', hint: 'Vacío usa el valor referencial de la ciudad (plano horizontal). Para el proyecto usa el del Explorador Solar del Ministerio de Energía.' },
      modeloField('panel', { mapa: { area: 'areaPanel' } }),
      { id: 'Wp', label: 'Potencia de cada panel (Wp)', def: '550', de: 'modeloPanel' },
      { id: 'pr', label: 'Rendimiento global PR (%)', hint: 'Pérdidas por temperatura, cables, inversor y suciedad. Entre 75 y 85 % es lo habitual.', def: '80' },
      { id: 'cobertura', label: 'Parte del consumo a cubrir (%)', def: '100' },
      { id: 'areaPanel', label: 'Área de un panel (m²)', hint: 'Un panel de 550 W mide cerca de 2,28 × 1,13 m.', def: '2,6', de: 'modeloPanel' },
    ],
    ejemplo: { kWhMes: '350', ciudad: 'Santiago', Wp: '550', pr: '80', cobertura: '100', areaPanel: '2,6' },
    ejemploTxt: 'Casa en Santiago que gasta 350 kWh al mes, con paneles de 550 W.',
    calc(v) {
      if (!v.kWhMes || !v.Wp) return null;
      const c = FV.ciudad(v.ciudad);
      const hsp = v.hsp || c?.[2];
      if (!hsp) return null;
      const r = FV.dimensionarPaneles({ kWhMes: v.kWhMes, hsp, pr: (v.pr || 80) / 100, Wp: v.Wp, cobertura: v.cobertura ?? 100, areaPanel: v.areaPanel || 2.6 });
      return `<div class="big">${r.n} paneles · ${fmt(r.kWp, 2)} kWp</div>
        <table class="kv"><tr><td>Consumo a cubrir</td><td>${fmt(r.Eanual, 0)} kWh/año</td></tr>
        <tr><td>Potencia necesaria</td><td>${fmt(r.kWpNec, 2)} kWp</td></tr>
        <tr><td>Horas sol pico usadas</td><td>${fmt(hsp, 1)} kWh/m²·día${v.hsp ? '' : ` (${v.ciudad})`}</td></tr>
        <tr><td>Generación estimada</td><td>${fmt(r.prodAnual, 0)} kWh/año · ${fmt(r.prodMes, 0)} kWh/mes</td></tr>
        <tr><td>Cubre del consumo</td><td>${fmt(r.cubre, 0)} %</td></tr>
        <tr><td>Superficie de paneles</td><td>${fmt(r.area, 1)} m² (más pasillos y separaciones)</td></tr>
        <tr><td>Inversor orientativo</td><td>${fmt(r.kWp / 1.25, 1)} a ${fmt(r.kWp, 1)} kW</td></tr></table>
        <p class="formula">kWp = consumo anual / (HSP · 365 · PR)</p>
        <p class="note">La generación cambia mucho entre verano e invierno: en invierno puede bajar a la mitad. Verifica el inversor con la calculadora de inversor.</p>
        ${ref('Estimación de prefactibilidad. La instalación se diseña según la RGR N°02/2024 y se declara con el TE4 (RGR N°01/2024).')}`;
    },
  },
  {
    id: 'fv-angulo', grupo: 'fv', icon: '📐', titulo: 'Ángulo de los paneles', sub: 'Inclinación, orientación y pérdidas',
    fields: [
      { id: 'ciudad', label: 'Lugar', type: 'select', options: [...FV.CIUDADES.map((c) => [c[0], `${c[0]} · ${fmt(c[1], 1)}° S`]), ['otra', '📍 Otro lugar: escribir la latitud']], def: 'Santiago' },
      { id: 'lat', label: 'Latitud del lugar (° sur)', hint: 'En Google Maps mantén presionado el lugar: el primer número es la latitud. Si sale −33,45, escribe 33,45.', show: (v) => v.ciudad === 'otra' },
      { id: 'hsp', label: 'Horas sol pico del lugar (kWh/m²·día), opcional', hint: 'Del Explorador Solar del Ministerio de Energía. Si lo dejas vacío uso el de la ciudad de la lista con la latitud más parecida.', show: (v) => v.ciudad === 'otra' },
      { id: 'unidad', label: 'Pendiente del techo en', type: 'seg', options: [['g', 'Grados'], ['p', 'Porcentaje']], def: 'g' },
      { id: 'incl', label: 'Pendiente del techo, opcional', hint: 'Para ver cuánto se pierde con los paneles apoyados en el techo. En porcentaje: lo que sube el techo por cada metro, por ejemplo 30 cm por metro es 30 %.' },
      { id: 'orient', label: 'Hacia dónde mira el techo', type: 'select', options: [...FV.ORIENTACIONES.map((o) => [o[0], `${o[1]} (${o[2]}°)`]), ['otra', 'Otro ángulo: escribir el azimut']], def: 'N', hint: 'La dirección hacia donde baja el techo. Con la brújula del celular.' },
      { id: 'az', label: 'Azimut (° desde el norte, girando hacia el este)', hint: 'Norte 0°, este 90°, sur 180°, oeste 270°. Por ejemplo, entre norte y oeste (noroeste) es 315°.', show: (v) => v.orient === 'otra' },
    ],
    ejemplo: { ciudad: 'Santiago', unidad: 'g', incl: '20', orient: 'NE' }, ejemploTxt: 'Techo en Santiago con 20° de pendiente que mira al noreste.',
    calc(v) {
      const c = v.ciudad === 'otra' ? null : FV.ciudad(v.ciudad);
      const lat = c ? c[1] : v.lat != null ? Math.abs(v.lat) : null;
      if (!lat) return null;
      if (lat > 60) return '<p class="warn">Escribe una latitud de Chile continental o insular (entre 17° y 56° sur).</p>';
      const hspTxt = c ? `${fmt(c[2], 1)} kWh/m²·día (${c[0]})` : v.hsp ? `${fmt(v.hsp, 1)} kWh/m²·día (escrita)` : null;
      const hsp = c ? c[2] : v.hsp || FV.hspCercana(lat);
      const beta = v.incl == null ? null : v.unidad === 'p' ? FV.gradosDesdePct(v.incl) : v.incl;
      if (beta != null && (beta < 0 || beta > 90)) return '<p class="warn">La pendiente debe estar entre 0° y 90°.</p>';
      const az = FV.azimutDe(v.orient, v.az);
      const r = FV.analisisAngulo({ lat, hsp, beta, az });
      const orientTxt = FV.nombreOrientacion(az);
      const genera = (p) => 100 - p;
      const cls = (p) => (p < 3 ? 'b-ok' : p < 10 ? 'b-med' : 'b-mal');
      const barra = (et, p, sel = false) => `<div class="barra${sel ? ' sel' : ''}"><span class="et">${et}</span><span class="pista"><i class="${cls(p)}" style="width:${Math.max(2, genera(p)).toFixed(1)}%"></i></span><span class="val">${p < 0.05 ? '0 %' : `−${fmt(p, 1)} %`}</span></div>`;
      // Tabla por inclinación (con la orientación del techo), con el óptimo y la pendiente del techo en su lugar
      const esp = [];
      if (az === 0) esp.push({ beta: r.optimo, p: 0, et: `${fmt(r.optimo, 0)}° óptimo`, sel: beta == null });
      if (beta != null) esp.push({ beta, p: r.caso.perdida, et: `${fmt(beta, 0)}° tu techo`, sel: true });
      const barrasI = [...r.porInclinacion.filter((x) => !esp.some((e) => Math.round(e.beta) === x.beta)).map((x) => ({ beta: x.beta, p: x.perdida, et: `${x.beta}°` })), ...esp]
        .sort((x, y) => x.beta - y.beta).map((x) => barra(x.et, x.p, x.sel)).join('');
      const nomO = { 0: 'Norte', 45: 'Noreste o noroeste', 90: 'Este u oeste', 135: 'Sureste o suroeste', 180: 'Sur' };
      const azSim = Math.min(r.caso?.az ?? 0, 360 - (r.caso?.az ?? 0));
      const barrasO = r.porOrientacion.map((x) => barra(nomO[x.az], x.perdida, r.caso && Math.abs(azSim - x.az) < 0.5)).join('');
      const pOr = (a) => r.porOrientacion.find((x) => x.az === a)?.perdida;
      const solInv = 90 - lat - 23.45; // altura del sol al mediodía del 21 de junio
      const sep = 1 / Math.tan((solInv * Math.PI) / 180);
      const usar = r.caso ? `${fmt(beta, 0)}° hacia el ${orientTxt.toLowerCase()}` : `${fmt(r.optimo, 0)}° hacia el norte`;
      const casoTxt = r.caso ? `<div class="caso-techo ${cls(r.caso.perdida)}"><b>${beta != null ? `Tu techo: ${fmt(beta, 0)}°${v.unidad === 'p' ? ` (${fmt(v.incl, 0)} %)` : ''}` : `Paneles a ${fmt(r.optimo, 0)}°`} mirando al ${orientTxt.toLowerCase()}</b>
          <span>Genera el ${fmt(genera(r.caso.perdida), 1)} % de lo que daría la mejor posición: pierde ${fmt(r.caso.perdida, 1)} %.${r.caso.perdida < 3 ? ' Es poco: conviene apoyar los paneles en el techo, sin estructura alzada.' : r.caso.perdida < 10 ? ' Es una pérdida moderada: considera un par de paneles más o una estructura que corrija el ángulo.' : ' Es una pérdida grande: evalúa otra cara del techo o una estructura alzada.'}</span></div>` : '';
      return `<div class="big">${fmt(r.optimo, 0)}° hacia el norte</div>
        ${casoTxt}
        <table class="kv"><tr><td>Latitud</td><td>${fmt(lat, 2)}° S${c ? '' : ' (escrita)'}</td></tr>
        <tr><td>Horas sol pico (plano horizontal)</td><td>${hspTxt ?? `${fmt(hsp, 1)} kWh/m²·día (de la ciudad más cercana en latitud)`}</td></tr>
        <tr><td>Inclinación óptima para todo el año</td><td>${fmt(r.optimo, 0)}° · ${fmt(r.plano / 365, 2)} kWh/m²·día sobre el panel</td></tr>
        <tr><td>Ganancia frente a paneles horizontales</td><td>+${fmt((r.ganancia - 1) * 100, 1)} %</td></tr>
        <tr><td>Con la fórmula de Lorenzo (${fmt(r.lorenzo.beta, 0)}°)</td><td>pierde ${fmt(r.lorenzo.perdida, 1)} %</td></tr>
        <tr><td>Paneles horizontales (0°)</td><td>pierde ${fmt(r.perdidaHorizontal, 1)} %</td></tr>
        <tr><td>Para producir más en invierno (jun-ago)</td><td>${fmt(r.invierno, 0)}°</td></tr>
        <tr><td>Para producir más en verano (dic-feb)</td><td>${fmt(Math.max(r.verano, 10), 0)}°${r.verano < 10 ? ' <small>(el cálculo da menos, pero bajo 10° se ensucian)</small>' : ''}</td></tr></table>
        <h3 class="sub">Pérdida según la inclinación${az ? ` (mirando al ${orientTxt.toLowerCase()})` : ' (mirando al norte)'}</h3>
        <div class="barras">${barrasI}</div>
        <h3 class="sub">Pérdida según la orientación (a ${fmt(r.refInclinacion, 0)}°)</h3>
        <div class="barras">${barrasO}</div>
        <p class="note">La barra es lo que genera el panel comparado con la mejor posición fija: mirando al norte con ${fmt(r.optimo, 0)}°. El número es la pérdida de energía en el año.</p>
        <div class="actions"><button type="button" data-usar-fv>☀️ Usar ${usar} en la instalación fotovoltaica</button></div>
        <details class="metodo"><summary>Cómo se calcula y por qué no da lo mismo que la fórmula de Lorenzo</summary>
          <p>Se simula un día típico de cada mes: con la latitud y las horas sol pico se calcula cuánta radiación llega, se separa en directa (del disco del sol), difusa (del cielo) y reflejada (del suelo), y se proyecta cada una sobre el panel hora a hora (modelo de cielo HDKR de Duffie y Beckman). La inclinación óptima es la que suma más energía en el año.</p>
          <p>La fórmula de Lorenzo (β ≈ 3,7 + 0,69 · latitud) es un ajuste promedio, útil como primera idea. Este cálculo considera además cuánto cielo despejado tiene el lugar: con cielo limpio, como en la zona central y el norte, la radiación directa pesa más y conviene inclinar un poco más. Por eso en Santiago da cerca de 32° en vez de 27°, aunque la diferencia de energía entre ambos es menor a 1 %.</p>
          <p class="formula">G panel = directa · Rb + difusa · (circunsolar + cielo) + global · albedo · (1 − cos β) / 2</p>
        </details>
        <div class="recom"><h3>Recomendaciones</h3><ul>
          <li><b>Orientación:</b> al norte geográfico. ${pOr(45) != null ? `Aquí, mirar al noreste o noroeste pierde ${fmt(pOr(45), 1)} % y al este u oeste ${fmt(pOr(90), 1)} %; hacia el sur pierde ${fmt(pOr(180), 0)} % y no conviene.` : ''} La brújula marca el norte magnético: revisa la diferencia (declinación) del lugar.</li>
          <li><b>Inclinación:</b> unos grados más o menos cambian poco la energía del año, así que en techos inclinados se suele usar la pendiente del techo. Evita menos de 10°: la lluvia limpia peor los paneles y se acumula polvo y agua.</li>
          <li><b>Sombras:</b> la RGR N°02 pide minimizar las pérdidas por sombra. Revisa chimeneas, árboles, edificios y el borde del techo en invierno, cuando el sol está más bajo.${solInv > 5 ? ` En techo plano con filas, deja entre filas al menos ${fmt(sep, 1)} veces la altura que sube el panel (sol del mediodía del 21 de junio a ${fmt(solInv, 0)}°).` : ''}</li>
          <li><b>Ventilación:</b> deja espacio bajo los paneles y entre ellos para que se ventilen y para la dilatación de la estructura (RGR N°02, punto 8). Un panel caliente rinde menos.</li>
          <li><b>Distintas orientaciones:</b> la RGR N°02 no permite mezclar orientaciones en una misma unidad de generación, salvo que cada orientación vaya en una entrada MPPT distinta del inversor o con microinversores, y hay que justificarlo en los planos (bajo 10 kW) o en la memoria (10 kW o más). Por la misma razón conviene no mezclar inclinaciones en un string.</li>
          <li><b>TE4:</b> los planos deben indicar la inclinación y la orientación de los módulos (RGR N°01/2024).</li>
        </ul></div>
        ${ref('Modelo de radiación de Duffie y Beckman (Klein, Erbs, Collares-Pereira y Rabl, HDKR). La RGR N°02/2024 no fija un ángulo: pide minimizar sombras, ventilar los módulos y no mezclar orientaciones en una unidad de generación. Para el proyecto usa la radiación del Explorador Solar.')}`;
    },
    despues(res, raw) {
      const b = res.querySelector('[data-usar-fv]');
      if (!b) return;
      b.onclick = () => {
        const v = values(CALCS.find((x) => x.id === 'fv-angulo'));
        const c = v.ciudad === 'otra' ? null : FV.ciudad(v.ciudad);
        const lat = c ? c[1] : Math.abs(v.lat);
        const beta = v.incl == null ? null : v.unidad === 'p' ? FV.gradosDesdePct(v.incl) : v.incl;
        const incl = beta ?? FV.analisisAngulo({ lat, hsp: c ? c[2] : v.hsp || FV.hspCercana(lat) }).optimo;
        state.fvDesdeAngulo = {
          ciudad: c ? c[0] : 'otra', lat: c ? '' : String(lat).replace('.', ','), hsp: c ? '' : v.hsp != null ? String(v.hsp).replace('.', ',') : String(FV.hspCercana(lat)).replace('.', ','),
          incl: String(Math.round(incl * 10) / 10).replace('.', ','), orient: raw.orient || 'N', az: raw.az || '',
        };
        save();
        location.hash = '#/instalacion-fv';
      };
    },
  },
  {
    id: 'fv-caida', grupo: 'fv', icon: '〰️', titulo: 'Caída de tensión DC', sub: 'RGR N°02 · menor a 1,5 %',
    fields: [
      modeloField('panel'),
      { id: 'Vmp', label: 'Vmp del módulo (V)', def: '41,9', de: 'modeloPanel' },
      { id: 'Imp', label: 'Imp del módulo (A)', hint: 'Corriente de trabajo (Impp). La caída se calcula con ella, no con la Isc.', def: '13,13', de: 'modeloPanel' },
      { id: 'Isc', label: 'Isc del módulo (A)', hint: 'Se usa para la capacidad del cable: 1,25 · 1,25 · Isc en un string y otro 1,25 si junta varios.', def: '14', de: 'modeloPanel' },
      guardarField('modeloPanel'),
      { id: 'Ns', label: 'Módulos en serie por string', def: '10' },
      { id: 'Np', label: 'Strings que van por este cable', hint: '1 para el cable de un string. Más si es el cable que junta varios strings.', def: '1' },
      { id: 'L', label: 'Largo del tramo (m)', hint: 'Distancia de ida, la fórmula ya considera el retorno.' },
      { id: 'S', label: 'Sección del cable solar (mm²)', type: 'select', options: FV.SECCIONES_FV.map((s) => [String(s), `${fmt(s)} mm²`]), def: '4' },
      { id: 'canal', label: 'Cómo va el cable', type: 'select', options: [['tubo', 'En tubería o bandeja con tapa (RIC N°04, tabla 4.4)'], ['aire', 'Al aire, sujeto a la estructura (EN 50618)']], def: 'tubo' },
      { id: 'Tcc', label: 'Temperatura máxima donde va el cable (°C)', type: 'select', options: FV.FT_CC.map(([t]) => [String(t), `${t} °C`]), def: '60', hint: 'Criterio: 60 °C bajo los paneles o en una tubería al sol.' },
      { id: 'rho', label: 'Resistividad del cobre', type: 'select', options: [['0.0206', '0,0206 a 70 °C (techo al sol)'], ['0.0221', '0,0221 a 90 °C'], ['0.018', '0,018 Ω·mm²/m']], def: '0.0206' },
    ],
    ejemplo: { Ns: '10', Vmp: '41,9', Imp: '13,13', Isc: '14', Np: '1', L: '30', S: '4', canal: 'tubo', Tcc: '60', rho: '0.0206' },
    ejemploTxt: 'String de 10 paneles de 550 W, a 30 m del inversor, en cable solar de 4 mm².',
    calc(v) {
      if (!v.Ns || !v.Vmp || !v.Imp || !v.L || !v.S) return null;
      const canal = v.canal || 'tubo'; const T = v.Tcc || FV.TCABLE_CC;
      const r = FV.tramoDC({ Ns: v.Ns, Vmp: v.Vmp, Imp: v.Imp, Isc: v.Isc || v.Imp, Np: v.Np || 1, L: v.L, S: Number(v.S), rho: Number(v.rho) || 0.0206, canal, T });
      return `<div class="big">${fmt(r.pct)} % ${ok(r.cumple)}</div>
        <table class="kv"><tr><td>Tensión del string (Vmp)</td><td>${fmt(r.V, 1)} V</td></tr>
        <tr><td>Corriente (Imp)</td><td>${fmt(r.I)} A</td></tr>
        <tr><td>Caída ΔV</td><td>${fmt(r.dV)} V · pierde ${fmt(r.Pperd, 0)} W</td></tr>
        <tr><td>Límite en CC</td><td>menor a ${fmt(FV.CAIDA_DC_MAX, 1)} %</td></tr>
        <tr><td>Corriente máxima del circuito ${(v.Np || 1) > 1 ? 'de salida (1,25 · 1,25 · Isc · strings, 10.2)' : '(1,25 · Isc, 10.1)'}</td><td>${fmt(r.Imax)} A</td></tr>
        <tr><td>El conductor debe llevar 1,25 · esa corriente</td><td>${fmt(r.Idis)} A</td></tr>
        <tr><td>Capacidad del cable a ${fmt(T)} °C</td><td>${r.Iz ? `${fmt(r.Iz, 1)} A ${ok(r.cumpleI)}` : '–'}</td></tr>
        <tr><td>Sección mínima por caída y corriente</td><td>${r.nec.S ? `${fmt(r.nec.S)} mm²` : 'Sobre 120 mm²'}</td></tr></table>
        ${sugerenciaSeccionDC(v, r)}
        ${QH.qhCaidaDC({ pct: r.pct, L: v.L, S: Number(v.S), nec: r.nec })}
        <p class="formula">ΔV = 2 · L · I · ρ / S · % = ΔV / (Ns · Vmp)</p>
        ${(v.Np || 1) > 1 ? '<p class="note">El cable que junta strings es un circuito de salida: el punto 10.2 suma las corrientes máximas de cada string y las vuelve a multiplicar por 1,25. Criterio: se toma esa lectura literal, la más exigente. En un sistema aislado la ITG RIC N°9.1 pide menos: 1,25 veces la suma de las Isc (10.2 y 11.17).</p>' : ''}
        <p class="note">${canal === 'aire'
          ? `Capacidad del positivo y el negativo juntos sobre una superficie a 60 °C (EN 50618)${T > 60 ? `, por ${fmt(r.ft)} a ${fmt(T)} °C` : ''}. Vale solo para el tramo afianzado a la estructura (11.9): lo demás va canalizado (11.1).`
          : `Capacidad de la tabla 4.4 del RIC N°04 a 90 °C, método B1 (criterio de la app: la RGR N°02, 11.1, pide canalizar según el RIC N°04), por el factor ${fmt(r.ft)} de la tabla N°1 de la RGR a ${fmt(T)} °C (11.23).`} Del inversor al empalme, en CA, la caída debe ser menor a 3 % (usa la calculadora de caída de tensión).</p>
        ${ref('RGR N°02/2024: corriente máxima (10.1 y 10.2), cable H1Z2Z2-K (11.12), caída en CC menor a 1,5 % (11.16), conductores para 1,25 veces la corriente máxima del circuito (11.17), mínimo 2,5 mm² y tierra 4 mm² (11.22), y factor por temperatura (11.23).')}`;
    },
    despues(res, raw, rerender) {
      const b = res.querySelector('[data-usar-seccion]');
      if (b) b.onclick = () => { raw.S = b.dataset.usarSeccion; raw._ej = false; rerender(); };
    },
  },
  {
    id: 'fv-prot', grupo: 'fv', icon: '🧯', titulo: 'Protecciones DC', sub: 'Fusibles y seccionador por string',
    fields: [
      modeloField('panel'),
      { id: 'Isc', label: 'Isc del módulo (A)', def: '14', de: 'modeloPanel' },
      { id: 'Voc', label: 'Voc del módulo (V)', def: '49,6', de: 'modeloPanel' },
      { id: 'Irev', label: 'Corriente inversa máxima del módulo (A)', hint: 'En la ficha aparece como "Maximum series fuse rating".', def: '25', de: 'modeloPanel' },
      { id: 'coefVoc', label: 'Coeficiente de temperatura de Voc (−%/°C)', hint: 'En la ficha, "Temperature coefficient of Voc". Escríbelo sin el signo. Típico 0,25 a 0,30.', def: '0,28', de: 'modeloPanel' },
      guardarField('modeloPanel'),
      { id: 'Ns', label: 'Módulos en serie por string', def: '10' },
      { id: 'Np', label: 'Strings en paralelo por entrada MPPT o caja', def: '1' },
      { id: 'tipo', label: 'Cómo llegan los strings', type: 'select', def: 'directo', options: [['directo', 'Conectado a la red: directo al inversor'], ['caja', 'Conectado a la red: juntados en una caja CC'], ['aislada', 'Aislado (off-grid): al controlador de carga']] },
      { id: 'Tmin', label: 'Temperatura mínima del lugar (°C)', type: 'select', options: TEMPS_MIN, def: '-5', hint: 'La mínima histórica. En el altiplano y en la Patagonia baja de −10 °C.' },
      { id: 'S', label: 'Sección del cable de cada string (mm²)', type: 'select', options: FV.SECCIONES_FV.map((s) => [String(s), `${fmt(s)} mm²`]), def: '4' },
    ],
    ejemplo: { Isc: '14', Voc: '49,6', Ns: '10', Np: '3', tipo: 'caja', Irev: '25', coefVoc: '0,27', Tmin: '-5', S: '4' },
    ejemploTxt: 'Tres strings de 10 paneles en paralelo en una caja de conexión.',
    calc(v) {
      if (!v.Isc || !v.Voc || !v.Ns) return null;
      const Np = v.Np || 1; const Irev = v.Irev || 20;
      const aislada = v.tipo === 'aislada'; const caja = v.tipo === 'caja';
      const r = FV.proteccionesDC({ Isc: v.Isc, Voc: v.Voc, Ns: v.Ns, Np, coefVoc: -Math.abs(v.coefVoc ?? 0.28), Tmin: v.Tmin ?? -5, Irev, S: Number(v.S), aislada, directo: !caja });
      const maximo = aislada ? (r.inversa > Irev ? 'corriente inversa del módulo, 9.4' : 'lo que transporta el cable, 14.2') : 'corriente inversa del módulo, 14.5';
      const nota = aislada
        ? 'En un sistema aislado los fusibles o disyuntores de CC van siempre en la conexión de los paneles, también con uno o dos strings (ITG RIC N°9.1, 14.3), en el positivo y el negativo de cada string (9.6 c y d). Criterio: el mínimo usa 1,25 · 1,25 · Isc, como en la RGR N°02; la ITG pide no menos que la Isc.'
        : r.requiereFusibles
          ? `${Np > 1 ? `Con ${fmt(Np)} strings en paralelo, la corriente inversa de los demás puede dañar un string con falla. ` : ''}Pon fusibles gPV (IEC 60269-6) o interruptores de CC en cada string, en el polo positivo y en el negativo.${caja && Np === 2 && r.suma <= Irev ? ' La omisión de los fusibles es solo para strings conectados directo al inversor, sin caja (9.8).' : ''}`
          : Np === 1
            ? 'Con un string por entrada no hay otros strings que le devuelvan corriente, así que no necesita fusibles.'
            : 'Con hasta dos strings por entrada MPPT conectados directo al inversor, y si la suma de sus corrientes máximas no supera la corriente inversa del módulo ni la capacidad del cable, se pueden omitir los fusibles (9.8).';
      return `<div class="big">${r.requiereFusibles ? 'Fusible gPV por string, en + y −' : 'Fusibles no obligatorios'}</div>
        <table class="kv"><tr><td>Voc máxima del string a ${fmt(v.Tmin ?? -5)} °C</td><td>${fmt(r.VocMax, 0)} V</td></tr>
        <tr><td>Máximo en el lado de CC (${aislada ? 'ITG RIC N°9.1, 5.3' : '5.7'})</td><td>${fmt(FV.VMAX_CC, 0)} V ${ok(r.limiteOk)}</td></tr>
        <tr><td>Corriente máxima del string (1,25 · Isc)</td><td>${fmt(r.Imax, 1)} A</td></tr>
        <tr><td>Strings en paralelo</td><td>${fmt(Np)} · suman ${fmt(r.suma, 1)} A</td></tr>
        <tr><td>Fusible: mínimo 1,25 · corriente máxima</td><td>${fmt(r.fusibleMin, 1)} A → ${r.fusible ?? '–'} A gPV ${ok(r.fusibleOk, 'Cumple', 'Supera el máximo')}</td></tr>
        <tr><td>Fusible: máximo (${maximo})</td><td>${fmt(r.fusibleMax)} A</td></tr>
        ${r.requiereFusibles && !r.fusibleOk ? `<tr><td colspan="2">${QH.qhFusibleFV({ fusible: r.fusible, fusibleMin: r.fusibleMin, Irev, Np, aislada, ok: r.fusibleOk })}</td></tr>` : ''}
        <tr><td>Tensión del fusible y portafusible</td><td>${r.tensionFusible ? `${r.tensionFusible} V CC o más` : 'Sobre 1.500 V'}</td></tr>
        <tr><td>Seccionador bajo carga (1,25 · corriente máxima total)</td><td>${fmt(r.Isecc, 1)} A → ${r.seccionador ?? '–'} A, ${fmt(r.VocMax, 0)} V CC o más</td></tr>
        <tr><td>Descargador (DPS) tipo 2 en CC</td><td>Ucpv ≥ ${fmt(r.VocMax, 0)} V</td></tr>
        <tr><td>Cable de cada string</td><td>≥ ${fmt(r.Icable, 1)} A</td></tr>
        ${Np > 1 ? `<tr><td>Cable que junta los strings${aislada ? '' : ' (10.2 y 11.17)'}</td><td>≥ ${fmt(r.IcableArreglo, 1)} A</td></tr>` : ''}</table>
        ${r.limiteOk ? '' : `<p class="warn-s">El string pasa los ${fmt(FV.VMAX_CC, 0)} V que se admiten en CC: pon menos módulos en serie (hasta ${Math.floor((v.Ns * FV.VMAX_CC) / r.VocMax + 1e-9)} con este panel).</p>`}
        <p class="note">${nota}
          El seccionador debe ser para CC (IEC 60947-3) y capaz de cortar el arco. ${aislada ? 'Es exigido si hay más de 30 m entre la caja y el controlador, y el DPS si la Voc pasa de 250 V (9.6).' : 'En inversores string se acepta el seccionador que trae el inversor (6.3).'} Si hay caja de conexión (junction box), debe ser IP65 (IP54 bajo techo), resistente a la radiación UV, con el seccionador accionable desde fuera o con contratapa, y con su posición marcada.</p>
        ${ref(aislada
          ? 'ITG RIC N°9.1: tensión máxima (5.3), corrientes inversas (9.4), caja de conexión (9.6 y 9.7), sobrecorriente en CC (14.2 y 14.3), fusibles gPV (14.4), seccionadores (14.6) y DPS (14.7).'
          : 'RGR N°02/2024: tensión máxima (5.7), corrientes inversas y omisión de fusibles (9.4 y 9.8), caja de conexión (9.9 a 9.13), sobrecorriente en CC (14.5), fusibles gPV (14.6), seccionadores (14.8) y DPS tipo 2 (14.9).')}`;
    },
  },
  {
    id: 'fv-inversor', grupo: 'fv', icon: '🔌', titulo: 'Inversor', sub: 'Sobredimensionamiento, Voc y MPPT',
    fields: [
      modeloField('panel'),
      { id: 'Wp', label: 'Potencia del módulo (Wp)', def: '550', de: 'modeloPanel' },
      { id: 'Voc', label: 'Voc del módulo (V)', def: '49,6', de: 'modeloPanel' },
      { id: 'Vmp', label: 'Vmp del módulo (V)', def: '41,9', de: 'modeloPanel' },
      { id: 'Isc', label: 'Isc del módulo (A)', def: '14', de: 'modeloPanel' },
      { id: 'Imp', label: 'Impp del módulo (A)', hint: 'Corriente en el punto de máxima potencia. Sirve para ver si el inversor recorta la corriente de cada MPPT.', def: '13,13', de: 'modeloPanel' },
      { id: 'coefVoc', label: 'Coeficiente de temperatura de Voc (−%/°C)', hint: 'Escríbelo sin el signo. Típico 0,25 a 0,30.', def: '0,28', de: 'modeloPanel' },
      { id: 'coefP', label: 'Coeficiente de temperatura de Pmáx (−%/°C)', hint: 'Sin el signo. Se usa para estimar Vmp con temperatura. Típico 0,30 a 0,40.', def: '0,35', de: 'modeloPanel' },
      guardarField('modeloPanel'),
      { id: 'Tmin', label: 'Temperatura mínima del lugar (°C)', type: 'select', options: TEMPS_MIN, def: '-5' },
      { id: 'Tcel', label: 'Temperatura máxima de celda (°C)', type: 'select', options: [60, 65, 70, 75, 80].map((t) => [String(t), `${t} °C`]), def: '70', hint: 'En verano la celda llega a 65-75 °C.' },
      { id: 'Ns', label: 'Módulos en serie por string' },
      { id: 'Np', label: 'Strings por entrada MPPT', def: '1' },
      { id: 'nMppt', label: 'Entradas MPPT usadas', def: '1' },
      modeloField('inversor'),
      { id: 'Pac', label: 'Potencia nominal del inversor (kW CA)', de: 'modeloInv' },
      { id: 'Vmax', label: 'Tensión máxima de entrada CC (V)', def: '600', de: 'modeloInv' },
      { id: 'mpptMin', label: 'Rango MPPT mínimo (V)', de: 'modeloInv' },
      { id: 'mpptMax', label: 'Rango MPPT máximo (V)', de: 'modeloInv' },
      { id: 'ImaxMppt', label: 'Corriente máxima de entrada por MPPT (A)', hint: 'En la ficha, "Max. input current per MPPT".', de: 'modeloInv' },
      { id: 'IscMppt', label: 'Corriente de cortocircuito máxima por MPPT (A), opcional', hint: 'En la ficha, "Max. short-circuit current". Si la dejas vacía, la Isc se compara con la corriente máxima de entrada.', de: 'modeloInv' },
      guardarField('modeloInv'),
    ],
    ejemplo: { modeloPanel: 'ja-jam72s30-550', Wp: '550', Voc: '49,9', Vmp: '41,96', Isc: '14', Imp: '13,11', coefVoc: '0,275', coefP: '0,35', Tmin: '-5', Tcel: '70', Ns: '6', Np: '1', nMppt: '2', modeloInv: 'gw-min6000', Pac: '6', Vmax: '550', mpptMin: '80', mpptMax: '550', ImaxMppt: '13,5', IscMppt: '16,9' },
    ejemploTxt: '12 paneles JA Solar de 550 W en dos strings de 6, con un inversor Growatt MIN 6000TL-X de 6 kW y dos MPPT.',
    calc(v) {
      if (!v.Wp || !v.Voc || !v.Vmp || !v.Isc || !v.Ns || !v.Pac || !v.Vmax || !v.mpptMin || !v.mpptMax) return null;
      const r = FV.verificarInversor({ ...v, coefVoc: -Math.abs(v.coefVoc ?? 0.28), coefP: -Math.abs(v.coefP ?? 0.35), Tmin: v.Tmin ?? -5, Tcel: v.Tcel ?? 70, Np: v.Np || 1, nMppt: v.nMppt || 1 });
      const rat = r.ratio < 0.9 ? 'Inversor grande para los paneles' : r.ratio > 1.35 ? 'Muchos paneles para el inversor: habrá recorte en las horas de más sol' : 'Dentro de lo habitual (1,0 a 1,3)';
      return `<div class="big">${r.cumple ? 'Compatible' : 'No compatible'} ${ok(r.cumple)}</div>
        <table class="kv"><tr><td>Paneles</td><td>${r.n} · ${fmt(r.Pdc, 2)} kWp</td></tr>
        <tr><td>Relación kWp / kW del inversor</td><td>${fmt(r.ratio, 2)} ${ok(r.ok.ratio, 'Bien', 'Revisar')}</td></tr>
        <tr><td>Voc en frío (${fmt(v.Tmin ?? -5)} °C) ≤ ${fmt(v.Vmax)} V del inversor</td><td>${fmt(r.VocFrio, 0)} V ${ok(r.ok.vmax)}</td></tr>
        <tr><td>Voc en frío ≤ ${fmt(FV.VMAX_CC, 0)} V, el máximo en CC de la RGR N°02 (5.7)</td><td>${fmt(r.VocFrio, 0)} V ${ok(r.ok.limite)}</td></tr>
        <tr><td>Vmp en calor (${fmt(v.Tcel ?? 70)} °C) ≥ ${fmt(v.mpptMin)} V</td><td>${fmt(r.VmpCalor, 0)} V ${ok(r.ok.mpptMin)}</td></tr>
        <tr><td>Vmp en frío ≤ ${fmt(v.mpptMax)} V</td><td>${fmt(r.VmpFrio, 0)} V ${ok(r.ok.mpptMax)}</td></tr>
        ${r.ok.operacion == null ? '' : `<tr><td>Corriente de trabajo por MPPT (${fmt(v.Np || 1, 0)} × Impp) ≤ ${fmt(v.ImaxMppt)} A</td><td>${fmt(r.Iop, 2)} A ${ok(r.ok.operacion, 'Bien', 'Recorta')}</td></tr>`}
        ${r.ok.corriente == null ? '' : `<tr><td>Cortocircuito por MPPT (${fmt(v.Np || 1, 0)} × Isc) ≤ ${fmt(v.IscMppt || v.ImaxMppt)} A${v.IscMppt ? '' : ' <small>(corriente máx., falta la Isc máx.)</small>'}</td><td>${fmt(r.Ient, 2)} A ${ok(r.ok.corriente)}</td></tr>`}
        <tr><td>Módulos en serie posibles</td><td>${r.NsMin <= r.NsMax ? `de ${r.NsMin} a ${r.NsMax}` : 'Ninguno: cambia de inversor'}</td></tr></table>
        ${r.ok.operacion === false ? `<p class="warn-s">La corriente de trabajo de cada MPPT (${fmt(r.Iop, 2)} A) pasa la máxima del inversor (${fmt(v.ImaxMppt)} A): no es peligroso, pero el inversor la limita y en las horas de más sol se pierde algo de energía. Con paneles de menor corriente, o un inversor que admita más corriente por MPPT, se evita.</p>` : ''}
        ${QH.qhInversor({ r, Ns: v.Ns, Np: v.Np || 1, Isc: v.Isc, IscMppt: v.IscMppt, ImaxMppt: v.ImaxMppt, Wp: v.Wp, Pac: v.Pac })}
        <p class="note">${rat}. Revisa también la potencia CC máxima que admite el inversor en su ficha. Desde el 1 de enero de 2026 la SEC solo acepta en el TE4 inversores con protección contra arco eléctrico (AFCI, IEC 63027 o UL 1699B), o un AFCI externo como proyecto especial.</p>
        <p class="formula">V(T) = V · (1 + coef · (T − 25) / 100)</p>
        ${ref('RGR N°02/2024 (V11, con REX N°33.038/2025): máximo 1 kV en el lado de CC (5.7), rangos de entrada del inversor (24.3.21) y AFCI en inversores (12.4). Las autorizaciones SEC de inversores sin AFCI vencieron el 31-12-2025.')}`;
    },
  },
  {
    id: 'ev-cargador', grupo: 'ev', icon: '🚗', titulo: 'Cargador de vehículo eléctrico', sub: 'RIC N°15 · circuito, protección y diferencial',
    esquemas: ['cargador-modo3'],
    fields: [
      { id: 'modo', label: 'Modo de carga', type: 'select', options: [['3', EV.MODOS[3]], ['2', EV.MODOS[2]], ['4', EV.MODOS[4]], ['1', EV.MODOS[1]]], def: '3' },
      { id: 'save', label: 'Cargador', type: 'select', options: [...EV.SAVE_TIPICOS.map((x) => [x.id, x.nombre]), ['otro', 'Otro: ingresar datos de la placa']], def: '7.4', show: (v) => String(v.modo) === '3' },
      { id: 'In', label: 'Corriente nominal del equipo (A por fase)', hint: 'De la placa o ficha del cargador. En modo 2, la del enchufe (PCS).', show: (v) => String(v.modo) !== '3' || v.save === 'otro' },
      { ...sistemaField, show: (v) => String(v.modo) !== '3' || v.save === 'otro' },
      { id: 'L', label: 'Largo del circuito desde el tablero (m)' },
      { id: 'pctMax', label: 'Caída máxima para este circuito', type: 'select', options: [['3', '3 %'], ['5', '5 % (sumando el alimentador)']], def: '3' },
      { id: 'metodo', label: 'Método de instalación', type: 'select', options: Object.keys(D.AMPACIDAD[90]).map((k) => [k, D.METODOS[k]]), def: 'B1' },
      { id: 'temp', label: 'Temperatura ambiente (°C)', def: '30' },
      { id: 'protDC', label: '¿El cargador detecta fugas de CC de 6 mA?', type: 'seg', options: [['no', 'No o no sé'], ['si', 'Sí (RDC-DD integrado)']], def: 'no', show: (v) => String(v.modo) === '3' },
      { id: 'Ptotal', label: 'Potencia total de los cargadores del circuito o instalación (kW)', hint: 'Sobre 100 kW se permite diferencial de hasta 300 mA.', def: '0', show: (v) => Number(v.modo) >= 3 },
      { id: 'ubic', label: 'Ubicación del cargador', type: 'seg', options: [['interior', 'Interior'], ['exterior', 'Exterior']], def: 'exterior' },
      { id: 'servicio', label: 'Servicio', hint: 'Es recarga pública si la puede usar el público general, gratis o pagando, también en estacionamientos de hoteles, malls u oficinas (4.24 y 4.33).', type: 'select', options: Object.entries(EV.SERVICIOS_IRVE), def: 'vivienda' },
      { id: 'tablero', label: 'Conexión', type: 'seg', options: [['existente', 'A un tablero existente'], ['nuevo', 'Tablero general nuevo']], def: 'existente' },
      { id: 'Pexist', label: 'Potencia instalada donde se conecta, sin el cargador (kW), opcional', hint: 'Define si el tablero existente se revisa a la vista o con termografía (13.2.3).', show: (v) => v.tablero !== 'nuevo' },
    ],
    ejemplo: { modo: '3', save: '7.4', L: '18', pctMax: '3', metodo: 'B1', temp: '30', protDC: 'no', Ptotal: '7,4', ubic: 'exterior', servicio: 'vivienda', tablero: 'existente', Pexist: '6' },
    ejemploTxt: 'Cargador de pared de 7,4 kW en el estacionamiento de una casa, a 18 m del tablero.',
    calc(v) {
      const m = v.modo || 3;
      const t = m === 3 && v.save !== 'otro' ? EV.SAVE_TIPICOS.find((x) => x.id === String(v.save)) : null;
      const In = t ? t.In : v.In;
      const sistema = t ? t.sistema : v.sistema;
      if (!In) return null;
      const r = EV.circuitoRecarga({ modo: m, In, sistema, L: v.L || 0, metodo: v.metodo || 'B1', temp: v.temp ?? 30, pctMax: v.pctMax || 3, protDCIntegrada: v.protDC === 'si', Ptotal: v.Ptotal || 0 });
      if (!r) return null;
      const ex = EV.exigenciasIRVE({ modo: m, ubicacion: v.ubic, servicio: v.servicio, Ptotal: v.Ptotal || (r.tri ? Math.sqrt(3) * 380 * In : 220 * In) / 1000, Pexist: v.Pexist > 0 ? v.Pexist : null });
      const noVa = EV.modoNoPermitido({ modo: m, servicio: v.servicio, In });
      const calor = ex.termografia ? 'verificado con <b>termografía</b>, porque la instalación pasa de 10 kW' : ex.termografia == null ? 'verificado a la vista si la instalación es de menos de 10 kW, o con <b>termografía</b> si es de más' : 'verificado a la vista, porque la instalación no pasa de 10 kW';
      return `${noVa ? `<p class="warn">${noVa}</p>` : ''}<div class="big">${r.polos}P ${r.Iprot ?? '–'} A · ${r.S ? `${fmt(r.S)} mm²` : '–'}</div>
        <table class="kv">
          <tr><td>Corriente nominal del equipo</td><td>${fmt(r.I, 1)} A ${r.tri ? 'por fase (trifásico)' : '(monofásico)'}</td></tr>
          <tr><td>Protección termomagnética${m >= 3 ? ' (1,10 · In)' : ''}</td><td>${r.polos === 4 ? 'Tetrapolar' : 'Bipolar'} ${r.Iprot ?? '–'} A${m >= 3 ? ` (≥ ${fmt(r.Iajuste, 1)} A)` : ''}, curva C</td></tr>
          <tr><td>Protección diferencial</td><td>${r.dif.txt}</td></tr>
          <tr><td>Conductor (RIC N°04, 90 °C, método ${escH(v.metodo || 'B1')})</td><td>${r.S ? `${fmt(r.S)} mm² · soporta ${fmt(r.Iz, 0)} A` : 'Sobre la tabla'}</td></tr>
          ${r.caida ? `<tr><td>Caída de tensión (${fmt(v.L)} m) ≤ ${fmt(r.pctMax)} %</td><td>${fmt(r.caida.pct)} % ${ok(r.cumpleCaida)}</td></tr>` : ''}
          <tr><td>Conductor de protección</td><td>${fmt(r.Spe)} mm²</td></tr>
          <tr><td>Aislación mínima del conductor</td><td>${r.aislacion}</td></tr>
          ${ex.ip ? `<tr><td>Grado de protección ${m === 2 ? 'de la caja del cable de carga' : 'del cargador'} (${ex.refIp})</td><td>${ex.ip} · ${ex.ik}</td></tr>` : ''}
        </table>
        ${r.limita === 'caida' ? '<p class="note">La sección la fija la caída de tensión, no la corriente.</p>' : ''}
        ${r.caida && r.S ? QH.qhCaida({ sistema: r.tri ? 'tri' : 'mono', V: r.V, I: r.I, L: v.L, S: r.S, pct: r.caida.pct, pctMax: r.pctMax, lista: C.SECCIONES_MM2, tramo: 'circuito del cargador' }) : ''}
        <ul class="small">
          <li>Circuito exclusivo para cada cargador o enchufe de recarga, sin otros consumos (12.1 y 12.2). Mínimo 2,5 mm² (12.4).</li>
          <li>Protecciones en un tablero con puerta, cubierta y placa "Alimentación de infraestructura de recarga de vehículos eléctricos IRVE", identificadas también en el unilineal (8.3 y 8.4). Conexión a barras o borneras dedicadas, nunca derivando desde otro circuito (8.2).</li>
          <li>Dispositivos del tablero entre 0,45 y 2 m del piso${v.servicio === 'publico' ? ', o hasta 4 m con acceso seguro' : ''} (8.6). Tableros y cajas a la intemperie: todos los cables entran por abajo, salvo que estén bajo techo sin riesgo de lluvia (8.5).</li>
          <li>Todo el cable canalizado, salvo el cable de salida del cargador (10.3). No compartas ductos de CC con CA (10.6). Donde circulan vehículos, tubos de compresión 5 e impacto 4 (10.9, tabla 15.2). En el exterior de la zona costera, hasta 10 km del borde, los tubos metálicos van con protección alta contra la corrosión, código 4 (5.12 y nota de la tabla 15.2).</li>
          ${m >= 3 ? '<li>La protección general de los circuitos de recarga y la de cada cargador van respaldadas por un estudio de coordinación y selectividad (12.6.5).</li>' : ''}
          ${v.tablero === 'nuevo' ? '<li><b>Tablero general nuevo</b> entre el medidor y la instalación, con una protección general omnipolar para el empalme, una para la instalación existente y una omnipolar para la IRVE: bipolar en monofásico, tetrapolar en trifásico (13.3.1 y 13.3.2). Si la instalación existente no tiene diferenciales en todos sus circuitos, agrega uno de 300 mA como máximo aguas abajo de su protección (13.3.3). El alimentador entre los dos tableros va continuo; si no se puede, con una sola unión (13.3.4).</li>' : `<li><b>Tablero existente:</b> todos sus circuitos con diferencial (en instalaciones inscritas antes del DS N°8, al menos los de enchufes), conductores protegidos contra sobrecarga y tablero sin puntos calientes, ${calor} (13.2). Criterio: esos 10 kW se comparan con la suma de la instalación y los cargadores.</li>`}
          <li>Puesta a tierra según RIC N°06, todas las partes metálicas conectadas. Si usas la tierra existente, mídela con caída de potencial o pinza y verifica que cumple con la IRVE (11.5 a 11.7).</li>
          ${m >= 3 ? `<li>Cargador a más de 10 cm del suelo y a no más de 5 m de la entrada de carga del vehículo; iluminación mínima de ${ex.lux} lux en el suelo (15.1 a 15.3). Conectores entre 1 y 1,3 m del piso si va en muro, o entre 0,6 y 1,3 m si es tótem (15.4).</li>
          <li>Soporte para que el cable no toque el suelo (15.6), y protección contra golpes de vehículos: ubicación sin riesgo, topes o barreras (15.8).</li>
          <li>Cargador autorizado por la SEC (16.1) y con placa de sus parámetros eléctricos (18.2).</li>` : `<li>Iluminación mínima de ${ex.lux} lux en el suelo (15.1).${v.ubic === 'interior' ? '' : ` Enchufe a la intemperie: ${v.servicio === 'vivienda' ? 'IP44 bajo alero o IP54 si recibe lluvia (RIC N°10, 5.2.4)' : 'IPX4 como mínimo (RIC N°11, 5.6.4)'}.`}</li>`}
          ${ex.conector ? `<li>Conectores: ${ex.conector}.</li>` : ''}
          ${ex.dps ? '<li>DPS tipo 2 como mínimo (IEC 61643-11) en el tablero de los cargadores o en cada cargador (12.7).</li>' : ''}
          ${ex.parada ? `<li>Aviso de desconexión remota, o botón de parada de emergencia visible y accesible (${ex.parada}).</li>` : ''}
          ${ex.extra.map((t) => `<li>${t}</li>`).join('')}
          ${ex.sgcRemoto ? `<li>Sobre 100 kW los cargadores deben poder gestionar su potencia a distancia con un sistema de gestión de carga, SGC (${ex.sgcRemoto}).</li>` : ''}
          ${m === 2 ? '<li>Modo 2: el cable de carga (IC-CPD) trae su propio diferencial de 30 mA sensible a CC de 6 mA. En enchufe doméstico (tipo L o F) su corriente no puede pasar de 10 A (16.2). El cable de carga va autorizado por la SEC (16.1).</li>' : ''}
          <li>El proyecto lo hace un instalador autorizado de ${ex.instalador} (5.14).</li>
        </ul>
        <p><a class="linkbtn" href="#/verificacion/nueva?tipo=irve">🔌 Hacer el informe de pruebas del cargador (RIC N°15 y N°19) ›</a></p>
        <p><a class="linkbtn" href="#/ev-te6">📝 Varios cargadores: alimentador y trámite TE6 ›</a></p>
        <p><a class="linkbtn" href="#/v2g">🔁 Si el cargador también inyecta a la red (V2G) ›</a></p>
        ${ref(`RIC N°15 (2024), puntos ${r.dif.ref}, 5.14, 8, 10 a 13, ${v.servicio === 'publico' ? '14.3' : v.servicio === 'edificio' ? '14.2' : '14.1'}, 15, ${m === 4 ? '16.4' : m === 2 ? '16.2' : '16.3'} y 18.`)}`;
    },
  },
  {
    id: 'ev-te6', grupo: 'ev', icon: '📝', titulo: 'Alimentador y trámite TE6', sub: 'RIC N°15 tabla 15.1 · errores frecuentes SEC',
    fields: [
      { id: 'tipo', label: 'Tipo de instalación', type: 'select', options: opts(EV.DEMANDA_IRVE), def: 'privado' },
      { id: 'nSave', label: 'Cantidad de cargadores (SAVE)', def: '1' },
      { id: 'kWSave', label: 'Potencia configurada de cada cargador (kW)', def: '7,4' },
      { id: 'kWPcs', label: 'Potencia total de enchufes de recarga modo 1 y 2 (kW)', def: '0' },
      { id: 'sgc', label: '¿Tiene sistema de gestión de carga (SGC)?', type: 'seg', options: [['no', 'No'], ['si', 'Sí']], def: 'no' },
      { id: 'fGestion', label: 'Factor de gestión mínimo del SGC (0 a 1)', def: '1', show: (v) => v.sgc === 'si' },
      { id: 'kWExist', label: 'Potencia instalada existente en el mismo empalme (kW)', hint: 'En el TE6 se declara aparte como potencia existente.', def: '0' },
      sistemaField,
      { id: 'L', label: 'Largo del alimentador (m)' },
    ],
    ejemplo: { tipo: 'privado', nSave: '6', kWSave: '7,4', kWPcs: '0', sgc: 'si', fGestion: '0,5', kWExist: '0', sistema: 'tri', L: '40' },
    ejemploTxt: 'Seis cargadores de 7,4 kW en los estacionamientos de un edificio, con gestión de carga, alimentador trifásico de 40 m.',
    calc(v) {
      if (!v.nSave || !v.kWSave) return null;
      const kWSave = v.nSave * v.kWSave;
      const d = EV.demandaIRVE({ tipo: v.tipo, kWSave, kWPcs: v.kWPcs || 0, sgc: v.sgc === 'si', fGestion: Math.min(1, Math.max(0, v.fGestion ?? 1)) });
      const a = EV.alimentadorIRVE({ kW: d.demanda, sistema: v.sistema, L: v.L || 0 });
      return `<div class="big">${fmt(d.demanda, 1)} kW de demanda</div>
        <table class="kv">
          <tr><td>Potencia instalada de la IRVE (7.5)</td><td>${fmt(d.instalada, 1)} kW</td></tr>
          ${d.tramos.map((t) => `<tr><td>${t.hasta ? `Tramo hasta ${fmt(t.hasta)} kW` : 'Cargadores'}</td><td>${fmt(t.kW, 1)} kW × ${fmt(t.f)}</td></tr>`).join('')}
          <tr><td>Corriente del alimentador</td><td>${fmt(a.I, 1)} A</td></tr>
          <tr><td>Protección del alimentador</td><td>${a.polos}P ${a.In ?? '–'} A</td></tr>
          <tr><td>Alimentador de cobre (mín. 4 mm², 9.2)</td><td>${a.S ? `${fmt(a.S)} mm²` : '–'}</td></tr>
          ${a.caida ? `<tr><td>Caída del alimentador (${fmt(v.L)} m) ≤ 3 %</td><td>${fmt(a.caida.pct)} % ${ok(a.caida.pct <= 3)}</td></tr>` : ''}
          <tr><td>Empalme: IRVE + existente</td><td>${fmt(d.instalada + (v.kWExist || 0), 1)} kW</td></tr>
        </table>
        ${a.caida && a.S ? QH.qhCaida({ sistema: v.sistema, V: v.sistema === 'tri' ? 380 : 220, I: a.I, L: v.L, S: a.S, pct: a.caida.pct, pctMax: 3, lista: C.SECCIONES_MM2, tramo: 'alimentador' }) : ''}
        ${d.demanda > d.instalada + 1e-9 ? `<p class="note">La demanda del alimentador (${fmt(d.demanda, 1)} kW) sale mayor que la potencia instalada con SGC (${fmt(d.instalada, 1)} kW) y no es un error: la potencia instalada (7.5) usa el factor de gestión mínimo del SGC y es la que define el empalme, pero el alimentador se dimensiona con los factores de la tabla 15.1 (9.4.1), cada uno con su mínimo por tramo.</p>` : ''}
        ${v.sgc === 'si' ? '<p class="note">Con SGC se aplican como mínimo los factores de la tabla 15.1 (se usa el menor de cada rango). Sin SGC el factor es 1. Los subalimentadores van con factor 1 (9.4.2).</p>' : '<p class="note">Sin sistema de gestión de carga el factor de demanda es 1 (9.4.1).</p>'}
        ${v.tipo === 'terminal' ? `<h4>Electroterminal o centro de carga (RIC N°15, 14.4)</h4>
        <ul class="small">
          <li>Manual de operación, manual de mantenimiento preventivo, protocolo de emergencia y datos de contacto (14.4.3).</li>
          <li>Transporte público: respaldo de energía ante cortes de la red, dimensionado con criterios del operador (14.4.4), y cargadores repartidos entre los transformadores según la capacidad de cada uno (14.4.6).</li>
          <li>Transporte público con más de 1 MW de cargadores: dos transformadores como mínimo, y la falla de uno no puede afectar a más de la mitad de los cargadores, salvo que haya un respaldo de emergencia del 100 % (14.4.5).${d.instalada > 1000 ? ` <b>Aquí aplica: ${fmt(d.instalada, 0)} kW.</b>` : ''}</li>
          <li>Factibilidad técnica de suministro ante la distribuidora, según el Título 5-1 de la norma técnica de distribución (14.4.7).</li>
        </ul>` : ''}
        <h4>Antes de declarar el TE6 (errores frecuentes de la SEC)</h4>
        <ul class="small">
          <li>Declara en el e-Declarador de la SEC con tus datos de instalador (correo, teléfono y dirección) al día.</li>
          <li>Si la instalación ya tiene un TE6 inscrito, no hagas una declaración nueva: usa la de instalación existente.</li>
          <li>"Unitaria" es uno o varios cargadores en la misma ubicación y número de cliente; "Múltiple", varios cargadores en un recinto, por ejemplo cada estacionamiento con su empalme.</li>
          <li>La potencia total declarada debe ser igual al cuadro de cargas del plano. La potencia existente del empalme (${fmt(v.kWExist || 0, 1)} kW) se declara aparte.</li>
          <li>En servicios comunes de edificios adjunta la autorización firmada por la administración o el comité, con la energía y potencia que agrega la IRVE. Si se supera la capacidad del empalme y no se cambia, un SGC debe impedirlo (RIC N°15, 7.3).</li>
          <li>El proyecto de cargadores en CC (modo 4) lo hace un instalador clase A o B; en modo 1, 2 o 3, clase A, B, C o D según la potencia y la tensión (RIC N°15, 5.14).</li>
          <li>Usa solo cargadores autorizados por la SEC y copia marca, modelo, tipo de diferencial, conectores y protocolo tal como están en su resolución.</li>
          <li>Si necesitas empalme nuevo o aumento de capacidad, pide antes la factibilidad técnica a la distribuidora.</li>
          <li>Lo que más se sanciona en terreno: datos falsos o erróneos, conductores subdimensionados (protección a 1,10 · In), diferenciales que no operan o son del tipo incorrecto y partes metálicas sin tierra.</li>
        </ul>
        <p><a class="linkbtn" href="#/ev-cargador">🚗 Circuito, protección y diferencial de cada cargador ›</a></p>
        <p><a class="linkbtn" href="#/v2g">🔁 Cargadores que inyectan a la red (V2G) ›</a></p>
        ${ref('RIC N°15 (2024), puntos 7.5, 9.2, 9.4 y 14.4, tabla N°15.1. Guía SEC de buenas y malas prácticas TE6.')}`;
    },
  },
  {
    id: 'bess', grupo: 'bess', icon: '🔋', titulo: 'Baterías: ubicación y banco', sub: 'RGR N°06/2024 · tensión, kWh, módulos',
    fields: [
      { id: 'quimica', label: 'Tecnología', type: 'seg', options: Object.entries(BESS.QUIMICAS), def: 'litio' },
      { id: 'ubicacion', label: 'Ubicación', type: 'select', options: Object.entries(BESS.UBICACIONES), def: 'exterior' },
      { id: 'intemperie', label: '¿Queda a la intemperie?', type: 'seg', options: [['no', 'No'], ['si', 'Sí']], def: 'no', show: (v) => v.ubicacion === 'exterior' },
      { id: 'kWh', label: 'Capacidad nominal (kWh)', hint: 'Litio: la que indica el fabricante. Plomo ácido: capacidad C10 por la tensión nominal del banco.' },
      { id: 'Vbanco', label: 'Tensión nominal del banco (V CC)', def: '51,2' },
      { id: 'Pnom', label: 'Potencia nominal del inversor (W)', show: (v) => v.quimica === 'litio' },
      { id: 'Ppeak', label: 'Potencia peak del inversor (W), opcional', show: (v) => v.quimica === 'litio' },
      { id: 'Idc', label: 'Corriente de descarga continua por módulo (A)', show: (v) => v.quimica === 'litio' },
      { id: 'Idp', label: 'Corriente peak de descarga por módulo (A), opcional', show: (v) => v.quimica === 'litio' },
    ],
    ejemplo: { quimica: 'litio', ubicacion: 'interior', intemperie: 'no', kWh: '10,24', Vbanco: '51,2', Pnom: '5000', Ppeak: '10000', Idc: '100', Idp: '200' },
    ejemploTxt: 'Dos baterías de litio de 5,12 kWh (51,2 V) en el lavadero, con inversor híbrido de 5 kW.',
    calc(v) {
      if (!v.kWh && !v.Vbanco) return null;
      const r = BESS.resumenBESS({ quimica: v.quimica, kWh: v.kWh, Vbanco: v.Vbanco, ubicacion: v.ubicacion, intemperie: v.ubicacion === 'exterior' && v.intemperie === 'si' });
      const lista = (l) => `<ul class="small">${l.map((a) => `<li>${a.t} (${a.p})</li>`).join('')}</ul>`;
      const mp = v.quimica === 'litio' && v.Pnom && v.Idc ? BESS.modulosParalelo({ Pnom: v.Pnom, Ppeak: v.Ppeak, Vbanco: v.Vbanco, Idc: v.Idc, Idp: v.Idp }) : null;
      return `<div class="big">${r.ubic.permitido ? 'Ubicación permitida' : 'Ubicación no permitida'} ${ok(r.ubic.permitido, 'Cumple', 'No cumple')}</div>
        <table class="kv">
          ${r.util != null ? `<tr><td>Energía utilizable (DoD ${fmt(r.dod * 100, 0)} %)</td><td>${fmt(r.util, 2)} kWh</td></tr>` : ''}
          ${r.utilRecomendada != null ? `<tr><td>Recomendado para larga vida (DoD 50 %)</td><td>${fmt(r.utilRecomendada, 2)} kWh</td></tr>` : ''}
          ${r.tension ? `<tr><td>Tensión del banco</td><td>${fmt(v.Vbanco)} V CC</td></tr>` : ''}
          ${mp ? `<tr><td>Corriente del inversor (P / ${fmt(mp.V, 1)} V)</td><td>${fmt(mp.Inom, 1)} A${mp.Ipeak ? ` · peak ${fmt(mp.Ipeak, 1)} A` : ''}</td></tr>
          <tr><td>Módulos en paralelo mínimos</td><td>${mp.n ?? '–'}</td></tr>` : ''}
        </table>
        ${!r.ubic.permitido ? QH.caja({
          que: `${r.ubic.motivos.join(', y ')}.`,
          pasos: [
            v.quimica !== 'litio' ? '<b>El banco de plomo ácido va fuera de la vivienda</b>: en un muro exterior, una bodega o garaje separado de la zona habitable, una sala de acceso restringido (paredes RF120) o una caseta o gabinete exclusivo.' : '',
            v.quimica === 'litio' && v.kWh > 20 ? `<b>Deja dentro de la vivienda 20 kWh como máximo</b> (tienes ${fmt(v.kWh)} kWh) y el resto en una ubicación exterior, o instala todo el banco fuera.` : '',
            'Elige la nueva ubicación arriba y revisa las exigencias que aparecen para ella.',
          ],
          ref: 'RGR N°06/2024, puntos 8.5.2 y 8.6 a 8.8.',
        }) : ''}
        ${r.tension ? `<p class="${r.tension.id === 'at' ? 'warn-s' : 'note'}">${r.tension.txt}.</p>` : ''}
        ${r.ubic.mayor.length ? `<h4>Por tener más de ${BESS.LIMITE_KWH[v.quimica]} kWh</h4>${lista(r.ubic.mayor)}` : ''}
        <h4>Exigencias de esta ubicación</h4>
        ${lista(r.ubic.avisos)}
        <h4>En cualquier ubicación</h4>
        ${lista(r.ubic.comunes)}
        <h4>Nunca instalar</h4>
        ${lista(r.ubic.restringidas)}
        <h4>Conexión, montaje y rotulación</h4>
        ${lista(r.electricas)}
        <p class="note">Entre paréntesis va el punto de la RGR N°06. Respeta las cantidades máximas en serie y paralelo del fabricante. Programa en el inversor la profundidad de descarga: litio 90 % y plomo ácido 80 % como máximo (anexo D; en litio, salvo que el fabricante indique otra). En el TE4 se declara junto con la generación (RGR N°01/2024). La RGR N°06 cubre plomo ácido VRLA y litio: otra tecnología se presenta como proyecto especial (5.12 y 5.13).</p>
        ${ref('RGR N°06/2024 v4 (REX N°33.038/2025), puntos 5.9, 7 a 13 y 15, y anexo D.')}`;
    },
  },
  {
    id: 'bess-plomo', grupo: 'bess', icon: '🌬️', titulo: 'Baterías de plomo: carga y ventilación', sub: 'RGR N°06 anexos C y D',
    fields: [
      { id: 'C10', label: 'Capacidad C10 de cada batería o celda (Ah)' },
      { id: 'nSerie', label: 'Baterías o celdas en serie', def: '4' },
      { id: 'nParalelo', label: 'Ramas en paralelo', def: '1' },
      { id: 'nCeldas', label: 'Celdas de 2 V en serie (una rama)', hint: 'Una batería de 12 V tiene 6 celdas. Las ramas en paralelo ya se cuentan en la capacidad.', def: '24' },
      { id: 'igas', label: 'Tipo y estado de carga', type: 'select', options: Object.entries(BESS.IGAS).map(([k, x]) => [k, `${x.nombre} · ${x.v} mA/Ah`]), def: 'vrla_boost' },
      { id: 'vAire', label: 'Velocidad del aire en las aberturas (m/s)', def: '0,1' },
      { id: 'Vabs', label: 'Tensión de absorción por batería (V), opcional', hint: 'De la ficha del fabricante.' },
      { id: 'Vflot', label: 'Tensión de flotación por batería (V), opcional' },
      { id: 'comp', label: 'Compensación por temperatura por batería (mV/°C), opcional' },
    ],
    ejemplo: { C10: '200', nSerie: '4', nParalelo: '1', nCeldas: '24', igas: 'vrla_boost', vAire: '0,1', Vabs: '14,4', Vflot: '13,6', comp: '-18' },
    ejemploTxt: 'Banco de 48 V con cuatro baterías VRLA de 12 V y 200 Ah en serie.',
    calc(v) {
      if (!v.C10) return null;
      const c = BESS.cargaPlomo({ C10: v.C10, nParalelo: v.nParalelo || 1, nSerie: v.nSerie || 1, Vabs: v.Vabs, Vflot: v.Vflot, compMv: v.comp });
      const g = BESS.IGAS[v.igas] ?? BESS.IGAS.vrla_boost;
      const ve = v.nCeldas ? BESS.ventilacionPlomo({ nCeldas: v.nCeldas, C10: c.C, Igas: g.v, vAire: v.vAire || 0.1 }) : null;
      const kWh = v.nCeldas ? (c.C * v.nCeldas * 2) / 1000 : null;
      const amin = BESS.aberturaMinima(kWh);
      return `<div class="big">Carga máx. ${fmt(c.Imax, 1)} A${ve ? ` · ${fmt(ve.Q, 2)} m³/h` : ''}</div>
        <table class="kv">
          <tr><td>Capacidad C10 del banco</td><td>${fmt(c.C, 0)} Ah</td></tr>
          <tr><td>Corriente de carga máxima (2 · I10, si el fabricante no indica)</td><td>${fmt(c.Imax, 1)} A</td></tr>
          ${c.Vabs ? `<tr><td>Absorción del banco</td><td>${fmt(c.Vabs, 2)} V</td></tr>` : ''}
          ${c.Vflot ? `<tr><td>Flotación del banco</td><td>${fmt(c.Vflot, 2)} V</td></tr>` : ''}
          ${c.comp ? `<tr><td>Compensación del banco</td><td>${fmt(c.comp, 0)} mV/°C</td></tr>` : ''}
          ${ve ? `<tr><td>Caudal de ventilación (H₂ bajo 2 %)</td><td>${fmt(ve.Q, 3)} m³/h</td></tr>
          <tr><td>Área de cada abertura (entrada y salida), anexo C</td><td>${fmt(ve.A, 0)} cm²</td></tr>
          <tr><td>Energía nominal del banco (C10 × tensión)</td><td>${fmt(kWh, 1)} kWh</td></tr>` : ''}
          ${amin ? `<tr><td>Apertura mínima si el fabricante no da instrucciones (${amin.p})</td><td>${amin.cm2} cm²</td></tr>` : ''}
        </table>
        ${g.fueraRGR ? '<p class="warn-s">La RGR N°06 solo cubre plomo ácido regulado por válvula (VRLA) y litio (5.3). Un banco de baterías abiertas se presenta a la SEC como proyecto especial (5.12 y 5.13).</p>' : ''}
        ${amin && ve.A > amin.cm2 ? `<p class="note">Criterio: usa la mayor de las dos aberturas, ${fmt(ve.A, 0)} cm².</p>` : ''}
        ${kWh > BESS.LIMITE_KWH.plomo ? '<p class="warn-s">Con más de 40 kWh el banco va en un lugar cerrado solo para mantenimiento, con evaluación de peligros, memoria de ventilación, sensor de flujo, detección de humo, iluminación de emergencia, extintor y alarma (7.1 y 7.10).</p>' : ''}
        ${c.paraleloMal ? '<p class="warn-s">La RGR N°06 indica no conectar baterías de plomo en paralelo: usa celdas OPzV de 2 V en serie o cambia a litio.</p>' : ''}
        ${ve ? `<p class="formula">Q = 49 · ${fmt(ve.q * 1000, 3)}·10⁻³ · 5 · ${fmt(v.nCeldas, 0)} celdas · ${g.v} mA/Ah · ${fmt(c.C, 0)} Ah · 10⁻³ · A = Q / (3600 · v) · 10⁴</p>` : ''}
        <p class="note">Las VRLA no se ecualizan: deja la tensión de ecualización igual a la de absorción. Profundidad de descarga máxima 80 %, recomendada 50 %. En una sala, paredes RF120 para plomo ácido (8.7.5). La ventilación que indica el fabricante manda; este cálculo sirve cuando no la entrega.</p>
        ${ref('RGR N°06/2024 v4, puntos 7.9 y 7.10.2, anexo C (ventilación) y anexo D 4.2 a 4.6 (carga). Valores de Igas típicos de IEC 62485-2.')}`;
    },
  },
  {
    id: 'clima', grupo: 'clima', icon: '❄️', titulo: 'Aire acondicionado', sub: 'BTU y potencia eléctrica',
    fields: [
      { id: 'area', label: 'Superficie del recinto (m²)' },
      { id: 'alto', label: 'Altura del cielo (m)', def: '2,5' },
      { id: 'sol', label: 'Sol y aislación', type: 'seg', options: [['bajo', 'Sombra'], ['normal', 'Normal'], ['alto', 'Mucho sol']], def: 'normal' },
      { id: 'personas', label: 'Personas habitualmente', def: '2' },
      { id: 'equiposW', label: 'Equipos que generan calor (W)', hint: 'Computadores, TV, iluminación incandescente, cocina. 0 si no hay.', def: '0' },
      { id: 'eer', label: 'Tipo de equipo', type: 'select', options: [['3.2', 'Inverter (EER ≈ 3,2)'], ['2.8', 'On/Off (EER ≈ 2,8)'], ['4', 'Inverter alta eficiencia (EER ≈ 4)']], def: '3.2' },
      sistemaField,
      { id: 'V', label: 'Tensión (V)', def: '220' },
    ],
    ejemplo: { area: '25', alto: '2,5', sol: 'alto', personas: '4', equiposW: '300', eer: '3.2', sistema: 'mono', V: '220' },
    ejemploTxt: 'Living de 25 m² con mucho sol, 4 personas y un TV con computador (300 W).',
    calc(v) {
      if (!v.area || !v.V) return null;
      const r = C.climatizacion({ area: v.area, alto: v.alto || 2.5, sol: v.sol, personas: v.personas ?? 2, equiposW: v.equiposW || 0, eer: Number(v.eer) || 3.2, V: v.V, sistema: v.sistema });
      return `<div class="big">${r.equipo ? `${fmt(r.equipo, 0)} BTU/h` : 'Sobre 60.000 BTU/h'}</div>
        <table class="kv"><tr><td>Carga estimada</td><td>${fmt(r.BTU, 0)} BTU/h</td></tr>
        <tr><td>Equipo comercial</td><td>${r.equipo ? `${fmt(r.equipo, 0)} BTU/h · ${fmt(r.TR, 2)} TR` : 'Usa varios equipos o un sistema central'}</td></tr>
        <tr><td>Capacidad de frío</td><td>${fmt(r.Wfrio / 1000, 2)} kW · ${fmt(r.kcal, 0)} kcal/h</td></tr>
        <tr><td>Potencia eléctrica estimada</td><td>${fmt(r.Pel, 0)} W</td></tr>
        <tr><td>Corriente estimada</td><td>${fmt(r.I, 1)} A</td></tr>
        <tr><td>Conductor para 1,25 · I</td><td>${fmt(r.Idis, 1)} A, mínimo 2,5 mm²</td></tr>
        <tr><td>Protección sugerida</td><td>${r.In ? `${r.In} A` : '–'} o la que indique la placa del equipo</td></tr></table>
        <p class="formula">BTU/h = m² · (${C.BTU_M2[v.sol] ?? 600} BTU/m²) · altura/2,5 + 600 por persona sobre 2 + W de equipos · 3,412</p>
        <ul><li>Circuito exclusivo de climatización, separado de alumbrado y enchufes (7.1.2).</li>
          <li>Protección termomagnética y diferencial (7.4.5 y 7.6.5.4).</li>
          <li>Equipos de más de 1 kW con interruptor incorporado o conectados desde un tablero de comando (7.2.8).</li>
          <li>Un circuito de enchufes para dos o más equipos es de 16, 20, 25 o 32 A; un equipo que necesite más se alimenta desde un tablero de comando (7.3.1 y 7.3.3).</li>
          <li>Desconexión a la vista del equipo o en su frente; sirve la termomagnética del circuito si queda a la vista y es fácil de alcanzar (7.4.1 y 7.4.2).</li>
          <li>Conductor para al menos 1,25 veces la corriente del circuito y mínimo 2,5 mm² (7.3.4).</li></ul>
        <p class="note">Es una estimación rápida para recintos residenciales y oficinas. Usa los datos de la placa del equipo (corriente y potencia) para el circuito definitivo.</p>
        ${ref('RIC N°07, sección 7 (climatización).')}`;
    },
  },
  {
    id: 'ip', grupo: 'ref', icon: '☂️', titulo: 'Grado IP', sub: 'Polvo y agua · RIC N°04 anexo 4.1',
    fields: [
      { id: 'd1', label: 'Primera cifra: sólidos y polvo', type: 'select', options: [['X', 'X · no especificada'], ...Object.keys(REF.IP_SOLIDOS).map((k) => [k, `${k} · ${REF.IP_SOLIDOS[k].split(':')[0].split('.')[0]}`])], def: '4' },
      { id: 'd2', label: 'Segunda cifra: agua', type: 'select', options: [['X', 'X · no especificada'], ...Object.keys(REF.IP_AGUA).map((k) => [k, `${k} · ${REF.IP_AGUA[k].split('(')[0].split('.')[0]}`])], def: '4' },
    ],
    ejemplo: { d1: '6', d2: '5' }, ejemploTxt: 'Foco LED marcado IP65.',
    calc(v) {
      const d1 = String(v.d1 ?? 'X'); const d2 = String(v.d2 ?? 'X');
      const ip = `IP${d1}${d2}`;
      const filas = REF.IP_EXIGENCIAS.map((e) => { const c = REF.cumpleIP(ip, e.ip); return `<tr><td>${e.donde}<small class="min"> · ${e.ref}</small></td><td><b>${e.ip}</b> ${c.revisar ? '<span class="badge warn">Revisar</span>' : ok(c.cumple, 'Sirve', 'No')}</td></tr>`; }).join('');
      return `<div class="big">${ip}</div>
        <table class="kv"><tr><td>Sólidos (${d1})</td><td>${d1 === 'X' ? 'No especificada' : REF.IP_SOLIDOS[d1]}</td></tr>
        <tr><td>Agua (${d2})</td><td>${d2 === 'X' ? 'No especificada' : REF.IP_AGUA[d2]}</td></tr></table>
        <h4>Dónde lo exigen los pliegos</h4>
        <table class="kv ipx">${filas}</table>
        <p class="note">Las cifras de agua 7 y 8 (inmersión) no incluyen por sí solas la protección contra chorros (5 y 6): el equipo debe venir marcado con ambas, por ejemplo IP65/IP67. ${REF.IP_LETRAS}</p>
        ${ref('RIC N°04, anexo 4.1 (tablas A4.1.1 a A4.1.5).')}`;
    },
  },
  ...calcsTerreno({ fmt, ok, ref }),
  ...calcsProtecciones({ fmt, ok, ref }),
  ...calcsRespaldo({ fmt, ok, ref }),
  ...calcsCalidad({ fmt, ok, ref }),
  ...calcsCctv({ fmt, ok, ref }),
  ...calcsElectrodos({ fmt, ok, ref }),
  ...calcsBandejas({ fmt, ok, ref }),
  ...calcsAutomatizacion({ fmt, ok, ref }),
  ...calcsFundamentos({ fmt, ok, ref }),
  ...calcsSeguridad({ fmt, ok, ref }),
  ...calcsCompensacion({ fmt, ok, ref }),
  ...calcsGrupoMotores({ fmt, ok, ref, secLabel }),
  ...calcsV2G({ fmt, ref }),
  ...calcsMedico({ fmt, ok, ref, secLabel }),
];

// ---------- Referencias rápidas (tablas sin datos que ingresar) ----------
const swatch = (css) => `<span class="sw" style="background:${css.length > 1 ? `repeating-linear-gradient(135deg, ${css[0]} 0 6px, ${css[1]} 6px 12px)` : css[0]}"></span>`;
const REFS = [
  {
    id: 'motor-checklist', grupo: 'motores', icon: '✅', titulo: 'Checklist de mantenimiento', sub: 'Motores y partidores · RIC N°07 y N°17',
    html: () => {
      const marcados = state['motor-checklist'] || {};
      const total = M.CHECKLIST_MOTOR.reduce((a, s) => a + s.items.length, 0);
      const hechos = Object.values(marcados).filter(Boolean).length;
      return `<section class="result checklist">
        <p class="note">Marca cada punto a medida que lo revisas. Queda guardado en el teléfono hasta que toques <i>Empezar otra revisión</i>.</p>
        <div class="big" id="ck-cont">${hechos} de ${total}</div>
        ${M.CHECKLIST_MOTOR.map((s, i) => `<h4>${s.titulo}</h4>${s.items.map(([t, r], j) => `<label class="ck"><input type="checkbox" data-ck="${i}-${j}" ${marcados[`${i}-${j}`] ? 'checked' : ''}><span>${t}${r ? `<small class="min">📘 ${r}</small>` : ''}</span></label>`).join('')}`).join('')}
        <div class="actions"><button type="button" id="ck-reset" class="ghost">Empezar otra revisión</button></div>
        ${ref('RIC N°17 (operación y mantenimiento) y RIC N°07 (instalación de equipos). Sigue siempre el manual del fabricante.')}</section>`;
    },
    despues(el, rehacer) {
      el.addEventListener('change', (e) => {
        const k = e.target.dataset.ck;
        if (!k) return;
        state['motor-checklist'] ??= {};
        state['motor-checklist'][k] = e.target.checked;
        save();
        const total = M.CHECKLIST_MOTOR.reduce((a, s) => a + s.items.length, 0);
        $('#ck-cont').textContent = `${Object.values(state['motor-checklist']).filter(Boolean).length} de ${total}`;
      });
      $('#ck-reset').onclick = (e) => {
        if (e.target.dataset.conf !== '1') { e.target.dataset.conf = '1'; e.target.textContent = 'Toca otra vez para desmarcar todo'; return; }
        delete state['motor-checklist']; save(); rehacer();
      };
    },
  },
  {
    id: 'motor-conexiones', grupo: 'motores', icon: '🔌', titulo: 'Conexiones y planos de mando', sub: 'Bornes Y/Δ, Dahlander, contactos y letras',
    html: () => `<section class="result">
      <h4>Bornera del motor trifásico (6 bornes)</h4>
      <table class="grid"><tr><th>Conexión</th><th>Puentes</th><th>Red a</th></tr>
      <tr><td><b>Estrella (Y)</b></td><td>U2 – V2 – W2 unidos. La red entra a U1, V1, W1.</td><td>La tensión mayor de la placa</td></tr>
      <tr><td><b>Triángulo (Δ)</b></td><td>U1–W2, V1–U2, W1–V2. La red entra a U1, V1, W1.</td><td>La tensión menor de la placa</td></tr></table>
      <ul><li>Placa 220/380 V Δ/Y: en red de 380 V va en <b>estrella</b>. No sirve para partida estrella-triángulo.</li>
        <li>Placa 380/660 V Δ/Y: en red de 380 V va en <b>triángulo</b>. Sirve para partida estrella-triángulo.</li>
        <li>Para invertir el giro se intercambian dos fases cualquiera de la alimentación.</li>
        <li>En bornes antiguos: U-V-W = X-Y-Z o 1-2-3 / 4-5-6.</li></ul>
      <h4>Esquemas de placa de bornes</h4>
      <p class="note">Las pletinas van en color bronce y los bornes punteados quedan libres. Los conductores de red llevan el color del RIC N°04, 5.32 (L1 azul, L2 negro, L3 rojo). Las marcas son las de la IEC 60034-8: en los motores de dos velocidades la cifra va antes de la letra y crece con la velocidad (1U, 1V, 1W baja; 2U, 2V, 2W alta). La posición física de los bornes de dos velocidades cambia según el fabricante: guíate por las marcas y por el esquema de la tapa de la caja de bornes.</p>
      ${htmlPlacas()}
      <h4>Motores de dos velocidades: lo que hay que saber</h4>
      <ul><li><b>Cómo reconocerlos:</b> la placa trae dos velocidades (por ejemplo 1.450/2.900 rpm) y dos corrientes. Dahlander siempre en relación 1:2 (4/2, 8/4 polos); dos devanados en cualquier relación (6/4, 8/6 polos).</li>
        <li><b>Par constante (Δ/YY):</b> mismo torque en las dos velocidades; la potencia en alta es cerca del doble (cintas, ascensores de carga, máquinas herramienta). <b>Par variable (Y/YY):</b> para ventiladores y bombas centrífugas; en la placa es igual que el de par constante. <b>Potencia constante (YY/Δ):</b> misma potencia en las dos, más torque en baja (tornos, bobinadoras).</li>
        <li>La placa debe indicar potencia y corriente de cada velocidad (RIC N°07, 5.2.4). El conductor se dimensiona con la mayor de las corrientes (5.3.1), pero cada conexión se protege por separado: un relé térmico por velocidad, ajustado a su corriente (5.3.1 y 5.6.1.7).</li>
        <li>Los contactores de baja y alta van con enclavamiento eléctrico y mecánico. En el Dahlander de par constante o variable, la alta usa además un contactor que une 1U-1V-1W; en el de potencia constante ese contactor une 2U-2V-2W en baja.</li>
        <li>No pases de alta a baja con el motor girando rápido: frena como generador y da un golpe de corriente y de torque. Deja una pausa con un temporizador o detén primero.</li>
        <li>Con la red conectada en orden L1-L2-L3 a U-V-W, el motor gira en el mismo sentido en las dos velocidades. Si en una velocidad gira al revés, hay dos fases cambiadas en ese contactor.</li>
        <li>En dos devanados nunca se energizan los dos a la vez y el devanado que no trabaja queda abierto. Si internamente es un triángulo cerrado, por él circula corriente inducida: por eso estos motores vienen en estrella interna o con el triángulo abierto en bornes aparte (más de 6 bornes, sigue el esquema del fabricante).</li>
        <li>Un motor de dos velocidades no admite partida estrella-triángulo con 6 bornes: la partida es directa en cada velocidad, o con partidor suave o variador.</li></ul>
      <h4>Numeración de contactos (IEC 60947 / EN 50005)</h4>
      <table class="grid"><tr><th>Bornes</th><th>Qué es</th></tr>
      <tr><td>1-2, 3-4, 5-6</td><td>Contactos principales (fuerza): 1, 3, 5 entrada de la red; 2, 4, 6 salida al motor</td></tr>
      <tr><td>A1-A2</td><td>Bobina del contactor o relé</td></tr>
      <tr><td>13-14, 43-44</td><td>Contacto auxiliar normalmente abierto (NA). Termina en 3-4</td></tr>
      <tr><td>21-22, 31-32</td><td>Contacto auxiliar normalmente cerrado (NC). Termina en 1-2</td></tr>
      <tr><td>95-96</td><td>Contacto NC del relé térmico: corta la bobina por sobrecarga</td></tr>
      <tr><td>97-98</td><td>Contacto NA del relé térmico: señal o luz de falla</td></tr>
      <tr><td>15-16-18</td><td>Contacto temporizado de un timer (conmutado)</td></tr></table>
      <p class="note">La primera cifra de un auxiliar es su número de orden y la segunda su función: 1-2 NC, 3-4 NA, 5-6 NC temporizado, 7-8 NA temporizado.</p>
      <h4>Letras en los planos (IEC 81346)</h4>
      <table class="grid"><tr><th>Letra</th><th>Elemento</th></tr>
      <tr><td>Q</td><td>Interruptor, automático, guardamotor, contactor de fuerza (QA)</td></tr>
      <tr><td>K, KM</td><td>Contactor o relé (KM1 línea, KM2 triángulo, KM3 estrella; KT temporizador)</td></tr>
      <tr><td>F</td><td>Protección: fusible, relé térmico (F, FR), diferencial</td></tr>
      <tr><td>S</td><td>Pulsador o selector (S0 parada, S1 partida)</td></tr>
      <tr><td>H, P</td><td>Luz piloto o indicador</td></tr>
      <tr><td>M</td><td>Motor</td></tr>
      <tr><td>T</td><td>Transformador de control</td></tr>
      <tr><td>X</td><td>Regleta de bornes</td></tr></table>
      <h4>Cómo leer una partida directa con autorretención</h4>
      <ol><li>Circuito de fuerza: red → automático o guardamotor (Q1) → contactor (KM1, bornes 1-3-5 a 2-4-6) → relé térmico (F1) → motor (M).</li>
        <li>Mando: fase → parada S0 (NC) → partida S1 (NA) → bobina KM1 (A1-A2) → 95-96 del térmico → neutro.</li>
        <li>El auxiliar 13-14 de KM1 va en paralelo con S1: al soltar el pulsador, la bobina sigue alimentada (autorretención).</li>
        <li>S0 o el 95-96 del térmico cortan la bobina y el motor se detiene. Tras un corte de luz no vuelve a partir solo (RIC N°07, 5.6.3.14).</li></ol>
      ${ref('RIC N°07, 5.2.4 y 5.3.1 (motores de varias velocidades), 5.6.1.7 (protección por cada conexión), 5.6.3 (partidores e interruptores) y 5.6.4 (circuitos de control). Marcas de bornes y sentido de giro según IEC 60034-8. Simbología de planos en el anexo 18.3 del RIC N°18.')}</section>`,
  },
  {
    id: 'colores', icon: '🎨', titulo: 'Colores de conductores', sub: 'Código RIC N°04 y el importado',
    html: () => `<section class="result">
      <h4>Código chileno (RIC N°04, 5.32)</h4>
      <table class="kv colores">${REF.COLORES_RIC.map((c) => `<tr><td>${c.cond}</td><td>${swatch(c.css)} ${c.color}</td></tr>`).join('')}</table>
      <p class="note">Es el mismo código que ya pedía la antigua NCh Elec 4/2003, así que no cambió con los pliegos RIC.</p>
      <ul><li>Sobre 21 mm², si el cable solo viene en un color, se marca en los extremos y cada 5 m con pintura u otro método duradero (5.33).</li>
        <li>El verde y el verde/amarillo se usan solo para el conductor de protección. No se permiten cables multiconductores con cubierta verde o verde/amarillo para otro fin (5.33).</li>
        <li>Las canalizaciones eléctricas no pueden ser rojas, amarillas ni azules (5.30).</li></ul>
      <h4>Código IEC 60445 (equipos y cables importados)</h4>
      <table class="kv colores">${REF.COLORES_IEC.map((c) => `<tr><td>${c.cond}</td><td>${swatch(c.css)} ${c.color}</td></tr>`).join('')}</table>
      <p class="warn">Ojo: en el código chileno el azul es fase 1, mientras que en el europeo el azul es neutro. Al conectar equipos importados, identifica cada conductor antes de energizar.</p>
      ${ref('RIC N°04, puntos 5.30, 5.32 y 5.33.')}</section>`,
  },
  {
    id: 'awg', icon: '📏', titulo: 'Tabla AWG vs mm²', sub: 'RIC N°04 · Tabla 4.1',
    html: () => `<section class="result">
      <table class="grid"><tr><th>AWG / kcmil</th><th>mm²</th><th>Métrica que la cubre</th><th>R máx. Ω/km</th></tr>
      ${REF.AWG_MM2.map(([a, mm, r]) => `<tr><td><b>${a}</b>${Number(a) >= 250 ? ' kcmil' : ''}</td><td>${fmt(mm)}</td><td>${fmt(REF.metricaQueCubre(mm))} mm²</td><td>${fmt(r)}</td></tr>`).join('')}</table>
      <p class="note">"Métrica que la cubre" es la sección IEC inmediatamente superior. La resistencia es la máxima en corriente continua a 20 °C para conductor cableado (concéntrico, comprimido o compactado). Para cambiar un AWG por una sección métrica, verifica capacidad de corriente y caída de tensión con las calculadoras.</p>
      ${ref('RIC N°04, punto 6.1.2 y tabla 4.1 (mm² según IEC 60228, AWG y kcmil según UL 1581).')}</section>`,
  },
  {
    id: 'tuberias', icon: '⭕', titulo: 'Diámetros de tuberías', sub: 'Pulgadas vs milímetros',
    html: () => `<section class="result">
      <h4>Tubería metálica (medida nominal en pulgadas)</h4>
      <table class="grid"><tr><th>Nominal</th><th>EMT Ø ext.</th><th>EMT Ø int.</th><th>Galv. pesada Ø ext.</th><th>Galv. pesada Ø int.</th></tr>
      ${REF.TUBOS_PULGADAS.map(([n, a, b, c, d]) => `<tr><td><b>${n}</b></td><td>${fmt(a, 1)}</td><td>${fmt(b, 1)}</td><td>${fmt(c, 1)}</td><td>${fmt(d, 1)}</td></tr>`).join('')}</table>
      <p class="note">Medidas en mm. La medida en pulgadas es un nombre comercial: no coincide con ningún diámetro real del tubo. EMT según ANSI C80.3 y galvanizada pesada (RMC) según ANSI C80.1.</p>
      <h4>Tubería de PVC (medida en mm)</h4>
      <table class="grid"><tr><th>Ø exterior</th><th>Equivale por medida</th></tr>
      ${REF.PVC_MM.map(([mm, p]) => `<tr><td><b>${mm} mm</b></td><td>${p}</td></tr>`).join('')}</table>
      <p class="note">En PVC el número es el diámetro exterior. Las tablas 4.17 a 4.20 del RIC N°04 usan estos diámetros nominales para calcular cuántos conductores caben (usa la calculadora de ducto).</p>
      ${ref('RIC N°04, tablas 4.17 a 4.21.')}</section>`,
  },
  ...refsTerreno({ st: () => state, save: () => save(), ref }),
  ...refsTableros({ st: () => state, save: () => save(), ref }),
  ...refsAutomatizacion({ ref }),
  ...refsFundamentos({ ref }),
  ...refsSeguridad({ st: () => state, save: () => save(), ref }),
];

function vistaRef(r) {
  $('#title').textContent = r.titulo;
  $('#back').hidden = false;
  app.innerHTML = r.html();
  r.despues?.(app, () => vistaRef(r));
}

function tablaSuelos() {
  return `<details><summary>Valores orientativos por tipo de terreno (tabla 6.2)</summary><table class="grid"><tr><th>Terreno</th><th>Ω·m</th></tr>${D.RESISTIVIDAD_SUELOS.map(([n, r]) => `<tr><td>${n}</td><td>${r}</td></tr>`).join('')}</table></details>`;
}

// ---------- Render ----------
const app = $('#app');
const STORE = 'ric-calc-v1';
const state = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} };

// Accesos del inicio que no son calculadoras ni referencias
const PANTALLAS = [
  { id: 'instalacion', icon: '🏗️', titulo: 'Nueva instalación', sub: 'Circuitos, protecciones, tablero, conductores y materiales' },
  { id: 'instalacion-fv', icon: '☀️', titulo: 'Nueva instalación FV', sub: 'Paneles, strings, inversor y TE4 · RGR N°02' },
  { id: 'paso-a-paso', icon: '🪜', titulo: 'Proyecto paso a paso', sub: 'De las cargas a las protecciones y la tierra, llenando la memoria' },
  { id: 'memoria', icon: '📐', titulo: 'Memoria de cálculo', sub: 'Cuadro de cargas, alimentadores y cortocircuito, con PDF' },
  { id: 'comandos', icon: '🎛️', titulo: 'Esquemas de comandos', sub: '15 circuitos de fuerza y mando con simulador, lógica y fallas' },
  { id: 'fallas-casa', icon: '🩺', titulo: 'Fallas domiciliarias', sub: 'Síntoma, causas, cómo medir y solución' },
  { id: 'esquemas', icon: '🔌', titulo: 'Esquemas de conexión', sub: 'Interruptores, enchufes, instrumentos, PLC, generador, cargador y cámaras, borne por borne' },
  { id: 'redes', icon: '📡', titulo: 'Redes industriales', sub: 'PROFINET, PROFIBUS, Modbus, RS-485 e IP: 12 fichas con dibujos, casos y diagnóstico' },
  { id: 'practica', icon: '🔧', titulo: 'Modo práctica', sub: 'Monta, cablea y mide en 40 niveles de vivienda, instrumentación, minería y generación' },
  { id: 'zonas', icon: '🚿', titulo: 'Zonas de seguridad', sub: 'Baños, piscinas, gas, explosivos, ascensores y más, con lo que se permite en cada zona' },
  { id: 'verificacion', icon: '📋', titulo: 'Informes de verificación', sub: 'Pruebas inicial, tierra, FV, electromovilidad y catástrofe, con PDF' },
  { id: 'sev', icon: '🪨', titulo: 'Sondeo eléctrico vertical (SEV)', sub: 'Capas del terreno, curvas patrón y ρ para la malla' },
  { id: 'iviv', icon: '📸', titulo: 'Informe visual IVIV', sub: 'Fotos con GPS para el TE4 · RGR N°01' },
  { id: 'declarar', icon: '🗂️', titulo: 'Preparar TE1 a TE4', sub: 'Preguntas, adjuntos y checklist SEC' },
  { id: 'conexion-nb', icon: '🔆', titulo: 'Conexión net billing', sub: 'SI, SC, plazos y expeditivo · DS 57/2019' },
  { id: 'alumbrado', icon: '🛣️', titulo: 'Alumbrado público', sub: 'Clases, lux y memoria TE2 · DS 2 y 51' },
  { id: 'permisos', icon: '📝', titulo: 'Permisos y bloqueos', sub: 'Registro de bloqueo y permiso energizado, con firma y PDF' },
  { id: 'catastrofe', icon: '🔥', titulo: 'Catástrofe Ñuble y Biobío', sub: 'Procedimiento de excepción 2026' },
  { id: 'preguntas', icon: '💬', titulo: 'Preguntas RIC', sub: 'Escribe una duda y ve el punto del pliego' },
  { id: 'biblioteca', icon: '📚', titulo: 'Biblioteca', sub: 'Pliegos, DS 8, manuales y guías' },
  { id: 'norma-aplica', icon: '⚖️', titulo: '¿NCh 4/2003 o RIC?', sub: 'Según el permiso de edificación' },
  { id: 'empalmes', icon: '🔌', titulo: 'Empalmes por distribuidora', sub: 'Estándares oficiales · RIC N°01 5.1' },
  { id: 'cotizaciones', icon: '🧾', titulo: 'Cotizaciones', sub: 'Con IVA o boleta de honorarios, en PDF' },
  { id: 'partidas', icon: '🧮', titulo: '¿Cuánto cobrar?', sub: 'Cotizar por partidas con lo que exige el RIC' },
  { id: 'clientes', icon: '👥', titulo: 'Clientes', sub: 'Contactos y cotizaciones' },
  { id: 'cobros', icon: '💵', titulo: 'Cobros', sub: 'Pagos y deudas por obra' },
  { id: 'bodega', icon: '📦', titulo: 'Bodega', sub: 'Stock de materiales y alertas' },
  { id: 'compras', icon: '🛒', titulo: 'Facturas de compra', sub: 'Compras, IVA crédito y precios' },
];

// Secciones de la app. Cada pestaña de abajo (inicio.js, PESTANAS) muestra algunas de ellas.
// Cada sección tiene una lista de accesos o subgrupos con su propia lista. corto: nombre del filtro (chip)
// en la pestaña Calcular; chips: 'grupos' pone un filtro por cada grupo de la sección.
const SECCIONES_INICIO = [
  { id: 'proyectar', titulo: '🏗️ Proyectar', corto: 'Proyectar', ids: ['paso-a-paso', 'instalacion', 'instalacion-fv', 'arbol-tableros', 'memoria'] },
  { id: 'calculadoras', titulo: '🧮 Calculadoras', chips: 'grupos', grupos: [
    { titulo: 'Básicos', corto: 'Básicos', ids: ['basicos', 'ohm'] },
    { titulo: 'Conductores y ductos', corto: 'Conductores', ids: ['demanda', 'conductor', 'cableprot', 'caida', 'ducto', 'bandeja'] },
    { titulo: 'Protecciones', corto: 'Protecciones', ids: ['proteccion', 'cortocircuito', 'selectividad', 'tt', 'dps', 'aislamiento'] },
    { titulo: 'Tableros, calidad y eficiencia', corto: 'Calidad', ids: ['balance-fases', 'armonicos', 'compensacion', 'ric14'] },
    { titulo: 'Puesta a tierra · RIC N°06', corto: 'Tierra', ids: ['tierra', 'electrodos', 'sev', 'paso-contacto'] },
    { titulo: 'Respaldo y emergencia · RIC N°08', corto: 'Respaldo', ids: ['grupo-electrogeno', 'iluminacion-emergencia'] },
    { titulo: 'Otras instalaciones', corto: 'Otras', ids: ['iluminacion', 'ev-cargador', 'v2g', 'it-medico', 'clima', 'cctv'] },
    { titulo: 'Solar y baterías · RGR N°02 y N°06', corto: 'Solar', ids: ['fv-paneles', 'fv-angulo', 'fv-caida', 'fv-prot', 'fv-inversor', 'bess', 'bess-plomo'] },
  ] },
  { id: 'motores', titulo: '⚙️ Motores y transformadores', corto: 'Motores', ids: ['comandos', 'motor', 'motor-grupo', 'motor-partida', 'motor-conexiones', 'motor-velocidad', 'motor-fp', 'motor-mono', 'motor-desbalance', 'motor-megger', 'motor-eficiencia', 'motor-checklist', 'transformador'] },
  { id: 'automatizacion', titulo: '🤖 Automatización', corto: 'Automatización', grupos: [
    { titulo: 'Instrumentación', ids: ['senal-analogica', 'lazo-corriente', 'sensor-temp', 'transmisor-temp', 'isa'] },
    { titulo: 'PLC y comunicaciones', ids: ['plc', 'redes', 'redes-ip'] },
    { titulo: 'Neumática e hidráulica', ids: ['cilindros', 'neumatica'] },
  ] },
  { id: 'terreno', titulo: '📋 Terreno y verificación', ids: ['fallas-casa', 'esquemas', 'verificacion', 'iviv', 'mant-plan', 'mant-calendario', 'termografia'] },
  { id: 'seguridad', titulo: '🦺 Seguridad eléctrica', ids: ['zonas', 'trabajo-seguro', 'permisos', 'arco-energia', 'arco-categoria', 'distancias-aprox', 'epp-arco'] },
  { id: 'normativa', titulo: '📚 Normativa', grupos: [
    { titulo: 'Preguntas y documentos', ids: ['preguntas', 'biblioteca', 'norma-aplica', 'empalmes'] },
    { titulo: 'Tablas rápidas', ids: ['ip', 'colores', 'awg', 'tuberias'] },
  ] },
  { id: 'tramites', titulo: '📜 Trámites SEC', ids: ['declarar', 'ev-te6', 'conexion-nb', 'alumbrado', 'catastrofe'] },
  { id: 'aprender', titulo: '🎓 Aprender', grupos: [
    { titulo: 'Practicar', ids: ['practica'] },
    { titulo: 'Circuitos CC y CA', ids: ['leyes', 'ficha-cc', 'ficha-ca', 'serie-paralelo', 'codigo-colores', 'rlc', 'estrella-triangulo', 'kirchhoff', 'joule', 'faraday'] },
  ] },
  { id: 'negocio', titulo: '💼 Mi negocio', ids: ['cotizaciones', 'partidas', 'clientes', 'cobros', 'compras', 'bodega'] },
];
// Fin de SECCIONES_INICIO (las pruebas del manual leen hasta aquí)

// Todas las pantallas con tarjeta (calculadoras, referencias y pantallas propias), por id
const TODOS = new Map([...CALCS, ...REFS, ...PANTALLAS].map((x) => [x.id, x]));
// Descripción de una pantalla: Bodega, Compras y Calendario muestran su estado
const subDe = (c) => (c.id === 'bodega' ? subBodega() : c.id === 'compras' ? subCompras() : c.id === 'mant-calendario' ? subCalendario(state) : c.sub);
const tile = (c) => `<a class="tile" href="#/${c.id}"><span class="ic">${c.icon}</span><b>${c.titulo}</b><small>${subDe(c)}</small></a>`;
const fila = (c) => `<a class="hero" href="#/${c.id}"><span class="ic">${c.icon}</span><span><b>${c.titulo}</b><small>${subDe(c)}</small></span></a>`;
// La tarjeta de Bodega avisa si hay materiales con stock bajo (solo con la bodega activa)
function subBodega() {
  const b = leerBodega();
  if (!b.activa) return 'Stock de materiales (desactivada)';
  const n = alertasBodega(b).length;
  return n ? `<span class="warn">⚠️ ${n} material${n > 1 ? 'es' : ''} con stock bajo</span>` : `${b.materiales.length} material${b.materiales.length === 1 ? '' : 'es'} en bodega`;
}

// ---------- Pestañas de abajo ----------
// Favoritos, recientes y el último filtro de Calcular se guardan en localStorage (entran en el respaldo).
let inicioDatos = INI.leerInicio(localStorage);
const guardarInicioDatos = () => INI.guardarInicio(localStorage, inicioDatos);
// Pestaña desde la que se abrió la pantalla actual: la flecha ‹ vuelve a ella.
let pestanaOrigen = 'inicio';

const barraPestanas = (() => {
  const nav = document.createElement('nav');
  nav.id = 'pestanas';
  nav.className = 'tabbar';
  nav.setAttribute('aria-label', 'Secciones de la app');
  nav.innerHTML = INI.PESTANAS.map((p) => `<a href="#/${p.ruta}" data-pest="${p.id}">${svgIcono(p.icono)}<span>${p.nombre}</span></a>`).join('');
  nav.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-pest]');
    // Tocar la pestaña en la que ya se está sube al comienzo de la lista
    if (a && a.classList.contains('on')) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });
  document.body.appendChild(nav);
  return nav;
})();

function mostrarPestanas(id) {
  barraPestanas.hidden = !id;
  document.documentElement.classList.toggle('con-pestanas', !!id);
  barraPestanas.querySelectorAll('a').forEach((a) => {
    const on = a.dataset.pest === id;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

// Con el teclado abierto la barra de abajo se esconde, para que no tape el campo que se está llenando.
document.addEventListener('focusin', (e) => { if (e.target.matches?.('input, textarea, select')) document.documentElement.classList.add('teclado'); });
document.addEventListener('focusout', () => document.documentElement.classList.remove('teclado'));

// Pestaña Inicio: buscador, accesos rápidos, avisos, favoritos y lo usado hace poco
const ATAJOS = [
  ['#/instalacion', '🏗️', 'Nueva instalación'],
  ['#/cotizaciones/nueva', '🧾', 'Nueva cotización'],
  ['#/verificacion', '📋', 'Informe de verificación'],
  ['#/preguntas', '💬', 'Preguntar al RIC'],
];
function home() {
  $('#title').textContent = 'Calculadoras RIC';
  $('#back').hidden = true;
  const avisos = ['bodega', 'mant-calendario'].map((i) => TODOS.get(i)).filter((c) => c && /class="warn"/.test(subDe(c)));
  const favs = inicioDatos.fav.map((i) => TODOS.get(i)).filter(Boolean);
  // Lo que ya está en favoritos no se repite en «Usados hace poco»
  const recs = inicioDatos.rec.filter((i) => !inicioDatos.fav.includes(i)).map((i) => TODOS.get(i)).filter(Boolean).slice(0, 5);
  app.innerHTML = `<div id="aviso-app"></div>
    <form class="buscar-inicio" role="search"><input type="search" name="q" placeholder="Buscar: caída de tensión, un cliente, nueva cotización…" aria-label="Buscar en la app: calculadoras, clientes, cotizaciones o una pregunta al RIC" enterkeyhint="search" autocomplete="off"><button type="submit">Buscar</button></form>
    <section id="busq-res" class="busq-res" hidden></section>
    <div id="inicio-secs">
      <nav class="atajos cuatro" aria-label="Accesos rápidos">${ATAJOS.map(([h, ic, t]) => `<a href="${h}"><span class="ic">${ic}</span><b>${t}</b></a>`).join('')}</nav>
      ${avisos.length ? `<h2 class="grupo-h">⚠️ Avisos</h2>${avisos.map(fila).join('')}` : ''}
      <h2 class="grupo-h">⭐ Favoritos</h2>
      ${favs.length ? `<div class="tiles">${favs.map(tile).join('')}</div>` : ''}
      <p class="note ini-hint">Toca la ☆ de arriba en cualquier calculadora o pantalla para ${favs.length ? 'agregarla o quitarla de aquí' : 'tenerla aquí'}.</p>
      <h2 class="grupo-h">🕘 Usados hace poco</h2>
      ${recs.length ? recs.map(fila).join('') : '<p class="note">Aquí aparecen las últimas calculadoras y pantallas que abras.</p>'}
      <a class="hero" href="#/historial"><span class="ic">🕘</span><span><b>Historial de cálculos</b><small>Los cálculos que guardaste con 🕘 Guardar en historial</small></span></a>
    </div>
    <p class="disclaimer">Herramienta de apoyo. Los resultados, diagramas, planos y PDF son referenciales y pueden tener errores: compruébalos siempre. No reemplazan el proyecto firmado por un instalador autorizado ni la revisión del pliego vigente.</p>`;
  montarBuscadorInicio(TODOS);
  avisoVersion();
}

// Pestañas Calcular, Terreno, Norma y Negocio: lista de pantallas por sección. Calcular tiene filtros de un
// toque (chips) y un campo para filtrar por nombre.
let filtroCalcular = '';
function vistaPestana(p) {
  $('#title').textContent = p.nombre;
  $('#back').hidden = true;
  const bloques = INI.bloquesDe(p, SECCIONES_INICIO);
  const chips = p.filtro ? INI.chipsDe(p, SECCIONES_INICIO) : [];
  if (!chips.some((c) => c.id === inicioDatos.chip)) inicioDatos.chip = '';
  app.innerHTML = `${p.filtro ? `<form class="buscar-inicio" role="search" id="pest-f"><input type="search" name="q" placeholder="Filtrar: caída, motor, tierra…" aria-label="Filtrar calculadoras" enterkeyhint="search" autocomplete="off" value="${escH(filtroCalcular)}"></form>
    <div class="pest-chips" role="group" aria-label="Filtros">${[{ id: '', txt: 'Todas' }, ...chips].map((c) => `<button type="button" class="pchip" data-chip="${c.id}" aria-pressed="false">${escH(c.txt)}</button>`).join('')}</div>` : ''}
    <div id="pest-lista"></div>`;
  const lista = $('#pest-lista', app);
  const pintar = () => {
    const q = p.filtro ? filtroCalcular : '';
    const chip = q ? '' : inicioDatos.chip;
    let seccion = '';
    let html = '';
    for (const b of bloques) {
      if (chip && b.chip !== chip) continue;
      const items = b.ids.map((i) => TODOS.get(i)).filter((c) => c && INI.calzaFiltro(c, q));
      if (!items.length) continue;
      if (b.seccion !== seccion) { html += `<h2 class="grupo-h">${b.tituloSeccion}</h2>`; seccion = b.seccion; }
      html += `${b.titulo ? `<h3 class="grupo">${b.titulo}</h3>` : ''}<div class="filas">${items.map(fila).join('')}</div>`;
    }
    lista.innerHTML = html || `<p class="note">No hay calculadoras con «${escH(q)}». Prueba el buscador de Inicio, que también busca en los pliegos.</p>`;
    app.querySelectorAll('.pchip').forEach((c) => {
      const on = !q && c.dataset.chip === inicioDatos.chip;
      c.classList.toggle('on', on);
      c.setAttribute('aria-pressed', String(on));
    });
  };
  pintar();
  if (!p.filtro) return;
  // El filtro elegido queda a la vista aunque esté al final de la fila
  const chipOn = app.querySelector('.pchip.on');
  if (chipOn) chipOn.parentNode.scrollLeft += chipOn.getBoundingClientRect().left - chipOn.parentNode.getBoundingClientRect().left - 40;
  const f = $('#pest-f', app);
  f.q.addEventListener('input', () => { filtroCalcular = f.q.value; pintar(); });
  f.onsubmit = (e) => { e.preventDefault(); f.q.blur(); };
  app.querySelector('.pest-chips').addEventListener('click', (e) => {
    const c = e.target.closest('.pchip');
    if (!c) return;
    inicioDatos.chip = c.dataset.chip;
    guardarInicioDatos();
    filtroCalcular = ''; f.q.value = '';
    pintar();
  });
}

// Botón ☆ de arriba: agrega o quita la pantalla actual de los favoritos de Inicio
const botonFav = $('#fav');
function mostrarFav(id) {
  const puede = TODOS.has(id);
  botonFav.hidden = !puede;
  if (!puede) return;
  const on = INI.esFavorito(inicioDatos, id);
  botonFav.dataset.id = id;
  botonFav.classList.toggle('on', on);
  botonFav.setAttribute('aria-pressed', String(on));
  botonFav.title = on ? 'Quitar de favoritos' : 'Agregar a favoritos';
  botonFav.setAttribute('aria-label', botonFav.title);
}
botonFav.innerHTML = svgIcono('star');
botonFav.onclick = () => {
  const id = botonFav.dataset.id;
  if (!id) return;
  inicioDatos = INI.alternarFavorito(inicioDatos, id);
  guardarInicioDatos();
  mostrarFav(id);
};

// Buscador general del inicio (buscar-app.js): mientras se escribe muestra calculadoras, acciones, clientes y
// cotizaciones, y siempre la opción de preguntar a los pliegos. Enter abre el primer resultado.
let ultimaBusqueda = '';
function montarBuscadorInicio(todos) {
  const form = $('.buscar-inicio', app);
  const input = form.q;
  const caja = $('#busq-res', app);
  const secs = $('#inicio-secs', app);
  let items = null;
  let res = [];
  const pintar = () => {
    const q = input.value.trim();
    ultimaBusqueda = input.value;
    caja.hidden = !q; secs.hidden = !!q;
    if (!q) { caja.innerHTML = ''; res = []; return; }
    items ??= indiceBuscar({ pantallas: [...todos.values()], fichas: ZONAS, esquemas: ESQUEMAS, redes: REDES, ...datosParaBuscar() });
    res = buscarEnApp(items, q);
    let grupo = '';
    caja.innerHTML = res.map((r, i) => {
      const h = r.tipo !== grupo ? `<h3 class="grupo">${TITULOS_GRUPO[r.tipo]}</h3>` : '';
      grupo = r.tipo;
      return `${h}<a class="busq-item${i === 0 ? ' primero' : ''}" href="${escH(r.ruta)}"><span class="ic">${escH(r.icon)}</span><span><b>${escH(r.titulo)}</b>${r.sub ? `<small>${escH(r.sub)}</small>` : ''}</span></a>`;
    }).join('') + (res.length === 1 ? '<p class="note">No encontré una calculadora, cliente o cotización con esas palabras.</p>' : '');
  };
  input.addEventListener('input', pintar);
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!input.value.trim()) { location.hash = '#/preguntas'; return; }
    pintar();
    if (res[0]) location.hash = res[0].ruta;
  };
  // Al volver al inicio con la flecha ‹ se recupera lo que se estaba buscando
  if (ultimaBusqueda.trim()) { input.value = ultimaBusqueda; pintar(); }
}

// Ajustes: Mis datos, apariencia, respaldo y la suscripción de Google Play
let volverAjustes = '';
function vistaAjustes(setTitle) {
  setTitle('Ajustes');
  app.innerHTML = `<div class="ajustes">
    <a class="hero" href="#/cotizaciones/perfil" id="aj-perfil"><span class="ic">👤</span><span><b>Mis datos</b><small>Nombre, RUT, licencia SEC y logo para cotizaciones e informes.</small></span></a>
    <a class="hero" href="#" id="aj-tema"><span class="ic">🎨</span><span><b>Apariencia</b><small>Elige el tema y los colores de la app.</small></span></a>
    <label class="hero aj-sw"><span class="ic">📦</span><span><b>Bodega</b><small>Lleva el stock de tus materiales: se descuentan al aceptar una cotización y te avisa si falta algo. Apágala si no tienes bodega.</small></span><input type="checkbox" id="aj-bodega" role="switch" ${leerBodega().activa ? 'checked' : ''}></label>
    <a class="hero" href="#/ayuda" id="aj-manual"><span class="ic">📖</span><span><b>Manual de usuario</b><small>Cómo usar cada parte de la app, paso a paso. Funciona sin internet.</small></span></a>
    <a class="hero" href="#/respaldo" id="aj-resp"><span class="ic">💾</span><span><b>Respaldo</b><small>Guarda o recupera tus cotizaciones, clientes, bodega, compras, informes y cálculos.</small></span></a>
    ${esPlay() ? '<a class="hero" href="#" id="mi-suscripcion"><span class="ic">⭐</span><span><b>Mi suscripción</b><small>Administrarla en Google Play.</small></span></a>' : ''}
  </div>`;
  const desde = () => { volverAjustes = '#/ajustes'; };
  $('#aj-perfil', app).onclick = () => { volverPerfil = '#/ajustes'; };
  $('#aj-resp', app).onclick = desde;
  $('#aj-manual', app).onclick = () => { origenAyuda = '#/ajustes'; ayudaDirecta = ''; };
  $('#aj-bodega', app).onchange = (e) => { const b = leerBodega(); b.activa = e.target.checked; guardarBodega(b); };
  $('#aj-tema', app).onclick = (e) => { e.preventDefault(); window.temaApp?.abrir(); };
  document.getElementById('mi-suscripcion')?.addEventListener('click', (e) => { e.preventDefault(); gestionarSuscripcion().catch(() => {}); });
}

// En la app Android: si hay un APK más nuevo publicado, la app se bloquea hasta instalarlo.
let versionWeb;
async function avisoVersion() {
  if (!esNativo()) return;
  versionWeb ??= await versionNueva();
  if (versionWeb) bloquearPorVersion(versionWeb);
}

function bloquearPorVersion(version) {
  if (document.getElementById('actualizar-gate')) return;
  const g = document.createElement('div');
  g.id = 'actualizar-gate';
  g.innerHTML = `<div class="ic">⬆</div><h2>Actualización obligatoria</h2>
    <p>Hay una versión nueva de la app (${version}). Para seguir usándola tienes que instalarla.</p>
    <p class="nota">Descárgala e instálala encima de esta: tus datos se mantienen.</p>
    <button type="button">Descargar actualización</button>`;
  g.querySelector('button').onclick = () => abrirExterno(APK_URL);
  document.body.appendChild(g);
}

function fieldHTML(f, v, calc) {
  if (f.show && !f.show(v)) return '';
  if (f.type === 'guardarModelo') {
    const sel = calc?.fields.find((x) => x.id === f.de);
    const id = v[f.de] || '';
    const que = sel?.modelo === 'panel' ? 'panel' : 'inversor';
    if (id.startsWith('u:')) return `<div class="modelo-acc"><button type="button" class="ghost" data-borrar-modelo="${f.de}">🗑 Quitar «${escH(MF.nombreModelo(state, sel.modelo, id))}» de mi lista</button></div>`;
    if (id) return '';
    return `<div class="modelo-acc"><span>¿Usas seguido este ${que}? Guárdalo en tu lista:</span><div class="fila"><input data-nombre-modelo="${f.de}" placeholder="Nombre, ej: ${que === 'panel' ? 'Panel X 550 W' : 'Inversor X 5 kW'}" aria-label="Nombre del ${que}"><button type="button" data-guardar-modelo="${f.de}">💾 Guardar</button></div><small class="modelo-msg"></small></div>`;
  }
  if (f.type === 'filas') return FI.filasHTML(f, v[f.id]);
  const val = v[f.id] ?? '';
  const options = typeof f.options === 'function' ? f.options(v) : f.options;
  let input;
  if (f.type === 'seg') {
    input = `<div class="seg">${options.map(([k, l]) => `<button type="button" data-id="${f.id}" data-val="${k}" class="${val === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  } else if (f.type === 'select') {
    input = `<select name="${f.id}">${options.map(([k, l]) => `<option value="${k}" ${String(val) === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  } else if (f.type === 'combo') {
    input = `<input name="${f.id}" inputmode="decimal" value="${val}" list="dl-${f.id}" autocomplete="off"><datalist id="dl-${f.id}">${options.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</datalist>`;
  } else if (f.type === 'text') {
    input = `<input name="${f.id}" value="${escH(val)}" autocomplete="off" autocapitalize="characters" spellcheck="false"${f.placeholder ? ` placeholder="${escH(f.placeholder)}"` : ''}>`;
  } else {
    input = `<input name="${f.id}" inputmode="decimal" value="${val}" autocomplete="off">`;
  }
  const origen = v._origen?.[f.id] ? `<small class="origen">↳ ${escH(v._origen[f.id])}</small>` : '';
  return `<label class="field"><span>${f.label}</span>${input}${origen}${f.hint ? `<small>${f.hint}</small>` : ''}</label>`;
}

function values(calc) {
  const raw = state[calc.id];
  const out = {};
  for (const f of calc.fields) {
    const r = raw[f.id];
    if (f.type === 'filas') { out[f.id] = FI.valoresFilas(f, r, num); continue; }
    out[f.id] = f.type === 'text' ? (r ?? '') : f.type === 'seg' || (f.type === 'select' && !/^-?[\d.]+$/.test(r ?? '')) ? r : num(r);
  }
  // Selects que son numéricos pero se usan como texto
  if ('tipo' in out && typeof out.tipo === 'number') out.tipo = String(out.tipo);
  if ('id' in out && typeof out.id === 'number') out.id = String(out.id);
  return out;
}

const valoresIniciales = (calc) => Object.fromEntries(calc.fields.filter((f) => f.def != null).map((f) => [f.id, FI.copiar(f.def)]));
function ensureDefaults(calc) {
  state[calc.id] ??= valoresIniciales(calc);
  const s = state[calc.id];
  calc.migrar?.(s); // datos guardados con campos de versiones anteriores
  for (const f of calc.fields) if (f.def != null && s[f.id] === undefined) s[f.id] = FI.copiar(f.def);
  // Método con columna en la tabla del tipo de cable elegido (al pasar de 90 a 70 °C no quedan A2, B2, D1, D2 ni F)
  if ('metodo' in s && s.tipo in D.AMPACIDAD) s.metodo = D.metodoValido(s.tipo, s.metodo);
  calc.ajustar?.(s);
}

// «Traer del proyecto» y «Agregar al proyecto» (puente-proyecto.js) en las calculadoras que lo admiten
function puenteHTML(calc, raw) {
  const ops = PP.opcionesTraer(calc.id, state);
  if (!ops.length) return '';
  const nombre = escH(state.memoria?.info?.proyecto || 'el proyecto');
  const msg = raw._puente?.error ? `<p class="warn-s">⚠️ ${escH(raw._puente.error)}</p>` : raw._puente?.ok ? `<p class="note">✓ Traído: ${escH(raw._puente.ok)}</p>` : '';
  const dest = PP.LLEVA.includes(calc.id) ? PP.tablerosDestino(state) : [];
  return `<details class="pp-puente"${raw._puente ? ' open' : ''}><summary>📂 Usar con ${nombre}</summary>
    <label><span>Traer del proyecto</span><select id="pp-traer">${ops.map(([k, l]) => `<option value="${escH(k)}"${raw._puenteSel === k ? ' selected' : ''}>${escH(l)}</option>`).join('')}</select></label>
    <div class="actions"><button type="button" class="ghost" id="pp-traer-b">📥 Traer</button></div>
    ${dest.length ? `<p class="tref">Ampliación: agrega este circuito a un tablero del proyecto con su potencia (V · I · FP), largo y sección. Después el paso a paso revisa el alimentador, el cortocircuito y las protecciones de aguas arriba.</p>
    <div class="g2"><label><span>Tablero</span><select id="pp-dest">${dest.map(([k, l]) => `<option value="${escH(k)}">${escH(l)}</option>`).join('')}</select></label><label><span>Nombre del circuito</span><input id="pp-nombre" placeholder="Ampliación" autocomplete="off"></label></div>
    <div class="actions"><button type="button" class="ghost" id="pp-llevar-b">➕ Agregar al proyecto</button></div>` : ''}
    ${msg}</details>`;
}

function view(calc) {
  ensureDefaults(calc);
  $('#title').textContent = calc.titulo;
  $('#back').hidden = false;
  const raw = state[calc.id];
  // La malla de tierra es una sola por proyecto: se trae la última medida escrita en cualquier pantalla (no sobre un ejemplo)
  if (calc.mallaComun && !raw._ej) for (const campo of MC.traerComun(state, calc.mallaComun, raw)) calc.alEditar?.(campo, raw);
  calc.alAbrir?.(raw, state);
  app.innerHTML = `<form class="calc" autocomplete="off">
      ${calc.nota ? `<p class="note">${calc.nota}</p>` : ''}
      ${(calc.esquemas || []).map(esquemaPlegado).join('')}
      ${calc.arriba ? calc.arriba(raw, state) : ''}
      ${puenteHTML(calc, raw)}
      ${calc.fields.map((f) => fieldHTML(f, raw, calc)).join('')}
      <div class="actions">${botonEjemplo('1', 'Cargar ejemplo', !!raw._ej, 'id="ej"', true, 'Ejemplo cargado')}<button type="button" id="clr" class="ghost">Limpiar</button></div>
    </form>
    <section id="res" class="result"></section>
    <div class="actions"><button type="button" id="hguardar" class="ghost" hidden>🕘 Guardar en historial</button></div>
    <div id="hficha" hidden></div>`;
  const form = $('form', app);
  form.addEventListener('input', (e) => {
    if (e.target.tagName === 'SELECT') return;
    if (e.target.dataset.fc) { FI.escribirFila(raw, e.target.dataset.fc, e.target.value); raw._ej = false; marcarEjemplo(form, null); compute(calc); return; }
    if (!e.target.name) return;
    const name = e.target.name;
    raw[name] = e.target.value;
    raw._ej = false; marcarEjemplo(form, null);
    // Si se cambia un dato que vino de un modelo, ya no es ese modelo: pasa a "escribir a mano"
    const f = calc.fields.find((x) => x.id === name);
    // Un dato que vino de otra pantalla (↳ origen) pasa a ser escrito a mano; la calculadora puede recalcular otros
    if (calc.mallaComun && MC.esDeMalla(calc.mallaComun, name)) MC.guardarComun(state, calc.mallaComun, raw);
    const habiaOrigen = !!raw._origen?.[name];
    if (habiaOrigen) delete raw._origen[name];
    const otros = calc.alEditar?.(name, raw);
    if ((f?.de && raw[f.de]) || habiaOrigen || otros) {
      if (f?.de) raw[f.de] = '';
      const pos = e.target.selectionStart;
      rerender(calc);
      const el = $(`[name="${name}"]`, app);
      if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch { /* no aplica */ } }
      return;
    }
    compute(calc);
  });
  form.addEventListener('change', (e) => {
    if (e.target.tagName !== 'SELECT') return;
    if (e.target.dataset.fc) { FI.escribirFila(raw, e.target.dataset.fc, e.target.value); raw._ej = false; rerender(calc); return; }
    if (!e.target.name) return;
    const name = e.target.name;
    raw[name] = e.target.value; raw._ej = false;
    const f = calc.fields.find((x) => x.id === name);
    if (f?.modelo && e.target.value) MF.aplicarModelo(state, f.modelo, e.target.value, raw, { campos: calc.fields.map((x) => x.id), mapa: f.mapa });
    rerender(calc);
  });
  // Botones propios de la calculadora (traer datos de otra pantalla, llevarlos a la memoria…)
  const alAccion = (e) => {
    const a = e.target.closest('button[data-accion]');
    if (!a || !calc.accion) return false;
    calc.accion(a.dataset.accion, { state, raw, v: values(calc), boton: a, save, rerender: () => rerender(calc) });
    return true;
  };
  $('#res').addEventListener('click', alAccion);
  form.addEventListener('click', (e) => {
    if (alAccion(e)) return;
    const fi = e.target.closest('button[data-fila-agregar],button[data-fila-quitar]');
    if (fi) {
      const [campo, i] = (fi.dataset.filaAgregar || fi.dataset.filaQuitar).split('.');
      const f = calc.fields.find((x) => x.id === campo);
      if (fi.dataset.filaAgregar) FI.agregarFila(raw, f); else FI.quitarFila(raw, f, Number(i));
      raw._ej = false; rerender(calc); return;
    }
    if (e.target.closest('#pp-traer-b')) {
      raw._puenteSel = $('#pp-traer', form)?.value;
      const r = PP.traer(calc.id, state, raw._puenteSel);
      if (r.error) raw._puente = { error: r.error };
      else { Object.assign(raw, r.valores); raw._ej = false; raw._puente = { ok: r.texto }; calc.ajustar?.(raw); }
      save(); rerender(calc); return;
    }
    if (e.target.closest('#pp-llevar-b')) {
      const r = PP.llevar(calc.id, state, values(calc), $('#pp-dest', form)?.value, $('#pp-nombre', form)?.value?.trim());
      if (r.error) { raw._puente = { error: r.error }; rerender(calc); return; }
      raw._puente = null; state.pasoActual = 'conductores'; save();
      location.hash = '#/paso-a-paso'; return;
    }
    const b = e.target.closest('button[data-id]');
    if (b) {
      raw[b.dataset.id] = b.dataset.val; raw._ej = false;
      // Al pasar de monofásico a trifásico (o al revés) la tensión típica cambia con él
      if (b.dataset.id === 'sistema') for (const k of ['V', 'U', 'Vm']) if (k in raw) raw[k] = C.tensionAlCambiarSistema(raw[k], b.dataset.val);
      rerender(calc); return;
    }
    const g = e.target.closest('button[data-guardar-modelo]');
    if (g) {
      const f = calc.fields.find((x) => x.id === g.dataset.guardarModelo);
      const nombre = $(`[data-nombre-modelo="${f.id}"]`, form)?.value;
      const r = MF.guardarModelo(state, f.modelo, nombre, raw, { mapa: f.mapa });
      if (r.error) { const m = g.closest('.modelo-acc').querySelector('.modelo-msg'); if (m) m.textContent = r.error; return; }
      raw[f.id] = r.id; save(); rerender(calc); return;
    }
    const d = e.target.closest('button[data-borrar-modelo]');
    if (d) {
      if (d.dataset.conf !== '1') { d.dataset.conf = '1'; d.textContent = 'Toca otra vez para quitarlo de tu lista'; return; }
      const f = calc.fields.find((x) => x.id === d.dataset.borrarModelo);
      MF.borrarModelo(state, f.modelo, raw[f.id]); raw[f.id] = ''; save(); rerender(calc);
    }
  });
  $('#ej').onclick = () => { state[calc.id] = { ...valoresIniciales(calc), ...FI.copiar(calc.ejemplo), _ej: true }; view(calc); $('#res').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('#clr').onclick = () => { delete state[calc.id]; view(calc); };
  $('#hguardar').onclick = (e) => {
    const big = $('#res .big');
    guardarEnHistorial(state, { calc: calc.id, titulo: calc.titulo, icon: calc.icon, valores: state[calc.id], resumen: big ? big.textContent.replace(/\s+/g, ' ').trim() : '', detalle: detalleDatos(calc, state[calc.id]) });
    save();
    e.target.textContent = '✓ Guardado. Velo en el historial 🕘';
    setTimeout(() => { if (e.target.isConnected) e.target.textContent = '🕘 Guardar en historial'; }, 2500);
  };
  montarGuardarFicha($('#hficha'), {
    state, save, tipo: 'calculo', calc: calc.id, icon: calc.icon, titulo: () => calc.titulo,
    resumen: () => { const big = $('#res .big'); return big ? big.textContent.replace(/\s+/g, ' ').trim() : ''; },
    datos: () => state[calc.id],
  });
  compute(calc);
}

function rerender(calc) {
  const y = window.scrollY;
  view(calc);
  window.scrollTo(0, y);
}

function compute(calc) {
  const res = $('#res');
  let html = null;
  const v = values(calc);
  try { html = calc.calc(v, state[calc.id] || {}); } catch (err) { console.error(err); html = '<p class="warn">Revisa los datos ingresados.</p>'; }
  const fSis = calc.fields.find((f) => f.id === 'sistema');
  const aviso = html && fSis && (!fSis.show || fSis.show(v)) ? C.avisoTension({ sistema: v.sistema, V: v.V ?? v.U }) : null;
  if (aviso) html = `<p class="warn">⚠️ ${aviso}</p>${html}`;
  const ej = state[calc.id]._ej ? `<p class="example">💡 Ejemplo: ${calc.ejemploTxt}</p>` : '';
  save();
  res.innerHTML = html ? `${ej}${html}<p class="aviso-ref">⚠️ Resultado referencial: compruébalo siempre antes de usarlo.</p>` : '<p class="placeholder">Completa los datos para ver el resultado.</p>';
  if (html) try { calc.despues?.(res, state[calc.id], () => rerender(calc)); } catch (err) { console.error(err); }
  const hb = $('#hguardar');
  if (hb) hb.hidden = !html || !$('#res .big');
  const hf = $('#hficha');
  if (hf) hf.hidden = !html || !$('#res .big');
}

// Algunos WebView de Android dejan restos de la pantalla anterior (por ejemplo tarjetas del inicio) al cambiar el
// contenido: se sube al inicio antes de dibujar y después se fuerza a repintar la página completa.
function repintar() {
  requestAnimationFrame(() => {
    app.style.transform = 'translateZ(0)';
    requestAnimationFrame(() => { app.style.transform = ''; });
  });
}

function route() {
  window.scrollTo(0, 0);
  const [id, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const params = new URLSearchParams(qs || '');
  const setTitle = (x) => { $('#title').textContent = x; };
  const calc = CALCS.find((c) => c.id === id);
  const refv = REFS.find((r) => r.id === id);
  const pest = INI.pestanaDeRuta(id);
  if (pest) pestanaOrigen = pest.id;
  mostrarPestanas(pest?.id || '');
  mostrarFav(id);
  if (TODOS.has(id)) { inicioDatos = INI.anotarReciente(inicioDatos, id); guardarInicioDatos(); }
  $('#perfil').hidden = id === 'ajustes';
  $('#ayuda').hidden = id === 'ayuda';
  if (id.startsWith('cotizaciones')) { $('#back').hidden = false; rutaCotizaciones(app, id.split('/')[1], { state, setTitle }); }
  else if (id.startsWith('clientes')) { $('#back').hidden = false; rutaClientes(app, id.split('/')[1], { state, save, setTitle }); }
  else if (id === 'bodega' || id.startsWith('bodega/')) { $('#back').hidden = false; rutaBodega(app, id.split('/')[1], { setTitle }); }
  else if (id.startsWith('cobros')) { $('#back').hidden = false; rutaCobros(app, id.split('/')[1], { setTitle }, params); }
  else if (id === 'compras' || id.startsWith('compras/')) { $('#back').hidden = false; rutaCompras(app, id.split('/')[1], { setTitle }, params); }
  else if (id.startsWith('partidas')) { $('#back').hidden = false; rutaPartidas(app, id.split('/')[1], { setTitle }); }
  else if (id.startsWith('comandos')) { $('#back').hidden = false; rutaComandos(app, id.split('/')[1], { setTitle }); }
  else if (id === 'zonas' || id.startsWith('zonas/')) { $('#back').hidden = false; rutaZonas(app, id.split('/')[1], { setTitle }); }
  else if (id === 'esquemas' || id.startsWith('esquemas/')) { $('#back').hidden = false; rutaEsquemas(app, id.split('/')[1], { setTitle }); }
  else if (id === 'redes' || id.startsWith('redes/')) { $('#back').hidden = false; rutaRedes(app, id.split('/')[1], { setTitle }); }
  else if (id === 'practica' || id.startsWith('practica/')) { $('#back').hidden = false; rutaPractica(app, id.split('/')[1], { setTitle }); }
  else if (id === 'fallas-casa' || id.startsWith('fallas-casa/')) { $('#back').hidden = false; rutaFallasCasa(app, id.split('/')[1], { setTitle, state, save }); }
  else if (id === 'iviv' || id.startsWith('iviv/')) { $('#back').hidden = false; rutaIVIV(app, id.split('/')[1], { setTitle }, params); }
  else if (id === 'alumbrado') { $('#back').hidden = false; vistaAlumbrado(app, setTitle); }
  else if (id === 'conexion-nb') { $('#back').hidden = false; vistaConexionNB(app, setTitle); }
  else if (id === 'declarar') { $('#back').hidden = false; vistaDeclarar(app, setTitle); }
  else if (id === 'norma-aplica') { $('#back').hidden = false; vistaNormaAplica(app, setTitle); }
  else if (id === 'empalmes') { $('#back').hidden = false; vistaEmpalmes(app, setTitle); }
  else if (id === 'catastrofe') { $('#back').hidden = false; vistaCatastrofe(app, setTitle); }
  else if (id === 'permisos' || id.startsWith('permisos/')) { $('#back').hidden = false; rutaPermisos(app, id.split('/')[1], { setTitle }, params); }
  else if (id.startsWith('verificacion')) { $('#back').hidden = false; rutaVerificacion(app, id.split('/')[1], { setTitle }, params); }
  else if (id === 'preguntas') { $('#back').hidden = false; vistaBuscador(app, setTitle, { q: params.get('q') || '', pliego: params.get('p') }); }
  else if (id === 'biblioteca') { $('#back').hidden = false; vistaBiblioteca(app, setTitle); }
  else if (id === 'historial') { $('#back').hidden = false; vistaHistorial(app, state, save, setTitle, CALCS); }
  else if (id === 'memoria') { $('#back').hidden = false; vistaMemoria(app, state, save, setTitle); }
  else if (id === 'paso-a-paso') { $('#back').hidden = false; vistaMemoria(app, state, save, setTitle, { pasos: true }); }
  else if (id === 'sev') { $('#back').hidden = false; vistaSEV(app, state, save, setTitle); }
  else if (id === 'instalacion') { $('#back').hidden = false; vistaAsistente(app, state, save, setTitle); }
  else if (id === 'ajustes') { $('#back').hidden = false; vistaAjustes(setTitle); }
  else if (id === 'ayuda') { $('#back').hidden = false; vistaManual(app, setTitle, params, { grupos: SECCIONES_INICIO, pantallas: new Map([...CALCS, ...REFS, ...PANTALLAS].map((x) => [x.id, x])) }); }
  else if (id === 'respaldo') { $('#back').hidden = false; vistaRespaldo(app, setTitle); }
  else if (id === 'instalacion-fv') { $('#back').hidden = false; vistaFV(app, state, save, setTitle); }
  else if (refv) vistaRef(refv);
  else if (calc) view(calc);
  else if (pest && pest.id !== 'inicio') vistaPestana(pest);
  else home();
  window.scrollTo(0, 0);
  repintar();
}

// A dónde vuelve la flecha ‹
function atras() {
  const h = location.hash;
  if (h === '#/cotizaciones/perfil' && volverPerfil != null) { const v = volverPerfil; volverPerfil = null; return v; }
  if (h === '#/ajustes') { const v = origenAjustes; origenAjustes = ''; return v === '#/ajustes' ? '' : v; }
  if (h === '#/respaldo' && volverAjustes) { const v = volverAjustes; volverAjustes = ''; return v; }
  if (h.startsWith('#/cotizaciones/')) return destinoAtras();
  if (/^#\/clientes\/./.test(h)) return '#/clientes';
  if (/^#\/cobros\/./.test(h)) return '#/cobros';
  if (/^#\/bodega\/./.test(h)) return '#/bodega';
  if (/^#\/compras\/./.test(h)) return '#/compras';
  if (/^#\/partidas\/./.test(h)) return '#/partidas';
  if (/^#\/verificacion\/./.test(h)) return '#/verificacion';
  if (/^#\/permisos\/./.test(h)) return '#/permisos';
  if (/^#\/iviv\/./.test(h)) return '#/iviv';
  if (/^#\/fallas-casa\/./.test(h)) return '#/fallas-casa';
  if (/^#\/zonas\/./.test(h)) return '#/zonas';
  if (/^#\/practica\/./.test(h)) return '#/practica';
  if (/^#\/(esquemas|redes)\/./.test(h)) {
    // Un esquema o una ficha de redes se abre también desde otras pantallas y fichas: vuelve a la que lo abrió
    const antes = pila[pila.length - 2]?.ruta;
    return antes && !INI.pestanaDeRuta(antes) ? `#/${antes}` : `#/${h.split('/')[1]}`;
  }
  if (/^#\/comandos\/./.test(h)) return '#/comandos';
  if (h.startsWith('#/preguntas?p=') && history.length > 1) { history.back(); return null; }
  if (h.startsWith('#/ayuda')) {
    // Sección abierta con el botón ?: vuelve a la pantalla de origen; otra sección: vuelve al índice
    if (h.startsWith('#/ayuda?s=') && h !== ayudaDirecta) return '#/ayuda';
    const v = origenAyuda; origenAyuda = ''; ayudaDirecta = ''; return v.startsWith('#/ayuda') ? '' : v;
  }
  // Lo demás vuelve a la pestaña desde la que se abrió
  return pestanaOrigen === 'inicio' ? '' : `#/${pestanaOrigen}`;
}

$('#back').onclick = () => { const d = atras(); if (d != null) location.hash = d; };
// Botón de arriba ⚙ Ajustes (Mis datos, Apariencia, Respaldo y suscripción): se abre desde cualquier
// pantalla y la flecha ‹ vuelve a donde estaba
let volverPerfil = null;
let origenAjustes = '';
$('#perfil').onclick = () => { origenAjustes = location.hash || ''; location.hash = '#/ajustes'; };
// Botón ? de arriba: abre el manual en la sección que explica la pantalla actual. La flecha ‹ vuelve a esa pantalla.
let origenAyuda = '';
let ayudaDirecta = '';
const grupoDe = (id) => SECCIONES_INICIO.find((s) => INI.idsDe(s).includes(id))?.id || '';
$('#ayuda').onclick = () => {
  const h = location.hash || '';
  const ruta = h.replace(/^#\/?/, '').split('?')[0];
  origenAyuda = h;
  const base = ruta.split('/')[0];
  ayudaDirecta = ruta ? `#/ayuda?s=${seccionAyuda(ruta, grupoDe(base))}&c=${encodeURIComponent(base)}` : '';
  location.hash = ayudaDirecta || '#/ayuda';
};
// Al volver atrás (flecha ‹, botón atrás de Android o del navegador) cada pantalla queda en la posición donde estaba,
// así no hay que bajar de nuevo por la lista. Se lleva una pila con las pantallas abiertas y la posición de cada una:
// si la pantalla nueva ya está en la pila, se vuelve a ella y se recupera su posición; si no, se abre arriba.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const rutaDe = (h) => String(h || '').replace(/^#\/?/, '');
const pila = [{ ruta: rutaDe(location.hash), y: 0 }];
function navegar(nueva) {
  const i = pila.map((p) => p.ruta).lastIndexOf(nueva, pila.length - 2);
  if (pila.length > 1 && i >= 0) { pila.length = i + 1; return pila[i].y; }
  pila[pila.length - 1].y = window.scrollY;
  pila.push({ ruta: nueva, y: 0 });
  if (pila.length > 60) pila.shift();
  return 0;
}
// La pantalla puede tardar un momento en tener su alto completo: se reintenta hasta llegar o hasta que la persona
// toque la pantalla.
let cancelarRestaurar = null;
function restaurar(y) {
  cancelarRestaurar?.();
  let n = 0; let t = 0;
  const parar = () => { clearTimeout(t); cancelarRestaurar = null; ['touchstart', 'wheel', 'keydown'].forEach((ev) => window.removeEventListener(ev, parar)); };
  ['touchstart', 'wheel', 'keydown'].forEach((ev) => window.addEventListener(ev, parar, { passive: true }));
  cancelarRestaurar = parar;
  const ir = () => {
    window.scrollTo({ top: y, behavior: 'instant' });
    if (Math.abs(window.scrollY - y) > 2 && n++ < 30) t = setTimeout(ir, 50); else parar();
  };
  requestAnimationFrame(() => requestAnimationFrame(ir));
}
window.addEventListener('hashchange', () => {
  const y = navegar(rutaDe(location.hash));
  if (!y) cancelarRestaurar?.();
  route();
  if (y) restaurar(y);
});
route();

// Botón atrás de Android: hace lo mismo que la flecha ‹ y, en Inicio, minimiza la app
// En las pestañas Calcular, Terreno, Norma y Negocio el botón atrás lleva a Inicio
iniciarNativo({ atras: (salir) => {
  const b = $('#back');
  if (!b.hidden) b.click();
  else if (INI.pestanaDeRuta(rutaDe(location.hash).split('?')[0])?.id !== 'inicio') location.hash = '';
  else salir();
} });
// Revisa si hay versión nueva al abrir la app y cada vez que vuelve a primer plano.
avisoVersion();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { versionWeb = undefined; avisoVersion(); } });

if ('serviceWorker' in navigator && location.protocol !== 'file:' && !esNativo()) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
