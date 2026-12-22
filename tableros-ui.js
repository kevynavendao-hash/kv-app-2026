// Pantalla "Árbol de tableros" (Proyectar). Se guarda en el teléfono como el resto de los datos.
import * as T from './tableros.js';
import { SECCIONES_MM2 } from './calc.js';
import { caja } from './que-hacer.js';
import { unilinealArbol } from './unilineal-arbol.js';
import { exportarSvgPng } from './exportar-svg.js';
import { htmlVerificacion } from './ric02.js';
import { tablerosDesdeArbol } from './armador.js';
import { htmlArmador, clickArmador, cambioArmador, itemsCotizacion, unilinealDelArbol } from './armador-ui.js';
import { crearCotizacionCon } from './cotizaciones.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = (x, d = 2) => (Number.isFinite(x) ? Number(x).toLocaleString('es-CL', { maximumFractionDigits: d }) : '–');
const num = (t) => { const n = Number(String(t ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };

export function refsTableros({ st, save, ref }) {
  const datos = () => (st()['arbol-tableros'] ??= { ...structuredClone(T.EJEMPLO_ARBOL), sel: 'tg' });
  return [{
    id: 'arbol-tableros', icon: '🌳', titulo: 'Árbol de tableros', sub: 'Caída acumulada, demanda y cortocircuito en cada tablero',
    html: () => {
      const d = datos();
      const r = T.calcularArbol(d);
      const orden = T.ordenArbol(d.nodos);
      const sel = d.nodos.find((n) => n.id === d.sel) || null;
      const f = d.fuente;
      const fila = (n) => {
        const x = r.res[n.id]; if (!x) return '';
        const padre = d.nodos.find((p) => p.id === n.padre);
        const icc = n.tipo === 'tablero'
          ? (x.Ik != null ? `Icc en barra ${fmt(x.Ik, 2)} kA · automáticos de ${x.icu ? `${fmt(x.icu, 1)} kA` : 'más de 50 kA'} o más` : '')
          : (padre && r.res[padre.id]?.Ik != null ? `Protección en ${esc(padre.nombre)}: ${fmt(r.res[padre.id].icu ?? 50, 1)} kA o más` : '');
        return `<button type="button" class="arbol-n${n.id === d.sel ? ' on' : ''}" data-nodo="${n.id}" style="--prof:${x.prof}">
          <span class="arbol-t"><b>${n.tipo === 'tablero' ? '▣' : '↳'} ${esc(n.nombre || 'Sin nombre')}</b><span class="badge ${x.ok ? 'ok' : 'bad'}">${fmt(x.total, 2)} %</span></span>
          <small>${n.tipo === 'tablero' ? 'Demanda' : 'Carga'} ${fmt(x.P, 2)} kW · ${fmt(x.I, 1)} A · ${n.fases === 'tri' ? '3F' : '1F'} · ${fmt(num(n.L), 0)} m de ${fmt(num(n.S), 1)} mm² ${n.material === 'al' ? 'Al' : 'Cu'} · tramo ${fmt(x.caida, 2)} %</small>
          ${icc ? `<small>${icc}</small>` : ''}
          ${x.prot ? `<small>Protección ${x.prot.In} A curva ${x.prot.curva}${x.prot.icu ? ` · ${fmt(x.prot.icu, 1)} kA` : ''}: ${x.prot.magneticoOk === false ? '<b class="bad-t">no dispara seguro</b>' : x.prot.magneticoOk ? 'dispara ✓' : ''}${x.prot.corteOk === false ? ' · <b class="bad-t">poder de corte bajo</b>' : ''}</small>` : ''}</button>`;
      };
      const campo = (k, label, val, extra = '') => `<label class="lbl">${label}<input data-campo="${k}" type="text" inputmode="decimal" value="${esc(String(val ?? '').replace('.', ','))}" ${extra}></label>`;
      // Diferenciales del mismo tablero a los que se puede sumar este circuito (máximo 3 circuitos por diferencial)
      const juntos = (n) => {
        if (n.tipo !== 'circuito') return [];
        const propio = r.res[n.id]?.uni?.difG;
        const gs = new Map();
        for (const h of T.hijos(d.nodos, n.padre)) {
          const u = r.res[h.id]?.uni; if (h === n || h.tipo !== 'circuito' || !h.dif || !u?.difG || u.difG === propio) continue;
          const g = gs.get(u.difG) || { difG: u.difG, In: u.difIn, sens: h.dif, n: 0, nombres: [] };
          g.n += 1; g.nombres.push(h.nombre || 'circuito'); gs.set(u.difG, g);
        }
        return [...gs.values()].filter((g) => g.n < 3).map((g) => ({ ...g, nombres: g.nombres.join(' y ') }));
      };
      const hermanos = sel ? T.hijos(d.nodos, sel.padre) : [];
      const iH = sel ? hermanos.indexOf(sel) : -1;
      const editor = sel ? `<div class="armador arbol-ed" style="--prof:${r.res[sel.id]?.prof ?? 0}">
        <h4>${sel.tipo === 'tablero' ? 'Tablero' : 'Circuito'}: ${esc(sel.nombre)}</h4>
        <label class="lbl">Nombre<input data-campo="nombre" type="text" value="${esc(sel.nombre)}"></label>
        <div class="seg" data-grupo="fases">${[['mono', 'Monofásico'], ['tri', 'Trifásico']].map(([k, t]) => `<button type="button" data-fases="${k}" class="${(sel.fases || 'mono') === k ? 'on' : ''}"${k === 'tri' && d.fuente.tri === false ? ' disabled title="La fuente es monofásica"' : ''}>${t}</button>`).join('')}</div>
        <div class="g2">${campo('L', `Largo del ${sel.tipo === 'tablero' ? 'alimentador' : 'circuito'} (m)`, sel.L)}
          <label class="lbl">Sección de la fase (mm²)<select data-campo="S">${SECCIONES_MM2.map((s) => `<option value="${s}"${Number(sel.S) === s ? ' selected' : ''}>${fmt(s, 1)}</option>`).join('')}</select></label></div>
        ${sel.fases === 'tri' && sel.tipo === 'tablero' ? '<p class="note">Con cargas no lineales, como luces LED o computadores, el neutro del alimentador trifásico va un 50 % más grueso que la fase (RIC N°04, 5.3, y RIC N°03, 6.4.3): calcúlalo en Conductor.</p>' : ''}
        <div class="seg">${[['cu', 'Cobre'], ['al', 'Aluminio']].map(([k, t]) => `<button type="button" data-material="${k}" class="${(sel.material || 'cu') === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        <p class="lbl-t">Protección al inicio del ${sel.tipo === 'tablero' ? 'alimentador' : 'circuito'} (opcional)</p>
        <div class="g3">${campo('In', 'In (A)', sel.In)}
          <label class="lbl">Curva<select data-campo="curva">${['B', 'C', 'D', 'K'].map((c) => `<option${(sel.curva || 'C') === c ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
          ${campo('icu', 'Poder de corte (kA)', sel.icu)}</div>
        <div class="g2"><label class="lbl">Diferencial<select data-campo="dif">${[['', 'Sin diferencial'], ['10', '10 mA'], ['30', '30 mA'], ['300', '300 mA']].map(([k, t]) => `<option value="${k}"${String(sel.dif ?? '') === k ? ' selected' : ''}>${t}</option>`).join('')}${juntos(sel).map((g) => `<option value="junto:${esc(g.difG)}">Junto con ${esc(g.nombres)} (diferencial ${g.In ?? '…'} A ${g.sens} mA)</option>`).join('')}</select></label>
          ${sel.dif ? campo('difIn', 'In del diferencial (A)', sel.difIn, `placeholder="${r.res[sel.id]?.uni?.difIn ?? ''} (RIC N°02)"`) : ''}</div>
        ${sel.dif && sel.tipo === 'circuito' ? `<div class="g2">${campo('difTM', 'Termomagnética antes del diferencial (A)', sel.difTM, 'placeholder="opcional"')}</div>
          <p class="note">Opcional: un automático propio antes del diferencial (RIC N°02, 6.2.6). El diferencial cumple si su In es igual o mayor que ese automático; si no lo pones, se compara con la general del tablero o con la suma de los automáticos de abajo.${(r.res[sel.id]?.uni?.difN || 1) > 1 ? ' Lo que escribas aquí y en «In del diferencial» vale para todos los circuitos de este diferencial.' : ''}</p>` : ''}
        ${sel.dif && sel.tipo === 'circuito' && (() => { const hs = T.hijos(d.nodos, sel.padre); const i = hs.indexOf(sel); return i > 0 && hs[i - 1].tipo === 'circuito' && hs[i - 1].dif; })()
    ? `<label class="chk"><input type="checkbox" data-chk="difCon"${sel.difCon ? ' checked' : ''}> Comparte el diferencial del circuito anterior (máximo 3 circuitos por diferencial)</label>` : ''}
        ${sel.dif && r.res[sel.id]?.uni?.difOk === false ? '<p class="warn-s">❌ El diferencial no cumple el RIC N°02, 6.2.6: su In debe ser igual o mayor que la protección de arriba, o que la suma de los automáticos que dependen de él.</p>' : ''}
        ${sel.tipo === 'circuito' ? `<div class="g2">${campo('kW', 'Potencia (kW)', sel.kW)}${campo('fp', 'Factor de potencia', sel.fp)}</div>`
          : campo('fd', 'Factor de demanda del tablero (0 a 1)', sel.fd, 'placeholder="1"')}
        <div class="seg arm-bot">${sel.tipo === 'tablero' ? '<button type="button" data-agregar="circuito">＋ Circuito</button><button type="button" data-agregar="tablero">＋ Subtablero</button>' : ''}
          ${sel.padre ? `<button type="button" data-mover-nodo="-1"${iH <= 0 ? ' disabled' : ''} aria-label="Subir">▲ Subir</button><button type="button" data-mover-nodo="1"${iH >= hermanos.length - 1 ? ' disabled' : ''} aria-label="Bajar">▼ Bajar</button>` : ''}
          <button type="button" data-quitar-nodo>${sel.padre ? 'Quitar' : 'Quitar todo'}</button></div>
        ${sel.tipo === 'tablero' ? '<p class="note">El factor de demanda reduce la suma de lo que cuelga del tablero porque no todo funciona a la vez. Para viviendas usa la tabla 3.1 del RIC N°03 (calculadora Demanda de alimentadores); sin datos, deja 1.</p>' : ''}
      </div>` : '<p class="note">Toca un tablero o circuito para editarlo.</p>';
      const peor = r.peor ? d.nodos.find((n) => n.id === r.peor.id) : null;
      return `<section class="result arbol-pantalla">
        <p class="note">Arma la instalación desde el empalme: tablero general, subtableros y circuitos. Toca cada elemento para cambiar su largo, sección y carga. Todo se recalcula al instante y queda guardado en el teléfono.</p>
        <h4>Empalme</h4>
        <div class="seg">${[['empalme', 'Empalme de la distribuidora'], ['trafo', 'Transformador propio']].map(([k, t]) => `<button type="button" data-fuente-modo="${k}" class="${f.modo === k ? 'on' : ''}">${t}</button>`).join('')}</div>
        <div class="seg">${[['1', 'Trifásico'], ['0', 'Monofásico']].map(([k, t]) => `<button type="button" data-fuente-tri="${k}" class="${(f.tri !== false) === (k === '1') ? 'on' : ''}">${t}</button>`).join('')}</div>
        <div class="g2">${f.modo === 'trafo' ? `<label class="lbl">Potencia (kVA)<input data-fuente="S" type="text" inputmode="decimal" value="${esc(f.S)}"></label><label class="lbl">Ucc (%)<input data-fuente="ucc" type="text" inputmode="decimal" value="${esc(f.ucc)}"></label>`
          : `<label class="lbl">Icc en el empalme (kA)<input data-fuente="Ik" type="text" inputmode="decimal" value="${esc(f.Ik)}"></label>`}
          <label class="lbl">Tensión (V)<input data-fuente="U" type="text" inputmode="decimal" value="${esc(f.U)}"></label></div>
        ${f.modo !== 'trafo' ? `<p class="note">La corriente de cortocircuito del empalme la informa la distribuidora. Si no la tienes, 10 kA es un valor conservador para empalmes en baja tensión urbanos (criterio). La protección que forma parte del empalme necesita un poder de corte de 1,2 veces esa corriente o más${num(f.Ik) > 0 ? `: ${fmt(1.2 * num(f.Ik), 2)} kA` : ''} (RIC N°01, 8.2).</p>` : ''}
        <h4>Instalación</h4>
        <div class="arbol">${orden.map((n) => fila(n) + (n.id === d.sel ? editor : '')).join('') || '<p class="note">No hay tableros.</p>'}</div>
        ${d.nodos.length ? (sel ? '' : editor) : '<div class="actions"><button type="button" data-agregar-raiz>＋ Tablero general</button></div>'}
        ${r.src ? `<h4>Cortocircuito por barra (IEC 60909)</h4>
        <div class="tabla-scroll"><table class="grid memo-t"><tr><th>Punto</th><th>Ik máx kA</th><th>ip kA</th><th>Ik mín kA</th><th>Protección</th></tr>
        ${orden.map((n) => { const x = r.res[n.id]; if (!x) return ''; const p = x.prot;
    const est = !p ? '–' : `${p.In} A ${p.curva}: ${p.magneticoOk === false ? `❌ necesita ${fmt(p.disparo / 1000, 2)} kA` : '✅ dispara'}${p.corteOk === false ? ` · ❌ ${fmt(p.icu, 1)} kA < ${fmt(p.IkPadre, 2)} kA` : p.corteOk ? ' · ✅ corte' : ''}${!p.sobrecargaOk ? ' · ⚠️ In bajo la corriente' : ''}`;
    return `<tr><td>${'·'.repeat(x.prof)} ${esc(n.nombre)}</td><td>${fmt(x.Ik, 2)}</td><td>${fmt(x.ip, 2)}</td><td>${fmt(x.IkMin, 3)}</td><td>${est}</td></tr>`; }).join('')}</table></div>
        <p class="note">Ik máx: falla trifásica en la barra (monofásica si el tablero es monofásico), c = 1,05 y conductor a 20 °C. Úsala para el poder de corte de las protecciones de esa barra. ip = κ · √2 · Ik es la corriente de choque, para los esfuerzos en barras. Ik mín: falla a tierra al final del tramo, c = 0,95 y conductor caliente, con la vuelta por la tierra de protección mínima (RIC N°06, anexo 6.7) y, hasta el tablero general, por el neutro; tiene que hacer disparar el magnético de la protección (5 In en curva B, 10 In en C, 20 In en D).</p>
        ${r.protMal.length ? caja({ que: 'hay protecciones que no cortan la falla máxima de su barra o que no disparan de forma instantánea con la falla mínima al final del tramo.', pasos: [...r.protMal.map((id) => { const n = d.nodos.find((x) => x.id === id); const p = r.res[id].prot; const m = [];
      if (p.corteOk === false) m.push(`usa una protección de ${fmt(T.PODER.find((k) => k >= p.IkPadre) ?? 50, 1)} kA o más`);
      if (p.magneticoOk === false) m.push(`sube la sección, acorta el tramo o usa curva ${p.curva === 'D' ? 'C' : 'B'} (necesita ${fmt(p.disparo / 1000, 2)} kA y llegan ${fmt(r.res[id].IkMin, 3)} kA)`);
      return `<b>${esc(n.nombre)}</b>: ${m.join('; ')}.`; })], ref: 'RIC N°05, 8.7.6.2 (corte por falla a tierra) y RIC N°10, 5.1.4.2 (curvas y nivel de ruptura); IEC 60909-0.' }) : ''}` : ''}
        <h4>Tableros según el RIC N°02</h4>
        ${htmlVerificacion(r.ric02Inst, esc, { titulo: 'Tablero general' })}
        ${orden.filter((n) => n.tipo === 'tablero').map((n) => htmlVerificacion(r.ric02[n.id] || [], esc, { titulo: n.nombre || 'Tablero' })).join('')}
        <h4>Diagrama unilineal</h4>
        <p class="note">Se arma solo con el árbol: cada cambio de sección, largo, protección o diferencial se ve aquí al instante.</p>
        <div class="unifilar-wrap">${unilinealArbol(d, r)}</div>
        <div class="actions"><button type="button" data-exportar-unilineal>🖼️ Guardar como imagen</button></div><p class="note" id="arbol-uni-msg"></p>
        ${htmlArmador(tablerosDesdeArbol(d, r), d.armador || {})}
        <h4>Resumen</h4>
        <table class="kv">${peor ? `<tr><td>Punto más desfavorable</td><td>${esc(peor.nombre)}: ${fmt(r.peor.total, 2)} %</td></tr>` : ''}
          <tr><td>Límites (RIC N°03)</td><td>3 % hasta cada tablero · 5 % hasta el final de cada circuito</td></tr>
          <tr><td>Fuera de límite</td><td>${r.fallas.length ? r.fallas.map((id) => esc(d.nodos.find((n) => n.id === id)?.nombre)).join(', ') : 'Ninguno'}</td></tr></table>
        ${r.fallas.length ? caja({
    que: 'en los tramos marcados en rojo la caída acumulada desde el empalme pasa el límite (3 % hasta cada tablero, 5 % hasta el final de cada circuito). Los equipos al final reciben menos tensión de la nominal.',
    pasos: [...r.fallas.map((id) => { const n = d.nodos.find((x) => x.id === id); const x = r.res[id]; const a = T.arreglarCaida(n, x); if (!a) return '';
      const padre = d.nodos.find((p) => p.id === n.padre);
      if (a.arriba) return `<b>${esc(n.nombre)}</b> (${fmt(x.total, 2)} %): lo de aguas arriba ya llega a ${fmt(x.acum, 2)} %. Arregla primero ${padre ? `<b>${esc(padre.nombre)}</b>` : 'el alimentador'}.`;
      return `<b>${esc(n.nombre)}</b> (${fmt(x.total, 2)} %): ${a.S ? `sube a ${fmt(a.S, 1)} mm² (el tramo queda en ${fmt(a.pctS, 2)} %)` : 'ninguna sección de la lista alcanza: divide la carga'}${a.Lmax ? `, o con ${fmt(num(n.S), 1)} mm² acorta el tramo a ${fmt(Math.floor(a.Lmax * 10) / 10, 1)} m` : ''}${padre ? `, o sube la sección de ${esc(padre.nombre)} para que le deje más margen` : ''}.`; }),
      'Subir un alimentador baja la caída de todos los circuitos que cuelgan de él: muchas veces conviene más que subir cada circuito.'],
    ref: 'RIC N°03, punto 5.1.3.',
  }) : ''}
        <p class="note">La caída se calcula con la corriente de demanda de cada tramo, resistividad en servicio 0,0225 Ω·mm²/m en cobre (0,036 en aluminio) y reactancia 0,08 mΩ/m (IEC 60364-5-52, anexo G), igual que la calculadora Caída de tensión y la Memoria de cálculo. El cortocircuito es el máximo trifásico en cada tablero (monofásico si el tablero es monofásico), con el método de impedancias de la calculadora Cortocircuito. Revisa además que cada conductor soporte su corriente (Conductor por capacidad).</p>
        <div class="actions"><button type="button" class="ghost" data-reiniciar-arbol>Volver al ejemplo</button><a class="btn ghost" href="#/caida">📉 Caída de tensión</a><a class="btn ghost" href="#/cortocircuito">💥 Cortocircuito</a></div>
        ${ref('RIC N°03: caída de tensión máxima 3 % en alimentadores y 5 % hasta el punto más desfavorable; demanda con las tablas 3.1 y 3.2. Poder de ruptura de las protecciones: RIC N°05.')}</section>`;
    },
    despues(app, rehacer) {
      const el = app.querySelector('.arbol-pantalla'); // se reemplaza en cada render: los eventos no se acumulan
      const d = datos();
      const sel = () => d.nodos.find((n) => n.id === d.sel);
      const guardar = () => { save(); rehacer(); };
      const ctxArm = {
        store: () => (d.armador ??= {}), tableros: () => tablerosDesdeArbol(d, T.calcularArbol(d)), guardar,
        cotizar: (as) => {
          const id = crearCotizacionCon({ tipoTrabajo: 'Instalación eléctrica nueva', descripcion: `Suministro, armado y conexionado de ${as.length > 1 ? `${as.length} tableros` : `el ${as[0].nombre}`} según el RIC N°02, con el dibujo del armado y el diagrama unilineal en el PDF.`, items: itemsCotizacion(as), tableros: as, unilineales: [unilinealDelArbol(d)] });
          location.hash = `#/cotizaciones/${id}`;
        },
      };
      el.addEventListener('click', (e) => {
        if (clickArmador(e, ctxArm)) return;
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.nodo) { d.sel = b.dataset.nodo; return guardar(); }
        if ('exportarUnilineal' in b.dataset) { exportarSvgPng(unilinealArbol(d, T.calcularArbol(d), { tinta: '#14202b', fondo: '#ffffff', escala: 1 }), 'unilineal-tableros.png', 'Diagrama unilineal', el.querySelector('#arbol-uni-msg')); return; }
        if (b.dataset.fuenteModo) { d.fuente.modo = b.dataset.fuenteModo; return guardar(); }
        if (b.dataset.fuenteTri) { d.fuente.tri = b.dataset.fuenteTri === '1'; if (!d.fuente.tri) { d.fuente.U = 220; d.nodos.forEach((n) => { n.fases = 'mono'; }); } else if (Number(d.fuente.U) === 220) d.fuente.U = 380; return guardar(); }
        if (b.dataset.fases && sel()) { sel().fases = d.fuente.tri === false ? 'mono' : b.dataset.fases; return guardar(); }
        if (b.dataset.material && sel()) { sel().material = b.dataset.material; return guardar(); }
        if (b.dataset.agregar && sel()) {
          const tablero = b.dataset.agregar === 'tablero';
          const id = T.nuevoId(d.nodos, tablero ? 'st' : 'c');
          d.nodos.push(tablero ? { id, padre: sel().id, nombre: `Subtablero ${id.slice(2)}`, tipo: 'tablero', fases: d.fuente.tri === false ? 'mono' : 'tri', L: 20, S: 6, material: 'cu', fd: 1 }
            : { id, padre: sel().id, nombre: `Circuito ${id.slice(1)}`, tipo: 'circuito', fases: 'mono', L: 20, S: 2.5, material: 'cu', kW: 1, fp: 0.95 });
          d.sel = id; return guardar();
        }
        if (b.dataset.moverNodo && sel()) { d.nodos = T.moverNodo(d.nodos, d.sel, Number(b.dataset.moverNodo)); return guardar(); }
        if ('quitarNodo' in b.dataset && sel()) {
          if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = 'Toca otra vez para quitar'; return; }
          const p = sel().padre; d.nodos = T.quitarNodo(d.nodos, d.sel); d.sel = p; return guardar();
        }
        if ('agregarRaiz' in b.dataset) { d.nodos.push({ id: 'tg', padre: null, nombre: 'Tablero general', tipo: 'tablero', fases: d.fuente.tri === false ? 'mono' : 'tri', L: 20, S: 10, material: 'cu', fd: 1 }); d.sel = 'tg'; return guardar(); }
        if ('reiniciarArbol' in b.dataset) {
          if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = 'Toca otra vez: se borra lo que armaste'; return; }
          st()['arbol-tableros'] = { ...structuredClone(T.EJEMPLO_ARBOL), sel: 'tg' }; return guardar();
        }
      });
      el.addEventListener('change', (e) => {
        if (cambioArmador(e, ctxArm)) return;
        const t = e.target;
        if (t.dataset.chk && sel()) { sel()[t.dataset.chk] = t.checked; return guardar(); }
        if (t.dataset.fuente) { const val = num(t.value) ?? t.value; if (d.fuente[t.dataset.fuente] === val) return; d.fuente[t.dataset.fuente] = val; return guardar(); }
        if (t.dataset.campo === 'dif' && sel() && t.value.startsWith('junto:')) {
          d.nodos = T.juntarConDiferencial(d.nodos, d.sel, t.value.slice(6), T.calcularArbol(d).res); return guardar();
        }
        if (t.dataset.campo && sel()) { const k = t.dataset.campo; const val = k === 'nombre' || k === 'curva' ? t.value : num(t.value);
          if (sel()[k] === val) return; // el blur del campo al redibujar dispara otro change con el mismo valor
          // La In del diferencial y su termomagnética valen para todos los circuitos que comparten ese diferencial
          if (k === 'difIn' || k === 'difTM') {
            const res = T.calcularArbol(d).res; const g = res[d.sel]?.uni?.difG;
            for (const n of d.nodos) if (n === sel() || (g && n.padre === sel().padre && res[n.id]?.uni?.difG === g)) n[k] = val;
            return guardar();
          }
          sel()[k] = val; return guardar(); }
      });
    },
  }];
}
