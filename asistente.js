// Interfaz del asistente "Nueva instalación"
import { TIPOS_INSTALACION, provisorioDe, RECINTOS, CANALIZACIONES, minimosRecinto, estimarCentros, SUPUESTOS_LUX, calcularInstalacion, manualDesdeAutomaticos, moverCarga, textoParte, textoDuctoMedidor, NOTA_TIPO_DIF } from './instalacion.js';
import { diagramaUnilineal } from './unilineal.js';
import { htmlVerificacion } from './ric02.js';
import { montarPlano } from './plano-ui.js';
import { estimacionDesdeEstado } from './plano.js';
import { memoriaDesdeInstalacion, exigenciasRIC18 } from './memoria.js';
import { exportarSvgPng } from './exportar-svg.js';
import { pestanasInstalacion } from './fv-ui.js';
import { qhRecintos, qhLux } from './que-hacer.js';
import { cotizarInstalacion, crearCotizacionCon } from './cotizaciones.js';
import { tipoTrabajoDe } from './cotizacion.js';
import { tablerosDesdeInstalacion } from './armador.js';
import { htmlArmador, clickArmador, cambioArmador, itemsCotizacion, unilinealInstalacion } from './armador-ui.js';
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
const sec = (s) => (s == null ? '–' : `${fmt(s)} mm²`);

const VACIO = () => ({
  tipo: 'vivienda', sistema: 'mono', canalizaciones: ['embutido'], canalAlimentador: 'embutido', costero: false,
  largoAlimentador: '', largoCircuito: '', temp: '30',
  recintos: [{ tipo: 'living' }], equipos: [],
});

export const EJEMPLOS_INSTALACION = {
  casa: {
    txt: 'Casa de 70 m² con 2 dormitorios, ampolletas LED, horno y calefactor eléctrico.',
    datos: {
      tipo: 'vivienda', sistema: 'mono', canalizaciones: ['embutido', 'intemperie'], canalAlimentador: 'embutido', costero: false,
      largoAlimentador: '20', largoCircuito: '18', temp: '30',
      recintos: [
        { tipo: 'living', area: '18', wCentro: '15' }, { tipo: 'comedor', area: '12', wCentro: '15' },
        { tipo: 'cocina', area: '9', wCentro: '15' }, { tipo: 'dormitorio', area: '12', wCentro: '12' },
        { tipo: 'dormitorio', area: '9', wCentro: '12' }, { tipo: 'bano', area: '4', wCentro: '10' },
        { tipo: 'lavadero', area: '4', wCentro: '10' }, { tipo: 'exterior', area: '20', centros: '2', wCentro: '20', enchufes: '1' },
      ],
      equipos: [{ nombre: 'Horno eléctrico', W: '2500' }, { nombre: 'Calefactor', W: '2000' }, { nombre: 'Refrigerador', W: '300' }],
    },
  },
  local: {
    txt: 'Local comercial de 80 m² con bodega, iluminación LED de 36 W y vitrina refrigerada.',
    datos: {
      tipo: 'comercio', sistema: 'mono', canalizaciones: ['vista'], canalAlimentador: 'vista', costero: false,
      largoAlimentador: '25', largoCircuito: '20', temp: '30',
      recintos: [{ tipo: 'local', area: '65', centros: '12', wCentro: '36' }, { tipo: 'bodega', area: '12', centros: '2', wCentro: '36', enchufes: '1' }, { tipo: 'bano', area: '3', centros: '1', wCentro: '24' }],
      equipos: [{ nombre: 'Vitrina refrigerada', W: '1800', motor: true }, { nombre: 'Caja registradora y PC', W: '400' }],
    },
  },
  carro: {
    txt: 'Carro de comida (food truck) a la intemperie, con freidora y plancha enchufadas y un refrigerador, alimentado desde el tablero de la feria a 25 m.',
    datos: {
      tipo: 'carro', sistema: 'mono', canalizaciones: ['vista', 'intemperie'], canalAlimentador: 'intemperie', costero: false, intemperie: true, cc: 'no',
      largoAlimentador: '25', largoCircuito: '6', temp: '30',
      recintos: [{ tipo: 'cocina', nombre: 'Cocina del carro', area: '8', centros: '3', wCentro: '18', enchufes: '3' }, { tipo: 'exterior', nombre: 'Mesón de atención', area: '4', centros: '2', wCentro: '20' }],
      equipos: [{ nombre: 'Freidora', W: '2500', portatil: true }, { nombre: 'Plancha', W: '2000', portatil: true }, { nombre: 'Refrigerador', W: '300', motor: true }],
    },
  },
  reunion: {
    txt: 'Restaurante trifásico de 150 m² con alimentador subterráneo de 40 m.',
    datos: {
      tipo: 'reunion', sistema: 'tri', canalizaciones: ['vista', 'subterraneo'], canalAlimentador: 'subterraneo', costero: false,
      largoAlimentador: '40', largoCircuito: '20', temp: '30',
      recintos: [{ tipo: 'sala', nombre: 'Comedor público', area: '100', centros: '20', wCentro: '24', enchufes: '6' }, { tipo: 'cocina', nombre: 'Cocina industrial', area: '35', centros: '10', wCentro: '36', enchufes: '6', wEnchufe: '500' }, { tipo: 'bano', area: '15', centros: '4', wCentro: '18' }],
      equipos: [{ nombre: 'Horno', W: '6000' }, { nombre: 'Cámara de frío', W: '2200', motor: true }, { nombre: 'Campana extractora', W: '750', motor: true }],
    },
  },
};

// Superficie desde ancho × largo, si ambos están
const superficie = (r) => { const a = num(r.ancho); const l = num(r.largo); return a > 0 && l > 0 ? Math.round(a * l * 100) / 100 : null; };
const coma = (x) => String(Math.round(x * 100) / 100).replace('.', ',');

// Recinto del formulario (textos) a números, para los mínimos y la estimación de luminarias
const recNum = (r) => ({ tipo: r.tipo, area: num(r.area) ?? superficie(r), perimetro: num(r.perimetro), ancho: num(r.ancho), largo: num(r.largo), wCentro: num(r.wCentro) });
// Lo que pide el RIC para un recinto: textos de ayuda y de los campos vacíos
export function infoMinimos(tipoInst, r) {
  const min = minimosRecinto(tipoInst, r);
  const est = estimarCentros(tipoInst, r);
  const phC = min.centros != null ? `mín. ${min.centros}` : est ? `≈ ${est.N}` : 'cantidad';
  const phE = min.enchufes != null ? `mín. ${min.enchufes}` : min.enchufesSug ? `sug. ${min.enchufesSug}` : 'sin mín.';
  let txt;
  if (tipoInst === 'vivienda') {
    const c = min.centros != null ? plural(min.centros, 'centro') : 'centros sin mínimo';
    const e = min.enchufes != null ? plural(min.enchufes, 'enchufe') : 'enchufes sin mínimo';
    txt = `Mínimo RIC: ${c} y ${e}${min.ref ? ` (${min.ref})` : ''}. Si dejas en blanco se usa el mínimo.`;
  } else {
    const c = est ? `Centros: fuera de vivienda el RIC no fija una cantidad, sino ${est.Em} lx (${est.nombre.toLowerCase()}; ${est.ref}). En blanco se estiman ≈${est.N} de ${est.W} W.`
      : min.lux ? `Centros: el RIC no fija una cantidad, sino ${min.lux.Em} lx (${min.lux.ref}). Indica la superficie para estimarlos.`
        : 'Centros: el RIC no fija una cantidad para este recinto (RIC N°10, 5.3). Indica cuántos pondrás.';
    const e = min.enchufes != null ? `Enchufes: mínimo ${min.enchufes} (${min.ref}).`
      : min.enchufesLocal ? (r.tipo === 'local' ? `Enchufes: 1 por cada 15 m² o fracción del local completo, mínimo 3 (RIC N°10, 5.3). En blanco se ponen ${min.enchufesSug} aquí.` : 'Enchufes: sin mínimo propio, pero suman al del local completo (1 por cada 15 m² o fracción, mínimo 3; RIC N°10, 5.3).')
        : 'Enchufes: sin mínimo para este recinto.';
    txt = `${c} ${e}`;
  }
  return { min, est, phC, phE, txt };
}

// Convierte el estado del formulario (textos) en parámetros numéricos para calcularInstalacion
export function paramsDesdeEstado(s) {
  return {
    tipo: s.tipo, sistema: s.sistema, canalizaciones: s.canalizaciones?.length ? s.canalizaciones : ['embutido'], canalAlimentador: s.canalAlimentador,
    costero: s.costero, edificio: !!s.edificio, explosivo: !!s.explosivo, mt: !!s.mt, largoAlimentador: num(s.largoAlimentador), largoCircuito: num(s.largoCircuito), temp: num(s.temp) || 30,
    recintos: (s.recintos || []).map((r) => ({ id: r.id, tipo: r.tipo, nombre: r.nombre, area: num(r.area) ?? superficie(r), ancho: num(r.ancho), largo: num(r.largo), centros: num(r.centros), wCentro: num(r.wCentro), enchufes: num(r.enchufes), wEnchufe: num(r.wEnchufe) })),
    equipos: (s.equipos || []).map((e) => ({ id: e.id, nombre: e.nombre, W: num(e.W), motor: !!e.motor, portatil: !!e.portatil })),
    intemperie: s.intemperie !== false, cc: s.cc || 'no',
    bancoKvar: num(s.bancoKvar), neutro: s.neutro || 'nl',
    circuitosManual: Array.isArray(s.circuitos) ? { lista: s.circuitos, libres: s.circLibres || {} } : null,
  };
}

// Identificador estable de cada recinto y equipo, para que los circuitos editados los sigan aunque se agreguen o quiten otros
const nuevoId = (lista, pre) => { let n = lista.length + 1; while (lista.some((x) => x?.id === `${pre}${n}`)) n++; return `${pre}${n}`; };
function asegurarIds(s) {
  for (const [lista, pre] of [[s.recintos || [], 'r'], [s.equipos || [], 'q']]) {
    for (const x of lista) if (x && !x.id) x.id = nuevoId(lista, pre);
  }
}

export function vistaAsistente(app, state, save, setTitle) {
  state.instalacion ??= VACIO();
  const s = state.instalacion;
  asegurarIds(s);
  setTitle('Nueva instalación');
  let ultimo = null; // último resultado, para editar los circuitos sobre él

  const render = () => {
    const prov = provisorioDe(s.tipo);
    const recHTML = s.recintos.map((r, i) => {
      const info = infoMinimos(s.tipo, recNum(r)); const { min } = info;
      return `<div class="rec" data-i="${i}">
        <div class="rec-h"><select data-k="tipo">${Object.entries(RECINTOS).map(([k, v]) => `<option value="${k}" ${r.tipo === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <button type="button" class="del" data-del="rec" aria-label="Quitar">✕</button></div>
        <div class="g2">
          <label><span>Nombre (opcional)</span><input data-k="nombre" value="${esc(r.nombre)}"></label>
          <label><span>Superficie (m²)</span><input data-k="area" inputmode="decimal" value="${esc(r.area)}"></label>
          <label><span>Ancho (m)</span><input data-k="ancho" inputmode="decimal" value="${esc(r.ancho)}" placeholder="opcional"></label>
          <label><span>Largo (m)</span><input data-k="largo" inputmode="decimal" value="${esc(r.largo)}" placeholder="opcional"></label>
          <label><span>Centros de luz</span><input data-k="centros" inputmode="numeric" value="${esc(r.centros)}" placeholder="${info.phC}"></label>
          <label><span>W por luminaria</span><input data-k="wCentro" inputmode="decimal" value="${esc(r.wCentro)}" placeholder="100"></label>
          <label><span>Enchufes</span><input data-k="enchufes" inputmode="numeric" value="${esc(r.enchufes)}" placeholder="${info.phE}"></label>
          <label><span>W por enchufe</span><input data-k="wEnchufe" inputmode="decimal" value="${esc(r.wEnchufe)}" placeholder="250"></label>
        </div>
        <small class="min">${esc(info.txt)}</small>
        ${min.notas.map((n) => `<small class="min warn-s">${n}</small>`).join('')}
      </div>`;
    }).join('');
    const eqHTML = s.equipos.map((e, i) => `<div class="rec" data-e="${i}"><div class="g2">
        <label><span>Equipo</span><input data-k="nombre" value="${esc(e.nombre)}" placeholder="Ej: horno, calefón, aire acondicionado"></label>
        <label><span>Potencia (W)</span><input data-k="W" inputmode="decimal" value="${esc(e.W)}"></label></div>
        <div class="rec-h"><label class="chk"><input type="checkbox" data-k="motor" ${e.motor ? 'checked' : ''}> Tiene motor o compresor</label>
        ${prov ? `<label class="chk"><input type="checkbox" data-k="portatil" ${e.portatil ? 'checked' : ''}> Portátil (se enchufa)</label>` : ''}
        <button type="button" class="del" data-del="eq" aria-label="Quitar">✕</button></div></div>`).join('');

    app.innerHTML = `${pestanasInstalacion('consumo')}
      <p class="intro">Responde lo que sepas. Con eso armo una propuesta de circuitos, protecciones, tablero y materiales según los pliegos RIC, y te digo qué datos faltan.</p>
      <div class="actions ej3">${[['casa', 'Ejemplo casa'], ['local', 'Ejemplo local'], ['reunion', 'Ejemplo restaurante'], ['carro', 'Ejemplo food truck']].map(([k, t]) => botonEjemplo(k, t, s._ej === k, `data-ej="${k}"`)).join('')}</div>
      <form class="calc wiz" autocomplete="off">
        <h3>1. Tipo de instalación</h3>
        <label class="field"><span>Tipo de consumidor</span><select data-g="tipo">${Object.entries(TIPOS_INSTALACION).map(([k, v]) => `<option value="${k}" ${s.tipo === k ? 'selected' : ''}>${v.nombre}</option>`).join('')}</select>
          ${TIPOS_INSTALACION[s.tipo].reunion ? '<small class="warn-s">Se considera lugar de reunión de personas: materiales libres de halógenos (RIC N°04, 5.5).</small>' : ''}
          ${prov ? `<small class="warn-s">Suministro provisorio: se arma con el RIC N°11 sección ${prov === 'feria' ? '17 (ferias, eventos y stands; en carros de comida, por el aviso de la SEC)' : '16 (faenas)'}, canalización a la vista, cable multiconductor y declaración TE1 provisoria. Revisa también la ficha <a href="#/zonas/${prov === 'feria' ? 'feria' : 'provisional'}">${prov === 'feria' ? 'Ferias, eventos y recintos móviles' : 'Faenas provisionales'}</a>.</small>` : ''}</label>
        ${prov ? `<div class="field"><span>Suministro provisorio</span>
          <label class="chk"><input type="checkbox" data-g="intemperie" ${s.intemperie !== false ? 'checked' : ''}> Se instala a la intemperie (local mojado, RIC N°11 5.6.2): 10 mA en circuitos de enchufes y portátiles</label>
          ${prov === 'feria' ? `<label class="field"><span>¿Algún equipo con componente continua? (variadores trifásicos, cargadores, inversores)</span><select data-g="cc">${[['no', 'No: diferenciales tipo A'], ['si', 'Sí: diferenciales tipo B'], ['nose', 'No sé: tipo A o B']].map(([k, l]) => `<option value="${k}" ${(s.cc || 'no') === k ? 'selected' : ''}>${l}</option>`).join('')}</select><small>RIC N°11, 17.4.2.5 y RIC N°05, 7.8.3.</small></label>` : ''}
        </div>` : ''}
        <label class="field"><span>Empalme</span><div class="seg">${[['mono', 'Monofásico 220 V'], ['tri', 'Trifásico 380 V']].map(([k, l]) => `<button type="button" data-seg="sistema" data-val="${k}" class="${s.sistema === k ? 'on' : ''}">${l}</button>`).join('')}</div></label>
        ${s.sistema === 'tri' ? `<label class="field"><span>¿Hay cargas no lineales? (luces LED, computadores, variadores)</span><select data-g="neutro">${[['nl', 'Sí, sin filtros de armónicos: neutro 50 % mayor'], ['dist', 'Sí, con filtros en cada carga: neutro igual a la fase'], ['lin', 'No, solo calefacción, incandescentes y fuerza: neutro igual']].map(([k, l]) => `<option value="${k}" ${(s.neutro || 'nl') === k ? 'selected' : ''}>${l}</option>`).join('')}</select><small>Define el neutro del alimentador (RIC N°04, 5.3; RIC N°03, 6.4.2 y 6.4.3).</small></label>` : ''}
        <div class="field"><span>¿Cómo irán las canalizaciones? (marca todas las que apliquen)</span>
          ${Object.entries(CANALIZACIONES).map(([k, l]) => `<label class="chk"><input type="checkbox" data-canal="${k}" ${s.canalizaciones.includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}
          <label class="chk"><input type="checkbox" data-g="costero" ${s.costero ? 'checked' : ''}> Zona costera (hasta 10 km de la playa, DS 8/2019, art. 2) o ambiente con químicos corrosivos</label></div>
        <div class="field"><span>¿Aplica alguno de estos casos? (exigen memoria explicativa, RIC N°18 6.2.1)</span>
          <label class="chk"><input type="checkbox" data-g="edificio" ${s.edificio ? 'checked' : ''}> Edificio o conjunto habitacional</label>
          <label class="chk"><input type="checkbox" data-g="explosivo" ${s.explosivo ? 'checked' : ''}> Ambiente explosivo (por ejemplo, estación de servicio)</label>
          <label class="chk"><input type="checkbox" data-g="mt" ${s.mt ? 'checked' : ''}> Empalme en media tensión</label></div>
        <h3>2. Alimentador y distancias</h3>
        <div class="g2">
          <label class="field"><span>Largo empalme → tablero (m)</span><input data-g="largoAlimentador" inputmode="decimal" value="${esc(s.largoAlimentador)}"></label>
          <label class="field"><span>Largo típico de un circuito (m)</span><input data-g="largoCircuito" inputmode="decimal" value="${esc(s.largoCircuito)}" placeholder="15"></label>
          <label class="field"><span>Canalización del alimentador</span><select data-g="canalAlimentador">${Object.entries(CANALIZACIONES).map(([k, l]) => `<option value="${k}" ${s.canalAlimentador === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="field"><span>Temperatura ambiente (°C)</span><input data-g="temp" inputmode="decimal" value="${esc(s.temp)}"></label>
        </div>
        <h3>3. Recintos</h3>
        ${recHTML}
        <button type="button" class="add" data-add="rec">+ Agregar recinto</button>
        <h3>4. Equipos y artefactos fijos</h3>
        <p class="note">Horno, cocina eléctrica, calefón, termo, aire acondicionado, bombas, etc. Desde 1.500 W llevan circuito exclusivo.</p>
        ${eqHTML}
        <button type="button" class="add" data-add="eq">+ Agregar equipo</button>
        ${s.sistema === 'tri' ? `<label class="field"><span>Banco de condensadores (kvar), si el proyecto lleva</span><input data-g="bancoKvar" inputmode="decimal" value="${esc(s.bancoKvar ?? '')}" placeholder="sin banco">
          <small>Para corregir el factor de potencia bajo 0,93. Calcula los kvar en <a href="#/compensacion">Compensación de reactivos</a>; aquí se dibuja en el tablero con su protección y su cable (RIC N°07, 6.2).</small></label>` : ''}
        <div class="actions"><button type="button" id="calcular">Calcular proyecto</button><button type="button" id="limpiar" class="ghost">Empezar de nuevo</button></div>
      </form>
      <section id="wres"></section>`;
    bind();
  };

  // scroll: false cuando el cambio viene del plano (se queda donde está la persona)
  const recalc = (scroll = true) => {
    const out = document.getElementById('wres');
    if (!out) return;
    const y = window.scrollY;
    const p = paramsDesdeEstado(s);
    try {
      const r = calcularInstalacion(p);
      ultimo = r;
      out.innerHTML = resultado(r, p, s._ej);
      const bi = out.querySelector('#unifilar-img');
      if (bi) bi.onclick = () => exportarUnilineal(r, p, out.querySelector('#unifilar-msg'));
      const bm = out.querySelector('#a-memoria');
      if (bm) bm.onclick = () => llevarAMemoria(bm, r, p);
      const bc = out.querySelector('#a-cotizar');
      if (bc) bc.onclick = () => {
        let est = null;
        try { est = estimacionDesdeEstado(s, r); } catch (err) { console.error(err); }
        location.hash = `#/cotizaciones/${cotizarInstalacion(r, p, est, s)}`;
      };
      // Armado del tablero (armador.js): se repinta solo su parte al ajustarlo
      const slot = out.querySelector('#armado-slot');
      if (slot) {
        const tableros = () => tablerosDesdeInstalacion(r, p);
        const pintar = () => { slot.innerHTML = htmlArmador(tableros(), s.armador || {}); };
        const ctxArm = {
          store: () => (s.armador ??= {}), tableros, guardar: () => { save(); pintar(); },
          cotizar: (as) => {
            const id = crearCotizacionCon({ tipoTrabajo: tipoTrabajoDe(p),
              descripcion: 'Suministro, armado y conexionado del tablero de distribución (T.D.A.) según el RIC N°02, con el dibujo del armado y el diagrama unilineal en el PDF.',
              items: itemsCotizacion(as), tableros: as, unilineales: [unilinealInstalacion(r, p)] });
            location.hash = `#/cotizaciones/${id}`;
          },
        };
        pintar();
        slot.onclick = (e) => { clickArmador(e, ctxArm); };
        slot.onchange = (e) => { cambioArmador(e, ctxArm); };
      }
      try {
        montarPlano(out.querySelector('#plano-slot'), { s, r, guardar: save, recalcular: (sc = false) => { sincronizarForm(); recalc(sc); } });
      } catch (err) { console.error(err); }
    } catch (err) { console.error(err); out.innerHTML = '<p class="warn">Revisa los datos ingresados.</p>'; }
    if (scroll) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.scrollTo(0, y);
  };

  // Lleva al formulario los cambios hechos desde el plano (medidas y largo de circuito)
  function sincronizarForm() {
    app.querySelectorAll('form [data-i]').forEach((el) => {
      const rec = s.recintos[el.dataset.i]; if (!rec) return;
      for (const k of ['area', 'ancho', 'largo']) { const inp = el.querySelector(`[data-k=${k}]`); if (inp && inp.value !== String(rec[k] ?? '')) inp.value = rec[k] ?? ''; }
      actualizarMinimos(el, rec);
    });
    const lc = app.querySelector('[data-g=largoCircuito]');
    if (lc && lc.value !== String(s.largoCircuito ?? '')) lc.value = s.largoCircuito ?? '';
  }
  function actualizarMinimos(el, rec) {
    const info = infoMinimos(s.tipo, recNum(rec));
    el.querySelector('[data-k=centros]').placeholder = info.phC;
    el.querySelector('[data-k=enchufes]').placeholder = info.phE;
    el.querySelector('.min').textContent = info.txt;
  }

  function bind() {
    const form = app.querySelector('form');
    form.addEventListener('input', (e) => {
      const t = e.target;
      if (t.type === 'checkbox' || t.tagName === 'SELECT') return;
      const rec = t.closest('[data-i]'); const eq = t.closest('[data-e]');
      if (t.dataset.g) s[t.dataset.g] = t.value;
      else if (rec) s.recintos[rec.dataset.i][t.dataset.k] = t.value;
      else if (eq) s.equipos[eq.dataset.e][t.dataset.k] = t.value;
      if (rec && t.dataset.k === 'wCentro') actualizarMinimos(rec, s.recintos[rec.dataset.i]);
      if (rec && ['area', 'ancho', 'largo'].includes(t.dataset.k)) {
        // Ancho × largo calcula la superficie; si se escribe la superficie, se ajusta el largo
        const x = s.recintos[rec.dataset.i];
        const a = num(x.ancho); const l = num(x.largo); const sup = num(x.area);
        if (t.dataset.k !== 'area' && a > 0 && l > 0) { x.area = coma(a * l); rec.querySelector('[data-k=area]').value = x.area; }
        else if (t.dataset.k === 'area' && a > 0 && sup > 0) { x.largo = coma(sup / a); rec.querySelector('[data-k=largo]').value = x.largo; }
        actualizarMinimos(rec, x);
      }
      s._ej = null; marcarEjemplo(app, null); save();
    });
    form.addEventListener('change', (e) => {
      const t = e.target;
      const rec = t.closest('[data-i]'); const eq = t.closest('[data-e]');
      if (t.dataset.canal) {
        s.canalizaciones = t.checked ? [...new Set([...s.canalizaciones, t.dataset.canal])] : s.canalizaciones.filter((x) => x !== t.dataset.canal);
      } else if (t.dataset.g) {
        const antes = provisorioDe(s.tipo);
        s[t.dataset.g] = t.type === 'checkbox' ? t.checked : t.value;
        // Al pasar a un suministro provisorio, lo embutido pasa a la vista (RIC N°11, 16.4.4.1 y 17.4.5.1)
        if (t.dataset.g === 'tipo' && !antes && provisorioDe(s.tipo)) {
          if (s.canalizaciones.includes('embutido')) s.canalizaciones = [...new Set(s.canalizaciones.map((x) => (x === 'embutido' ? 'vista' : x)).concat('intemperie'))];
          if (s.canalAlimentador === 'embutido') s.canalAlimentador = 'intemperie';
        }
      } else if (rec) s.recintos[rec.dataset.i][t.dataset.k] = t.value;
      else if (eq) s.equipos[eq.dataset.e][t.dataset.k] = t.type === 'checkbox' ? t.checked : t.value;
      else return;
      s._ej = null; marcarEjemplo(app, null); save();
      if (t.tagName === 'SELECT' || t.dataset.canal) keepScroll(render);
    });
    form.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.seg) { s[b.dataset.seg] = b.dataset.val; save(); keepScroll(render); }
      if (b.dataset.add === 'rec') { s.recintos.push({ tipo: 'dormitorio', id: nuevoId(s.recintos, 'r') }); save(); keepScroll(render); }
      if (b.dataset.add === 'eq') { s.equipos.push({ nombre: '', W: '', id: nuevoId(s.equipos, 'q') }); save(); keepScroll(render); }
      if (b.dataset.del === 'rec') { s.recintos.splice(b.closest('[data-i]').dataset.i, 1); save(); keepScroll(render); }
      if (b.dataset.del === 'eq') { s.equipos.splice(b.closest('[data-e]').dataset.e, 1); save(); keepScroll(render); }
    });
    app.querySelectorAll('[data-ej]').forEach((b) => { b.onclick = () => { state.instalacion = structuredClone(EJEMPLOS_INSTALACION[b.dataset.ej].datos); state.instalacion._ej = b.dataset.ej; asegurarIds(state.instalacion); save(); vistaAsistente(app, state, save, setTitle); setTimeout(() => document.getElementById('calcular').click(), 0); }; });
    bindCircuitos(app.querySelector('#wres'));
    document.getElementById('calcular').onclick = () => recalc();
    document.getElementById('limpiar').onclick = () => { state.instalacion = VACIO(); save(); vistaAsistente(app, state, save, setTitle); };
  }

  // Edición de circuitos: cada cambio parte del último resultado (ya ordenado contra las cargas actuales)
  const editar = (fn) => {
    if (!ultimo?.manual) return;
    const m = structuredClone(ultimo.manual);
    if (fn(m) === false) return;
    s.circuitos = m.lista; s.circLibres = m.libres; save(); recalc(false);
  };
  const indice = (v) => (v === 'libre' || v === 'nuevo' ? v : Number(v));
  function bindCircuitos(wres) {
    wres.addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches('[data-mover]') && t.value) {
        const li = t.closest('li[data-k]');
        const cant = li.querySelector('[data-cant]')?.value;
        editar((m) => moverCarga(m, indice(li.dataset.desde), li.dataset.k, cant ? Number(cant) : null, indice(t.value)));
      } else if (t.matches('[data-traer]') && t.value) {
        const [desde, k] = [t.value.slice(0, t.value.indexOf('|')), t.value.slice(t.value.indexOf('|') + 1)];
        const i = Number(t.closest('[data-mc]').dataset.mc);
        editar((m) => moverCarga(m, indice(desde), k, null, i));
      } else if (t.matches('[data-mc-nombre]')) recalc(false);
    });
    wres.addEventListener('input', (e) => {
      const t = e.target;
      if (!t.matches('[data-mc-nombre]') || !Array.isArray(s.circuitos)) return;
      const i = Number(t.closest('[data-mc]').dataset.mc);
      if (s.circuitos[i]) { s.circuitos[i].nombre = t.value; save(); }
    });
    wres.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.circ === 'editar' && ultimo) {
        const m = manualDesdeAutomaticos(ultimo);
        s.circuitos = m.lista; s.circLibres = m.libres; save(); recalc(false);
      } else if (b.dataset.circ === 'agregar') {
        editar((m) => { m.lista.push({ nombre: '', cargas: {} }); });
      } else if (b.dataset.circ === 'auto') {
        if (b.dataset.conf !== '1') {
          b.dataset.conf = '1'; b.textContent = 'Se pierden tus cambios en los circuitos. Toca otra vez para confirmar.';
          setTimeout(() => { if (b.isConnected) { delete b.dataset.conf; b.textContent = '↺ Volver a los automáticos'; } }, 4000);
          return;
        }
        delete s.circuitos; delete s.circLibres; save(); recalc(false);
      } else if (b.dataset.mcAct) {
        const i = Number(b.closest('[data-mc]').dataset.mc);
        editar((m) => {
          if (b.dataset.mcAct === 'del') {
            for (const [k, n] of Object.entries(m.lista[i].cargas)) m.libres[k] = (m.libres[k] || 0) + n;
            m.lista.splice(i, 1);
          } else {
            const j = b.dataset.mcAct === 'up' ? i - 1 : i + 1;
            if (j < 0 || j >= m.lista.length) return false;
            [m.lista[i], m.lista[j]] = [m.lista[j], m.lista[i]];
          }
        });
      }
    });
  }

  // Pasa el proyecto a "Memoria de cálculo". Si allá hay otro proyecto, pide un segundo toque.
  function llevarAMemoria(b, r, p) {
    const actual = state.memoria;
    const conDatos = actual && actual.origen !== 'instalacion' && (actual.tableros || []).some((t) => (t.circuitos || []).length);
    if (conDatos && b.dataset.conf !== '1') {
      b.dataset.conf = '1'; const orig = b.textContent;
      b.textContent = 'Reemplaza la memoria que tienes abierta. Toca otra vez para confirmar.';
      setTimeout(() => { if (b.isConnected && b.dataset.conf === '1') { delete b.dataset.conf; b.textContent = orig; } }, 4000);
      return;
    }
    let est = null;
    try { est = estimacionDesdeEstado(s, r); } catch (err) { console.error(err); }
    const m = memoriaDesdeInstalacion(p, r, est, { tipo: r.tipoInfo.nombre.split(' (')[0], canal: CANALIZACIONES, reunion: r.tipoInfo.reunion });
    if (actual?.info) { m.info.autor = actual.info.autor || ''; if (actual.origen === 'instalacion') Object.assign(m.info, { proyecto: actual.info.proyecto || m.info.proyecto, cliente: actual.info.cliente || '', direccion: actual.info.direccion || '' }); }
    if (actual?.origen === 'instalacion') {
      // Conserva lo que se completó en la memoria (cortocircuito y tierra) al volver a traer el proyecto
      if (actual.cc?.IkEmp) m.cc.IkEmp = actual.cc.IkEmp;
      if (actual.tierra) m.tierra = { ...m.tierra, ...actual.tierra };
    }
    state.memoria = m;
    save();
    location.hash = '#/memoria';
  }

  function keepScroll(fn) { const y = window.scrollY; fn(); window.scrollTo(0, y); }
  render();
}

// Aviso de memoria explicativa según RIC N°18, con atajo a la memoria de cálculo
function htmlExigencias(r, p) {
  const ex = exigenciasRIC18({ kW: r.Ptotal / 1000, reunion: r.tipoInfo.reunion, edificio: p.edificio, explosivo: p.explosivo, mt: p.mt });
  const cuerpo = ex.memoria
    ? `<div class="big"><span class="badge bad">Obligatoria</span></div>
      <p>Este proyecto necesita memoria explicativa porque:</p>
      <ul>${ex.motivos.map((x) => `<li>${x.texto} (${x.ref}).</li>`).join('')}</ul>
      <p>También debes presentar el <b>informe de imágenes</b> de la instalación ejecutada (6.4.1).</p>
      ${ex.adicionales ? '<p class="warn-s">Por estar sobre 20 kW o en media tensión, la memoria debe incluir además el estudio de coordinación y selectividad de protecciones, los cálculos de iluminación y el cálculo y diseño de la puesta a tierra, con el registro de la medición de resistividad del terreno (6.2.3.2.8).</p>' : ''}`
    : `<div class="big"><span class="badge ok">No obligatoria</span></div>
      <p>Con ${fmt(ex.kW, 1)} kW (hasta 10 kW) y sin ninguno de los otros casos del punto 6.2.1, la memoria explicativa no es obligatoria. Igual puedes generarla.</p>`;
  return `<div class="result">
    <h3>Memoria explicativa</h3>
    ${cuerpo}
    <p class="note">Se usa la potencia instalada total como potencia declarada. Los otros casos (edificio, ambiente explosivo, media tensión) se marcan en "1. Tipo de instalación".</p>
    <div class="actions"><button type="button" id="a-memoria">📐 Abrir en Memoria de cálculo</button></div>
    <p class="note">La memoria de cálculo trae los circuitos, el alimentador, las caídas de tensión, las canalizaciones y la puesta a tierra. Ahí completas la Ik del empalme y la resistividad del terreno, y generas el PDF.</p>
    <p class="ref">📘 RIC N°18, puntos 6.2.1, 6.2.3 y 6.4.1.</p>
  </div>`;
}

// ---------- Suministro provisorio: lo que pide el RIC N°11 (sección 17 o 16) ----------
function htmlProvisorio(r) {
  const x = r.provisorio;
  if (!x) return '';
  return `<div class="result" id="provisorio">
    <h3>Suministro provisorio</h3>
    <p>${esc(x.alcance)}</p>
    ${x.secciones.map((sc) => `<h4>${esc(sc.titulo)}</h4><ul>${sc.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`).join('')}
    <h4>Declaración TE1 provisoria</h4>
    <ul>${x.te1.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <p class="ref">📘 ${esc(x.ref)} Lo marcado «Analogía:» viene de otra sección; «Criterio:», de la lectura de la app; «En la app:», de cómo se arma la propuesta.</p>
  </div>`;
}

// ---------- Circuitos: propuesta de la app o edición manual ----------
const ICONO = { luz: '💡', ench: '🔌', eq: '⚙️' };
const plural = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`;

// Automático, diferencial y conductor de referencia de un circuito
function referenciaCirc(c) {
  const d = c.dif;
  return `<p class="ref-aut">Automático de referencia: <b>${c.polos || 1}P ${c.In} A curva ${c.curva}</b>`
    + `${d ? ` · Diferencial ${d.n}: <b>${d.polos}P ${d.In} A ${d.sens} mA${d.tipoDif ? ` tipo ${d.tipoDif}` : ''}</b>${d.con.length ? ` (compartido con ${d.con.join(' y ')})` : ''}` : ''}`
    + ` · Conductor <b>${sec(c.S)}</b></p>`;
}
const chipsCirc = (c) => `<div class="chips"><span>${esc(c.conductor)}</span>${c.ducto ? `<span>Ducto Ø ${c.ducto.d} mm</span>` : ''}<span>${fmt(c.W, 0)} W</span><span>Ib ${fmt(c.Ib, 1)} A</span><span class="${c.caida > 5 - 3 ? 'bad-t' : ''}">ΔV ${fmt(c.caida)} %</span></div>`;
const avisosCirc = (lista) => (lista?.length ? `<ul class="avisos-c">${lista.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '');
const tituloCirc = (c) => `<b>${c.id}</b> ${c.nombre ? `${esc(c.nombre)} <span class="mute">· ${esc(c.tipo)}</span>` : esc(c.tipo)}${c.fase ? ` · ${c.fase}` : ''}`;

function htmlCircuitos(r) {
  const nota = `<p class="note">${r.provisorio ? `Cada circuito va en un cable multiconductor o cordón con fase, neutro y tierra (${r.provisorio.tipo === 'feria' ? 'RIC N°11, 17.3.2 y 17.4.5.6' : 'en faenas, los de acometidas e instalaciones exteriores, RIC N°11 16.4.4.3; Criterio: la app lo usa también adentro'}). Si va en tubería, el llenado sale de la tabla 4.21 del RIC N°04 (7.16.1.14).` : 'Cada circuito lleva fase, neutro y tierra en su propio ducto (tabla 4.17 o 4.19). Si juntas varios circuitos en un mismo ducto, usa la calculadora de llenado de ducto y aplica el factor fn de la tabla 4.6 cuando haya más de 3 conductores activos.'} Iluminación en 10 A con 1,5 mm² y enchufes en 16 A con 2,5 mm² (RIC N°04, 5.4). Cada circuito se carga hasta el 90% de su automático (RIC N°10, 5.1.4.4). La caída de los circuitos se limita a ${fmt(5 - 3)}% para que, sumada al 3% del alimentador, no pase del 5%. Curvas de referencia del RIC N°10, 5.1.4.2: B para iluminación y C para enchufes. Criterio: D para equipos con motor, por la corriente de partida.</p>
    ${r.fases ? `<p>Reparto por fase: L1 ${fmt(r.fases.L1, 0)} W · L2 ${fmt(r.fases.L2, 0)} W · L3 ${fmt(r.fases.L3, 0)} W</p>` : ''}`;
  if (!r.manual) {
    return `<div class="result" id="circuitos">
    <h3>Circuitos propuestos</h3>
    ${r.circuitos.map((c) => `<div class="circ">
      <div class="circ-h">${tituloCirc(c)}</div>
      <div class="circ-b">${c.partes.map((x) => esc(textoParte(x))).join(' · ')}</div>
      ${referenciaCirc(c)}${chipsCirc(c)}${avisosCirc(c.avisos)}
    </div>`).join('')}
    <div class="actions"><button type="button" data-circ="editar">✏️ Editar circuitos</button></div>
    <p class="note">Con "Editar circuitos" puedes agregar o quitar circuitos y decidir qué centros, enchufes y equipos lleva cada uno. La app recalcula el automático, el diferencial y el conductor de cada uno.</p>
    ${nota}
  </div>`;
  }
  const m = r.manual;
  const porMi = new Map(r.circuitos.map((c) => [c.mi, c]));
  const vacios = m.lista.map((x, j) => (porMi.has(j) ? -1 : j)).filter((j) => j >= 0);
  const etiqueta = (j) => {
    const c = porMi.get(j);
    return c ? `${c.id}${c.nombre ? ` ${c.nombre}` : ''} · ${c.tipo}` : `Circuito vacío${vacios.length > 1 ? ` ${vacios.indexOf(j) + 1}` : ''}`;
  };
  const cargas = r.cargas || [];
  const textoCarga = (x, n) => {
    const w = x.W / x.n;
    const que = x.clase === 'luz' ? plural(n, 'centro') : x.clase === 'ench' ? plural(n, 'enchufe') : '';
    return `${ICONO[x.clase] || ''} ${x.nombre}${que ? ` · ${que} de ${fmt(w, 0)} W` : ` · ${fmt(w, 0)} W`}`;
  };
  const destinos = (desde) => m.lista.map((_, j) => (j === desde ? '' : `<option value="${j}">${esc(etiqueta(j))}</option>`)).join('')
    + '<option value="nuevo">➕ Circuito nuevo</option>'
    + (desde === 'libre' ? '' : '<option value="libre">Quitar (dejar sin circuito)</option>');
  const filas = (obj, desde) => cargas.filter((x) => obj[x.k] > 0).map((x) => {
    const n = obj[x.k];
    return `<li data-k="${esc(x.k)}" data-desde="${desde}"><span class="mc-lbl">${esc(textoCarga(x, n))}</span><span class="mc-ctl">
      ${n > 1 ? `<select data-cant aria-label="Cuántos mover"><option value="">Todos</option>${Array.from({ length: n - 1 }, (_, v) => `<option value="${v + 1}">${v + 1}</option>`).join('')}</select>` : ''}
      <select data-mover aria-label="Mover a"><option value="">Mover a…</option>${destinos(desde)}</select></span></li>`;
  }).join('');
  const traer = (i) => {
    const grupos = [];
    const libres = cargas.filter((x) => m.libres[x.k] > 0);
    if (libres.length) grupos.push(`<optgroup label="Sin circuito">${libres.map((x) => `<option value="libre|${esc(x.k)}">${esc(textoCarga(x, m.libres[x.k]))}</option>`).join('')}</optgroup>`);
    m.lista.forEach((o, j) => {
      if (j === i) return;
      const xs = cargas.filter((x) => o.cargas[x.k] > 0);
      if (xs.length) grupos.push(`<optgroup label="${esc(etiqueta(j))}">${xs.map((x) => `<option value="${j}|${esc(x.k)}">${esc(textoCarga(x, o.cargas[x.k]))}</option>`).join('')}</optgroup>`);
    });
    return grupos.length ? `<select data-traer aria-label="Traer a este circuito"><option value="">＋ Traer a este circuito…</option>${grupos.join('')}</select>` : '';
  };
  const tarjeta = (mc, i) => {
    const c = porMi.get(i);
    const li = filas(mc.cargas, i);
    return `<div class="circ ed" data-mc="${i}">
      <div class="circ-h mc-h"><span>${c ? tituloCirc(c) : `<b>${esc(etiqueta(i))}</b>`}</span><span class="mc-btns">
        <button type="button" data-mc-act="up" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>↑</button><button type="button" data-mc-act="down" aria-label="Bajar" ${i === m.lista.length - 1 ? 'disabled' : ''}>↓</button><button type="button" class="del" data-mc-act="del" aria-label="Quitar circuito">✕</button></span></div>
      <input class="mc-nom" data-mc-nombre value="${esc(mc.nombre)}" placeholder="Nombre (opcional), ej: Dormitorios" aria-label="Nombre del circuito">
      ${li ? `<ul class="mc-items">${li}</ul>` : '<p class="min">Circuito vacío: elige abajo qué centros, enchufes o equipos lleva.</p>'}
      ${traer(i)}
      ${c ? `${referenciaCirc(c)}${chipsCirc(c)}${avisosCirc(c.avisos)}` : ''}
    </div>`;
  };
  const libres = filas(m.libres, 'libre');
  return `<div class="result" id="circuitos">
    <h3>Circuitos (editados por ti)</h3>
    <p class="note">Con "Mover a…" pasas centros, enchufes o equipos a otro circuito o a uno nuevo, y con "Traer a este circuito" eliges qué lleva cada uno. Con cada cambio se recalculan el automático, el diferencial, el conductor, la caída de tensión, el tablero, el diagrama, el plano y los materiales. Los avisos del RIC no bloquean nada: decides tú.</p>
    ${r.avisosCirc.length ? `<div class="avisos-g">${avisosCirc(r.avisosCirc)}</div>` : ''}
    ${m.lista.map(tarjeta).join('')}
    ${libres ? `<div class="circ ed libre" data-mc="libre"><div class="circ-h"><b>Sin circuito</b></div><ul class="mc-items">${libres}</ul></div>` : ''}
    <div class="actions"><button type="button" data-circ="agregar">+ Agregar circuito</button><button type="button" class="ghost" data-circ="auto">↺ Volver a los automáticos</button></div>
    ${nota}
  </div>`;
}

function resultado(r, p, ej) {
  const tri = p.sistema === 'tri';
  const ok = (b) => `<span class="badge ${b ? 'ok' : 'bad'}">${b ? 'Cumple' : 'Bajo el mínimo'}</span>`;
  // Lo que pide el RIC en cada recinto: mínimo de centros (vivienda) o nivel de iluminación (resto)
  const celdaCentros = (x) => (x.min.centros != null ? `mín. ${x.min.centros}`
    : x.lux?.Em ? `pide ${x.lux.Em} lx${x.lux.supuestoW && x.centrosEstimados ? ` · ≈${x.lux.N} LED ${fmt(x.lux.W, 0)} W` : x.lux.EmEst != null ? ` · da ≈${x.lux.EmEst}` : ''}` : 'sin cantidad fija');
  const celdaEnchufes = (x) => (x.min.enchufes != null ? `mín. ${x.min.enchufes}` : x.min.enchufesLocal ? 'suman al local' : 'sin mínimo');
  const al = r.alimentador;
  const curvaGeneral = 'C o D';
  return `
  <div class="result">
    ${ej ? `<p class="example">💡 Ejemplo: ${EJEMPLOS_INSTALACION[ej].txt}</p>` : ''}
    <h3>Resumen</h3>
    <div class="big">${fmt(r.kWdem)} kW de demanda</div>
    <table class="kv">
      <tr><td>Iluminación instalada</td><td>${fmt(r.Pluz, 0)} W</td></tr>
      <tr><td>Enchufes</td><td>${fmt(r.Penchufes, 0)} W</td></tr>
      <tr><td>Equipos</td><td>${fmt(r.Pequipos, 0)} W</td></tr>
      <tr><td>Potencia instalada total</td><td>${fmt(r.Ptotal / 1000)} kW</td></tr>
      <tr><td>Factor de demanda (tabla 3.1, ${r.tipoInfo.nombre.split(' (')[0]})</td><td>${fmt(r.demanda.factorGlobal, 3)}</td></tr>
      <tr><td>Corriente de demanda</td><td>${fmt(r.Idis, 1)} A${tri ? ' (fase más cargada)' : ''}</td></tr>
      <tr><td>Protección general</td><td>${r.InGeneral ?? '–'} A, ${r.tablero.general.polos} polos</td></tr>
    </table>
    <p class="ref">📘 RIC N°03 tabla 3.1: el factor se aplica a iluminación y enchufes; los equipos se suman al 100%.</p>
  </div>

  ${htmlProvisorio(r)}

  ${htmlExigencias(r, p)}

  ${r.faltantes.length ? `<div class="result falt"><h3>Datos que faltan</h3><ul>${r.faltantes.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}

  <div class="result">
    <h3>Recintos y mínimos RIC</h3>
    <table class="grid"><tr><th>Recinto</th><th>Centros</th><th>Enchufes</th><th></th></tr>
    ${r.recintos.map((x) => `<tr><td>${esc(x.nombre)}${x.area ? ` · ${fmt(x.area)} m²` : ''}</td><td>${x.nC} × ${fmt(x.wC, 0)} W<br><small${x.luxBajo ? ' class="warn-s"' : ''}>${celdaCentros(x)}</small></td><td>${x.nE} × ${fmt(x.wE, 0)} W<br><small>${celdaEnchufes(x)}</small></td><td>${x.bajoMin.length ? ok(false) : x.luxBajo ? '<span class="badge warn" title="Iluminación estimada bajo el nivel del anexo 10.1">Revisar</span>' : ok(true)}</td></tr>`).join('')}
    ${r.enchufesLocal ? `<tr><td><b>Local completo</b>${r.enchufesLocal.area ? ` · ${fmt(r.enchufesLocal.area)} m²` : ''}</td><td></td><td>${r.enchufesLocal.tiene} en total<br><small>mín. ${r.enchufesLocal.req} (1 c/15 m²)</small></td><td>${ok(r.enchufesLocal.ok)}</td></tr>` : ''}
    </table>
    ${p.tipo !== 'vivienda' ? `<p class="ref">📘 Fuera de vivienda el RIC no fija una cantidad de centros: la iluminación se diseña para el nivel del anexo 10.1 («pide») y la potencia se reparte en los centros necesarios (RIC N°10, 5.3). «Da ≈» es una estimación con techo de ${fmt(SUPUESTOS_LUX.hTecho, 1)} m, paredes claras y LED de ${SUPUESTOS_LUX.lmPorW} lm/W; el cálculo exacto está en <a href="#/iluminacion">Iluminación</a>.${r.enchufesLocal ? ' En un local comercial los enchufes se exigen por la superficie total del local: 1 triple por cada 15 m² o fracción, con un mínimo de 3.' : ''}</p>` : ''}
    ${qhRecintos(r.recintos, esc, r.enchufesLocal)}
    ${qhLux(r.recintos, esc)}
  </div>

  ${htmlCircuitos(r)}

  <div id="plano-slot"></div>

  <div class="result">
    <h3>Diagrama unilineal de referencia</h3>
    <div class="unifilar-wrap">${diagramaUnilineal(r, p)}</div>
    ${r.circuitos.length > 3 ? '<p class="min">Desliza el diagrama hacia el lado para verlo completo.</p>' : ''}
    <p class="note">Desde el empalme hasta cada circuito: medidor e interruptor del empalme, puesta a tierra de protección (T.P.) y de servicio (T.S.), alimentador, protección general, diferenciales de ${r.diferenciales.some((d) => d.sens === 10) ? '30 o 10' : '30'} mA (máximo 3 circuitos cada uno), automáticos y la sección de cada circuito. Las rayas sobre cada línea indican la cantidad de conductores. Antes de presentarlo, completa el poder de ruptura (kA), las marcas y modelos, el tipo de diferencial y el valor medido de la puesta a tierra.</p>
    <div class="actions"><button type="button" id="unifilar-img" class="ghost">🖼 Guardar o compartir imagen</button></div>
    <p id="unifilar-msg" class="note"></p>
    <p class="ref">📘 RIC N°18, 6.3.14 y 6.3.15 (contenido del diagrama unilineal), anexo 18.3 (simbología) y anexo 18.5 (ejemplo de diagrama).</p>
  </div>

  <div class="result" id="armado-slot"></div>

  <div class="result">
    <h3>Tablero de ejemplo</h3>
    <ul class="tab">
      <li><b>Protección general</b>: termomagnético ${r.tablero.general.polos}P ${r.InGeneral ?? '–'} A curva ${curvaGeneral}, corte omnipolar.</li>
      ${r.diferenciales.map((d, i) => `<li><b>Diferencial ${i + 1}</b>${d.fase ? ` (${d.fase})` : ''}: ${d.polos}P ${d.In ?? '–'} A, ${d.sens} mA${d.tipoDif ? ` tipo ${d.tipoDif}` : ''} ${d.ok ? `✅ ${d.porArriba ? `≥ general ${d.InArriba} A` : `≥ suma ${d.suma} A`}` : '❌ no cumple el RIC N°02, 6.2.6'}
        <ul>${d.circuitos.map((c) => `<li>${c.id}: termomagnético ${c.polos || 1}P ${c.In} A curva ${c.curva} → ${c.nombre ? `${esc(c.nombre)} (${c.tipo.toLowerCase()})` : c.tipo.toLowerCase()}, ${sec(c.S)}</li>`).join('')}</ul></li>`).join('')}
      <li>Barra de neutro y barra de tierra de protección. En esquema TN-S (neutralización) se unen solo en este tablero, antes de los diferenciales; aguas abajo el neutro y la tierra no se vuelven a tocar.</li>
      <li><b>Gabinete</b>: ${r.tablero.modulos} módulos usados + 25% de reserva = ${r.tablero.modulosConReserva} → gabinete de ${r.tablero.gabinete} módulos.</li>
    </ul>
    <p class="note">Máximo 3 circuitos por diferencial, sin que uno solo cubra toda la instalación, y el diferencial debe ser mayor o igual a la protección de arriba o a la suma de los automáticos que alimenta. La curva de la general se define con el estudio de selectividad (RIC N°10 indica D o K como referencia).</p>
    ${r.provisorio ? '' : `<p class="note">${NOTA_TIPO_DIF}</p>`}
    ${r.provisorio?.tipo === 'feria' ? '<p class="note">Puesta a tierra de protección de resistencia medida no superior a 20 Ω en toda instalación de feria, evento o carro, también con generador (RIC N°11, 17.4.2.3).</p>' : ''}
    <p class="note">Tierra de servicio: máximo 20 Ω. Con TN-S se acepta hasta 80 Ω si la instalación es de 10 kW o menos, la general corta fase y neutro, todos los alimentadores tienen un diferencial de 300 mA y todos los circuitos uno de 30 mA o menos (RIC N°06, 6.2.1). Criterio: que el de 300 mA sea selectivo (tipo S, que admite el RIC N°05, 8.7.6.9), para que no corte antes que los de 30 mA. También se acepta hasta 80 Ω, sin límite de potencia, con general de corte omnipolar y todos los tableros con protección de sobretensión permanente y transitoria (6.2.2).</p>
    ${htmlVerificacion(r.ric02 || [], esc)}
    <p class="ref">📘 RIC N°10, 5.1.3.5 a 5.1.3.7, 5.1.4.2 y 5.2 f. RIC N°05, 6.4.3 y 7.8.3. RIC N°06, 6.1 y 6.2. RIC N°02, 6.1.16.3 (reserva de 25%) y 6.2.6 (diferencial protegido por la termomagnética).</p>
  </div>

  <div class="result">
    <h3>Alimentador</h3>
    ${al && al.S ? `<div class="big">${sec(al.Smm)}</div>
      <table class="kv"><tr><td>Conductor sugerido</td><td>${esc(al.conductor)}</td></tr>
      <tr><td>Ducto</td><td>${!al.ducto ? '–' : al.ducto.d ? `Ø ${al.ducto.d} mm (${al.ducto.n} conductores)` : 'Ninguno de la tabla alcanza'}</td></tr>
      <tr><td>Canalización</td><td>${CANALIZACIONES[p.canalAlimentador]}</td></tr>
      <tr><td>Fases</td><td>${tri && al.SnMm !== al.Smm ? '3 fases' : tri ? '3 fases + neutro' : 'fase + neutro'} de ${sec(al.Smm)}</td></tr>
      ${tri && al.SnMm !== al.Smm ? `<tr><td>Neutro, 50 % mayor que la fase por las cargas no lineales</td><td>${al.SnMm ? sec(al.SnMm) : 'sobre la mayor de la tabla'}</td></tr>` : ''}
      <tr><td>Conductor de protección</td><td>${sec(al.SpeMm)}</td></tr>
      <tr><td>Capacidad corregida${al.cap.fEx < 1 ? ' (× 0,85 por ambiente explosivo)' : ''}</td><td>${fmt(al.cap.Ic, 0)} A ≥ ${r.InGeneral} A</td></tr>
      <tr><td>Caída de tensión</td><td>${fmt(al.caidaMm)} % (máx. ${fmt(al.pctMax)} %)</td></tr></table>
      ${al.Sfase ? `<p class="note">Con luces LED, computadores o variadores y sin filtros, el neutro va al menos 50 % mayor que la fase (RIC N°04, 5.3). Criterio: en un cable multiconductor todos son iguales, así que se sube de ${sec(al.Sfase)}, que alcanzan para las fases, a ${sec(al.Smm)}.</p>` : ''}
      <p class="note">${textoDuctoMedidor(al.ducto, al.Smm)}</p>
      ${al.alAire?.S ? `<p class="note">Criterio: el cordón se calcula dentro de una tubería, con la columna de 70 °C (método ${al.metodo}) de la tabla 4.4 del RIC N°04. Si va al aire, en bandeja perforada o escalerilla, manda su propia tabla, la 4.5: ${al.alAire.S < al.Smm ? `basta con ${sec(al.alAire.S)}, que soporta ${fmt(al.alAire.cap.Ic, 0)} A` : `los mismos ${sec(al.alAire.S)} soportan ${fmt(al.alAire.cap.Ic, 0)} A`} (sin sol directo, nota c).</p>` : ''}
      <p class="ref">📘 RIC N°03 5.1.2 y 5.1.3, RIC N°04 tablas 4.2, 4.4 (${al.tipoCable} °C, método ${al.metodo})${al.alAire ? ', 4.5' : ''}${!al.ducto ? ' y 4.7' : p.canalAlimentador === 'subterraneo' ? ', 4.7 y 4.29' : ', 4.7, 4.19 y 4.21'}, RIC N°06 anexo 6.7${tri ? `, ${al.neutro.punto} (neutro)` : ''}${al.cap.fEx < 1 ? ', RIC N°12 11.1.5' : ''}, RIC N°01 7.15.</p>`
    : '<p class="placeholder">Indica el largo del alimentador para dimensionarlo.</p>'}
  </div>

  <div class="result">
    <h3>Materiales</h3>
    <h4>Conductores</h4>
    <table class="kv">${r.materiales.conductores.map((c) => `<tr><td>${c.uso}</td><td>${c.tipo}</td></tr>`).join('')}</table>
    ${r.materiales.canal.map((c) => `<h4>${c.titulo}</h4><ul>${c.items.map((x) => `<li>${x}</li>`).join('')}</ul>`).join('')}
    ${r.materiales.generales.length ? `<h4>Condiciones especiales</h4><ul>${r.materiales.generales.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
    <div class="actions"><button type="button" id="a-cotizar">💰 Cotizar esta instalación</button></div>
    <p class="note">Crea una cotización nueva con los materiales y cantidades estimadas (cable y canalización según el plano, si lo dibujaste) y la mano de obra con tus tarifas por punto. Ahí completas los precios y el cliente.</p>
  </div>

  ${r.avisos.length ? `<div class="result"><h3>Supuestos y recordatorios</h3><ul class="small">${r.avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}
  <p class="aviso-ref">⚠️ Resultados, diagrama y plano son referenciales y pueden tener errores: compruébalos siempre antes de usarlos.</p>
  <p class="disclaimer">Propuesta preliminar para orientar el proyecto. Debe revisarla y firmarla un instalador eléctrico autorizado, con los cálculos y planos que exige el RIC N°18.</p>`;
}

// Exporta el diagrama unilineal como PNG (fondo blanco, el doble de resolución)
const exportarUnilineal = (r, p, msgEl) => exportarSvgPng(diagramaUnilineal(r, p, { tinta: '#14202b', fondo: '#ffffff', escala: 1 }), 'diagrama-unilineal.png', 'Diagrama unilineal', msgEl);
