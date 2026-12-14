// Pantallas de seguridad eléctrica (NFPA 70E 2021 como referencia, RIC N°17 como norma chilena):
// energía incidente por arco, categoría de EPP por tabla, límites de aproximación, checklist de trabajo
// seguro y EPP. Mismo formato que CALCS y REFS de app.js.
import * as S from './seguridad.js';
import { diagramaDistancias } from './diagramas.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const AVISO_NFPA = 'La NFPA 70E es una norma de EE.UU. que en Chile se usa como referencia técnica: no es obligatoria. Lo exigible es el RIC N°17 (programa de seguridad eléctrica y 5 reglas de oro), la Ley 16.744 y el DS 44 de 2024. Primero siempre se busca desenergizar.';
const tiempo = (v) => (v.tdesp === 'otro' ? v.tOtro : Number(v.tdesp));
const opcV = [['220', '220 V (monofásico)'], ['380', '380 V (trifásico BT)'], ['400', '400 V (secundario de transformador)'], ['13200', '13,2 kV'], ['23000', '23 kV']];

export function calcsSeguridad({ fmt, ok, ref }) {
  const m = (x) => (x == null ? '–' : x >= 1000 ? `${fmt(x / 1000, 2)} m` : `${fmt(x, 0)} mm`);
  const metro = (x) => (x == null ? 'No especificado' : x === 0 ? 'Evitar contacto' : `${fmt(x, 1)} m`);
  const lista = (l) => `<ul>${l.map((x) => `<li>${x}</li>`).join('')}</ul>`;
  const limitesHTML = (V, cc = false) => {
    const l = S.limitesAproximacion({ V, cc });
    if (!l || l.fuera) return '';
    const g = S.claseGuante({ V, cc });
    return `<tr><td>Límite de aproximación limitado (partes fijas)</td><td>${metro(l.fijo)}</td></tr>
      <tr><td>Límite de aproximación restringido</td><td>${metro(l.restringido)}</td></tr>
      ${g ? `<tr><td>Guantes aislantes mínimos</td><td>Clase ${g[0]} (hasta ${fmt(cc ? g[2] : g[1], 0)} V)</td></tr>` : ''}`;
  };
  return [
    {
      id: 'arco-energia', icon: '⚡', titulo: 'Energía incidente por arco', sub: 'cal/cm², límite de arco y EPP · NFPA 70E',
      fields: [
        { id: 'V', label: 'Tensión entre fases (V)', type: 'combo', options: opcV, def: '380' },
        { id: 'Ibf', label: 'Corriente de cortocircuito trifásica en el punto (kA)', hint: 'Corriente de falla franca donde vas a trabajar. Si no la tienes, calcúlala en <a href="#/cortocircuito">Cortocircuito en un punto</a>.' },
        { id: 'tdesp', label: 'Tiempo que tarda la protección de aguas arriba en despejar', type: 'select', options: S.TIEMPOS_DESPEJE, def: '0.03', hint: 'Es la protección que corta la falla en el punto de trabajo, no la del circuito que intervienes. Valores típicos a 50 Hz; lo correcto es leerlo en la curva de la protección con la corriente de arco.' },
        { id: 'tOtro', label: 'Tiempo de despeje (s)', show: (v) => v.tdesp === 'otro' },
        { id: 'D', label: 'Distancia de trabajo (de la cara y el pecho al arco)', type: 'select', options: S.DISTANCIAS_TRABAJO, def: '455' },
        { id: 'caja', label: 'Dónde se produce el arco', type: 'seg', options: [['caja', 'Dentro de un tablero o gabinete'], ['aire', 'Al aire libre']], def: 'caja', hint: 'En un gabinete el arco se concentra hacia la abertura y da más energía.' },
      ],
      nota: `Estima la energía térmica que recibiría el trabajador si se produce un arco, y con ella la ropa con clasificación de arco (arc rating) que necesita. Usa las ecuaciones del anexo D de la NFPA 70E: Doughty-Neal hasta 600 V y Ralph Lee sobre 600 V. ${AVISO_NFPA}`,
      ejemplo: { V: '380', Ibf: '20', tdesp: 'otro', tOtro: '0,2', D: '455', caja: 'caja' },
      ejemploTxt: 'Tablero de 380 V con 20 kA de falla, protección que despeja en 0,2 s y trabajo a 455 mm: es el ejemplo D.3.3 de la norma, que da 8,1 cal/cm² a 457 mm (18"); a 455 mm resultan 8,2.',
      calc(v) {
        const t = tiempo(v);
        if (!(v.V > 0 && v.Ibf > 0 && t > 0)) return null;
        const D = Number(v.D) || 455;
        const r = S.energiaArco({ V: v.V, Ibf: v.Ibf, t, D, caja: v.caja !== 'aire' });
        const epp = S.eppPorEnergia(r.E);
        const color = epp.nivel === 0 ? 'ok' : epp.nivel === 3 ? 'bad' : 'warn';
        const metodo = r.metodo === 'dn' ? `Doughty-Neal, arco ${v.caja === 'aire' ? 'al aire' : 'en caja de 20"'} (D.3)` : 'Ralph Lee, arco al aire (D.2)';
        return `<div class="big">${fmt(r.E, 2)} cal/cm² <span class="badge ${color}">${epp.ratingMin ? `ropa ≥ ${epp.ratingMin} cal/cm²` : epp.nivel === 0 ? 'bajo 1,2' : 'no trabajar con tensión'}</span></div>
          <table class="kv">
          <tr><td>Energía incidente a ${m(D)}</td><td>${fmt(r.E, 2)} cal/cm² · ${fmt(r.EJ, 1)} J/cm²</td></tr>
          <tr><td>Límite de arco (donde baja a 1,2 cal/cm²)</td><td>${m(r.AFB)}</td></tr>
          <tr><td>Método</td><td>${metodo}</td></tr>
          ${r.bt ? `<tr><td>Doughty-Neal / Lee</td><td>${fmt(r.eDN, 2)} / ${fmt(r.eLee, 2)} cal/cm²</td></tr>` : ''}
          ${limitesHTML(v.V)}
          </table>
          ${r.avisos.map((a) => `<p class="warn">⚠️ ${a}</p>`).join('')}
          <h4>${epp.titulo}</h4>
          ${epp.ratingMin ? `<p>Arc rating de la ropa igual o mayor que <b>${fmt(r.E, 1)} cal/cm²</b>: en el comercio, la de <b>${epp.ratingMin} cal/cm²</b> o más.</p>` : ''}
          ${epp.items.length ? lista(epp.items) : ''}
          <p class="note">Toda persona que entre al límite de arco (${m(r.AFB)}) necesita este equipo. Las manos y brazos quedan más cerca que la cara: protégelos más (130.5(G)).</p>
          <div class="etiqueta-arco"><b>⚠ PELIGRO · ARCO ELÉCTRICO Y CHOQUE</b>
            <span>Tensión nominal: ${fmt(v.V, 0)} V</span>
            <span>Límite de arco: ${m(r.AFB)}</span>
            <span>Energía incidente: ${fmt(r.E, 1)} cal/cm² a ${m(D)}</span>
            ${epp.ratingMin ? `<span>Ropa mínima: arc rating ${epp.ratingMin} cal/cm²</span>` : ''}
            <small>Datos para la etiqueta del tablero (NFPA 70E 130.5(H)). Revisar cada 5 años o si cambia la instalación.</small></div>
          <details><summary>Fórmulas y cuidados</summary>
          <p class="formula">Doughty-Neal en caja: E = 1038,7 · D<sup>−1,4738</sup> · t · (0,0093 F² − 0,3453 F + 5,9675)<br>
          Doughty-Neal al aire: E = 5271 · D<sup>−1,9593</sup> · t · (0,0016 F² − 0,0076 F + 0,8938)<br>
          (E en cal/cm², D en pulgadas, t en s, F en kA)<br>
          Lee: E = 2,142·10⁶ · V · F · t / D² (J/cm², V en kV, D en mm)</p>
          <ul><li>La corriente de arco es menor que la de falla franca (en 380 V puede ser cerca de 40 a 50 %). Con menos corriente la protección puede tardar mucho más y la energía subir: revisa también el tiempo en la curva con esa corriente.</li>
          <li>Doughty-Neal vale para arcos trifásicos de 600 V o menos y 16 a 50 kA; fuera de ese rango la app usa el mayor valor entre los dos métodos.</li>
          <li>Para un estudio formal (equipos industriales, salas eléctricas, MT) se usa IEEE 1584-2018 con software: considera la separación entre barras, el tamaño del gabinete y la corriente de arco.</li>
          <li>La norma no permite convertir esta energía en una categoría de la tabla de EPP (130.5(F)): se elige ropa con arc rating igual o mayor que la energía calculada.</li></ul></details>
          ${ref('NFPA 70E 2021: 130.5(E), 130.5(G), tabla 130.5(G), 130.5(H) y anexo informativo D (D.2 y D.3). RIC N°17, 6.2 (evaluación de riesgos).')}`;
      },
    },
    {
      id: 'arco-categoria', icon: '🦺', titulo: 'Categoría de EPP por tabla', sub: 'Sin estudio de arco · NFPA 70E 130.7(C)(15)',
      fields: [
        { id: 'equipo', label: 'Equipo', type: 'select', options: S.CATEGORIAS_CA.map(([k, n]) => [k, n]), def: 'tab600' },
        { id: 'Ik', label: 'Corriente de cortocircuito disponible en el equipo (kA)', hint: 'Calcúlala en <a href="#/cortocircuito">Cortocircuito en un punto</a> si no la conoces.' },
        { id: 'tdesp', label: 'Tiempo de despeje de la protección de aguas arriba', type: 'select', options: S.TIEMPOS_DESPEJE, def: '0.03' },
        { id: 'tOtro', label: 'Tiempo de despeje (s)', show: (v) => v.tdesp === 'otro' },
        { id: 'limitador', label: '¿Aguas arriba hay fusibles o automáticos limitadores de 200 A o menos?', type: 'seg', options: [['no', 'No'], ['si', 'Sí']], def: 'no' },
      ],
      nota: `Método de categorías: sin calcular la energía, la tabla 130.7(C)(15)(a) da la categoría de EPP (1 a 4) y el límite de arco, pero solo si la corriente y el tiempo de despeje no pasan los máximos de la fila. Úsalo para tareas en que el arco es probable (medir, sacar tapas, reapretar con tensión). ${AVISO_NFPA}`,
      ejemplo: { equipo: 'tab600', Ik: '10', tdesp: '0.03', limitador: 'no' },
      ejemploTxt: 'Tablero de 380 V con 10 kA disponibles y automáticos de caja moldeada con disparo instantáneo.',
      calc(v) {
        const t = tiempo(v);
        const r = S.categoriaPorTabla({ equipo: v.equipo, Ik: v.Ik, t, limitador: v.limitador === 'si' });
        if (!r) return null;
        if (!r.aplica) {
          return `<div class="big"><span class="badge bad">La tabla no aplica</span></div>
            <table class="kv"><tr><td>Corriente de falla</td><td>${fmt(v.Ik, 1)} kA ${ok(!r.fueraIk, 'Dentro', `Sobre ${fmt(r.IkMax, 0)} kA`)}</td></tr>
            <tr><td>Tiempo de despeje</td><td>${fmt(t, 3)} s ${ok(!r.fueraT, 'Dentro', `Sobre ${fmt(r.tMax, 2)} s`)}</td></tr></table>
            <p class="warn">Con estos valores no puedes usar la categoría de la tabla: calcula la energía incidente en <a href="#/arco-energia">Energía incidente por arco</a> o pide un estudio de arco (130.7(C)(15)(a)).</p>
            ${ref('NFPA 70E 2021, tabla 130.7(C)(15)(a).')}`;
        }
        const e = r.epp;
        return `<div class="big">Categoría ${r.categoria} <span class="badge warn">ropa ≥ ${e.rating} cal/cm²</span></div>
          <table class="kv">
          <tr><td>Límite de arco</td><td>${m(r.afb)}</td></tr>
          <tr><td>Distancia de trabajo mínima de la tabla</td><td>${m(r.D)}</td></tr>
          <tr><td>Máximos de la fila</td><td>${fmt(r.IkMax, 0)} kA · ${fmt(r.tMax, 2)} s</td></tr>
          ${r.reducida ? `<tr><td>Reducción por protección limitadora</td><td>Categoría ${r.categoriaTabla} → ${r.categoria}</td></tr>` : ''}
          </table>
          <h4>Ropa con clasificación de arco</h4>${lista(e.ropa)}
          <h4>Equipo de protección</h4>${lista(e.equipo)}
          <p class="note">Si el equipo no está en condición normal (sin mantenimiento, dañado, con indicios de falla) o la tarea no aparece en la tabla, se debe hacer el cálculo de energía incidente.</p>
          ${ref('NFPA 70E 2021, tablas 130.7(C)(15)(a) y 130.7(C)(15)(c), y nota informativa 1 (tiempos típicos de despeje).')}`;
      },
    },
    {
      id: 'distancias-aprox', icon: '📏', titulo: 'Distancias de aproximación', sub: 'Límite limitado y restringido · NFPA 70E',
      fields: [
        { id: 'tipo', label: 'Sistema', type: 'seg', options: [['ca', 'Corriente alterna'], ['cc', 'Corriente continua']], def: 'ca' },
        { id: 'V', label: 'Tensión nominal (V)', type: 'combo', options: [...opcV, ['48', '48 V cc (baterías)'], ['1000', '1.000 V cc (strings FV)']], def: '380', hint: 'En alterna, la tensión entre fases. En un monofásico de más de 250 V se usa la fase-tierra × 1,732.' },
      ],
      nota: `Distancias por riesgo de choque eléctrico a conductores o partes energizadas expuestas. Son independientes del límite de arco: respeta la mayor. ${AVISO_NFPA}`,
      ejemplo: { tipo: 'ca', V: '13200' }, ejemploTxt: 'Celda de media tensión de 13,2 kV.',
      calc(v) {
        const cc = v.tipo === 'cc';
        const l = S.limitesAproximacion({ V: v.V, cc });
        if (!l) return null;
        if (l.fuera) return '<p class="warn">Tensión fuera de la tabla (sobre 800 kV).</p>';
        const g = S.claseGuante({ V: v.V, cc });
        const tabla = cc ? S.LIMITES_CC : S.LIMITES_CA;
        return `<div class="big">${l.noEspecificado ? 'Sin límite especificado' : `Restringido: ${metro(l.restringido)}`}</div>
          <table class="kv">
          <tr><td>Rango de la tabla</td><td>${l.rango}</td></tr>
          <tr><td>Límite limitado, conductor móvil (líneas aéreas)</td><td>${metro(l.movil)}</td></tr>
          <tr><td>Límite limitado, parte fija (tableros, equipos)</td><td>${metro(l.fijo)}</td></tr>
          <tr><td>Límite restringido</td><td>${metro(l.restringido)}</td></tr>
          ${g ? `<tr><td>Guantes aislantes mínimos</td><td>Clase ${g[0]} · etiqueta ${g[3].toLowerCase()}</td></tr>` : ''}
          </table>
          ${diagramaDistancias(l)}
          <h4>Qué significa cada límite</h4>
          <ul><li><b>Límite limitado:</b> una persona no calificada no puede pasarlo sola. Solo entra avisada y acompañada todo el tiempo por una persona calificada (130.4(F)).</li>
          <li><b>Límite restringido:</b> solo personas calificadas, con guantes y mangas aislantes u otra aislación, y con un permiso de trabajo energizado. Nadie no calificado lo cruza (130.4(G)).</li>
          <li>Las distancias se miden desde la parte energizada hasta cualquier parte del cuerpo o herramienta conductora que se tenga en la mano.</li></ul>
          <details><summary>Tabla completa (${cc ? '130.4(E)(b), corriente continua' : '130.4(E)(a), corriente alterna'})</summary>
          <table class="grid"><tr><th>Tensión</th><th>Limitado móvil</th><th>Limitado fijo</th><th>Restringido</th></tr>
          ${tabla.map(([, r, a, b, c]) => `<tr${r === l.rango ? ' class="sel"' : ''}><td>${r}</td><td>${metro(a)}</td><td>${metro(b)}</td><td>${metro(c)}</td></tr>`).join('')}</table></details>
          ${ref(`NFPA 70E 2021, 130.4 y tabla ${cc ? '130.4(E)(b)' : '130.4(E)(a)'}. Guantes según la tabla 130.7(C)(7)(a).`)}`;
      },
    },
  ];
}

export function refsSeguridad({ st, save, ref }) {
  const total = S.CHECKLIST_SEGURO.reduce((a, s) => a + s.items.length, 0);
  const contar = (m) => Object.values(m || {}).filter(Boolean).length;
  return [
    {
      id: 'trabajo-seguro', icon: '🔒', titulo: 'Checklist de trabajo seguro', sub: 'Bloqueo y etiquetado, 5 reglas de oro · RIC N°17',
      html: () => {
        const marcados = st()['trabajo-seguro'] || {};
        return `<section class="result checklist">
          <p class="note">Antes de intervenir un tablero o equipo. Marca cada punto a medida que lo cumples: queda guardado en el teléfono hasta que toques <i>Empezar otro trabajo</i>.</p>
          <div class="big" id="ts-cont">${contar(marcados)} de ${total}</div>
          ${S.CHECKLIST_SEGURO.map((s, i) => `<h4>${s.titulo}</h4>${s.items.map(([t, r], j) => `<label class="ck"><input type="checkbox" data-ts="${i}-${j}" ${marcados[`${i}-${j}`] ? 'checked' : ''}><span>${esc(t)}${r ? `<small class="min">📘 ${esc(r)}</small>` : ''}</span></label>`).join('')}`).join('')}
          <div class="actions"><button type="button" id="ts-reset" class="ghost">Empezar otro trabajo</button><a class="btn ghost" href="#/arco-energia">⚡ Energía de arco</a><a class="btn ghost" href="#/distancias-aprox">📏 Distancias</a></div>
          <h4>¿Cuándo hay riesgo de arco?</h4>
          <p>Es probable un arco (y se necesita EPP contra arco) al:</p>
          <ul>${S.TAREAS_ARCO.si.map((x) => `<li>${x}</li>`).join('')}</ul>
          <p>No se considera probable, con el equipo en condición normal, al:</p>
          <ul>${S.TAREAS_ARCO.no.map((x) => `<li>${x}</li>`).join('')}</ul>
          <p class="note">Condición normal: bien instalado y mantenido, puertas cerradas y aseguradas, todas las tapas puestas y sin indicios de falla. Si dudas, trátalo como si el arco fuera probable.</p>
          <details><summary>Trabajo con tensión: solo como excepción</summary>
          <p>Se permite trabajar energizado solo si desenergizar crea un riesgo mayor (por ejemplo, apaga equipos de soporte vital o alarmas) o si la tarea lo exige (medir, diagnosticar). Que sea más cómodo o más rápido no justifica trabajar con tensión. En ese caso se necesita un permiso de trabajo energizado que diga: qué se hará y por qué, los límites de choque y de arco, el EPP, cómo se mantendrá alejada a la gente no calificada y quién lo autoriza (130.2).</p></details>
          ${ref('RIC N°17, puntos 4.1, 6.2 y 6.3.2 (5 reglas de oro). NFPA 70E 2021, artículo 120 (120.4 y 120.5), 130.2 y tabla 130.5(C).')}
          <p class="note">${AVISO_NFPA}</p></section>`;
      },
      despues(app, rehacer) {
        const el = app.querySelector('section'); // se reemplaza en cada render: los eventos no se acumulan
        el.addEventListener('change', (e) => {
          const k = e.target.dataset.ts;
          if (!k) return;
          const s = st();
          s['trabajo-seguro'] ??= {};
          s['trabajo-seguro'][k] = e.target.checked;
          save();
          el.querySelector('#ts-cont').textContent = `${contar(s['trabajo-seguro'])} de ${total}`;
        });
        el.querySelector('#ts-reset').onclick = (e) => {
          if (e.target.dataset.conf !== '1') { e.target.dataset.conf = '1'; e.target.textContent = 'Toca otra vez para desmarcar todo'; return; }
          delete st()['trabajo-seguro']; save(); rehacer();
        };
      },
    },
    {
      id: 'epp-arco', icon: '🧤', titulo: 'EPP contra arco y guantes', sub: 'Categorías 1 a 4, ropa y clases de guantes',
      html: () => `<section class="result">
        <p class="note">${AVISO_NFPA}</p>
        <h4>Dos formas de elegir el EPP contra arco (130.5(F))</h4>
        <ul><li><b>Energía incidente:</b> se calcula la energía y se usa ropa con arc rating igual o mayor. Ver <a href="#/arco-energia">Energía incidente por arco</a>.</li>
        <li><b>Categorías:</b> si el equipo y la falla caben en la tabla 130.7(C)(15)(a), se usa la categoría 1 a 4. Ver <a href="#/arco-categoria">Categoría de EPP por tabla</a>.</li></ul>
        <p>Se usa uno de los dos en cada equipo, no ambos.</p>
        <h4>EPP por categoría (tabla 130.7(C)(15)(c))</h4>
        <table class="grid"><tr><th>Cat.</th><th>Arc rating mínimo</th><th>Ropa y protección</th></tr>
        ${[1, 2, 3, 4].map((c) => { const e = S.EPP_CATEGORIA[c]; return `<tr><td><b>${c}</b></td><td>${e.rating} cal/cm² (${(e.rating * 4.184).toFixed(1).replace('.', ',')} J/cm²)</td><td>${[...e.ropa, ...e.equipo].join('; ')}</td></tr>`; }).join('')}</table>
        <p class="note">La capa exterior que se usa solo contra el clima (parka, ropa de lluvia) y que no forma parte del sistema de ropa no necesita llegar al arc rating de la tarea, pero no debe ser de material que se derrita.</p>
        <h4>Guantes aislantes de goma (tabla 130.7(C)(7)(a))</h4>
        <table class="grid"><tr><th>Clase</th><th>Tensión máx. de uso ca</th><th>cc</th><th>Etiqueta</th></tr>
        ${S.GUANTES.map(([c, a, d, col]) => `<tr><td><b>${c}</b></td><td>${a.toLocaleString('es-CL')} V</td><td>${d.toLocaleString('es-CL')} V</td><td>${col}</td></tr>`).join('')}</table>
        <ul><li>Antes de cada uso: inspección visual e inflado para buscar pinchazos, cortes y grietas.</li>
        <li>Siempre con protector de cuero encima (también dan protección contra arco).</li>
        <li>Ensayo dieléctrico antes del primer uso y cada 6 meses; anota la fecha en el guante o en un registro.</li></ul>
        <h4>Ropa: lo que no se puede usar</h4>
        <ul><li>Telas sintéticas que se derriten (poliéster, nylon, acrílico, polipropileno, spandex), ni siquiera como ropa interior, dentro del límite de arco.</li>
        <li>Joyas, relojes, anillos, cadenas o piercings metálicos cerca de partes energizadas.</li>
        <li>Ropa con arc rating sucia con grasa o combustibles: pierde protección. Lávala según el fabricante.</li></ul>
        <h4>Etiqueta del tablero (130.5(H))</h4>
        <p>Los tableros que no son de vivienda y que pueden requerir revisión o mantenimiento con tensión deben llevar una etiqueta con: tensión nominal, límite de arco y al menos uno de estos datos: energía incidente con su distancia de trabajo, o la categoría de EPP (no ambos); arc rating mínimo de la ropa; o el EPP definido para el lugar. Los datos se revisan cada 5 años o cuando cambia la instalación.</p>
        ${ref('NFPA 70E 2021: 130.5(F), 130.5(H), 130.7(C)(7), tablas 130.5(G), 130.7(C)(7)(a) y 130.7(C)(15)(c). RIC N°17, 6.2.')}</section>`,
    },
  ];
}
