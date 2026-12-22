// Calculadora del alimentador de un grupo de motores (RIC N°07, 5.5.5 a 5.5.10). El cálculo está en calc.js
// (alimentadorMotores y seccionConProteccion); aquí van los campos y el resultado, con el formato de CALCS de app.js.
import * as C from './calc.js';
import * as D from './data.js';
import * as M from './motores.js';
import { DISYUNTORES } from './memoria.js';
import { caja } from './que-hacer.js';
import { unido } from './filas.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fila = (a, b) => `<tr><td>${a}</td><td>${unido(b)}</td></tr>`;
const REGIMENES = [['permanente', 'Permanente'], ...Object.entries(D.FACTORES_MOTOR).map(([k, x]) => [k, x.nombre])];
const KW_HP = 0.746;

// Veces la corriente nominal que toma un motor en la partida, según el tipo de partida y la directa (kIa)
const vecesPartida = (tipo, kIa) => { const p = M.partidaMotor({ In: 1, kIa }).filas.find((x) => x.id === tipo); return p ? p.Ia : kIa; };

// Motores con su corriente: la de placa si está (RIC N°07, 5.3.1); si no, una estimada con la potencia
export function motoresDelGrupo(v) {
  const eta = (v.eta || 88) / 100;
  return (v.motores || []).map((m, i) => {
    const PkW = m.Pot > 0 ? (v.unidad === 'HP' ? m.Pot * KW_HP : m.Pot) : null;
    const I = m.I > 0 ? m.I : PkW ? C.corrienteMotor({ PkW, V: v.V, fp: v.fp || 0.85, eta, sistema: v.sistema }) : null;
    return { nombre: m.nombre || `Motor ${i + 1}`, n: Math.max(0, Math.round(m.n ?? 1)), I, PkW, estimada: !(m.I > 0) && I != null, regimen: m.regimen || 'permanente', periodo: Number(m.periodo || 0), partida: m.partida || 'directa', enclav: m.enclav || '', kp: vecesPartida(m.partida || 'directa', v.kIa || 7) };
  }).filter((m) => m.n > 0 && m.I > 0);
}

export function calcsGrupoMotores({ fmt, ok, ref, secLabel }) {
  return [
    {
      id: 'motor-grupo', grupo: 'motores', icon: '🌐', titulo: 'Alimentador de un grupo de motores', sub: 'RIC N°07, 5.5.5 a 5.5.7 · conductor y protección',
      nota: 'Corriente, sección y protección del alimentador que lleva energía a varios motores, con otras cargas o sin ellas. Para el circuito de cada motor usa <a href="#/motor">Motor: cable y protecciones</a>.',
      fields: [
        { id: 'sistema', label: 'Sistema', type: 'seg', options: [['mono', 'Monofásico'], ['tri', 'Trifásico']], def: 'tri' },
        { id: 'V', label: 'Tensión (V)', def: '380' },
        { id: 'alim', label: '¿Qué tramo es?', type: 'seg', options: [['alimentador', 'Alimentador'], ['subalimentador', 'Subalimentador']], def: 'alimentador', hint: 'Alimentador: del medidor al primer tablero, o del tablero general a los generales auxiliares o de distribución. Subalimentador: sale de un alimentador, de un tablero de paso o de un tablero general auxiliar (RIC N°03, 3.1 y 3.13).' },
        { id: 'unidad', label: 'Potencia de los motores en', type: 'seg', options: [['kW', 'kW'], ['HP', 'HP']], def: 'kW' },
        {
          id: 'motores', type: 'filas', label: 'Motores', uno: 'Motor', agregar: 'Agregar motor',
          hint: 'Escribe la corriente de la placa: es la que pide el RIC N°07 (5.3.1). Si falta, la app la estima con la potencia. En motores de varias velocidades va la mayor de la placa.',
          def: [{ nombre: '', n: '1', Pot: '', I: '', regimen: 'permanente', periodo: '0', partida: 'directa', enclav: '' }],
          cols: [
            { id: 'nombre', label: 'Nombre (opcional)', type: 'text', placeholder: 'Bomba 1', ancho: true },
            { id: 'n', label: 'Cantidad de iguales', def: '1' },
            { id: 'Pot', label: 'Potencia de cada uno' },
            { id: 'I', label: 'Corriente de placa (A)' },
            { id: 'regimen', label: 'Régimen', type: 'select', options: REGIMENES, def: 'permanente' },
            { id: 'periodo', label: 'Funciona por', type: 'select', options: D.PERIODOS_MOTOR.map((p, i) => [String(i), p]), def: '0', show: (r) => r.regimen !== 'permanente' },
            { id: 'partida', label: 'Partida', type: 'select', options: Object.entries(M.PARTIDAS).map(([k, p]) => [k, p.nombre]), def: 'directa' },
            { id: 'enclav', label: 'Enclavamiento', type: 'select', options: [['', 'No tiene'], ['A', 'Grupo A'], ['B', 'Grupo B'], ['C', 'Grupo C']], def: '' },
          ],
        },
        { id: 'otras', label: 'Otras cargas del mismo alimentador (A), opcional', hint: 'Alumbrado, enchufes, control o resistencias que alimenta el mismo cable.' },
        { id: 'fp', label: 'Factor de potencia', def: '0,85', hint: 'Para la caída de tensión y para los motores sin corriente de placa.' },
        { id: 'eta', label: 'Rendimiento de los motores sin corriente de placa (%)', def: '88' },
        { id: 'kIa', label: 'Corriente de partida directa (veces In)', def: '7', hint: 'En la placa aparece como Ia/In o IA/IN. Si no está, 6 a 8 es lo habitual.' },
        { id: 'L', label: 'Largo del alimentador (m), opcional', hint: 'Para elegir la sección por caída de tensión.' },
        { id: 'tipo', label: 'Tipo de cable', type: 'select', options: Object.entries(D.TIPOS_CABLE), def: '90' },
        { id: 'metodo', label: 'Método de instalación', type: 'select', options: (v) => Object.keys(D.AMPACIDAD[v.tipo || 90]).map((k) => [k, D.METODOS[k]]), def: 'B1' },
        { id: 'temp', label: 'Temperatura ambiente (°C)', def: '30' },
      ],
      ejemplo: {
        sistema: 'tri', V: '380', alim: 'alimentador', unidad: 'kW',
        motores: [
          { nombre: 'Bombas de agua', n: '2', Pot: '7,5', I: '15', regimen: 'permanente', periodo: '0', partida: 'directa', enclav: '' },
          { nombre: 'Ventilador', n: '1', Pot: '4', I: '8,5', regimen: 'permanente', periodo: '0', partida: 'directa', enclav: '' },
          { nombre: 'Compresor', n: '1', Pot: '11', I: '22', regimen: 'intermitente', periodo: '1', partida: 'yd', enclav: '' },
        ],
        otras: '5', fp: '0,85', eta: '88', kIa: '7', L: '35', tipo: '90', metodo: 'B1', temp: '30',
      },
      ejemploTxt: 'Sala de máquinas trifásica: dos bombas de 7,5 kW y un ventilador de 4 kW permanentes, un compresor de 11 kW que trabaja por períodos de 15 minutos, 5 A de otras cargas y 35 m de cable.',
      calc(v) {
        if (!v.V) return null;
        const ms = motoresDelGrupo(v);
        if (!ms.length) return null;
        const g = C.alimentadorMotores({ motores: ms, otras: v.otras || 0 });
        const e = g.elegida;
        const varios = ms.reduce((a, m) => a + m.n, 0) > 1;
        const tipo = Number(v.tipo || 90);
        const p = { sistema: v.sistema, I: g.I, V: v.V, L: v.L, fp: v.fp || 0.85, pctMax: 3, tipo, metodo: v.metodo || 'B1', temp: v.temp ?? 30, nConductores: v.sistema === 'tri' ? 3 : 2, rho: C.RHO_CAIDA_CU, X: C.X_CAIDA, uso: v.alim === 'subalimentador' ? 'subalimentador' : 'alimentador', lista: C.SECCIONES_MM2 };
        const minimo = v.alim === 'subalimentador' ? 2.5 : 4;
        const capacidad = (S) => C.capacidadCorregida({ ...p, S })?.Ic;
        const base = v.L ? C.dimensionarConductor(p) : { S: Math.max(C.seccionPorCorriente(p)?.S ?? Infinity, minimo) };
        const r = base.S && Number.isFinite(base.S) ? C.seccionConProteccion({ I: g.I, suma: g.suma, Smin: base.S, lista: C.SECCIONES_MM2, capacidad, calibres: DISYUNTORES }) : null;
        const out = [`<div class="big">${fmt(g.I, 1)} A para el alimentador</div>`];
        const estimados = ms.filter((m) => m.estimada);
        if (estimados.length) out.push(`<p class="warn">⚠️ La corriente de ${estimados.map((m) => esc(m.nombre)).join(', ')} es estimada con cos φ ${fmt(v.fp || 0.85)} y rendimiento de ${fmt(v.eta || 88)} %. El RIC N°07 (5.3.1) pide dimensionar con la corriente de la placa: cámbiala antes de ejecutar.</p>`);
        const deE = ms.filter((m) => !m.enclav || m.enclav === e.grupo);
        const noPerm = deE.filter((m) => m.regimen !== 'permanente');
        out.push(`<table class="kv">
          ${e.perm ? fila(`Motores de régimen permanente${e.noPerm ? ' (5.5.6 a)' : ''}`, `${fmt(e.perm, 1)} A`) : ''}
          ${e.noPerm ? fila(`Motores de régimen no permanente, con el factor de la tabla 7.1${e.n > 1 ? ' (5.5.6 b)' : ' (5.5.3)'}`, `${fmt(e.noPerm, 1)} A`) : ''}
          ${e.extra ? fila(`25 % del ${e.n > 1 ? `motor de mayor potencia: ${esc(e.mayor.nombre)}, ${fmt(e.mayor.I, 1)} A${e.mayor.perm ? '' : ` × ${fmt(e.mayor.f)}`}` : 'motor'} (${e.n === 1 ? '5.5.2' : e.noPerm ? '5.5.6 c' : '5.5.5'})`, `${fmt(e.extra, 1)} A`) : ''}
          ${e.otras ? fila('Otras cargas', `${fmt(e.otras, 1)} A`) : ''}
          ${fila('Corriente con todo a plena carga', `${fmt(g.suma, 1)} A`)}</table>`);
        if (noPerm.length) out.push(`<p class="note">Factores de la tabla 7.1: ${noPerm.map((m) => { const f = D.FACTORES_MOTOR[m.regimen].f[m.periodo]; return `${esc(m.nombre)}, ${f == null ? 'sin factor en la tabla para ese período: se toma como permanente' : fmt(f)}`; }).join('; ')}. Todo motor es de régimen permanente, salvo que el proceso le impida trabajar así (5.5.10).</p>`);
        if (g.combos.length > 1) out.push(`<h4>Enclavamientos (5.5.7)</h4><table class="kv">${g.combos.map((c) => fila(`Con el grupo ${c.grupo} funcionando`, `${fmt(c.I, 1)} A${c === e ? ' · manda' : ''}`)).join('')}</table>`);
        else if (e.grupo) out.push(`<p class="note">Solo hay motores del grupo ${e.grupo}: el enclavamiento cambia el resultado cuando hay motores en dos grupos que nunca funcionan a la vez (5.5.7).</p>`);
        if (!varios) out.push('<p class="note">Con un solo motor rigen los puntos 5.5.2 y 5.5.3: usa <a href="#/motor">Motor: cable y protecciones</a>, que además da el térmico, el contactor y el automático.</p>');

        out.push('<h4>Conductor</h4>');
        if (!r) out.push('<p class="warn">Ninguna sección de la tabla alcanza con estos datos. Reparte los motores en dos alimentadores, usa conductores en paralelo o acorta el tramo.</p>');
        else {
          const caida = v.L ? C.caidaTension({ ...p, S: r.S }) : null;
          const arr = v.L ? C.caidaTension({ ...p, I: g.Iarr, S: r.S, fp: 0.35 }) : null;
          const spe = C.seccionNormalizada(C.seccionProteccion(r.S), C.SECCIONES_MM2);
          out.push(`<table class="kv">${fila('Sección de cada fase', secLabel(r.S))}${fila('Capacidad corregida', `${fmt(r.Iz, 0)} A`)}
            ${caida ? fila('Caída de tensión con esa sección', `${fmt(caida.pct)} % ${ok(caida.pct <= 3 + 1e-9)}`) : ''}
            ${arr ? fila('Caída del cable en la partida (aprox.)', `${fmt(arr.pct, 1)} %${arr.pct > 10 ? ' <span class="warn-s">alta</span>' : ''}`) : ''}
            ${fila('Conductor de protección', secLabel(spe))}
            ${fila(`Mínimo para un ${p.uso} (RIC N°03, 5.1.2)`, `${fmt(minimo)} mm²`)}</table>
            <p class="note">${v.L ? 'La caída en el alimentador no pasa de 3 % y la total hasta el punto más lejano no pasa de 5 % (RIC N°03, 5.1.3).' : 'Escribe el largo para revisar la caída de tensión: 3 % como máximo en el alimentador y 5 % en total (RIC N°03, 5.1.3).'}${r.S > base.S ? ` La corriente se cumple con ${fmt(base.S)} mm², pero ningún calibre comercial de protección queda entre los ${fmt(g.suma, 1)} A de las cargas y la capacidad de ese cable: por eso sube a ${fmt(r.S)} mm².` : ''}</p>`);

          const k = (1.2 * g.Iarr) / r.In;
          const curva = r.In > 125 ? null : k < 5 ? 'C' : k < 10 ? 'D' : null;
          out.push(`<h4>Protección del alimentador</h4><table class="kv">
            ${fila('Calibre', `${r.In} A${curva ? ` curva ${curva}` : ' en caja moldeada'}`)}
            ${fila('No pasa de la capacidad del conductor (RIC N°03, 5.2.2)', `${r.In} A ≤ ${fmt(r.Iz, 0)} A ${ok(true)}`)}
            ${fila('Corriente al partir el motor que más pide, con los demás en marcha', `${fmt(g.Iarr, 0)} A`)}
            ${curva ? '' : fila('Ajuste del disparo magnético', `sobre ${fmt(1.2 * g.Iarr, 0)} A`)}
            ${fila('Polos', r.In > 630 ? 'corte omnipolar no exigido sobre 630 A' : 'corte omnipolar en el alimentador principal')}</table>
            <p class="note"><b>Criterio:</b> el RIC pide que la protección no pase de la capacidad del conductor (RIC N°03, 5.2.2) y que la de cada motor soporte su partida (RIC N°07, 5.6.2.1), pero no da una fórmula para el calibre del general de un grupo. La app toma el primer calibre comercial que cubre la corriente del alimentador y revisa que la partida, con 20 % de margen, no llegue al disparo magnético. Si varios motores parten juntos, por ejemplo al volver la energía, escalona las partidas.</p>`);
          if (!curva && k >= 10 && r.In <= 125) out.push(caja({ que: `al partir, el grupo toma ${fmt(g.Iarr, 0)} A, y ni una curva D de ${r.In} A la deja pasar con margen.`, pasos: ['<b>Usa partida a tensión reducida</b> o un variador en el motor que más pide.', 'O un interruptor en caja moldeada con el magnético regulado sobre ese valor.', 'O sube la sección para poder usar un calibre mayor.'], ref: 'RIC N°07, 5.6.2.1 y 5.6.2.2; RIC N°03, 5.2.2.' }));
        }

        const hp = (m) => (m.PkW ? m.PkW / KW_HP : null);
        const notas = [
          'Cada motor mantiene su propio circuito: termomagnético y guardamotor dedicados desde 3 A (5.4.11), diferencial (5.6.2.9) y sobrecarga según su régimen (5.6.1).',
          ...(ms.some((m) => hp(m) >= 5 - 1e-6) && v.sistema === 'tri' ? ['Protección de asimetría obligatoria en los motores de 5 HP o más. Puede ser común en el tablero de control de una máquina con varios motores (5.6.2.8).'] : []),
          ...(varios && ms.every((m) => hp(m) != null && hp(m) <= 1 + 1e-6 && m.I < 3) ? ['Son todos de 1 HP o menos y toman menos de 3 A: pueden compartir una sola protección de cortocircuito, de 16 A como máximo, con las condiciones del 5.6.2.4. Desde 3 A, cada motor lleva las suyas (5.4.11).'] : []),
          ...(e.otras ? ['Las otras cargas entran completas (RIC N°03, 6.1). Los factores de demanda de la tabla 3.1 son para alimentadores que llevan solo alumbrado, y cualquier otro factor se justifica con un estudio (RIC N°03, 6.3).'] : []),
          'Si es una sola máquina con varios motores y otros consumos, manda la corriente de su placa (5.5.8), y se acepta una única protección de cortocircuito que no pase del valor de la placa (5.6.2.7).',
          'Si el tablero es un centro de control de motores (CCM), lleva protección contra sobretensiones permanentes (UNE-EN 50550) y transitorias (IEC 61643-11) (5.6.2.10).',
          ...(ms.some((m) => m.partida === 'vdf') ? ['Criterio: con variador, usa la corriente de entrada que indica la placa del variador, porque es la que ve el alimentador.'] : []),
          ...(v.sistema === 'tri' ? ['Si el alimentador lleva neutro, es al menos igual a la fase (RIC N°03, 6.4.2). Con variadores, partidores suaves u otras cargas no lineales es al menos 50 % mayor, salvo que haya filtros de armónicos en cada carga (RIC N°03, 6.4.3 y RIC N°04, 5.3). Ver <a href="#/armonicos">Armónicos y neutro</a>.', 'Criterio: los motores monofásicos se reparten entre las fases (RIC N°10, 5.1.1.5). Escribe solo los que quedan en la fase más cargada.'] : []),
        ];
        out.push(`<h4>Además</h4><ul>${notas.map((n) => `<li>${n}</li>`).join('')}</ul>
          <p><a class="linkbtn" href="#/selectividad">🪜 Selectividad entre el general y el de cada motor ›</a><br><a class="linkbtn" href="#/cortocircuito">💥 Cortocircuito y poder de ruptura ›</a></p>
          ${ref('RIC N°07, 5.3.1, 5.4.11, 5.5.2 a 5.5.10, tabla 7.1 y 5.6.2. RIC N°03, 5.1.2, 5.1.3, 5.2.2, 5.2.5 y 6.1 a 6.4. RIC N°04, 5.3 y tablas 4.4 y 4.7. RIC N°06, anexo 6.7.')}`);
        return out.join('');
      },
    },
  ];
}
