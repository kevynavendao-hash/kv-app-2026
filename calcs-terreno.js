// Calculadoras y guías para terreno e instalaciones (material de apoyo de diseño y mantenimiento):
// iluminación interior por lúmenes, transformador, cortocircuito en un punto, termografía y plan de
// mantenimiento. Las definiciones usan el mismo formato que CALCS y REFS de app.js.
import * as IL from './iluminacion.js';
import * as TR from './transformador.js';
import * as CC from './cortocircuito.js';
import * as MT from './mantenimiento.js';
import { energiaArco, eppPorEnergia, TIEMPOS_DESPEJE } from './seguridad.js';
import { circuitoAlumbrado, SECCIONES_MM2 } from './calc.js';

// Bloque de riesgo de arco en un punto, a 455 mm (tablero de BT). Se usa en Cortocircuito en un punto.
export function arcoTablero(IkkA, U, tri, tArco, fmt = (x, d = 2) => Number(x).toLocaleString('es-CL', { maximumFractionDigits: d })) {
  const t = Number(tArco);
  if (!(t > 0) || !(IkkA > 0)) return '';
  if (!tri) return '<p class="note">⚡ Las ecuaciones de arco del anexo D son para sistemas trifásicos: en un tablero monofásico usa <a href="#/arco-categoria">Categoría de EPP por tabla</a>.</p>';
  const a = energiaArco({ V: U, Ibf: IkkA, t, D: 455, caja: true });
  const e = eppPorEnergia(a.E);
  const afb = a.AFB >= 1000 ? `${fmt(a.AFB / 1000, 2)} m` : `${fmt(a.AFB, 0)} mm`;
  return `<h4>⚡ Riesgo de arco al abrir el tablero</h4>
    <table class="kv"><tr><td>Energía incidente a 455 mm</td><td>${fmt(a.E, 2)} cal/cm²</td></tr>
    <tr><td>Límite de arco</td><td>${afb}</td></tr>
    <tr><td>Ropa mínima</td><td>${e.ratingMin ? `arc rating ${e.ratingMin} cal/cm²` : e.nivel === 0 ? 'no se exige ropa con arc rating' : 'no trabajar con tensión'}</td></tr></table>
    <p class="note">Con la Ik máxima y ${fmt(t, 2)} s de despeje. Detalle, EPP y etiqueta en <a href="#/arco-energia">Energía incidente por arco</a>.</p>`;
}

export function calcsTerreno({ fmt, ok, ref }) {
  const opcRecinto = [...IL.RECINTOS_LUX.map(([id, n, em, , , , g]) => [id, `${n} · ${em} lux${g.startsWith('Vivienda') ? ' (orientativo)' : ''}`]), ['otro', 'Otro: escribo los lux']];
  const secOpc = SECCIONES_MM2.filter((s) => s <= 240).map((s) => [String(s), `${fmt(s)} mm²`]);
  const kA = (x) => `${fmt(x, 2)} kA`;
  return [
    {
      id: 'iluminacion', icon: '💡', titulo: 'Iluminación interior (lúmenes)', sub: 'RIC N°10 · 5.3 y anexo 10.1',
      fields: [
        { id: 'recinto', label: 'Recinto o tarea', type: 'select', options: opcRecinto, def: 'ofi-escritura', hint: 'Los niveles son los mínimos del anexo 10.1 del RIC N°10 (iluminancia media mantenida en el plano de trabajo).' },
        { id: 'Em', label: 'Iluminancia pedida (lux)', show: (v) => v.recinto === 'otro' },
        { id: 'a', label: 'Largo del recinto (m)' },
        { id: 'b', label: 'Ancho del recinto (m)' },
        { id: 'hTecho', label: 'Altura de montaje de las luminarias (m)', def: '2,5', hint: 'Del piso a la luminaria. Si va suspendida, la altura de la luminaria, no del cielo.' },
        { id: 'hTrabajo', label: 'Altura del plano de trabajo (m)', def: '0,85', hint: '0,85 m para escritorios y mesones; 0 en pasillos, bodegas y estacionamientos (se mide en el piso).' },
        { id: 'flujo', label: 'Flujo de cada luminaria (lm)', def: '3600', hint: 'De la ficha técnica. Panel LED 60×60 típico: 3.600 lm con 36 W.' },
        { id: 'potencia', label: 'Potencia de cada luminaria (W)', def: '36' },
        { id: 'reflexion', label: 'Colores del recinto', type: 'select', options: Object.entries(IL.REFLEXION).map(([k, x]) => [k, x.nombre]), def: 'claro' },
        { id: 'fm', label: 'Factor de mantenimiento', type: 'select', options: [['0.8', '0,8 · recinto limpio (oficina, sala)'], ['0.7', '0,7 · normal (comercio, taller liviano)'], ['0.6', '0,6 · sucio o polvoriento (taller, bodega)']], def: '0.8' },
        { id: 'cu', label: 'Factor de utilización de la ficha (opcional)', hint: 'Si lo dejas en blanco se estima con el índice del local para una luminaria LED directa.' },
      ],
      nota: 'Método de los lúmenes: calcula cuántas luminarias se necesitan para lograr la iluminancia media pedida. Sirve para prediseñar y para la memoria; el cálculo punto por punto con DIALux o Relux da además la uniformidad y el UGR.',
      ejemplo: { recinto: 'ofi-escritura', a: '8', b: '6', hTecho: '2,6', hTrabajo: '0,85', flujo: '3600', potencia: '36', reflexion: 'claro', fm: '0.8' },
      ejemploTxt: 'Oficina de 8 × 6 m, cielo a 2,6 m, paneles LED de 3.600 lm y 36 W.',
      calc(v) {
        const rec = v.recinto === 'otro' ? null : IL.recinto(v.recinto);
        const Em = rec ? rec.Em : v.Em;
        if (!Em || !v.a || !v.b || !v.hTecho || !v.flujo) return null;
        const r = IL.lumenes({ a: v.a, b: v.b, hTecho: v.hTecho, hTrabajo: v.hTrabajo ?? 0.85, Em, flujo: v.flujo, potencia: v.potencia, cu: v.cu, reflexion: v.reflexion, fm: Number(v.fm) || 0.8 });
        if (!r) return '<p class="warn">La altura de montaje tiene que ser mayor que la del plano de trabajo.</p>';
        const circ = r.P ? circuitoAlumbrado({ P: r.P }) : null;
        const ncirc = r.P ? Math.max(1, Math.ceil((r.P * 1.1) / (0.9 * 10 * 220))) : null;
        return `<div class="big">${r.N} luminarias</div>
          <table class="kv">
          <tr><td>Superficie</td><td>${fmt(r.S, 1)} m²</td></tr>
          <tr><td>Altura útil h (luminaria – plano de trabajo)</td><td>${fmt(r.h, 2)} m</td></tr>
          <tr><td>Índice del local k = a · b / (h · (a + b))</td><td>${fmt(r.k, 2)}</td></tr>
          <tr><td>Factor de utilización${v.cu ? ' (de la ficha)' : ' (estimado)'}</td><td>${fmt(r.CU, 2)}</td></tr>
          <tr><td>Flujo total necesario Φ = Em · S / (CU · FM)</td><td>${fmt(r.flujoTotal, 0)} lm</td></tr>
          <tr><td>Luminarias mínimas</td><td>${r.Nmin}${r.N > r.Nmin ? ` → ${r.N} para formar filas parejas` : ''}</td></tr>
          <tr><td>Distribución</td><td>${r.dist.nA} a lo largo × ${r.dist.nB} a lo ancho</td></tr>
          <tr><td>Separación entre luminarias</td><td>${fmt(r.dist.dA, 2)} m × ${fmt(r.dist.dB, 2)} m ${ok(r.separacionOk, 'Pareja', 'Muy separadas')}</td></tr>
          <tr><td>A la pared</td><td>${fmt(r.dist.dA / 2, 2)} m y ${fmt(r.dist.dB / 2, 2)} m</td></tr>
          <tr><td>Iluminancia media lograda</td><td>${fmt(r.EmReal, 0)} lux ${ok(r.EmReal >= Em)} (pedido ${fmt(Em, 0)})</td></tr>
          ${r.P ? `<tr><td>Potencia de alumbrado</td><td>${fmt(r.P, 0)} W · ${fmt(r.wm2, 1)} W/m²</td></tr>
          <tr><td>VEEI = P · 100 / (S · Em)</td><td>${fmt(r.veei, 2)} W/m² por 100 lux</td></tr>
          <tr><td>Eficacia de la luminaria</td><td>${fmt(r.eficacia, 0)} lm/W</td></tr>
          <tr><td>Circuitos de 10 A (90 % de su capacidad)</td><td>${ncirc} · protección de ${circ?.In ?? '–'} A si va todo en uno</td></tr>` : ''}
          </table>
          ${rec && !rec.orientativo ? `<h4>Exigencias del anexo 10.1 para «${rec.nombre}»</h4><table class="kv"><tr><td>Em mínima mantenida</td><td>${rec.Em} lux</td></tr>${rec.UGR ? `<tr><td>UGR máximo (deslumbramiento)</td><td>${rec.UGR}</td></tr>` : ''}<tr><td>Uniformidad U0 mínima</td><td>${fmt(rec.U0, 2)}</td></tr><tr><td>Ra mínimo (rendimiento de color)</td><td>${rec.Ra}</td></tr></table>${rec.obs ? `<p class="note">${rec.obs}</p>` : ''}` : ''}
          ${rec?.orientativo ? '<p class="note">En viviendas el RIC no fija niveles de iluminación: los lux son una referencia de buena práctica.</p>' : ''}
          ${r.separacionOk ? '' : `<p class="warn">Las luminarias quedan a más de ${fmt(r.sepMax, 2)} m (1,5 · h): la luz no será pareja. Usa más luminarias de menor flujo.</p>`}
          <p class="formula">Φ = Em · S / (CU · FM)<br>N = Φ / Φ luminaria<br>Em lograda = N · Φ luminaria · CU · FM / S</p>
          <p class="note">En locales comerciales e industriales la memoria debe informar para cada zona Em, VEEI, UGR y Ra (RIC N°10, 5.3). El factor de utilización real depende de la curva de la luminaria: si lo tienes en la ficha, escríbelo.</p>
          ${ref('RIC N°10, punto 5.3, anexo 10.1 (niveles por recinto y tarea) y anexo 10.2 (criterios de diseño).')}`;
      },
    },
    {
      id: 'cortocircuito', icon: '💥', titulo: 'Cortocircuito en un punto', sub: 'Poder de ruptura y disparo magnético',
      fields: [
        { id: 'origen', label: 'Dato de partida', type: 'seg', options: [['empalme', 'Ik del empalme (distribuidora)'], ['trafo', 'Transformador propio']], def: 'empalme' },
        { id: 'sistema', label: 'Sistema', type: 'seg', options: [['tri', 'Trifásico'], ['mono', 'Monofásico']], def: 'tri', show: (v) => v.origen !== 'trafo' },
        { id: 'U', label: 'Tensión (V)', hint: 'En blanco se usa la típica: trifásico 380 V entre fases, monofásico 220 V fase-neutro, transformador 400 V (vacío del secundario).' },
        { id: 'Ik', label: 'Corriente de cortocircuito en el empalme (kA)', hint: 'La informa la distribuidora en la factibilidad. Si no la tienes, 5 kA es un valor habitual en zonas urbanas.', show: (v) => v.origen !== 'trafo' && !v.barra },
        { id: 'barra', type: 'text', label: 'Barra de un tablero del proyecto: R; X; R bucle; X bucle (mΩ)', hint: 'Lo escribe «Traer del proyecto»: son las impedancias de la memoria en esa barra, para que la Ik máxima y la mínima den lo mismo que en el paso a paso. Bórralo para volver a usar la Ik del empalme.', show: (v) => !!v.barra },
        { id: 'S', label: 'Potencia del transformador (kVA)', type: 'combo', options: TR.POTENCIAS_TRAFO.map((x) => [String(x), `${x} kVA`]), show: (v) => v.origen === 'trafo' },
        { id: 'ucc', label: 'Tensión de cortocircuito ucc (%)', def: '4', hint: 'De la placa. Habitual 4 % hasta 630 kVA y 6 % sobre eso.', show: (v) => v.origen === 'trafo' },
        { id: 'Pcu', label: 'Pérdidas en el cobre Pcu (W), opcional', show: (v) => v.origen === 'trafo' },
        { id: 'L1', label: 'Alimentador: largo hasta el tablero (m)', def: '0' },
        { id: 'S1', label: 'Alimentador: sección', type: 'select', options: secOpc, def: '16' },
        { id: 'mat1', label: 'Alimentador: material', type: 'seg', options: [['cu', 'Cobre'], ['al', 'Aluminio']], def: 'cu' },
        { id: 'L2', label: 'Circuito: largo hasta el punto más lejano (m)' },
        { id: 'S2', label: 'Circuito: sección', type: 'select', options: secOpc, def: '2.5' },
        { id: 'curva', label: 'Curva del automático del circuito', type: 'seg', options: [['B', 'B'], ['C', 'C'], ['D', 'D']], def: 'C' },
        { id: 'In', label: 'Corriente nominal del automático (A)', def: '16' },
        { id: 'Icu', label: 'Poder de ruptura del automático', type: 'select', options: CC.PODER_RUPTURA.map((x) => [String(x), `${fmt(x, 1)} kA`]), def: '6' },
        { id: 'tArco', label: 'Riesgo de arco en el tablero: tiempo de despeje de la protección de aguas arriba', type: 'select', options: [['no', 'No calcular'], ...TIEMPOS_DESPEJE.filter(([k]) => k !== 'otro')], def: 'no', hint: 'Opcional. Estima la energía de un arco al abrir el tablero (NFPA 70E, anexo D).' },
      ],
      nota: 'Calcula la corriente de cortocircuito máxima en el tablero (para elegir el poder de ruptura) y la mínima al final del circuito (para que el automático corte en forma instantánea). Es un cálculo simplificado por impedancias; para la memoria completa con varios tramos usa Memoria de cálculo.',
      ejemplo: { origen: 'empalme', sistema: 'tri', U: '380', Ik: '5', L1: '25', S1: '16', mat1: 'cu', L2: '35', S2: '2.5', curva: 'C', In: '16', Icu: '6' },
      ejemploTxt: 'Empalme trifásico con 5 kA, alimentador de 25 m en 16 mm² y circuito de enchufes de 35 m en 2,5 mm² con automático C16 de 6 kA.',
      calc(v) {
        const tri = v.origen === 'trafo' || v.sistema !== 'mono';
        const U = v.U || CC.tensionTipica({ origen: v.origen, tri });
        const z = String(v.barra || '').split(';').map((x) => Number(x.trim().replace(',', '.')));
        const deBarra = v.origen !== 'trafo' && z.length === 4 && z.every((x) => Number.isFinite(x) && x >= 0) && Math.hypot(z[0], z[1]) > 0;
        const src = deBarra ? { R: z[0], X: z[1], tri, U, U0: tri ? U / Math.sqrt(3) : U } : CC.fuente({ modo: v.origen, tri, Ik: v.Ik, U, S: v.S, ucc: v.ucc, Pcu: v.Pcu });
        if (!src) return null;
        const r = CC.cortocircuitoPunto({ src, srcMin: deBarra ? { R: z[2], X: z[3] } : null, alim: { L: v.L1, S: v.S1, material: v.mat1 }, circ: { L: v.L2, S: v.S2, material: 'cu' }, curva: v.curva, In: v.In, Icu: v.Icu });
        const sug = CC.PODER_RUPTURA.find((x) => x >= r.IkTab);
        return `<div class="big">${kA(r.IkTab)} en el tablero</div>
          ${v.U ? '' : `<p class="note">Tensión usada: ${fmt(U, 0)} V.</p>`}
          <table class="kv">
          ${v.origen === 'trafo' ? `<tr><td>Corriente nominal del secundario</td><td>${fmt(TR.placa({ tri: true, S: v.S, V1: 12000, V2: U })?.I2, 0)} A</td></tr>` : ''}
          <tr><td>Ik máxima en el tablero (${tri ? 'trifásica' : 'monofásica'})</td><td>${kA(r.IkTab)}</td></tr>
          <tr><td>Poder de ruptura mínimo normalizado</td><td>${sug ? `${fmt(sug, 1)} kA` : 'sobre 50 kA'}</td></tr>
          <tr><td>Automático de ${fmt(v.Icu, 1)} kA</td><td>${ok(r.rupturaOk)}</td></tr>
          ${v.origen !== 'trafo' && !deBarra ? `<tr><td>Protección del empalme: poder de corte de 1,2 × Ik o más (RIC N°01, 8.2)</td><td>${kA(1.2 * v.Ik)}</td></tr>` : ''}
          ${v.L2 ? `<tr><td>Ik mínima al final del circuito (falla a tierra)</td><td>${fmt(r.IkMin * 1000, 0)} A</td></tr>
          ${r.disparo ? `<tr><td>Disparo magnético seguro curva ${v.curva} (${v.curva === 'B' ? 5 : v.curva === 'C' ? 10 : 20} × In)</td><td>${fmt(r.disparo, 0)} A ${ok(r.magneticoOk, 'Corta', 'No asegura')}</td></tr>` : ''}
          ${r.LmaxCirc != null ? `<tr><td>Largo máximo del circuito para que corte</td><td>${fmt(r.LmaxCirc, 0)} m</td></tr>` : ''}` : ''}
          </table>
          ${r.rupturaOk === false ? `<p class="warn">El automático no resiste el cortocircuito del tablero: usa uno de ${sug ? fmt(sug, 1) : 'más de 50'} kA o más, o uno limitador en cascada según la tabla del fabricante.</p>` : ''}
          ${r.magneticoOk === false ? '<p class="warn">La corriente al final del circuito no alcanza para el disparo magnético: el corte lo haría el térmico, lento. Sube la sección, acorta el circuito o usa una curva más baja (C → B). El diferencial corta igual las fallas a tierra, pero en TN el bucle debe cumplir la tabla 19.2.1 del RIC N°19, o los 80 Ω del 7.6.6.4 si hay doble protección diferencial.</p>' : ''}
          ${arcoTablero(r.IkTab, U, tri, v.tArco, fmt)}
          <p class="formula">Z fuente = c · U / (√3 · Ik)<br>Z cable = ρ · L / S + j · 0,08 mΩ/m · L<br>Ik = c · U / (√3 · Z) · Ik mín = 0,95 · U0 / Z bucle</p>
          <p class="note">Máxima con c = 1,05 y conductor frío (ρ 0,018 Cu); mínima con c = 0,95, ida y vuelta y conductor caliente (ρ 0,0225 Cu). La vuelta del circuito es por la tierra de protección mínima (RIC N°06, anexo 6.7), que sobre 25 mm² es más chica que la fase, y la del alimentador por el neutro. La fuente aporta igual impedancia a esa falla (transformador Dyn). Valores referenciales: comprueba con la tabla del fabricante del automático.</p>
          ${ref('El estudio de coordinación y selectividad determina las curvas de operación y el nivel de ruptura de las protecciones (RIC N°10, 5.1.4.2). El poder de corte igual o mayor que la Ik del punto es de IEC 60364-4-43, 434.5.1; en la protección o limitador del empalme el RIC N°01 pide 1,2 veces la Ik (8.2) y la curva más lenta de operación, salvo estudio de coordinación y selectividad (8.1). Rangos de disparo según IEC 60898-1, como en Protecciones y curvas.')}`;
      },
    },
    {
      id: 'transformador', grupo: 'motores', icon: '🧲', titulo: 'Transformador', sub: 'Placa, ensayos de vacío y cortocircuito, rendimiento',
      fields: [
        { id: 'modo', label: 'Calcular', type: 'select', options: [['placa', 'Corrientes y relación (datos de placa)'], ['vacio', 'Ensayo de vacío'], ['cc', 'Ensayo de cortocircuito'], ['rend', 'Rendimiento y caída de tensión']], def: 'placa' },
        { id: 'fases', label: 'Transformador', type: 'seg', options: [['tri', 'Trifásico'], ['mono', 'Monofásico']], def: 'tri' },
        { id: 'S', label: 'Potencia nominal (kVA)', type: 'combo', options: TR.POTENCIAS_TRAFO.map((x) => [String(x), `${x} kVA`]) },
        { id: 'V1', label: 'Tensión primaria (V)', def: '12000', show: (v) => v.modo !== 'rend' },
        { id: 'V2', label: 'Tensión secundaria en vacío (V)', def: '400', show: (v) => v.modo !== 'rend' },
        { id: 'ucc', label: 'Tensión de cortocircuito ucc (%)', def: '4', show: (v) => v.modo === 'placa' || v.modo === 'rend' },
        { id: 'V0', label: 'Tensión aplicada V0 (V)', hint: 'Se aplica la nominal por el lado de baja con el otro lado abierto.', show: (v) => v.modo === 'vacio' },
        { id: 'I0', label: 'Corriente de vacío I0 (A)', show: (v) => v.modo === 'vacio' },
        { id: 'P0', label: 'Potencia de vacío P0 (W)', hint: 'Pérdidas en el hierro.', show: (v) => v.modo === 'vacio' || v.modo === 'rend' },
        { id: 'Vcc', label: 'Tensión de cortocircuito medida Vcc (V)', hint: 'Por el lado de alta, con el de baja en corto, subiendo la tensión hasta que circula la corriente nominal.', show: (v) => v.modo === 'cc' },
        { id: 'Icc', label: 'Corriente del ensayo Icc (A)', show: (v) => v.modo === 'cc' },
        { id: 'Pcc', label: 'Potencia del ensayo Pcc (W)', show: (v) => v.modo === 'cc' },
        { id: 'Pcu', label: 'Pérdidas en el cobre a plena carga Pcu (W)', show: (v) => v.modo === 'rend' },
        { id: 'carga', label: 'Carga (% de la nominal)', def: '75', show: (v) => v.modo === 'rend' },
        { id: 'fp', label: 'Factor de potencia de la carga', def: '0,9', show: (v) => v.modo === 'rend' },
      ],
      nota: 'Para transformadores de distribución y de control. En trifásico las tensiones son entre fases y las corrientes de línea.',
      ejemplo: { modo: 'placa', fases: 'tri', S: '150', V1: '12000', V2: '400', ucc: '4' },
      ejemploTxt: 'Transformador de 150 kVA, 12.000/400 V, ucc 4 %.',
      calc(v) {
        const tri = v.fases !== 'mono';
        if (!v.S) return null;
        const p = TR.placa({ tri, S: v.S, V1: v.V1, V2: v.V2, ucc: v.ucc });
        if (v.modo === 'placa') {
          if (!p) return null;
          const mt = v.V1 > 1000;
          const lim = mt ? TR.limitesProteccion({ I1: p.I1, I2: p.I2, ucc: v.ucc }) : null;
          return `<div class="big">${fmt(p.I2, 1)} A en baja</div>
            <table class="kv"><tr><td>Relación de transformación a = V1 / V2</td><td>${fmt(p.a, 2)}</td></tr>
            <tr><td>Corriente nominal primaria I1</td><td>${fmt(p.I1, 2)} A</td></tr>
            <tr><td>Corriente nominal secundaria I2</td><td>${fmt(p.I2, 1)} A</td></tr>
            ${p.Ik2 ? `<tr><td>Cortocircuito en bornes de baja (red infinita) = I2 · 100 / ucc</td><td>${fmt(p.Ik2 / 1000, 2)} kA</td></tr>` : ''}
            ${lim ? `<tr><td>Protección individual en el primario: fusible, 1,5 · I1 como máximo</td><td>${fmt(lim.fusible, 1)} A</td></tr>
            <tr><td>… o automático regulado a 3 · I1 como máximo</td><td>${fmt(lim.auto, 1)} A</td></tr>` : ''}
            <tr><td>Protección general de baja (Criterio: 1,0 a 1,25 · I2)</td><td>${fmt(p.I2, 0)} a ${fmt(p.I2 * 1.25, 0)} A</td></tr></table>
            <p class="formula">I = S / (${tri ? '√3 · ' : ''}V)<br>a = V1 / V2 = N1 / N2 = I2 / I1</p>
            <p class="note">El cortocircuito real es algo menor, porque la red de media tensión también tiene impedancia (usa Cortocircuito en un punto). En un trifásico Dyn11 el primario va en triángulo y el secundario en estrella con neutro accesible, que es el que se conecta a la tierra de servicio.</p>
            ${lim ? `<ul class="small"><li>Si 1,5 · I1 no es un fusible comercial, se toma el superior más próximo (13.4).</li>
            <li>La protección individual se puede omitir si la del alimentador primario cumple esos mismos límites, el alimentador no pasa de 200 m y la subestación es del mismo propietario (13.3).</li>
            ${lim.alimentador ? `<li>También se puede omitir con el alimentador primario a ${fmt(lim.alimentador.kAuto)} · I1 = ${fmt(lim.alimentador.auto, 1)} A con automático (o ${fmt(lim.alimentador.kFusible)} · I1 = ${fmt(lim.alimentador.fusible, 1)} A con fusible) y la protección de baja a 2,5 · I2 = ${fmt(lim.alimentador.sec, 0)} A, como máximo y con secundario de 600 V o menos (13.5 y tabla N°13.3).</li>` : ''}
            <li>Con empalme en media tensión de 500 kW o más, la protección es con interruptor automático o reconectador, y también cuando el nivel de cortocircuito lo amerite (13.6).</li></ul>` : ''}
            ${ref(lim ? 'RIC N°13, 13.2 a 13.6 y tabla N°13.3 (subestaciones de hasta 23.000 V). Datos de placa del fabricante.' : 'Datos de placa del fabricante. El RIC N°13 trata los transformadores de subestaciones; en uno de baja a baja tensión, usa la protección que indica el fabricante.')}`;
        }
        if (v.modo === 'vacio') {
          const In = p ? p.I2 : null;
          const r = TR.ensayoVacio({ tri, V0: v.V0, I0: v.I0, P0: v.P0, In });
          if (!r) return null;
          return `<div class="big">P hierro ${fmt(r.Pfe, 0)} W</div>
            <table class="kv"><tr><td>cos φ0 = P0 / (${tri ? '√3 · ' : ''}V0 · I0)</td><td>${fmt(r.fp0, 3)}</td></tr>
            <tr><td>Corriente de pérdidas Ife = I0 · cos φ0</td><td>${fmt(r.Ife, 3)} A</td></tr>
            <tr><td>Corriente magnetizante Iµ = I0 · sen φ0</td><td>${fmt(r.Imu, 3)} A</td></tr>
            <tr><td>Resistencia de pérdidas Rfe${tri ? ' (por fase)' : ''}</td><td>${fmt(r.Rfe, 1)} Ω</td></tr>
            <tr><td>Reactancia magnetizante Xm${tri ? ' (por fase)' : ''}</td><td>${fmt(r.Xm, 1)} Ω</td></tr>
            ${r.I0pct != null ? `<tr><td>I0 en % de la nominal de baja</td><td>${fmt(r.I0pct, 2)} %</td></tr>` : ''}</table>
            <p class="note">En vacío casi toda la potencia que entra se pierde en el hierro (histéresis y corrientes parásitas), y es constante con cualquier carga. Lo normal es que I0 esté entre 1 % y 5 % de la nominal. Instrumentos: voltímetro, amperímetro y vatímetro en el lado de baja.</p>`;
        }
        if (v.modo === 'cc') {
          const r = TR.ensayoCortocircuito({ tri, Vcc: v.Vcc, Icc: v.Icc, Pcc: v.Pcc, Vn: v.V1, In: p?.I1 });
          if (!r) return null;
          return `<div class="big">ucc ${r.ucc != null ? `${fmt(r.ucc, 2)} %` : '–'}</div>
            <table class="kv"><tr><td>Pérdidas en el cobre a corriente nominal</td><td>${fmt(r.PcuN, 0)} W</td></tr>
            <tr><td>cos φcc</td><td>${fmt(r.fpcc, 3)}</td></tr>
            <tr><td>Impedancia equivalente Zeq${tri ? ' (por fase)' : ''}, lado de alta</td><td>${fmt(r.Zeq, 2)} Ω</td></tr>
            <tr><td>Resistencia equivalente Req</td><td>${fmt(r.Req, 2)} Ω</td></tr>
            <tr><td>Reactancia equivalente Xeq</td><td>${fmt(r.Xeq, 2)} Ω</td></tr>
            ${r.uR != null ? `<tr><td>uR (caída resistiva) · uX (inductiva)</td><td>${fmt(r.uR, 2)} % · ${fmt(r.uX, 2)} %</td></tr>` : ''}</table>
            <p class="note">Con el secundario en cortocircuito la tensión aplicada es baja, así que las pérdidas en el hierro son despreciables y lo que mide el vatímetro son las pérdidas en el cobre. Si el ensayo no llegó a la corriente nominal, la app lleva las pérdidas y la ucc a la nominal.</p>`;
        }
        const r = TR.rendimiento({ S: v.S, P0: v.P0, Pcu: v.Pcu, carga: (v.carga ?? 100) / 100, fp: v.fp || 0.9, ucc: v.ucc });
        if (!r || v.P0 == null || v.Pcu == null) return null;
        return `<div class="big">η ${fmt(r.eta, 2)} %</div>
          <table class="kv"><tr><td>Potencia útil</td><td>${fmt(r.Pu / 1000, 2)} kW</td></tr>
          <tr><td>Pérdidas (P0 + c² · Pcu)</td><td>${fmt(r.perd, 0)} W</td></tr>
          ${r.cOpt ? `<tr><td>Carga de máximo rendimiento √(P0 / Pcu)</td><td>${fmt(r.cOpt * 100, 0)} %</td></tr>` : ''}
          ${r.eps != null ? `<tr><td>Caída de tensión interna (regulación)</td><td>${fmt(r.eps, 2)} % · ${fmt(((v.V2 || 400) * r.eps) / 100, 1)} V de ${fmt(v.V2 || 400, 0)} V</td></tr>` : ''}</table>
          <p class="formula">η = c · S · cos φ / (c · S · cos φ + P0 + c² · Pcu)<br>ε ≈ c · (uR · cos φ + uX · sen φ)</p>
          <p class="note">El rendimiento es máximo cuando las pérdidas en el cobre igualan a las del hierro. Un transformador muy sobredimensionado trabaja con poca carga y pierde rendimiento.</p>`;
      },
    },
    {
      id: 'termografia', icon: '🌡️', titulo: 'Termografía: ¿qué tan grave?', sub: 'Prioridad por ΔT · criterio NETA',
      fields: [
        { id: 'comparacion', label: 'Comparo contra', type: 'seg', options: [['similar', 'Componente igual con la misma carga'], ['ambiente', 'Temperatura ambiente']], def: 'similar', hint: 'Lo más confiable es comparar la misma conexión en las otras fases.' },
        { id: 'T', label: 'Temperatura del punto caliente (°C)' },
        { id: 'Tref', label: 'Temperatura de referencia (°C)' },
        { id: 'Imedida', label: 'Corriente al medir (A), opcional' },
        { id: 'Inominal', label: 'Corriente nominal del circuito (A), opcional' },
      ],
      nota: 'Mide con carga (idealmente sobre 40 % de la nominal), con el tablero abierto por personal calificado y con el equipo de protección adecuado. Ajusta la emisividad: el cobre brillante engaña a la cámara.',
      ejemplo: { comparacion: 'similar', T: '68', Tref: '41', Imedida: '30', Inominal: '40' },
      ejemploTxt: 'Borne de la fase L2 a 68 °C y las otras fases a 41 °C, con 30 A de 40 A nominales.',
      calc(v) {
        const r = MT.prioridadTermografia(v);
        if (!r) return null;
        const corr = MT.corregirCarga({ dT: r.dT, Imedida: v.Imedida, Inominal: v.Inominal });
        const rc = corr != null ? MT.prioridadTermografia({ T: (v.Tref ?? 0) + corr, Tref: v.Tref, comparacion: v.comparacion }) : null;
        const color = (n) => (n === 0 ? 'ok' : n <= 2 ? 'bad' : 'warn');
        return `<div class="big">ΔT ${fmt(r.dT, 1)} °C <span class="badge ${color(r.nivel)}">${r.estado}</span></div>
          <table class="kv"><tr><td>Acción</td><td>${r.accion}</td></tr>
          ${rc ? `<tr><td>ΔT llevado a la corriente nominal (× (In / I)²)</td><td>${fmt(corr, 1)} °C · ${rc.estado}</td></tr>` : ''}</table>
          <h4>Criterio (NETA MTS, tabla 100.18)</h4>
          <table class="grid"><tr><th>Contra componente similar</th><th>Contra ambiente</th><th>Qué hacer</th></tr>
          <tr><td>1 a 3 °C</td><td>1 a 10 °C</td><td>Posible deficiencia: investigar</td></tr>
          <tr><td>4 a 15 °C</td><td>11 a 20 °C</td><td>Probable deficiencia: reparar en cuanto se pueda</td></tr>
          <tr><td>–</td><td>21 a 40 °C</td><td>Monitorear de cerca</td></tr>
          <tr><td>más de 15 °C</td><td>más de 40 °C</td><td>Grave: reparar de inmediato</td></tr></table>
          <p class="note">Causas típicas: borne suelto o sulfatado, terminal mal prensado, contacto gastado del contactor, protección al límite o fase sobrecargada. Una fase caliente en toda su longitud es sobrecarga; un punto caliente en una unión es mala conexión.</p>
          ${ref('Buena práctica de mantenimiento predictivo. Toda intervención con las 5 reglas de oro (RIC N°17, 6.3.2).')}`;
      },
    },
  ];
}

export function refsTerreno({ st, save, ref }) {
  const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return [{
    id: 'mant-plan', icon: '🔧', titulo: 'Plan de mantenimiento', sub: 'Preventivo y predictivo · RIC N°17',
    html: () => {
      const state = st();
      const s = (state['mant-plan'] ??= { equipo: 'tablero', hechos: {} });
      const plan = MT.PLANES[s.equipo] || MT.PLANES.tablero;
      const hechos = s.hechos[s.equipo] || {};
      const grupos = Object.keys(MT.FRECUENCIAS).map((f) => [f, plan.tareas.map((t, i) => [t, i]).filter(([t]) => t[0] === f)]).filter(([, l]) => l.length);
      const n = Object.values(hechos).filter(Boolean).length;
      return `<section class="result checklist">
        <p class="note">Elige el equipo y marca cada tarea a medida que la haces. Queda guardado en el teléfono.</p>
        <div class="seg">${Object.entries(MT.PLANES).map(([k, p]) => `<button type="button" data-equipo="${k}" class="${k === s.equipo ? 'on' : ''}">${esc(p.nombre)}</button>`).join('')}</div>
        <div class="big" id="mp-cont">${n} de ${plan.tareas.length}</div>
        ${grupos.map(([f, l]) => `<h4>${MT.FRECUENCIAS[f]}</h4>${l.map(([t, i]) => `<label class="ck"><input type="checkbox" data-mp="${i}" ${hechos[i] ? 'checked' : ''}><span>${esc(t[2])} <small class="min">${MT.TIPOS_TAREA[t[1]]}${t[3] ? ` · 📘 ${esc(t[3])}` : ''}</small></span></label>`).join('')}`).join('')}
        <p class="note">📘 ${esc(plan.ref)}</p>
        <div class="actions"><button type="button" id="mp-reset" class="ghost">Empezar otra revisión</button><a class="btn ghost" href="#/termografia">🌡️ Evaluar una termografía</a><a class="btn ghost" href="#/verificacion">📋 Informe con PDF</a></div>
        <h4>Antes de intervenir: las 5 reglas de oro</h4>
        <p class="note">Hazlo paso a paso con el <a href="#/trabajo-seguro">Checklist de trabajo seguro</a> y revisa el EPP con <a href="#/arco-energia">Energía incidente por arco</a>.</p>
        <ol><li>Abrir todas las fuentes de energía (incluye generadores, FV y UPS).</li><li>Bloquear con candado y etiqueta.</li><li>Verificar ausencia de tensión con un detector de la categoría adecuada, entre fases y fase a tierra.</li><li>Poner a tierra (y en cortocircuito) las fases antes de tocarlas.</li><li>Delimitar y señalizar la zona de trabajo.</li></ol>
        <details><summary>Tipos de mantenimiento y cómo armar un plan</summary>
        <table class="grid"><tr><th>Tipo</th><th>Qué es</th><th>Conviene en</th></tr>${MT.TIPOS_MANT.map((t) => `<tr><td><b>${t.nombre}</b></td><td>${t.que}<small class="min">Contra: ${t.contra}</small></td><td>${t.cuando}</td></tr>`).join('')}</table>
        <h4>Cómo armar un plan en 5 pasos</h4>
        <ol>${MT.PASOS_PLAN.map(([t, d]) => `<li><b>${t}:</b> ${d}</li>`).join('')}</ol>
        <p class="note">Instalaciones de más de 300 kW o con empalme en media tensión (industriales, comerciales, educacionales, asistenciales y de reunión de personas) deben tener un programa de seguridad eléctrica hecho por profesionales competentes (RIC N°17, 5.3). Ese programa incluye mantenimiento, evaluación de riesgos, inspecciones con frecuencia programada y registro (6.1).</p></details>
        <p class="note">Las frecuencias son una recomendación de buena práctica: ajústalas según el fabricante, las horas de uso, el ambiente (polvo, humedad, vibración) y el historial de fallas.</p>
        ${ref('RIC N°17, puntos 5.3, 6.1 y 6.3.2. RIC N°06, punto 12. RIC N°08, puntos 6.9 a 6.11.')}</section>`;
    },
    despues(app, rehacer) {
      const el = app.querySelector('section'); // se reemplaza en cada render: los eventos no se acumulan
      const s = st()['mant-plan'];
      el.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-equipo]');
        if (b) { s.equipo = b.dataset.equipo; save(); rehacer(); }
      });
      el.addEventListener('change', (e) => {
        const i = e.target.dataset.mp;
        if (i == null) return;
        (s.hechos[s.equipo] ??= {})[i] = e.target.checked;
        save();
        const plan = MT.PLANES[s.equipo];
        el.querySelector('#mp-cont').textContent = `${Object.values(s.hechos[s.equipo]).filter(Boolean).length} de ${plan.tareas.length}`;
      });
      el.querySelector('#mp-reset').onclick = (e) => {
        if (e.target.dataset.conf !== '1') { e.target.dataset.conf = '1'; e.target.textContent = 'Toca otra vez para desmarcar todo'; return; }
        delete s.hechos[s.equipo]; save(); rehacer();
      };
    },
  }, {
    id: 'mant-calendario', icon: '📅', titulo: 'Calendario de mantenimiento', sub: 'Avisos de tareas vencidas · RIC N°17',
    html: () => {
      const cal = (st()['mant-calendario'] ??= { tareas: [] });
      const r = MT.resumenCalendario(cal.tareas, hoyISO());
      const etiqueta = { vencida: ['bad', 'Vencida'], pronto: ['warn', 'Pronto'], 'al-dia': ['ok', 'Al día'], 'sin-fecha': ['warn', 'Sin fecha'] };
      const fila = (t) => {
        const [c, txt] = etiqueta[t.estado];
        const cuando = t.estado === 'sin-fecha' ? 'Anota cuándo se hizo' : t.dias < 0 ? `Venció hace ${-t.dias} día${t.dias === -1 ? '' : 's'} (${fechaCorta(t.prox)})` : t.dias === 0 ? 'Vence hoy' : `Próxima: ${fechaCorta(t.prox)} (en ${t.dias} día${t.dias === 1 ? '' : 's'})`;
        return `<div class="cal-t" data-id="${t.id}"><div class="cal-h"><b>${esc(t.tarea)}</b><span class="badge ${c}">${txt}</span></div>
          ${t.equipo ? `<small class="min">${esc(t.equipo)}</small>` : ''}<small>${cuando} · cada ${t.meses} mes${t.meses === 1 ? '' : 'es'}</small>
          <div class="actions"><button type="button" data-a="hecha">✓ Hecha hoy</button><label class="cal-f"><span>Última vez</span><input type="date" data-a="fecha" value="${esc(t.ultima || '')}"></label><button type="button" class="ghost" data-a="quitar">Quitar</button></div></div>`;
      };
      return `<section class="result checklist">
        <p class="note">Anota cada tarea periódica con su frecuencia y la fecha en que se hizo. La app calcula la próxima y te avisa en el inicio cuando hay tareas vencidas o que vencen en 15 días.</p>
        <div class="big">${r.vencidas ? `${r.vencidas} vencida${r.vencidas > 1 ? 's' : ''}` : cal.tareas.length ? 'Todo al día' : 'Sin tareas'}${r.pronto ? ` · ${r.pronto} pronto` : ''}</div>
        ${r.lista.map(fila).join('') || '<p class="placeholder">Agrega tareas con el formulario de abajo o elige una sugerida.</p>'}
        <h4>Agregar tarea</h4>
        <form class="calc cal-nueva" onsubmit="return false">
          <label class="field"><span>Tarea</span><input name="tarea" list="cal-sug" placeholder="Ej: Medir la puesta a tierra" autocomplete="off"><datalist id="cal-sug">${MT.TAREAS_SUGERIDAS.map(([t]) => `<option value="${esc(t)}">`).join('')}</datalist></label>
          <label class="field"><span>Equipo o lugar (opcional)</span><input name="equipo" placeholder="Ej: TG Edificio A, cliente Pérez" autocomplete="off"></label>
          <div class="g2"><label class="field"><span>Cada cuántos meses</span><input name="meses" inputmode="numeric" value="12"></label><label class="field"><span>Última vez (opcional)</span><input name="ultima" type="date"></label></div>
          <div class="actions"><button type="button" data-a="agregar">+ Agregar</button></div>
        </form>
        <details><summary>Frecuencias sugeridas</summary><table class="grid"><tr><th>Tarea</th><th>Cada</th><th>Referencia</th></tr>${MT.TAREAS_SUGERIDAS.map(([t, m, rf]) => `<tr><td>${esc(t)}</td><td>${m} mes${m === 1 ? '' : 'es'}</td><td>${esc(rf)}</td></tr>`).join('')}</table>
        <p class="note">Ajusta según el manual del fabricante, el ambiente y el historial de fallas.</p></details>
        <div class="actions"><a class="btn ghost" href="#/mant-plan">🔧 Plan de mantenimiento</a><a class="btn ghost" href="#/verificacion">📋 Informe con PDF</a></div>
        ${ref('RIC N°17, 6.1 (inspecciones con frecuencia programada y registro). RIC N°06, punto 12 y RIC N°08, 6.9 a 6.11.')}</section>`;
    },
    despues(app, rehacer) {
      const el = app.querySelector('section');
      const cal = st()['mant-calendario'];
      const tarea = (e) => cal.tareas.find((t) => t.id === e.target.closest('.cal-t')?.dataset.id);
      el.addEventListener('click', (e) => {
        const a = e.target.closest('button')?.dataset.a;
        if (a === 'hecha') { const t = tarea(e); if (t) { t.ultima = hoyISO(); save(); rehacer(); } }
        if (a === 'quitar') {
          const b = e.target.closest('button');
          if (b.dataset.conf !== '1') { b.dataset.conf = '1'; b.textContent = 'Toca otra vez para quitar'; return; }
          cal.tareas = cal.tareas.filter((t) => t !== tarea(e)); save(); rehacer();
        }
        if (a === 'agregar') {
          const f = el.querySelector('.cal-nueva');
          const nombre = f.tarea.value.trim();
          if (!nombre) { f.tarea.focus(); return; }
          const sug = MT.TAREAS_SUGERIDAS.find(([t]) => t === nombre);
          const meses = Math.max(1, Math.round(Number(String(f.meses.value).replace(',', '.'))) || sug?.[1] || 12);
          cal.tareas.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), tarea: nombre.slice(0, 120), equipo: f.equipo.value.trim().slice(0, 80), meses, ultima: f.ultima.value || '' });
          save(); rehacer();
        }
      });
      el.addEventListener('change', (e) => {
        if (e.target.dataset.a === 'fecha') { const t = tarea(e); if (t) { t.ultima = e.target.value; save(); rehacer(); } }
        if (e.target.name === 'tarea') { const sug = MT.TAREAS_SUGERIDAS.find(([t]) => t === e.target.value); if (sug) el.querySelector('.cal-nueva').meses.value = sug[1]; }
      });
    },
  }];
}

const hoyISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const fechaCorta = (iso) => { const [a, m, d] = String(iso).split('-'); return `${d}-${m}-${a}`; };
// Texto de la tarjeta del inicio: avisa si hay tareas de mantenimiento vencidas o por vencer
export function subCalendario(state) {
  const tareas = state['mant-calendario']?.tareas || [];
  if (!tareas.length) return 'Avisos de tareas vencidas · RIC N°17';
  const r = MT.resumenCalendario(tareas, hoyISO());
  if (r.vencidas) return `<span class="warn">⚠️ ${r.vencidas} tarea${r.vencidas > 1 ? 's' : ''} vencida${r.vencidas > 1 ? 's' : ''}</span>`;
  if (r.pronto) return `<span class="warn">${r.pronto} tarea${r.pronto > 1 ? 's' : ''} vence${r.pronto > 1 ? 'n' : ''} pronto</span>`;
  return `${tareas.length} tarea${tareas.length > 1 ? 's' : ''} al día`;
}
