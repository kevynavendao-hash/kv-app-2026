// Calculadoras de protecciones y puesta a tierra del proyecto: selectividad entre dos protecciones en serie
// y tensiones de paso y contacto de una malla (IEEE 80).
// Las definiciones usan el mismo formato que CALCS de app.js.
import * as SL from './selectividad.js';
import { PROTECCIONES } from './data.js';
import { caja } from './que-hacer.js';
import * as PC from './paso-contacto.js';
import { montarVistaMalla, geometriaMalla } from './malla-vista.js';
import { schwarz, largoMalla } from './memoria.js';
import * as LL from './llevar.js';
import * as MC from './malla-comun.js';

const TIPOS = [['mcb', 'Automático modular (IEC 60898)'], ['mccb', 'Caja moldeada termomagnética'], ['lsi', 'Interruptor con relé electrónico (LSI)']];
const NOMBRE_TIPO = { mcb: 'automático', mccb: 'caja moldeada', lsi: 'relé electrónico' };
const opcIn = PROTECCIONES.map((x) => [String(x), `${x} A`]);
const lista = [...PROTECCIONES, 315, 400, 500, 630, 800, 1000, 1250, 1600];

// Gráfico tiempo-corriente en bilogarítmico con las dos bandas, Ik e Is
export function svgSelectividad({ A, B, Ik, Is, fmt }) {
  const W = 640; const H = 420; const m = { l: 58, r: 14, t: 14, b: 44 };
  const a = SL.protecc(A); const b = SL.protecc(B);
  const iMin = b.Ir * 0.8; const iMax = Math.max(Ik || 0, SL.umbralRapido(a)[1] || 0, SL.umbralRapido(b)[1]) * 1.6;
  const x0 = Math.floor(Math.log10(iMin)); const x1 = Math.max(x0 + 2, Math.ceil(Math.log10(iMax)));
  const y0 = -2; const y1 = 4;
  const X = (v) => m.l + ((Math.log10(v) - x0) / (x1 - x0)) * (W - m.l - m.r);
  const Y = (v) => H - m.b - ((Math.log10(Math.min(10 ** y1, Math.max(10 ** y0, v))) - y0) / (y1 - y0)) * (H - m.t - m.b);
  const et = (e) => (e >= 0 ? (10 ** e).toLocaleString('es-CL') : (10 ** e).toFixed(-e).replace('.', ','));
  let grid = '';
  for (let e = x0; e <= x1; e++) {
    grid += `<line x1="${X(10 ** e)}" y1="${m.t}" x2="${X(10 ** e)}" y2="${H - m.b}" class="sev-g1"/><text x="${X(10 ** e)}" y="${H - m.b + 16}" text-anchor="middle">${et(e)}</text>`;
    if (e < x1) for (let k = 2; k < 10; k++) grid += `<line x1="${X(k * 10 ** e)}" y1="${m.t}" x2="${X(k * 10 ** e)}" y2="${H - m.b}" class="sev-g2"/>`;
  }
  for (let e = y0; e <= y1; e++) grid += `<line x1="${m.l}" y1="${Y(10 ** e)}" x2="${W - m.r}" y2="${Y(10 ** e)}" class="sev-g1"/><text x="${m.l - 6}" y="${Y(10 ** e) + 4}" text-anchor="end">${et(e)}</text>`;
  const zona = (p, cls) => {
    const pts = SL.banda(p, 10 ** x0, 10 ** x1, { tBajo: 10 ** y0, tAlto: 10 ** y1, n: 220 });
    const arriba = pts.filter((q) => q[2] < 10 ** y1 || q[1] < 10 ** y1);
    if (!arriba.length) return '';
    const sup = arriba.map((q) => `${X(q[0]).toFixed(1)},${Y(q[2]).toFixed(1)}`);
    const inf = [...arriba].reverse().map((q) => `${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`);
    return `<polygon points="${[...sup, ...inf].join(' ')}" class="${cls}"/>`;
  };
  const vline = (I, cls, txt) => (I > 10 ** x0 && I < 10 ** x1 ? `<line x1="${X(I)}" y1="${m.t}" x2="${X(I)}" y2="${H - m.b}" class="${cls}"/><text x="${X(I) + 4}" y="${m.t + 14}" class="sel-txt">${txt}</text>` : '');
  return `<svg viewBox="0 0 ${W} ${H}" class="diag sev-svg" role="img" aria-label="Curvas tiempo-corriente de las dos protecciones">
    <g class="sev-ejes">${grid}</g>${zona(A, 'sel-a')}${zona(B, 'sel-b')}
    ${vline(Ik, 'sel-ik', `Ik ${fmt(Ik / 1000, 2)} kA`)}${Is ? vline(Is, 'sel-is', `Is ${fmt(Is, 0)} A`) : ''}
    <rect x="${m.l}" y="${m.t}" width="${W - m.l - m.r}" height="${H - m.t - m.b}" fill="none" class="sev-marco"/>
    <text x="${(W + m.l) / 2}" y="${H - 6}" text-anchor="middle" class="sev-lab">Corriente (A)</text>
    <text x="14" y="${(H - m.b) / 2}" text-anchor="middle" transform="rotate(-90 14 ${(H - m.b) / 2})" class="sev-lab">Tiempo (s)</text></svg>`;
}

export function calcsProtecciones({ fmt, ok, ref }) {
  const deA = (v) => ({ tipo: v.tipoA, curva: v.curvaA, In: v.InA, Ir: v.IrA, Im: v.ImA, tr: v.trA, Isd: v.IsdA, tsd: v.tsdA, Ii: v.IiA });
  const deB = (v) => ({ tipo: v.tipoB, curva: v.curvaB, In: v.InB, Ir: v.IrB, Im: v.ImB });
  const desc = (p) => (p.tipo === 'mcb' ? `${p.curva}${fmt(p.In)}` : p.tipo === 'mccb' ? `caja moldeada ${fmt(p.In)} A (Ir ${fmt(p.Ir)} A, Im ${fmt(p.Im)} × In)` : `relé electrónico ${fmt(p.In)} A (Ir ${fmt(p.Ir)} A${p.Isd ? `, Isd ${fmt(p.Isd)} × Ir a ${fmt(p.tsd, 2)} s` : ''}${p.Ii ? `, Ii ${fmt(p.Ii)} × In` : ', sin instantáneo'})`);
  return [
    {
      id: 'selectividad', icon: '🪜', titulo: 'Selectividad de protecciones', sub: 'RIC N°10 5.1.4.2 · curvas, Is e Ik',
      nota: 'Compara la protección de aguas arriba (por ejemplo el general del tablero) con la de aguas abajo (un circuito). Hay selectividad cuando, ante una falla en el circuito, abre solo la de abajo. Sobre 20 kW la memoria debe incluir el estudio de selectividad (RIC N°18, 6.2.3.2.8).',
      fields: [
        { id: 'tipoA', label: 'Aguas arriba: tipo', type: 'select', options: TIPOS, def: 'mcb' },
        { id: 'curvaA', label: 'Aguas arriba: curva', type: 'seg', options: [['B', 'B'], ['C', 'C'], ['D', 'D']], def: 'D', show: (v) => v.tipoA === 'mcb' },
        { id: 'InA', label: 'Aguas arriba: corriente nominal In (A)', type: 'combo', options: opcIn },
        { id: 'IrA', label: 'Aguas arriba: ajuste térmico Ir (A)', hint: 'En blanco, Ir = In.', show: (v) => v.tipoA !== 'mcb' },
        { id: 'ImA', label: 'Aguas arriba: ajuste magnético Im (× In)', type: 'select', options: [5, 6, 7, 8, 9, 10, 12, 15].map((x) => [String(x), `${x} × In`]), def: '10', show: (v) => v.tipoA === 'mccb' },
        { id: 'trA', label: 'Aguas arriba: retardo largo tr a 6 Ir (s)', type: 'select', options: [2, 5, 10, 15, 20, 24].map((x) => [String(x), `${x} s`]), def: '10', show: (v) => v.tipoA === 'lsi' },
        { id: 'IsdA', label: 'Aguas arriba: corto retardo Isd (× Ir)', type: 'select', options: [['0', 'Desactivado'], ...[1.5, 2, 3, 4, 5, 6, 8, 10].map((x) => [String(x), `${String(x).replace('.', ',')} × Ir`])], def: '6', show: (v) => v.tipoA === 'lsi' },
        { id: 'tsdA', label: 'Aguas arriba: tiempo del corto retardo tsd', type: 'select', options: [0.1, 0.2, 0.3, 0.4].map((x) => [String(x), `${String(x).replace('.', ',')} s`]), def: '0.2', show: (v) => v.tipoA === 'lsi' && Number(v.IsdA) > 0 },
        { id: 'IiA', label: 'Aguas arriba: instantáneo Ii (× In)', type: 'select', options: [['0', 'Desactivado'], ...[2, 3, 4, 6, 8, 10, 12, 15].map((x) => [String(x), `${x} × In`])], def: '0', show: (v) => v.tipoA === 'lsi' },
        { id: 'tipoB', label: 'Aguas abajo: tipo', type: 'select', options: TIPOS.slice(0, 2), def: 'mcb' },
        { id: 'curvaB', label: 'Aguas abajo: curva', type: 'seg', options: [['B', 'B'], ['C', 'C'], ['D', 'D']], def: 'C', show: (v) => v.tipoB === 'mcb' },
        { id: 'InB', label: 'Aguas abajo: corriente nominal In (A)', type: 'combo', options: opcIn },
        { id: 'IrB', label: 'Aguas abajo: ajuste térmico Ir (A)', hint: 'En blanco, Ir = In.', show: (v) => v.tipoB === 'mccb' },
        { id: 'ImB', label: 'Aguas abajo: ajuste magnético Im (× In)', type: 'select', options: [5, 6, 7, 8, 9, 10, 12, 15].map((x) => [String(x), `${x} × In`]), def: '10', show: (v) => v.tipoB === 'mccb' },
        { id: 'Ik', label: 'Cortocircuito máximo donde está la protección de abajo (kA)', hint: 'Del tablero donde va la protección de abajo. Calcúlalo con «Cortocircuito en un punto» o en la memoria.' },
        { id: 'dif', label: '¿Revisar también diferenciales en serie?', type: 'seg', options: [['no', 'No'], ['si', 'Sí']], def: 'no' },
        { id: 'IdnA', label: 'Diferencial de arriba (mA)', type: 'select', options: [30, 100, 300, 500, 1000].map((x) => [String(x), `${x} mA`]), def: '300', show: (v) => v.dif === 'si' },
        { id: 'tipoDifA', label: 'Diferencial de arriba: tipo', type: 'seg', options: [['G', 'General (instantáneo)'], ['S', 'Temporizado (S)']], def: 'S', show: (v) => v.dif === 'si' },
        { id: 'IdnB', label: 'Diferencial de abajo (mA)', type: 'select', options: [10, 30, 100, 300].map((x) => [String(x), `${x} mA`]), def: '30', show: (v) => v.dif === 'si' },
      ],
      ejemplo: { tipoA: 'mcb', curvaA: 'D', InA: '40', tipoB: 'mcb', curvaB: 'C', InB: '16', Ik: '3', dif: 'si', IdnA: '300', tipoDifA: 'S', IdnB: '30' },
      ejemploTxt: 'General D40 de un tablero de casa y circuito de enchufes C16, con 3 kA en el tablero; diferencial general de 300 mA tipo S y de 30 mA en el circuito.',
      calc(v) {
        if (!v.InA || !v.InB) return null;
        const Ik = v.Ik > 0 ? v.Ik * 1000 : null;
        const r = SL.selectividad({ A: deA(v), B: deB(v), Ik });
        if (!r) return null;
        const a = r.A; const b = r.B;
        const big = r.tipo === 'total' ? `Selectiva${Ik ? ` hasta ${fmt(v.Ik, 2)} kA` : ''}` : r.tipo === 'parcial' ? `Parcial hasta ${fmt(r.Is / 1000, 2)} kA` : 'No selectiva';
        const fila = (t, x) => `<tr><td>${t}</td><td>${x}</td></tr>`;
        const rapido = (p, u) => (p.tipo === 'lsi' ? (p.Isd ? `corto retardo desde ${fmt(u[0], 0)} A` : p.Ii ? `instantáneo desde ${fmt(u[0], 0)} A` : 'sin disparo rápido') : `${fmt(u[0], 0)} a ${fmt(u[1], 0)} A`);
        // Qué hacer
        const pasos = [];
        if (r.tipo !== 'total') {
          if (r.zona === 'sobrecarga') {
            const min = lista.find((x) => x >= 1.6 * b.Ir - 1e-9);
            pasos.push(`<b>Sube la protección de arriba a ${min ?? 'más'} A o más</b> (al menos 1,6 veces la de abajo, ${fmt(b.Ir)} A), si el conductor que protege lo permite; o baja la de abajo.`);
          } else {
            if (a.tipo === 'mcb' && a.curva !== 'D') pasos.push(`<b>Usa curva D arriba</b> (D${fmt(a.In)}): el magnético sube a ${fmt(10 * a.In, 0)} A y la selectividad llega hasta ahí.`);
            const op = SL.arribaQueCumple({ B: deB(v), Ik, lista, desde: a.In });
            if (op.length && op[0].In <= 4 * a.In) pasos.push(`<b>Un automático ${op[0].curva}${op[0].In} arriba</b> es selectivo hasta ${fmt(v.Ik, 2)} kA, si el conductor y la carga lo permiten.`);
            pasos.push('<b>Interruptor con corto retardo arriba</b> (caja moldeada con relé electrónico): Isd sobre el magnético de la protección de abajo, tsd de 0,2 s o más y el instantáneo desactivado o sobre la Ik. Revisa que la Ik no pase la Icw del interruptor.');
            pasos.push('<b>Selectividad por energía:</b> con protecciones del mismo fabricante suele haber selectividad más allá del magnético de arriba. Búscala en sus tablas de selectividad y adjúntala a la memoria.');
          }
        }
        const qh = r.tipo === 'total' ? '' : caja({
          que: r.zona === 'sobrecarga'
            ? `la protección de arriba puede disparar antes o junto con la de abajo ya en sobrecarga (desde ${fmt(r.Is, 0)} A): una falla en el circuito dejaría sin energía todo lo que cuelga del ${NOMBRE_TIPO[a.tipo]} de arriba.`
            : `sobre ${fmt(r.Is, 0)} A (${fmt(r.Is / 1000, 2)} kA) la de arriba también puede abrir${Ik ? `, y en el tablero hay hasta ${fmt(v.Ik, 2)} kA` : ''}. Un cortocircuito franco cerca del tablero apagaría todo.`,
          pasos,
          ref: 'RIC N°10, 5.1.4.2: el estudio de coordinación y selectividad determina las curvas de operación y el nivel de ruptura de las protecciones.',
        });
        const d = v.dif === 'si' ? SL.selectividadDiferencial({ IdnA: v.IdnA, IdnB: v.IdnB, tipoA: v.tipoDifA }) : null;
        const lsiSinI = a.tipo === 'lsi' && !a.Ii;
        return `<div class="big">${big} ${ok(r.tipo === 'total', 'Cumple', r.tipo === 'parcial' ? 'Parcial' : 'No cumple')}</div>
          <table class="kv">
            ${fila('Aguas arriba', desc(a))}
            ${fila('Aguas abajo', desc(b))}
            ${fila('Disparo rápido de arriba', rapido(a, r.rapidoA))}
            ${fila('Disparo magnético de abajo', rapido(b, r.rapidoB))}
            ${fila('Límite de selectividad Is', r.Is == null ? 'Sobre la Ik' : `${fmt(r.Is, 0)} A`)}
            ${Ik ? fila('Cortocircuito en el punto de abajo', `${fmt(v.Ik, 2)} kA`) : ''}
          </table>
          ${svgSelectividad({ A: deA(v), B: deB(v), Ik, Is: r.Is, fmt })}
          <p class="tref"><span class="sev-k sel-ka"></span> Aguas arriba · <span class="sev-k sel-kb"></span> Aguas abajo. Cada banda va del tiempo mínimo al máximo de disparo. Hay selectividad mientras la banda de abajo queda completa a la izquierda y bajo la de arriba.</p>
          ${!Ik ? '<p class="note">Escribe el cortocircuito en el punto de abajo para saber si la selectividad alcanza.</p>' : ''}
          ${r.avisos.map((x) => `<p class="warn-s">⚠️ ${x}</p>`).join('')}
          ${lsiSinI ? '<p class="warn-s">⚠️ Sin instantáneo, el interruptor de arriba aguanta el cortocircuito durante tsd: revisa que la Ik no pase su corriente de corta duración Icw.</p>' : ''}
          ${qh}
          ${d ? `<h4>Diferenciales en serie</h4>
            <table class="kv">${fila('Arriba', `${v.IdnA} mA ${v.tipoDifA === 'S' ? 'tipo S (temporizado)' : 'general'}`)}${fila('Abajo', `${v.IdnB} mA`)}${fila('Razón de sensibilidades', `${fmt(d.razon, 1)} (mín. 3)`)}${fila('Selectividad', ok(d.cumple))}</table>
            ${d.motivos.map((x) => `<p class="warn-s">⚠️ ${x}</p>`).join('')}
            <p class="note">El diferencial temporizado de arriba debe operar en 1 s como máximo (RIC N°05, 8.7.7.7) y los circuitos de alumbrado y enchufes llevan su propio diferencial de 30 mA.</p>` : ''}
          <p class="note">Curvas típicas según IEC 60898-1 y IEC 60947-2. Es una verificación de selectividad por corriente y tiempo: para la memoria adjunta las curvas o tablas del fabricante de las protecciones que instalas.</p>
          ${ref('RIC N°10, 5.1.4.2 (estudio de coordinación y selectividad, curvas B, C, D, Z y MA). RIC N°18, 6.2.3.2.8. RIC N°05, 8.7.6.9 y 8.7.7.7 (diferenciales tipo S).')}`;
      },
    },
    {
      id: 'paso-contacto', icon: '🚶', titulo: 'Tensiones de paso y contacto', sub: 'RIC N°06 anexo 6.1 · IEEE 80',
      nota: 'En toda instalación con transformador de media tensión la malla debe asegurar que las tensiones de paso y de contacto no pasen las tolerables (RIC N°06, anexo 6.1). Se calculan con IEEE Std 80-2013.',
      fields: [
        { id: 'rho', label: 'Resistividad del terreno ρ (Ω·m)', hint: 'La equivalente para la malla. Con 🪨 Traer del SEV se calcula sola con las capas del sondeo y las medidas de la malla.' },
        { id: 'capa', label: 'Capa superficial sobre la malla', type: 'seg', options: [['si', 'Gravilla o asfalto'], ['no', 'Sin capa']], def: 'si' },
        { id: 'rhoS', label: 'Resistividad de la capa ρs (Ω·m)', def: '3000', hint: 'Gravilla chancada húmeda: 3.000 a 5.000 Ω·m. Asfalto: sobre 10.000 Ω·m.', show: (v) => v.capa !== 'no' },
        { id: 'hs', label: 'Espesor de la capa hs (m)', def: '0,1', show: (v) => v.capa !== 'no' },
        { id: 'rhoSuelo', label: 'ρ del suelo superficial, capa 1 del SEV (Ω·m), opcional', hint: 'Con gravilla es el suelo justo bajo ella, el que pide Cs (IEEE 80, ec. 27). Sin capa es la ρs sobre la que se para la persona. En blanco se usa ρ.' },
        { id: 'ts', label: 'Duración de la falla ts (s)', def: '0,5', hint: 'Tiempo de la protección de respaldo de media tensión (RIC N°06, anexo 6.1). Nunca más de 0,5 s (RIC N°06, 8.8).' },
        { id: 'peso', label: 'Cuerpo de', type: 'seg', options: [['50', '50 kg (recomendado)'], ['70', '70 kg']], def: '50', hint: 'IEEE 80 toma 50 kg como el caso conservador. Usa 70 kg solo si el mandante o el revisor lo aceptan (recinto con acceso solo de personal adulto).' },
        { id: 'IG', label: 'Corriente de falla fase-tierra 3I0 (A)', hint: 'La falla fase-tierra en media tensión que informa la distribuidora (certificado de cortocircuito), no la de un ejemplo. Si ya es la corriente que entra a la malla, deja Sf y Df en blanco.' },
        { id: 'Sf', label: 'Factor de división Sf, opcional', hint: 'Parte de la falla que vuelve por el terreno y no por el neutro, las pantallas o las líneas (IEEE 80, ec. 63). En blanco se usa 1: lo seguro si no lo conoces.' },
        { id: 'XR', label: 'Relación X/R en la falla, opcional', hint: 'Con ella se calcula el factor de decremento Df (IEEE 80, ec. 79) para la duración ts. Pídela a la distribuidora junto con la corriente.' },
        { id: 'Df', label: 'Factor de decremento Df, opcional', hint: 'Si ya lo tienes (IEEE 80, tabla 10). En blanco se calcula con X/R; sin X/R se usa 1.' },
        { id: 'Lx', label: 'Largo de la malla (m)' },
        { id: 'Ly', label: 'Ancho de la malla (m)' },
        { id: 'D', label: 'Retícula D (m)', def: '3' },
        { id: 'h', label: 'Profundidad h (m)', def: '0,6' },
        { id: 'S', label: 'Conductor de la malla (mm²)', def: '67,4', hint: 'Cobre desnudo; 67,4 mm² es el 2/0 AWG.' },
        { id: 'nB', label: 'Barras verticales (cantidad)', def: '0' },
        { id: 'Lr', label: 'Largo de cada barra (m)', def: '3', show: (v) => v.nB > 0 },
        { id: 'perim', label: 'Ubicación de las barras', type: 'seg', options: [['si', 'En el perímetro o esquinas'], ['no', 'Repartidas dentro']], def: 'si', show: (v) => v.nB > 0 },
        { id: 'Rg', label: 'Resistencia de la malla Rg (Ω), opcional', hint: 'Si ya la tienes de otro cálculo o medida. En blanco se calcula por Schwarz, igual que en la memoria.' },
      ],
      ejemplo: { rho: '400', capa: 'si', rhoS: '2500', hs: '0,102', rhoSuelo: '', ts: '0,5', peso: '70', IG: '3180', Sf: '0,6', XR: '', Df: '', Lx: '70', Ly: '70', D: '7', h: '0,5', S: '78,5', nB: '0', Rg: '', _origen: {}, _sev: null, _traer: null },
      ejemploTxt: 'Ejemplo B.1 de IEEE 80: malla de 70 × 70 m con retícula de 7 m, 400 Ω·m, gravilla de 2.500 Ω·m y falla de 3.180 A con Sf 0,6 (IG 1.908 A). Es un ejemplo: para diseñar usa la corriente de la distribuidora.',
      // Traer del SEV: ρ equivalente de las capas para esta malla, la capa 1 para Cs y, si la memoria tiene malla, sus datos
      arriba(raw, state) {
        const tr = raw._traer;
        const msg = tr?.error ? `<p class="warn-s">⚠️ ${tr.error} <a href="#/sev">Abrir SEV</a></p>`
          : tr?.ok ? `<p class="note">✓ ${tr.ok}${(tr.avisos || []).map((x) => `<br>⚠️ ${x}`).join('')} Los datos traídos llevan ↳ y puedes cambiarlos.</p>` : '';
        const mc = MC.textoMalla(state.malla);
        const malla = raw._ej ? `<p class="note">📐 El ejemplo usa su propia malla y no cambia la del proyecto${mc ? ` (${mc})` : ''}. Si cambias una medida, esta pasa a ser la malla del proyecto; con Limpiar vuelves a la del proyecto.</p>`
          : `<p class="note">📐 ${mc ? `Malla del proyecto: <b>${mc}</b>. ` : ''}Es la misma en el <a href="#/sev">SEV</a> y la <a href="#/memoria">memoria de cálculo</a>: si cambias una medida aquí, cambia allá, y la ρ equivalente y la Rg se recalculan.</p>`;
        return `<div class="actions"><button type="button" class="ghost" data-accion="sev">🪨 Traer del SEV</button></div>${msg}${malla}`;
      },
      mallaComun: 'paso',
      alAbrir(raw, st) { LL.refrescarDesdeSEV(st, raw); },
      alEditar(name, raw) {
        if (!['Lx', 'Ly', 'h'].includes(name) || !raw._sev?.capas?.length) return false;
        if (!raw._origen?.rho && !raw._sev.pendiente) return false; // la ρ ya se escribió a mano
        const r = LL.rhoParaMalla(raw._sev.capas, raw, raw._sev.fuente);
        raw._origen ??= {};
        if (r?.rho) { raw.rho = r.rho; raw._origen.rho = r.origen; raw._sev.pendiente = false; } else { raw.rho = ''; delete raw._origen.rho; raw._sev.pendiente = true; }
        return true;
      },
      accion(que, { state, raw, v, boton, save, rerender }) {
        if (que === 'sev') {
          const r = LL.pasoContactoDesdeSEV(state, raw);
          if (r.error) raw._traer = { error: r.error };
          else {
            Object.assign(raw, r.valores);
            raw._origen = r.origen; raw._ej = false;
            raw._sev = { capas: r.capas, fuente: r.fuente, pendiente: !r.valores.rho };
            const n = r.capas.length;
            raw._traer = { ok: `Se trajeron ${n} capa${n > 1 ? 's' : ''} ${r.fuente}${r.mallaMemo ? ' y la malla del proyecto' : ''}.`, avisos: r.avisos };
            MC.guardarComun(state, 'paso', raw);
          }
          save(); rerender(); return;
        }
        if (que === 'memoria') {
          if (boton.dataset.conf !== '1') { boton.dataset.conf = '1'; boton.textContent = 'Toca otra vez: reemplaza la malla de la memoria de cálculo'; return; }
          LL.mallaAMemoria(state, v, raw._origen?.rho && raw._sev?.capas?.length ? raw._sev.capas : null);
          MC.guardarComun(state, 'paso', raw);
          save();
          location.hash = '#/memoria';
        }
      },
      calc(v, raw = {}) {
        const conCapa = v.capa !== 'no';
        // Corriente por la malla: IG = Df · Sf · 3I0 (IEEE 80, ec. 63, 64 y 79)
        const Df = v.Df >= 1 ? v.Df : PC.decremento({ tf: v.ts, XR: v.XR });
        const ci = PC.corrienteMalla({ If: v.IG, Sf: v.Sf, Df });
        // Contraste entre capas: del SEV traído o, sin él, entre la capa superficial y la ρ equivalente
        const capasN = (raw._sev?.capas || []).map((c) => Number(String(c.rho).replace(',', '.'))).filter((x) => x > 0 && Number.isFinite(x));
        const capasTxt = capasN.length > 1 ? capasN.map((x, i) => `ρ${i + 1} = ${fmt(x, x < 100 ? 1 : 0)} Ω·m`).join(', ') : null;
        const contraste = capasN.length > 1 ? Math.max(...capasN) / Math.min(...capasN) : v.rhoSuelo > 0 && v.rho > 0 ? Math.max(v.rhoSuelo, v.rho) / Math.min(v.rhoSuelo, v.rho) : 1;
        // Resistencia por Schwarz (el método de la memoria); Sverak queda para comparar
        const Lsch = largoMalla({ A: v.Lx, B: v.Ly, s: v.D });
        const sch = v.rho > 0 && v.S > 0 && v.h > 0 && Lsch > 0 ? schwarz({ rho: v.rho, A: v.Lx, B: v.Ly, he: v.h, Sc: v.S, L: Lsch, nB: Math.round(v.nB || 0), Lr: v.nB > 0 ? (v.Lr || 3) : 0 }) : null;
        const p = { rho: v.rho, rhoS: conCapa ? v.rhoS : null, hs: conCapa ? v.hs : null, rhoCs: v.rhoSuelo > 0 ? v.rhoSuelo : null, ts: v.ts, peso: Number(v.peso) || 50, Lx: v.Lx, Ly: v.Ly, D: v.D, h: v.h, S: v.S, nBarras: v.nB || 0, Lr: v.Lr || 0, perimetro: v.perim !== 'no', IG: ci?.IG, Rg: v.Rg > 0 ? v.Rg : sch?.R };
        const r = PC.pasoContacto(p);
        if (!r) return null;
        const t = r.tol; const m = r.malla;
        const cumple = r.cumpleContacto && r.cumplePaso;
        const fila = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
        const ex = { sinSf: ci.sinSf, contraste, capasTxt };
        const pasos = cumple ? [] : PC.planCumplimiento(p, r, ex);
        const criterio = PC.avisosCriterio(p, r, ex);
        const qh = cumple ? '' : caja({
          que: `${!r.cumpleContacto ? `la tensión de contacto en la malla (${fmt(m.Em, 0)} V) pasa la tolerable de ${fmt(t.Vcontacto, 0)} V` : ''}${!r.cumpleContacto && !r.cumplePaso ? ' y ' : ''}${!r.cumplePaso ? `la tensión de paso (${fmt(m.Es, 0)} V) pasa la tolerable de ${fmt(t.Vpaso, 0)} V` : ''}. Una persona que toque una estructura durante la falla podría recibir una descarga peligrosa.`,
          pasos,
          ref: 'RIC N°06, anexo 6.1, punto 4: en ninguna circunstancia se deben sobrepasar las tensiones de paso y de contacto tolerables.',
        });
        const rgOk = r.Rg <= 5;
        return `<div class="big">${cumple && rgOk ? 'La malla cumple' : 'La malla no cumple'} ${ok(cumple && rgOk)}</div>
          <table class="kv">
            ${fila('Contacto en la malla / tolerable', `${fmt(m.Em, 0)} V / ${fmt(t.Vcontacto, 0)} V ${ok(r.cumpleContacto)}`)}
            ${fila('Paso en la malla / tolerable', `${fmt(m.Es, 0)} V / ${fmt(t.Vpaso, 0)} V ${ok(r.cumplePaso)}`)}
            ${fila('Resistencia de la malla / máxima con transformador propio', `${fmt(r.Rg, 2)} Ω / 5 Ω ${ok(rgOk)}`)}
          </table>
          ${v.ts > 0.5 ? `<p class="warn-s">⚠️ <b>La falla dura ${fmt(v.ts, 2)} s y el máximo es 0,5 s.</b> El conductor de la puesta a tierra se dimensiona para el tiempo de exposición a la falla, que nunca puede superar los 0,5 segundos (RIC N°06, 8.8). Ajusta la protección para que despeje antes.</p>` : ''}
          ${criterio.length ? `<div class="warn-s"><b>⚖️ Revisa el criterio${cumple ? ' antes de dar la malla por buena' : ''}</b><ul>${criterio.map((x) => `<li>${x.txt}</li>`).join('')}</ul></div>` : ''}
          <div class="mv-host"></div>
          <h4>Corriente por la malla (IEEE 80, cap. 15)</h4>
          <table class="kv">
            ${fila('Falla fase-tierra 3I0', `${fmt(ci.If, 0)} A`)}
            ${fila(`Factor de división Sf${ci.sinSf ? ' (sin dato: se usa 1)' : ''}`, fmt(ci.Sf, 2))}
            ${fila(`Factor de decremento Df${v.Df >= 1 ? ' (escrito)' : v.XR > 0 ? ` (X/R ${fmt(v.XR, 1)}, ts ${fmt(v.ts, 2)} s)` : ' (sin X/R: se usa 1)'}`, fmt(ci.Df, 3))}
            ${fila('IG = Df · Sf · 3I0', `${fmt(ci.IG, 0)} A`)}
          </table>
          <h4>Tolerables (cuerpo de ${v.peso || 50} kg)</h4>
          <table class="kv">
            ${conCapa ? fila(`Cs = 1 − 0,09 · (1 − ${p.rhoCs ? 'ρ1' : 'ρ'} / ρs) / (2 · hs + 0,09)${p.rhoCs ? `, ρ1 = ${fmt(p.rhoCs, 0)} Ω·m` : ''}`, fmt(t.Cs, 3)) : fila(`Sin capa: Cs = 1 y ρs = ${p.rhoCs ? 'ρ1 (suelo superficial)' : 'ρ'}`, `${fmt(t.rhoS, 0)} Ω·m`)}
            ${fila(`Contacto = (1000 + 1,5 · Cs · ρs) · ${fmt(t.k, 3)} / √ts`, `${fmt(t.Vcontacto, 0)} V`)}
            ${fila(`Paso = (1000 + 6 · Cs · ρs) · ${fmt(t.k, 3)} / √ts`, `${fmt(t.Vpaso, 0)} V`)}
          </table>
          <h4>En la malla (IEEE 80, cap. 16)</h4>
          <table class="kv">
            ${fila('Conductor horizontal LC', `${fmt(m.LC, 1)} m${m.LR ? ` + barras ${fmt(m.LR, 1)} m` : ''}`)}
            ${fila('n = na · nb', fmt(m.n, 2))}
            ${fila('Km (espaciamiento)', fmt(m.Km, 3))}
            ${fila('Ki = 0,644 + 0,148 · n', fmt(m.Ki, 3))}
            ${fila('Em = ρ · Km · Ki · IG / LM', `${fmt(m.Em, 0)} V ${ok(r.cumpleContacto)}`)}
            ${fila('Ks (paso)', fmt(m.Ks, 3))}
            ${fila('Es = ρ · Ks · Ki · IG / LS', `${fmt(m.Es, 0)} V ${ok(r.cumplePaso)}`)}
            ${fila(`Rg${v.Rg > 0 ? ' (escrita)' : sch ? ' (Schwarz)' : ' (Sverak)'}`, `${fmt(r.Rg, 2)} Ω ${ok(r.Rg <= 5)}`)}
            ${!(v.Rg > 0) && sch ? fila('Rg por Sverak (IEEE 80, para comparar)', `${fmt(PC.sverak({ rho: v.rho, LT: m.LT, A: m.A, h: v.h }), 2)} Ω`) : ''}
            ${fila('Elevación de potencial GPR = IG · Rg', `${fmt(r.GPR, 0)} V`)}
          </table>
          <p class="note">Con transformador propio la malla debe quedar en 5 Ω o menos (RIC N°06, 6.7.3).${r.Rg > 5 ? ' <b>No cumple</b>: agranda la malla, agrega barras o mejora el terreno.' : ''}</p>
          ${r.gprBajo ? '<p class="note">El GPR no pasa la tensión de contacto tolerable: la malla cumple sin más análisis (IEEE 80, figura 33).</p>' : ''}
          ${m.avisos.map((x) => `<p class="warn-s">⚠️ ${x}</p>`).join('')}
          ${qh}
          <div class="actions"><button type="button" class="ghost" data-accion="memoria">📤 Llevar esta malla a la memoria de cálculo</button></div>
          <p class="note">Las fórmulas son las de IEEE Std 80-2013 (cap. 16) para mallas rectangulares en terreno uniforme, con retícula de 2,5 m o más, profundidad de 0,25 a 2,5 m y n hasta 25. Con capas muy distintas se usa la ρ equivalente y el diseño final conviene contrastarlo en un programa de mallas multicapa.</p>
          ${ref('RIC N°06, puntos 5.2 y 5.4 y anexo 6.1 (criterio de tensión de paso y contacto tolerables según IEEE Std 80). RIC N°13, 14.1.4 a 14.1.7.')}`;
      },
      despues(res, raw) {
        const nB = Number(String(raw.nB ?? '0').replace(',', '.')) || 0;
        montarVistaMalla(res.querySelector('.mv-host'), 'paso-contacto').actualizar(geometriaMalla({
          A: raw.Lx, B: raw.Ly, s: raw.D || '3', he: raw.h || '0,6', nB, Lr: nB > 0 ? (raw.Lr || '3') : 0, perimetro: raw.perim !== 'no',
        }));
      },
    },
  ];
}
