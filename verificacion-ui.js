// Pantallas de los informes de verificación inicial (RIC N°19) y de puesta a tierra (RIC N°06).
import { TIPOS_INFORME, ESTADOS_ITEM, PLANTILLAS, nuevoInforme, avance, evaluarCircuito, evaluarSPT, calibracionVigente, avisoMetodoSPT, conclusionSugerida, plantillaDesde, seccionesDesde, MIN_AISLACION, T_DIF_MAX, CAIDA_MAX, aUTM, textoUTM, ensayoAislacionFV, evaluarString, evaluarTiemposFV, difIRVE, DIF_IRVE, VOC_MAX_STRING, DESVIO_VOC } from './verificacion.js';
import { tensionAlCambiarSistema } from './calc.js';
import { GUIAS_MEDICION, GUIAS_TIPO } from './guias-medicion.js';
import { esquemaDeGuia } from './esquemas-ui.js';
import { qhMedicionCircuito, qhMedicionString, qhSPT } from './que-hacer.js';
import { obtenerGPS } from './iviv-ui.js';
import { generarPDFInforme, nombreArchivoInforme } from './pdf-verificacion.js';
import { fechaLarga } from './pdf-cotizacion.js';
import { esNativo, guardarArchivo, compartirArchivo } from './nativo.js';
import { anotarFoto, pedirFirma } from './lienzo.js';

export const KEY_VERIF = 'ric-verif-v1';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const MAX_FOTOS = 8;

let db = { informes: [], plantillas: {} };
const cargar = () => { db = leer(KEY_VERIF); db.informes ??= []; db.plantillas ??= {}; return db; };
const guardar = () => { try { localStorage.setItem(KEY_VERIF, JSON.stringify(db)); return true; } catch { alert('No hay espacio para guardar en este equipo. Quita algunas fotos o borra informes antiguos (después de respaldarlos).'); return false; } };
const cot = () => { const d = leer('ric-cotiz-v1'); d.clientes ??= []; d.perfil ??= {}; return d; };
const getP = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const setP = (o, p, v) => { const ks = p.split('.'); const last = ks.pop(); ks.reduce((a, k) => (a[k] ??= {}), o)[last] = v; };

export function rutaVerificacion(app, sub, ctx, params = new URLSearchParams()) {
  cargar();
  if (!sub) return lista(app, ctx);
  if (sub === 'nueva') {
    const tipo = TIPOS_INFORME[params.get('tipo')] ? params.get('tipo') : 'inicial';
    const c = cot();
    const inf = nuevoInforme(tipo, { plantilla: db.plantillas[tipo], perfil: c.perfil, hoy: hoy() });
    const k = c.clientes.find((x) => x.id === params.get('cliente'));
    if (k) { inf.clienteId = k.id; inf.cliente = { nombre: k.nombre || '', rut: k.rut || '', direccion: k.direccion || '', comuna: k.comuna || '' }; }
    const prev = [...db.informes].reverse().find((x) => x.instrumento?.marca);
    if (prev) inf.instrumento = { ...prev.instrumento }; // reutiliza el último instrumento usado
    db.informes.push(inf); guardar();
    location.replace(`#/verificacion/${inf.id}`); return;
  }
  const inf = db.informes.find((x) => x.id === sub);
  if (!inf) { location.replace('#/verificacion'); return; }
  return editor(app, inf, ctx);
}
const hoy = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

// ---------- Lista ----------
function lista(app, ctx) {
  ctx.setTitle('Informes de verificación');
  const ins = [...db.informes].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  app.innerHTML = `
    <p class="intro">Checklists para revisar la instalación en terreno, anotar las mediciones y entregar el informe de pruebas en PDF. Cada informe explica cómo hacer cada medición. Puedes agregar, cambiar o quitar puntos.</p>
    ${Object.entries(TIPOS_INFORME).map(([k, t]) => `<a class="hero verif-hero" href="#/verificacion/nueva?tipo=${k}"><span class="ic">${t.icon}</span><span><b>+ Nuevo informe: ${t.titulo}</b><small>${t.sub}</small></span></a>`).join('')}
    <a class="hero verif-hero" href="#/iviv"><span class="ic">📸</span><span><b>Informe visual IVIV (TE4)</b><small>Fotos georreferenciadas de la instalación fotovoltaica en el orden que pide la RGR N°01/2024, con PDF.</small></span></a>
    <h3>Mis informes</h3>
    <section>${ins.length ? ins.map((x) => {
      const a = avance(x); const T = TIPOS_INFORME[x.tipo];
      const est = a.no ? '<span class="est est-rechazada">Con observaciones</span>' : a.hechos === a.total ? '<span class="est est-aceptada">Completo</span>' : `<span class="est">${a.hechos} de ${a.total}</span>`;
      return `<a class="result cot" href="#/verificacion/${x.id}"><div class="cot-h"><b>${T.icon} ${T.titulo}</b>${est}</div>
        <div>${esc(x.cliente?.nombre || 'Sin cliente')}${x.cliente?.direccion ? ` · ${esc(x.cliente.direccion)}` : ''}</div>
        <div class="cot-f"><small>${fechaLarga(x.fecha)}</small></div></a>`;
    }).join('') : '<p class="placeholder">Aún no tienes informes.</p>'}</section>
    <p class="disclaimer">Los informes y sus fotos se guardan solo en este equipo; inclúyelos en tu <a href="#/respaldo">respaldo</a>. El checklist resume los pliegos RIC N°19, N°06 y N°15, la RGR N°02 y la ITG RIC N°9.1: revisa siempre el pliego vigente y las exigencias propias de cada instalación.</p>`;
}

// ---------- Editor ----------
function editor(app, inf, ctx) {
  const T = TIPOS_INFORME[inf.tipo];
  ctx.setTitle(T.titulo);
  const c = cot();
  const d = inf.datos;
  if (inf.tipo === 'fvAislada' || inf.tipo === 'fvRed') { d.strings ??= []; d.metodo ??= '1'; d.vocStc ??= ''; } // informes antiguos
  let editar = false;
  const host = document.createElement('div');
  app.replaceChildren(host);
  const f = (p, l, extra = '') => `<label class="field"><span>${l}</span><input data-p="${p}" value="${esc(getP(inf, p))}" ${extra}></label>`;
  const g = (p, l, extra = '') => `<label><span>${l}</span><input data-p="${p}" value="${esc(getP(inf, p))}" ${extra}></label>`;
  const sel = (p, l, ops) => `<label><span>${l}</span><select data-p="${p}">${Object.entries(ops).map(([v, t]) => `<option value="${esc(v)}" ${String(getP(inf, p)) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;

  const calHTML = () => { const v = calibracionVigente(inf.instrumento.calibracion, inf.fecha); const un = calibracionVigente(inf.instrumento.calibracion, inf.fecha, 1); return v == null ? '' : !v ? '✗ Calibración vencida: tiene más de 24 meses (RIC N°06 11.4)' : inf.tipo === 'spt' && !un ? '⚠️ Tiene más de 1 año: el RIC N°06 acepta hasta 24 meses en el 11.4, pero el anexo 6.3 pide no más de 1 año al medir la puesta a tierra' : '✓ Calibración vigente (24 meses o menos, RIC N°06 11.4)'; };

  const avanceHTML = () => { const a = avance(inf); return `<b>${a.hechos} de ${a.total}</b> revisados · <span class="ok-t">${a.ok} cumple</span> · <span class="bad-t">${a.no} no cumple</span> · ${a.na} no aplica`; };

  const itemHTML = (it, si, ii) => editar
    ? `<div class="vf-item vf-ed" data-s="${si}" data-i="${ii}"><div class="rec-h"><textarea data-it="texto" rows="2">${esc(it.texto)}</textarea><button type="button" class="del" data-a="delitem" aria-label="Quitar punto">✕</button></div>
        <input data-it="ref" value="${esc(it.ref)}" placeholder="Referencia (ej: RIC N°19 7.3)"></div>`
    : `<div class="vf-item ${it.estado ? `vf-${it.estado}` : ''}" data-s="${si}" data-i="${ii}">
        <div class="vf-t">${esc(it.texto)}${it.ref ? `<small class="min">📘 ${esc(it.ref)}</small>` : ''}</div>
        <div class="vf-b">${Object.entries({ ok: '✓', no: '✗', na: 'N/A' }).map(([k, s]) => `<button type="button" data-est="${k}" class="${it.estado === k ? 'on' : ''}" title="${ESTADOS_ITEM[k]}">${s}</button>`).join('')}</div>
        ${it.estado === 'no' || it.nota ? `<input class="vf-nota" data-it="nota" value="${esc(it.nota)}" placeholder="¿Qué se observó? ¿Cómo se corrige?">` : ''}
      </div>`;

  const seccionesHTML = () => inf.secciones.map((s, si) => `<div class="vf-sec">
      ${editar ? `<div class="rec-h"><input data-sec="${si}" value="${esc(s.titulo)}" class="vf-sec-t"><button type="button" class="del" data-a="delsec" data-s="${si}" aria-label="Quitar sección">✕</button></div>` : `<h3>${esc(s.titulo)}</h3>`}
      ${s.items.map((it, ii) => itemHTML(it, si, ii)).join('')}
      ${editar ? `<button type="button" class="add" data-a="additem" data-s="${si}">+ Agregar punto</button>` : `<button type="button" class="linkbtn" data-a="todook" data-s="${si}">Marcar los pendientes de esta sección como Cumple</button>`}
    </div>`).join('');

  // Mediciones de la verificación inicial, una tarjeta por circuito
  const circHTML = (m, i) => {
    const e = evaluarCircuito(m, d.tensionEnsayo, d.esquema, d.dobleDif);
    const mal = (k) => (e.malos.includes(k) ? 'class="bad-in"' : '');
    const n = (k, l, ph = '') => `<label><span>${l}</span><input data-m="${k}" inputmode="decimal" value="${esc(m[k])}" placeholder="${ph}" ${mal(k)}></label>`;
    return `<div class="item vf-circ" data-mi="${i}">
      <div class="cot-h"><b>Circuito ${i + 1}</b><span data-ev>${evBadge(e)}</span><button type="button" class="del" data-a="delcirc" aria-label="Quitar circuito">✕</button></div>
      <div class="g4"><label><span>Tablero</span><input data-m="tablero" value="${esc(m.tablero)}" placeholder="TG, TDA…"></label><label><span>Circuito</span><input data-m="circuito" value="${esc(m.circuito)}" placeholder="Enchufes cocina"></label><label><span>Protección</span><input data-m="prot" value="${esc(m.prot)}" placeholder="C16"></label>${n('dif', 'Dif. mA', '30')}</div>
      <small class="min">Aislación en MΩ (mínimo ${String(e.min).replace('.', ',')} MΩ)</small>
      <div class="g4">${n('aFF', 'F-F')}${n('aFN', 'F-N')}${n('aFT', 'F-T')}${n('aNT', 'N-T')}</div>
      <div class="g4">${n('cont', 'Contin. PE Ω')}${n('zs', e.zsMax != null ? `Zs Ω (máx. ${String(e.zsMax).replace('.', ',')})` : 'Bucle Zs Ω')}${n('tdis', 'Disparo ms')}${n('caida', 'Caída %')}</div>
      <div data-qh>${qhCirc(e, m)}</div>
    </div>`;
  };
  const qhCirc = (e, m) => qhMedicionCircuito(e, m, { tdisMax: T_DIF_MAX, caidaMax: CAIDA_MAX });
  const evBadge = (e) => (e.cumple == null ? '' : e.cumple ? '<span class="est est-aceptada">Cumple</span>' : '<span class="est est-rechazada">Revisar</span>');

  const sptHTML = () => {
    const e = evaluarSPT(d);
    const caja = (et, v, ok) => `<div><small>${et}</small><b class="${ok === false ? 'warn' : ok ? 'ok-t' : ''}">${v}</b>${ok == null ? '' : `<small>${ok ? '✓ Cumple' : '✗ No cumple'}</small>`}</div>`;
    return `<div class="cob-g">
      ${caja(e.promedio ? 'Medido (promedio)' : 'Medido', e.rFinal == null ? '—' : `${String(e.rFinal).replace('.', ',')} Ω`, e.cumple)}
      ${d.uso !== 'proteccion' ? caja('Máx. servicio', `${e.limServicio} Ω`, e.cumpleS) : ''}
      ${d.uso !== 'servicio' ? caja('Máx. protección', e.limProteccion == null ? 'Falta I0' : `${String(e.limProteccion).replace('.', ',')} Ω`, e.cumpleP) : ''}
    </div>${d.uso !== 'servicio' && e.limProteccion > 80 ? '<p class="note">El máximo de protección sale de RTP = Vs / I0 (RIC N°06, 7.3). En un esquema TT además el bucle de falla completo debe ser inferior a 80 Ω, y la tierra es parte de él (RIC N°19, anexo 19.2).</p>' : ''}${qhSPT(e)}`;
  };

  const emergHTML = () => `
    <h3>${inf.tipo === 'emergF' ? 'Datos de la vivienda de emergencia' : 'Datos de la instalación'}</h3>
    <div class="g2">${g('datos.numCliente', 'N° de cliente')}${g('datos.region', 'Región', 'placeholder="Ñuble o Biobío"')}</div>
    ${inf.tipo === 'emergF' ? `<div class="g2">${g('datos.fibe', 'N° FIBE (SENAPRED)')}${g('datos.celular', 'Celular del propietario', 'inputmode="tel"')}</div>
      <div class="g2">${g('datos.hora', 'Hora', 'type="time"')}<label><span>Coordenada (UTM)</span><input data-p="datos.utm" value="${esc(d.utm)}" placeholder="Huso 18S · E … · N …"></label></div>
      <button type="button" class="ghost" data-a="gps">📍 Usar mi ubicación (UTM)</button>` : `<div class="g2">${g('datos.profesion', 'Profesión del instalador')}${g('datos.clase', 'Clase de licencia', 'placeholder="A, B, C o D"')}</div>`}
    <p class="note">${inf.tipo === 'emergF' ? 'Si alguna prueba no cumple o hay riesgo, la instalación queda desconectada y se informa a SENAPRED. Si cumple, el TE1 "Proceso Catástrofe" se declara dentro de 5 días hábiles desde las pruebas y la conexión al empalme provisional, adjuntando este anexo y un plano o croquis (con coordenadas en sectores rurales).' : 'El certificado es requisito para que la distribuidora energice con el empalme definitivo; tiene 10 días hábiles desde que lo recibe para normalizar el empalme. Rige hasta el 31-12-2026.'}</p>`;

  // Strings fotovoltaicos: Voc, Isc, polaridad y aislación (RGR N°02 tabla 2)
  const ensHTML = () => { const e = ensayoAislacionFV(d.vocStc); return e ? `Tensión del sistema ${String(e.sistema).replace('.', ',')} V (Voc STC × 1,25): ensayo a <b>${e.tension} V</b>, mínimo <b>${String(e.min).replace('.', ',')} MΩ</b>.` : 'Escribe la Voc STC del string más largo para saber la tensión de ensayo y el mínimo.'; };
  const strHTML = (x, i) => {
    const e = evaluarString(x, d.vocStc, d.metodo);
    const mal = (k) => (e.malos.includes(k) ? 'class="bad-in"' : '');
    const n = (k, l, ph = '') => `<label><span>${l}</span><input data-sm="${k}" inputmode="decimal" value="${esc(x[k])}" placeholder="${ph}" ${mal(k)}></label>`;
    return `<div class="item vf-str" data-si="${i}">
      <div class="cot-h"><b>String ${i + 1}</b><span data-ev>${evBadge(e)}</span><button type="button" class="del" data-a="delstr" aria-label="Quitar string">✕</button></div>
      <div class="g4"><label><span>Nombre</span><input data-sm="nombre" value="${esc(x.nombre)}" placeholder="MPPT1-A"></label>${n('mod', 'Módulos', '10')}${n('vocEsp', 'Voc esperada V')}${n('voc', 'Voc medida V')}</div>
      <div class="g4">${n('isc', 'Isc A')}<label><span>Polaridad</span><select data-sm="pol" ${mal('pol')}>${Object.entries({ '': '—', ok: 'Correcta', no: 'Invertida' }).map(([v, t]) => `<option value="${v}" ${(x.pol || '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      ${d.metodo === '2' ? n('aCorto', '(+ y −) a T MΩ') : `${n('aPos', '+ a tierra MΩ')}${n('aNeg', '− a tierra MΩ')}`}</div>
      <div data-qh>${qhMedicionString(e, x, { vocMax: VOC_MAX_STRING, desvio: DESVIO_VOC })}</div>
    </div>`;
  };
  const stringsHTML = () => `
    <h3>Mediciones por string</h3>
    <div class="g2">${g('datos.vocStc', 'Voc STC del string mayor (V)', 'inputmode="decimal" placeholder="Voc módulo × módulos"')}${sel('datos.metodo', 'Método de aislación (tabla 2)', { 1: 'Método 1: + y − por separado', 2: 'Método 2: + y − en cortocircuito' })}</div>
    <p class="note" id="fvens">${ensHTML()}</p>
    <small class="min">Voc de cada string bajo ${VOC_MAX_STRING} V. Si escribes la Voc esperada, se marca en rojo la que difiera más de ${DESVIO_VOC} %.</small>
    <section id="strs">${d.strings.map(strHTML).join('')}</section>
    <button type="button" class="add" data-a="addstr">+ Agregar string</button>`;

  const tiemposHTML = () => { const t = evaluarTiemposFV(d); const m = (ok) => (ok == null ? '' : ok ? ' ✓' : ' ✗'); return `Reconexión: 60 s o más${m(t.reconexion)} · Limitación de inyección: 5 s o menos${m(t.limitacion)}`; };
  const fvRedHTML = () => `
    <h3>Datos del generador</h3>
    <div class="g2">${g('datos.kwp', 'Potencia FV (kWp)', 'inputmode="decimal"')}${g('datos.kwInv', 'Potencia del inversor (kW)', 'inputmode="decimal"')}</div>
    <div class="g2">${g('datos.inversor', 'Inversor (marca y modelo)')}${g('datos.empalme', 'Empalme', 'placeholder="Monofásico 25 A"')}</div>
    ${g('datos.rTierra', 'Resist. puesta a tierra (Ω)', 'inputmode="decimal"')}
    ${stringsHTML()}
    <h3>Pruebas al inversor</h3>
    <div class="g2">${g('datos.tReconexion', 'Tiempo de reconexión (s)', 'inputmode="decimal" placeholder="60 o más"')}${g('datos.tLimitacion', 'Limitación de inyección (s)', 'inputmode="decimal" placeholder="Vacío si no tiene"')}</div>
    <small class="min" id="fvtiempos">${tiemposHTML()}</small>
    <p class="note">La distribuidora revisa estas pruebas en el protocolo de conexión y puede pedirte que las repitas delante de ella (RGR N°02, punto 24).</p>`;

  const irveHTML = () => { const dv = difIRVE(d.modo, d.difTipo); return `
    <h3>Datos de la recarga</h3>
    <div class="g2">${g('datos.cargador', 'Cargador (marca y modelo)')}${g('datos.potencia', 'Potencia del cargador (kW)', 'inputmode="decimal"')}</div>
    <div class="g2">${sel('datos.modo', 'Modo de carga', { 1: 'Modo 1 (enchufe común)', 2: 'Modo 2 (cable con control)', 3: 'Modo 3 (cargador de muro)', 4: 'Modo 4 (carga rápida CC)' })}${sel('datos.difTipo', 'Diferencial del circuito', DIF_IRVE)}</div>
    <p class="${dv.ok ? 'min' : 'note bad-t'}">${dv.ok ? '✓' : '✗'} ${dv.txt}</p>
    <div class="g2">${sel('datos.instalacion', 'Conexión', { existente: 'A un tablero existente', nuevo: 'Tablero general nuevo (13.3)' })}${sel('datos.sistema', 'Sistema', { mono: 'Monofásico', tri: 'Trifásico' })}</div>`; };

  const circuitosHTML = () => `
    <h3>Mediciones por circuito</h3>
    <p class="note">Tabla 19.1: aislación mínima ${String(MIN_AISLACION[d.tensionEnsayo] ?? 0.5).replace('.', ',')} MΩ con los equipos desconectados. Diferencial: disparo a IΔn en ${T_DIF_MAX} ms como máximo. Caída de tensión total: ${CAIDA_MAX}% como máximo. Los valores fuera de rango se marcan en rojo.</p>
    <section id="circs">${d.mediciones.map(circHTML).join('')}</section>
    <button type="button" class="add" data-a="addcirc">+ Agregar circuito</button>`;

  // Paso a paso de cada medición
  const guiasHTML = () => { const ks = GUIAS_TIPO[inf.tipo] || []; return ks.length ? `<h3>¿Cómo se mide?</h3>${ks.map((k) => { const G = GUIAS_MEDICION[k]; return `<details class="vf-guia"><summary>${G.titulo}</summary>
      <p class="min">📘 ${G.ref}</p><p><b>Instrumento:</b> ${G.equipo}</p>${G.esquema ? esquemaDeGuia(G.esquema) : ''}<ol>${G.pasos.map((p) => `<li>${p}</li>`).join('')}</ol><p class="note"><b>Resultado:</b> ${G.criterio}</p></details>`; }).join('')}` : ''; };

  const aisladaHTML = () => `
    <h3>Datos del sistema aislado</h3>
    <div class="g2">${g('datos.kwp', 'Potencia FV (kWp)', 'inputmode="decimal"')}${g('datos.kwh', 'Banco de baterías (kWh)', 'inputmode="decimal"')}</div>
    <div class="g2">${g('datos.vbanco', 'Tensión del banco (V CC)', 'inputmode="decimal"')}${sel('datos.quimica', 'Química', { litio: 'Litio (con BMS)', plomo: 'Plomo ácido VRLA' })}</div>
    <div class="g2">${g('datos.inversor', 'Inversor (marca y modelo)')}${g('datos.controlador', 'Controlador de carga')}</div>
    <div class="g2">${g('datos.voc', 'Voc máx. del string (V)', 'inputmode="decimal"')}${g('datos.rTierra', 'Resist. puesta a tierra (Ω)', 'inputmode="decimal"')}</div>
    <p class="note">Solo se permiten baterías de plomo ácido reguladas por válvula (VRLA) o de litio (ITG 9.1, 17.2); con litio, el BMS debe ser compatible con el controlador y el inversor (17.5). La tensión máxima en CC es de 1 kV (5.3). Sin conexión a la red no hay empalme ni protección mínima de 25 A (oficio SEC 132215).</p>
    ${stringsHTML()}`;

  const medicionesHTML = () => (inf.tipo === 'fvAislada' ? aisladaHTML() : inf.tipo === 'fvRed' ? fvRedHTML() : inf.tipo === 'emergF' || inf.tipo === 'emergE' ? emergHTML() : inf.tipo === 'inicial' || inf.tipo === 'irve' ? `
    ${inf.tipo === 'irve' ? irveHTML() : ''}
    <h3>${inf.tipo === 'irve' ? 'Circuito del cargador' : 'Datos de la instalación'}</h3>
    <div class="g2">
      ${inf.tipo === 'irve' ? '' : sel('datos.sistema', 'Sistema', { mono: 'Monofásico', tri: 'Trifásico' })}
      ${sel('datos.tension', 'Tensión (V)', { 220: '220 V', 380: '380 V', 400: '400 V' })}
      ${sel('datos.esquema', 'Esquema de tierra', { 'TN-S': 'TN-S (neutralización)', TT: 'TT', IT: 'IT', 'TN-C-S': 'TN-C-S (solo justificado)' })}
      ${inf.tipo === 'irve' ? '' : g('datos.potencia', 'Potencia (kW)', 'inputmode="decimal"')}
      ${sel('datos.tensionEnsayo', 'Tensión de ensayo aislación', { 250: '250 V (MBTS/MBTP)', 500: '500 V (hasta 500 V)', 1000: '1000 V (sobre 500 V)' })}
      ${g('datos.rTierra', 'Resist. puesta a tierra (Ω)', 'inputmode="decimal"')}
    </div>
    ${String(d.esquema || '').startsWith('TN') ? `<label class="chk"><input type="checkbox" data-p="datos.dobleDif" ${d.dobleDif ? 'checked' : ''}> Hay doble protección diferencial: la del circuito y una principal de 300 mA o menos. Así el bucle Zs puede llegar a 80 Ω (RIC N°19, 7.6.6.4)</label>` : ''}
    ${circuitosHTML()}`
    : `
    <h3>Sistema de puesta a tierra</h3>
    <div class="g2">
      ${sel('datos.uso', 'Tipo', { ambas: 'Servicio y protección', servicio: 'Tierra de servicio', proteccion: 'Tierra de protección' })}
      ${g('datos.electrodo', 'Electrodo', 'placeholder="Barra copperweld, malla…"')}
      ${sel('datos.metodo', 'Método de medición', Object.fromEntries(['Caída de potencial (62%)', 'Tres puntos', 'Pinza (sin estacas)', 'Wenner (resistividad)', 'Otro'].map((x) => [x, x])))}
      ${sel('datos.suelo', 'Terreno al medir', { seco: 'Seco', humedo: 'Húmedo' })}
    </div>
    ${avisoMetodoSPT(d.metodo) ? `<p class="warn">${avisoMetodoSPT(d.metodo)}</p>` : ''}
    <h4>Lecturas</h4>
    <section id="lects">${d.lecturas.map((l, i) => `<div class="g4 vf-lect" data-li="${i}"><label><span>Punto</span><input data-l="punto" value="${esc(l.punto)}" placeholder="Estaca a 62%"></label><label><span>Dist. (m)</span><input data-l="dist" inputmode="decimal" value="${esc(l.dist)}"></label><label><span>R (Ω)</span><input data-l="r" inputmode="decimal" value="${esc(l.r)}"></label><button type="button" class="del" data-a="dellect" aria-label="Quitar lectura">✕</button></div>`).join('')}</section>
    <button type="button" class="add" data-a="addlect">+ Agregar lectura</button>
    <div class="g2">
      ${g('datos.rFinal', 'Resistencia final (Ω)', 'inputmode="decimal" placeholder="Vacío: promedio de lecturas"')}
      ${sel('datos.vs', 'Tensión de seguridad Vs', { 50: '50 V (lugar seco)', 24: '24 V (lugar húmedo)' })}
      ${g('datos.i0', 'I0 protección (A)', 'inputmode="decimal" placeholder="0,03 si es diferencial 30 mA"')}
    </div>
    <label class="chk"><input type="checkbox" data-p="datos.cond62" ${d.cond62 ? 'checked' : ''}> La instalación cumple el punto 6.2 del RIC N°06 (tierra de servicio hasta 80 Ω)</label>
    <small class="min">6.2.1: hasta 10 kW, neutralización, general omnipolar, alimentadores con diferencial 300 mA y todos los circuitos con 30 mA. 6.2.2: neutralización, disyuntor omnipolar y protección contra sobretensiones permanentes (UNE-EN 50550) y transitorias (IEC 61643-11) en todos los tableros.</small>
    <section class="result" id="sptev">${sptHTML()}</section>`);

  const fotosHTML = () => `<div class="vf-fotos">${inf.fotos.map((ft, i) => `<figure data-fi="${i}"><img src="${ft.src}" alt=""><input data-ft="texto" value="${esc(ft.texto)}" placeholder="Qué muestra la foto"><button type="button" class="linkbtn" data-a="anotar">✏️ Marcar en la foto</button><button type="button" class="del" data-a="delfoto" aria-label="Quitar foto">✕</button></figure>`).join('')}</div>
    ${inf.fotos.length < MAX_FOTOS ? `<label class="add vf-addfoto">📷 Agregar foto (${inf.fotos.length} de ${MAX_FOTOS})<input type="file" accept="image/*" id="foto" hidden></label>` : `<p class="min">Máximo ${MAX_FOTOS} fotos por informe.</p>`}`;

  const render = () => {
    host.innerHTML = `<form class="calc wiz vf" autocomplete="off" onsubmit="return false">
      <p class="note">${T.sub}. Marca cada punto con ✓ (cumple), ✗ (no cumple) o N/A. Todo se guarda solo.</p>
      <div class="g2">${g('numero', 'N° de informe')}<label><span>Fecha</span><input type="date" data-p="fecha" value="${esc(inf.fecha)}"></label></div>
      <h3>Instalación</h3>
      ${c.clientes.length ? `<div class="plant"><select id="elegircl"><option value="">Elegir de mis clientes…</option>${[...c.clientes].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es')).map((x) => `<option value="${x.id}" ${inf.clienteId === x.id ? 'selected' : ''}>${esc(x.nombre || 'Sin nombre')}</option>`).join('')}</select></div>` : ''}
      ${f('cliente.nombre', 'Propietario o cliente')}
      <div class="g2">${g('cliente.rut', 'RUT')}${g('cliente.comuna', 'Comuna')}</div>
      ${f('cliente.direccion', 'Dirección de la instalación')}
      <h3>Instrumento</h3>
      <div class="g2">${g('instrumento.marca', 'Marca y modelo', 'placeholder="Ej: Fluke 1664 FC"')}${g('instrumento.serie', 'N° de serie')}</div>
      <label class="field"><span>Fecha de calibración</span><input type="date" data-p="instrumento.calibracion" value="${esc(inf.instrumento.calibracion)}"></label>
      <small class="min" id="calmsg">${calHTML()}</small>
      ${medicionesHTML()}
      ${guiasHTML()}
      <div class="vf-head"><h3>Checklist</h3><button type="button" class="ghost" data-a="editar">${editar ? '✓ Listo' : '✏️ Editar puntos'}</button></div>
      <p class="vf-av" id="vfav">${avanceHTML()}</p>
      ${editar ? '<p class="note">Cambia el texto de los puntos, quita los que no uses o agrega los tuyos. Después puedes guardarlos como tu plantilla para los próximos informes.</p>' : ''}
      ${seccionesHTML()}
      ${editar ? `<button type="button" class="add" data-a="addsec">+ Agregar sección</button>
        <div class="actions"><button type="button" class="ghost" data-a="guardarplant">💾 Usar estos puntos en mis próximos informes</button>${db.plantillas[inf.tipo] ? '<button type="button" class="ghost" data-a="fabrica">↺ Volver a la plantilla original</button>' : ''}</div>` : ''}
      <h3>Registro fotográfico</h3>
      ${fotosHTML()}
      <h3>Observaciones</h3>
      <textarea data-p="observaciones" rows="3" placeholder="Faltas encontradas, correcciones hechas, recomendaciones">${esc(inf.observaciones)}</textarea>
      <div class="vf-head"><h3>Conclusión</h3><button type="button" class="linkbtn" data-a="sugerir">Escribir conclusión sugerida</button></div>
      <textarea data-p="conclusion" rows="3">${esc(inf.conclusion)}</textarea>
      <h3>Instalador que verifica</h3>
      ${f('inspector.nombre', 'Nombre')}
      <div class="g2">${g('inspector.rut', 'RUT')}${g('inspector.licencia', 'Licencia SEC', 'placeholder="Clase D N° 12345"')}</div>
      <h3>Firmas</h3>
      <div class="firmas">${[['inspector', 'Instalador'], ['cliente', 'Propietario o representante']].map(([k, n]) => `<div class="firma-box">${inf.firmas?.[k] ? `<img src="${inf.firmas[k]}" alt="Firma ${n}">` : '<span class="min">Sin firma</span>'}<small>${n}</small><div class="actions"><button type="button" class="ghost" data-a="firmar" data-quien="${k}">✍️ ${inf.firmas?.[k] ? 'Firmar de nuevo' : 'Firmar'}</button>${inf.firmas?.[k] ? `<button type="button" class="ghost" data-a="sinfirma" data-quien="${k}">Quitar</button>` : ''}</div></div>`).join('')}</div>
    </form>
    <div class="actions sticky"><button type="button" data-a="pdf">📄 Descargar PDF</button><button type="button" class="ghost" data-a="share">Compartir</button></div>
    <p id="vfmsg" class="note"></p>
    <div class="actions"><button type="button" class="ghost" data-a="dup">Duplicar</button><button type="button" class="ghost danger" data-a="del">Eliminar informe</button></div>`;
  };
  const evStr = (st) => {
    const ev = evaluarString(d.strings[st.dataset.si], d.vocStc, d.metodo);
    st.querySelector('[data-ev]').innerHTML = evBadge(ev);
    st.querySelectorAll('[data-sm]').forEach((x) => x.classList.toggle('bad-in', ev.malos.includes(x.dataset.sm)));
    const q = st.querySelector('[data-qh]'); if (q) q.innerHTML = qhMedicionString(ev, d.strings[st.dataset.si], { vocMax: VOC_MAX_STRING, desvio: DESVIO_VOC });
  };
  const msg = (s) => { const el = host.querySelector('#vfmsg'); if (el) el.textContent = s; };
  const keep = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };

  host.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.p && t.type !== 'checkbox' && t.tagName !== 'SELECT') { setP(inf, t.dataset.p, t.value); guardar();
      if (t.dataset.p.startsWith('instrumento.') || t.dataset.p === 'fecha') host.querySelector('#calmsg').textContent = calHTML();
      if (inf.tipo === 'spt' && t.dataset.p.startsWith('datos.')) host.querySelector('#sptev').innerHTML = sptHTML();
      if (t.dataset.p === 'datos.vocStc') { host.querySelector('#fvens').innerHTML = ensHTML(); host.querySelectorAll('.vf-str').forEach(evStr); }
      if (t.dataset.p.startsWith('datos.t') && inf.tipo === 'fvRed') host.querySelector('#fvtiempos').textContent = tiemposHTML();
      return; }
    if (t.dataset.sec != null) { inf.secciones[t.dataset.sec].titulo = t.value; guardar(); return; }
    const it = t.closest('.vf-item');
    if (it && t.dataset.it) { inf.secciones[it.dataset.s].items[it.dataset.i][t.dataset.it] = t.value; guardar(); return; }
    const cm = t.closest('.vf-circ');
    if (cm && t.dataset.m) {
      const m = d.mediciones[cm.dataset.mi]; m[t.dataset.m] = t.value; guardar();
      const ev = evaluarCircuito(m, d.tensionEnsayo, d.esquema, d.dobleDif);
      cm.querySelector('[data-ev]').innerHTML = evBadge(ev);
      cm.querySelectorAll('[data-m]').forEach((x) => x.classList.toggle('bad-in', ev.malos.includes(x.dataset.m)));
      const q = cm.querySelector('[data-qh]'); if (q) q.innerHTML = qhCirc(ev, m);
      return;
    }
    const st = t.closest('.vf-str');
    if (st && t.dataset.sm) { d.strings[st.dataset.si][t.dataset.sm] = t.value; guardar(); evStr(st); return; }
    const lc = t.closest('.vf-lect');
    if (lc && t.dataset.l) { d.lecturas[lc.dataset.li][t.dataset.l] = t.value; guardar(); host.querySelector('#sptev').innerHTML = sptHTML(); return; }
    const fg = t.closest('figure');
    if (fg && t.dataset.ft) { inf.fotos[fg.dataset.fi].texto = t.value; guardar(); }
  });
  host.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.id === 'elegircl') {
      const k = c.clientes.find((x) => x.id === t.value); inf.clienteId = t.value;
      if (k) inf.cliente = { nombre: k.nombre || '', rut: k.rut || '', direccion: k.direccion || '', comuna: k.comuna || '' };
      guardar(); keep(); return;
    }
    if (t.dataset.p && t.type === 'checkbox') { setP(inf, t.dataset.p, t.checked); guardar(); const q = host.querySelector('#sptev'); if (q) q.innerHTML = sptHTML(); else keep(); return; }
    if (t.dataset.p && t.tagName === 'SELECT') {
      setP(inf, t.dataset.p, t.value);
      // Al pasar de monofásico a trifásico (o al revés) la tensión típica cambia con él
      if (t.dataset.p === 'datos.sistema' && inf.datos) inf.datos.tension = tensionAlCambiarSistema(inf.datos.tension, t.value);
      guardar(); keep(); return;
    }
    if (t.id === 'foto' && t.files[0]) {
      msg('Agregando foto…');
      try {
        inf.fotos.push({ src: await reducir(t.files[0], 1000, 0.7), texto: '' });
        if (!guardar()) inf.fotos.pop();
        keep();
      } catch { msg('No se pudo leer la foto.'); }
    }
  });
  let confirmar = false;
  host.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const it = b.closest('.vf-item');
    if (b.dataset.est && it) {
      const x = inf.secciones[it.dataset.s].items[it.dataset.i];
      x.estado = x.estado === b.dataset.est ? '' : b.dataset.est; guardar();
      const nuevo = document.createElement('div'); nuevo.innerHTML = itemHTML(x, it.dataset.s, it.dataset.i);
      it.replaceWith(nuevo.firstElementChild);
      host.querySelector('#vfav').innerHTML = avanceHTML();
      if (x.estado === 'no') host.querySelector(`.vf-item[data-s="${it.dataset.s}"][data-i="${it.dataset.i}"] .vf-nota`)?.focus();
      return;
    }
    const a = b.dataset.a; if (!a) return;
    const s = b.dataset.s ?? it?.dataset.s;
    if (a === 'editar') { editar = !editar; keep(); }
    if (a === 'todook') { for (const x of inf.secciones[s].items) if (!x.estado) x.estado = 'ok'; guardar(); keep(); }
    if (a === 'additem') { inf.secciones[s].items.push(...seccionesDesde([{ titulo: '', items: [['', '']] }])[0].items); guardar(); keep(); host.querySelector(`.vf-item[data-s="${s}"]:last-of-type textarea`)?.focus(); }
    if (a === 'delitem') { inf.secciones[s].items.splice(Number(it.dataset.i), 1); guardar(); keep(); }
    if (a === 'addsec') { inf.secciones.push({ titulo: 'Nueva sección', items: [] }); guardar(); keep(); }
    if (a === 'delsec') { inf.secciones.splice(Number(s), 1); guardar(); keep(); }
    if (a === 'guardarplant') { db.plantillas[inf.tipo] = plantillaDesde(inf.secciones); guardar(); keep(); msg('Listo: tus próximos informes de este tipo usarán estos puntos.'); }
    if (a === 'fabrica') { delete db.plantillas[inf.tipo]; guardar(); keep(); msg('Tus próximos informes usarán la plantilla original. Este informe no cambia.'); }
    if (a === 'addcirc') { const ult = d.mediciones.at(-1); d.mediciones.push({ tablero: ult?.tablero || '' }); guardar(); keep(); host.querySelector('.vf-circ:last-of-type [data-m="circuito"]')?.focus(); }
    if (a === 'delcirc') { d.mediciones.splice(Number(b.closest('.vf-circ').dataset.mi), 1); guardar(); keep(); }
    if (a === 'addstr') { const ult = d.strings.at(-1); d.strings.push({ mod: ult?.mod || '', vocEsp: ult?.vocEsp || '' }); guardar(); keep(); host.querySelector('.vf-str:last-of-type [data-sm="nombre"]')?.focus(); }
    if (a === 'delstr') { d.strings.splice(Number(b.closest('.vf-str').dataset.si), 1); guardar(); keep(); }
    if (a === 'addlect') { d.lecturas.push({ punto: '', dist: '', r: '' }); guardar(); keep(); }
    if (a === 'dellect') { d.lecturas.splice(Number(b.closest('.vf-lect').dataset.li), 1); guardar(); keep(); }
    if (a === 'delfoto') { inf.fotos.splice(Number(b.closest('figure').dataset.fi), 1); guardar(); keep(); }
    if (a === 'anotar') {
      const ft = inf.fotos[Number(b.closest('figure').dataset.fi)];
      const nueva = await anotarFoto(ft.src);
      if (nueva) { const antes = ft.src; ft.src = nueva; if (!guardar()) ft.src = antes; keep(); }
    }
    if (a === 'firmar') {
      const quien = b.dataset.quien;
      const f = await pedirFirma({ titulo: quien === 'cliente' ? 'Firma del propietario o representante' : 'Firma del instalador' });
      if (f) { inf.firmas ??= {}; inf.firmas[quien] = f; if (!guardar()) delete inf.firmas[quien]; keep(); }
    }
    if (a === 'sinfirma') { delete inf.firmas?.[b.dataset.quien]; guardar(); keep(); }
    if (a === 'gps') {
      msg('Buscando ubicación…');
      const p = await obtenerGPS();
      if (!p) { msg('No se pudo obtener la ubicación. Activa el GPS y acepta el permiso.'); return; }
      d.utm = textoUTM(aUTM(p.lat, p.lon)); guardar(); keep(); msg(`Ubicación: ${p.lat.toFixed(6)}, ${p.lon.toFixed(6)} (±${Math.round(p.prec)} m).`);
    }
    if (a === 'sugerir') { inf.conclusion = conclusionSugerida(inf); guardar(); keep(); }
    if (a === 'pdf' || a === 'share') accionPDF(a);
    if (a === 'dup') {
      const n = structuredClone(inf); n.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); n.fecha = hoy(); n.fotos = []; n.conclusion = '';
      for (const sx of n.secciones) for (const x of sx.items) { x.estado = ''; x.nota = ''; }
      db.informes.push(n); guardar(); location.hash = `#/verificacion/${n.id}`;
    }
    if (a === 'del') {
      if (!confirmar) { confirmar = true; b.textContent = 'Toca de nuevo para eliminar'; setTimeout(() => { confirmar = false; if (b.isConnected) b.textContent = 'Eliminar informe'; }, 4000); return; }
      db.informes = db.informes.filter((x) => x.id !== inf.id); guardar(); location.hash = '#/verificacion';
    }
  });

  async function accionPDF(modo) {
    msg('Generando PDF…');
    let blob;
    try { blob = (await generarPDFInforme(inf, cot().perfil)).output('blob'); } catch (err) { console.error(err); msg('No se pudo generar el PDF. Abre la app con internet una vez para descargar el generador.'); return; }
    const nombre = nombreArchivoInforme(inf);
    const titulo = `Informe ${T.titulo}`;
    if (esNativo()) {
      try {
        if (modo === 'share') { await compartirArchivo(blob, nombre, titulo); msg('Listo.'); return; }
        await guardarArchivo(blob, nombre); msg(`PDF guardado en Mis archivos › Documentos › Calculadoras RIC (${nombre}).`);
      } catch (err) { console.error(err); try { await compartirArchivo(blob, nombre, titulo); msg('Elige dónde guardar o enviar el PDF.'); } catch { msg('No se pudo guardar el PDF.'); } }
      return;
    }
    const file = new File([blob], nombre, { type: 'application/pdf' });
    if (modo === 'share' && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: titulo }); msg('Listo.'); return; } catch (err) { if (err.name === 'AbortError') { msg(''); return; } }
    }
    const url = URL.createObjectURL(blob);
    const el = document.createElement('a'); el.href = url; el.download = nombre; document.body.appendChild(el); el.click(); el.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    msg(`PDF descargado: ${nombre}`);
  }

  render();
}

function reducir(file, max, q) {
  return new Promise((ok, err) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      const gx = cv.getContext('2d'); gx.fillStyle = '#fff'; gx.fillRect(0, 0, cv.width, cv.height); gx.drawImage(img, 0, 0, cv.width, cv.height);
      ok(cv.toDataURL('image/jpeg', q)); URL.revokeObjectURL(img.src);
    };
    img.onerror = err; img.src = URL.createObjectURL(file);
  });
}

export { PLANTILLAS };
