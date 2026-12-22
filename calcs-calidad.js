// Calculadoras de calidad de energía del tablero: balance de fases, armónicos y neutro, protección contra
// sobretensiones (DPS) y exigencias de eficiencia energética de edificios (RIC N°14). Las definiciones usan el mismo formato que CALCS de app.js.
import * as Q from './calidad.js';
import * as EF from './eficiencia.js';
import * as C from './calc.js';
import * as D from './data.js';
import { caja } from './que-hacer.js';

const fila = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;

export function calcsCalidad({ fmt, ok, ref }) {
  return [
    {
      id: 'balance-fases', icon: '⚖️', titulo: 'Balance de fases', sub: 'RIC N°10 · 5.1.1.5',
      nota: 'Reparte los circuitos monofásicos de un tablero trifásico entre R, S y T para que las cargas queden equilibradas, como pide el RIC N°10 (5.1.1.5). Compara con la repartición actual si la indicas.',
      fields: [
        { id: 'cargas', label: 'Circuitos monofásicos', type: 'text', hint: 'Nombre y potencia, separados por punto y coma. Puedes usar W, kW o A, y agregar la fase actual al final: «Cocina 3500 R; Enchufes 1,5 kW S; Termo 12 A T».' },
        { id: 'V', label: 'Tensión fase-neutro (V)', def: '220' },
        { id: 'fp', label: 'Factor de potencia', def: '1' },
        { id: 'tri', label: 'Cargas trifásicas del mismo tablero (kW), opcional', hint: 'Se reparten igual en las tres fases.' },
        { id: 'meta', label: 'Desequilibrio máximo buscado (%)', def: '10', hint: 'El RIC no fija un valor: 10 % es una meta práctica habitual.' },
      ],
      ejemplo: { cargas: 'Alumbrado 1 800 R; Alumbrado 2 650 R; Enchufes 1 1500 R; Enchufes 2 1500 S; Cocina 3500 R; Lavadora 2000 S; Termo 2500 S; Horno 2200 T; Clima 1800 T; Enchufes 3 1200 T', V: '220', fp: '1', tri: '', meta: '10' },
      ejemploTxt: 'Tablero de una casa con 10 circuitos y la cocina, el alumbrado y un enchufe cargados en la fase R.',
      calc(v) {
        const cargas = Q.parsearCargas(v.cargas);
        if (!cargas.length) return null;
        const r = Q.balanceFases({ cargas, V: v.V || 220, fp: v.fp || 1, triKW: v.tri || 0, meta: v.meta ?? 10 });
        const tabla = (x) => `<table class="kv">${[0, 1, 2].map((k) => fila(`<b>${Q.NOMBRES_FASE[k]}</b>: ${cargas.filter((_, i) => x.asig[i] === k).map((c) => c.nombre).join(', ') || '—'}`, `${fmt(x.I[k], 1)} A · ${fmt(x.W[k] / 1000, 2)} kW`)).join('')}
          ${fila('Desequilibrio (mayor diferencia con el promedio)', `${fmt(x.pct, 1)} % ${ok(x.pct <= r.meta + 1e-9)}`)}
          ${fila('Corriente por el neutro', `${fmt(x.In, 1)} A`)}</table>`;
        const out = [`<div class="big">${fmt(r.sugerida.pct, 1)} % ${ok(r.cumple)}</div><p class="formula">Desequilibrio con la repartición sugerida${r.actual ? ` (hoy ${fmt(r.actual.pct, 1)} %)` : ''}.</p>`];
        if (r.actual) {
          out.push(`<h4>Repartición actual</h4>${tabla(r.actual)}`);
          out.push(`<h4>Repartición sugerida</h4>${tabla(r.sugerida)}`);
          out.push(r.cambios.length
            ? `<p class="note"><b>Cambios:</b> ${r.cambios.map((c) => `${c.nombre} de ${Q.NOMBRES_FASE[c.de]} a ${Q.NOMBRES_FASE[c.a]}`).join('; ')}.</p>`
            : '<p class="note">La repartición actual ya es la mejor.</p>');
        } else out.push(`<h4>Repartición sugerida</h4>${tabla(r.sugerida)}`);
        if (r.Itri) out.push(`<p class="note">Incluye ${fmt(r.Itri, 1)} A por fase de las cargas trifásicas.</p>`);
        if (!r.cumple) out.push(caja({ que: `con estos circuitos no se logra bajar de ${fmt(r.sugerida.pct, 1)} %: hay circuitos muy grandes frente al resto.`, pasos: ['<b>Divide el circuito más grande</b> en dos, en fases distintas, si la carga lo permite.', 'Pasa equipos grandes (cocina, horno, termo) a trifásicos si existen en esa versión.', 'Acepta el desequilibrio si el neutro y la fase más cargada tienen capacidad: revisa la corriente de la fase mayor contra el conductor del alimentador.'], ref: 'RIC N°10, 5.1.1.5.' }));
        out.push(`<p class="formula">Desequilibrio = máx |I − Iprom| / Iprom · 100. IN = √(IR² + IS² + IT² − IR·IS − IS·IT − IT·IR), con el mismo cos φ en las tres fases.</p>
          <p class="note">Reparte por la corriente de cada circuito: primero los más grandes a la fase más liviana y después prueba mover o intercambiar circuitos mientras baje la diferencia. Con cargas que no funcionan juntas, el equilibrio real depende del uso: equilibra por la potencia de los circuitos que trabajan a la misma hora.</p>
          ${ref('RIC N°10, 5.1.1.5: las cargas deben quedar repartidas equilibradamente entre las fases. RIC N°03, 6.4: el neutro de un alimentador trifásico es al menos igual a la fase.')}`);
        return out.join('');
      },
    },
    {
      id: 'armonicos', icon: '〰️', titulo: 'Armónicos y neutro', sub: 'RIC N°04, 5.3 · RIC N°03, 6.4',
      nota: 'Corriente por el neutro de un alimentador trifásico con cargas no lineales (LED, computadores, variadores) y la sección del neutro según el RIC N°04 (5.3), el RIC N°03 (6.4) y el anexo E de IEC 60364-5-52.',
      fields: [
        { id: 'Ib', label: 'Corriente de fase Ib (A)', hint: 'La corriente eficaz que mides o calculas en cada fase (circuito equilibrado).' },
        { id: 'h3', label: 'Tercer armónico (% de la corriente de fase)', def: '30', hint: 'Mídelo con un analizador. Orientativo: oficinas con computadores y LED, 25 a 45 %; solo fuentes conmutadas sin corrección, sobre 50 %; variadores trifásicos, casi 0.' },
        { id: 'filtros', label: 'Filtros de armónicos', type: 'select', options: [['no', 'Sin filtros'], ['conc', 'Filtro concentrado (en el tablero general)'], ['dist', 'Filtros repartidos o en cada carga']], def: 'no' },
        { id: 'tipo', label: 'Tipo de cable', type: 'select', options: Object.entries(D.TIPOS_CABLE), def: '90' },
        { id: 'metodo', label: 'Método de instalación', type: 'select', options: (v) => Object.keys(D.AMPACIDAD[v.tipo || 90]).map((k) => [k, D.METODOS[k]]), def: 'B1' },
        { id: 'temp', label: 'Temperatura ambiente (°C)', def: '30' },
      ],
      ejemplo: { Ib: '39', h3: '40', filtros: 'no', tipo: '90', metodo: 'B1', temp: '30' },
      ejemploTxt: 'Alimentador de 39 A por fase con 40 % de tercer armónico (oficinas con computadores).',
      calc(v) {
        const r = Q.neutroArmonicos({ Ib: v.Ib, h3: v.h3 });
        if (!r) return null;
        const tipo = Number(v.tipo) || 90;
        const sec = C.seccionPorCorriente({ I: r.Idis, tipo, metodo: v.metodo || 'B1', temp: v.temp ?? 30, nConductores: 3, lista: C.SECCIONES_MM2 });
        const ric = Q.neutroMinimoRIC({ noLineal: r.h3 > 0, filtros: v.filtros });
        const SN = sec ? C.seccionNormalizada(sec.S * ric.k, C.SECCIONES_MM2) : null;
        const out = [`<div class="big">IN = ${fmt(r.IN, 1)} A</div>
          <p class="formula">IN = 3 · h3 · Ib = 3 × ${fmt(r.h3 / 100, 2)} × ${fmt(r.Ib, 1)} A${r.IN > r.Ib ? ': el neutro lleva más corriente que las fases' : ''}</p>
          <table class="kv">
          ${fila('Se dimensiona por (IEC 60364-5-52, tabla E.52.1)', `${r.base === 'fase' ? 'la corriente de fase' : 'la corriente del neutro'}, factor ${fmt(r.f, 2)}`)}
          ${fila('Corriente para elegir el cable', `${fmt(r.Idis, 1)} A`)}
          ${sec ? fila('Sección de fase (tabla 4.4 del RIC N°04, 3 conductores cargados)', `${fmt(sec.S)} mm² (Ic ${fmt(sec.Ic, 0)} A)`) : fila('Sección', 'sobre la mayor de la tabla: usa conductores en paralelo')}
          ${SN ? fila(`Neutro mínimo (${ric.punto})`, `${fmt(SN)} mm²${ric.k > 1 ? ' (al menos 50 % mayor que la fase)' : ' (igual a la fase)'}`) : ''}</table>`];
        if (r.h3 > 0 && v.filtros === 'no') out.push('<p class="note">Sin filtros, el neutro de un circuito trifásico con cargas no lineales va al menos 50 % mayor que la fase (RIC N°04, 5.3). En alimentadores, el RIC N°03 pide lo mismo con filtros concentrados (6.4.3 a) y un neutro igual a la fase con filtros repartidos o en cada carga (6.4.3 b).</p>');
        if (r.h3 > 0 && v.filtros === 'dist') out.push('<p class="note">El RIC N°04 (5.3) libera del neutro 50 % mayor solo si el filtro va directo en la carga y evita que los armónicos se propaguen. Criterio: si los filtros están repartidos en los tableros, deja el neutro 50 % mayor en los circuitos que van del filtro a las cargas.</p>');
        if (ric.k > 1 && sec) out.push(`<p class="note">En un cable multiconductor el neutro tiene la misma sección que las fases: usa conductores monopolares. Criterio: otra salida es un cable de ${fmt(SN)} mm² en todos sus conductores.</p>`);
        if (r.h3 > 33) out.push(caja({ titulo: 'Para bajar la corriente del neutro', que: `con ${fmt(r.h3, 0)} % de tercer armónico el neutro lleva ${fmt(r.IN, 1)} A, ${r.IN > r.Ib ? 'más que' : 'cerca de'} la corriente de fase, y calienta el cable y el transformador.`, pasos: ['<b>Usa equipos con corrección del factor de potencia</b> (drivers LED y fuentes con PFC activo): bajan mucho el tercer armónico.', '<b>Pon filtros en las cargas</b> (6.4.3 b) o un filtro activo en el tablero.', 'Reparte las cargas electrónicas en circuitos y alimentadores distintos.'], ref: 'RIC N°04, 5.3; RIC N°03, 6.4.3; IEC 60364-5-52, anexo E.' }));
        const h1 = r.h3 < 100 ? r.h3 / Math.sqrt(1 - (r.h3 / 100) ** 2) : null;
        if (r.h3 > 0) out.push(`<p class="note"><b>Límite en el empalme:</b> la norma técnica de distribución permite a los usuarios de baja tensión un tercer armónico de hasta 16,6 % de la corriente fundamental y una distorsión total (THD) de hasta 20 %, medidos una semana en el punto de conexión (en tarifa BT1, hasta 4,6 A de tercer armónico).${h1 ? ` El de este alimentador equivale a ${fmt(h1, 1)} % de la fundamental${h1 > Q.H3_MAX_BT ? ': si es casi todo el consumo del empalme, no cumpliría' : ''}.` : ''} En media tensión rige otra tabla (art. 3-7).</p>`);
        out.push(ref('RIC N°03, 6.4 (neutro en alimentadores) y 3.3.2 (carga no lineal). IEC 60364-5-52, anexo E. RIC N°04, 5.3 y tabla 4.4. Norma técnica de calidad de servicio para sistemas de distribución (CNE, 2024), art. 3-8 y tabla 11.'));
        return out.join('');
      },
    },
    {
      id: 'dps', icon: '⚡', titulo: 'Protección contra sobretensiones (DPS)', sub: 'IEC 60364-4-44 y 5-53 · RIC N°06',
      nota: 'Tipo, corriente, Uc, Up y conexión del DPS del tablero según IEC 60364-4-44 y 60364-5-53, y los casos en que el RIC lo exige.',
      fields: [
        { id: 'esquema', label: 'Esquema de tierra', type: 'seg', options: [['TN-S', 'TN-S'], ['TT', 'TT'], ['IT', 'IT']], def: 'TN-S' },
        { id: 'sistema', label: 'Sistema', type: 'seg', options: [['tri', 'Trifásico'], ['mono', 'Monofásico']], def: 'tri' },
        { id: 'V', label: 'Tensión (V)', hint: 'Mono: fase-neutro (220). Tri: entre fases (380). El DPS se elige con la de fase-neutro U0, que en Chile es 220 V en ambos.', def: '380' },
        { id: 'pararrayos', label: 'El edificio tiene pararrayos', type: 'seg', options: [['no', 'No'], ['si', 'Sí']], def: 'no' },
        { id: 'aerea', label: 'Llega por línea aérea', type: 'seg', options: [['no', 'No (subterránea)'], ['si', 'Sí']], def: 'si' },
        { id: 'sensibles', label: 'Hay equipos sensibles (computadores, control, telecomunicaciones)', type: 'seg', options: [['no', 'No'], ['si', 'Sí']], def: 'si' },
        { id: 'dEq', label: 'Distancia de cable del tablero a esos equipos (m)', def: '15' },
        { id: 'uso', label: '¿Alimenta alguno de estos?', type: 'select', options: [['no', 'Ninguno'], ...Object.entries(Q.USOS_DPS).map(([k, x]) => [k, x[0]])], def: 'no', hint: 'En estos usos el RIC exige la protección contra sobretensiones.' },
        { id: 't80', label: 'Tierra de servicio entre 20 y 80 Ω por el punto 6.2.2', type: 'seg', options: [['no', 'No'], ['si', 'Sí']], def: 'no', hint: 'El RIC N°06 da dos caminos para pasar de 20 Ω. Marca Sí solo con el 6.2.2 (DPS en todos los tableros). El otro es el 6.2.1: 10 kW o menos, general que corta el neutro, 300 mA en los alimentadores y 30 mA en todos los circuitos.' },
      ],
      ejemplo: { esquema: 'TN-S', sistema: 'tri', V: '380', pararrayos: 'no', aerea: 'si', sensibles: 'si', dEq: '15', uso: 'no', t80: 'no' },
      ejemploTxt: 'Oficina trifásica TN-S alimentada por línea aérea, con computadores a 15 m del tablero.',
      // Hasta la 1.48.3 se pedía la tensión fase-neutro U0; ahora la del sistema (220 mono, 380 tri)
      // y hasta la 1.65.0, «Hay ascensores» en vez de la lista de usos
      migrar(s) {
        if (s.ascensor !== undefined) { s.uso ??= s.ascensor === 'si' ? 'ascensor' : 'no'; delete s.ascensor; }
        if (s.V !== undefined || s.U0 === undefined) return;
        const u0 = Number(String(s.U0).replace(',', '.'));
        s.V = s.sistema === 'mono' || !(u0 > 0) ? String(s.U0 || '220') : String(Math.round(u0 * Math.sqrt(3) / 5) * 5);
        delete s.U0;
      },
      calc(v) {
        const U0 = Q.tensionFaseNeutro(v.V, v.sistema !== 'mono', v.U0);
        const r = Q.dps({ esquema: v.esquema, U0, tri: v.sistema !== 'mono', pararrayos: v.pararrayos === 'si', aerea: v.aerea === 'si', sensibles: v.sensibles === 'si', dEquipos: v.dEq || 0, uso: v.uso, tierra80: v.t80 === 'si' });
        const ex = { ...Object.fromEntries(Object.entries(Q.USOS_DPS).map(([k, x]) => [k, x[1]])), tierra80: 'para pasar de 20 Ω (y hasta 80 Ω) por el punto 6.2.2 del RIC N°06, todos los tableros llevan protección contra sobretensiones permanentes (UNE-EN 50550) y transitorias (IEC 61643-11), con neutralización e interruptor general que corte también el neutro', pararrayos: 'con pararrayos (RIC N°06, sección 13) el DPS de tipo 1 es obligatorio en el tablero general (IEC 60364-5-53)' };
        const out = [`<div class="big">${r.tipo}</div>${r.recom1 ? '<p class="formula">Con acometida aérea los rayos cercanos entran por la línea: un DPS tipo 1 + 2 en el tablero general protege mejor.</p>' : ''}`];
        if (r.exigido.length) out.push(`<p class="note"><b>Exigido:</b> ${r.exigido.map((k) => ex[k]).join('; ')}.</p>`);
        else out.push('<p class="note">El RIC no lo exige en este caso, pero IEC 60364-4-44 (443) lo pide cuando una sobretensión puede afectar servicios, equipos valiosos o actividades: es lo habitual en comercios, oficinas e industrias, y en zonas con tormentas eléctricas.</p>');
        out.push(`<h4>Tablero general</h4><table class="kv">
          ${r.Iimp ? fila(`Iimp por polo (10/350 µs)${r.recom1 ? ', si usas tipo 1' : ''}`, `≥ ${fmt(r.Iimp, 1)} kA${r.IimpNPE ? ` · N-PE ≥ ${r.IimpNPE} kA` : ''}`) : ''}
          ${fila('Tensión fase-neutro U0', `${fmt(U0, 0)} V${v.sistema !== 'mono' ? ` (red de ${fmt(v.V || 380, 0)} V entre fases)` : ''}`)}
          ${fila('In por polo (8/20 µs)', `≥ ${r.In} kA${r.InNPE ? ` · N-PE ≥ ${r.InNPE} kA` : ''}`)}
          ${fila('Uc entre fase y tierra', `≥ ${fmt(r.UcLPE, 0)} V`)}
          ${r.ct2 ? fila('Uc entre fase y neutro', `≥ ${fmt(r.UcLN, 0)} V`) : ''}
          ${fila('Uc entre neutro y tierra', `≥ ${fmt(r.UcNPE, 0)} V`)}
          ${fila('Nivel de protección Up', `≤ ${fmt(r.Up, 1)} kV`)}
          ${fila('Conexión', `${r.polos}${r.ct2 ? ', antes del diferencial' : ''}`)}
          ${fila('Cables de conexión', `largo total (a + b) ≤ 0,5 m; a tierra ≥ ${r.secPE} mm² Cu`)}
          ${fila('Protección de respaldo', 'automático o fusible indicado por el fabricante del DPS')}</table>`);
        if (r.adicional) out.push(`<h4>Junto a los equipos</h4><p class="note">${r.lejos ? `A más de 10 m del DPS la sobretensión puede duplicarse en el cable: pon un DPS tipo 2 en el tablero que alimenta a esos equipos. ` : ''}${r.tipo3 ? `Los equipos electrónicos sensibles soportan ${fmt(r.Uw, 1)} kV (categoría I): agrega un DPS tipo 3 cerca de ellos, coordinado con el tipo 2.` : ''}</p>`);
        out.push(`<table class="kv">${Object.entries(Q.CATEGORIAS).map(([k, x]) => fila(`Categoría ${k}`, `${fmt(x, 1)} kV ${{ IV: '(empalme y medidor)', III: '(tableros y equipos fijos)', II: '(artefactos)', I: '(electrónica sensible)' }[k]}`)).join('')}</table>
          <p class="note">El Up del DPS, más la caída en sus cables de conexión, debe quedar bajo la tensión que soportan los equipos protegidos. Entre un DPS tipo 1 de chispero y uno tipo 2 de varistor hace falta coordinación: 10 m de cable o un equipo que el fabricante declare coordinado.</p>
          ${ref('IEC 60364-4-44 (443) y 60364-5-53 (534), IEC 61643-11. RIC N°06, 6.2.2 y sección 13 (pararrayos, IEC 62305-2). RIC N°11, 8.3.12.')}`);
        return out.join('');
      },
    },
    {
      id: 'ric14', icon: '🌿', titulo: 'Eficiencia energética de edificios', sub: 'RIC N°14',
      nota: 'Revisa si el edificio está obligado por el RIC N°14 y lo que pide: caída de tensión de 2 % y 3 %, medición separada por uso, sensores y zonas de control del alumbrado, potencia de rieles y pruebas funcionales.',
      fields: [
        { id: 'uso', label: 'Uso del edificio', type: 'select', options: [['oficinas', 'Oficinas'], ['residencial', 'Residencial'], ['comercial', 'Comercial'], ['hospital', 'Hospital'], ['otro', 'Otro']], def: 'oficinas' },
        { id: 'sup', label: 'Superficie construida (m²)' },
        { id: 'supVivienda', label: 'Superficie de cada vivienda (m²)', show: (v) => v.uso === 'residencial' },
        { id: 'pisos', label: 'Pisos', show: (v) => v.uso === 'residencial' },
        { id: 'supComun', label: 'Superficie de espacios comunes (m²)', show: (v) => v.uso === 'residencial' },
        { id: 'dvAlim', label: 'Caída en los alimentadores (%), opcional', hint: 'Sácala de la memoria de cálculo o de Tableros en árbol.' },
        { id: 'dvRamal', label: 'Caída en los ramales hasta el punto más lejano (%), opcional' },
        { id: 'supCtrl', label: 'Superficie interior con control de alumbrado (m²)' },
        { id: 'supEst', label: 'Superficie de estacionamientos (m²)' },
        { id: 'rieles', label: 'Metros de rieles o barras de iluminación' },
        { id: 'clima', label: 'Climatización o agua caliente', type: 'seg', options: [['si', 'Sí'], ['no', 'No']], def: 'si' },
        { id: 'luzExt', label: 'Alumbrado exterior', type: 'seg', options: [['si', 'Sí'], ['no', 'No']], def: 'si' },
        { id: 'sanitario', label: 'Bombas de agua', type: 'seg', options: [['si', 'Sí'], ['no', 'No']], def: 'si' },
        { id: 'ascensor', label: 'Ascensores', type: 'seg', options: [['si', 'Sí'], ['no', 'No']], def: 'si' },
      ],
      ejemplo: { uso: 'oficinas', sup: '4800', dvAlim: '2,4', dvRamal: '2,6', supCtrl: '900', supEst: '1500', rieles: '24', clima: 'si', luzExt: 'si', sanitario: 'si', ascensor: 'si' },
      ejemploTxt: 'Edificio de oficinas nuevo de 4.800 m², con 900 m² de oficinas con sensores, 1.500 m² de estacionamientos y 24 m de rieles.',
      calc(v) {
        if (!(v.sup > 0)) return null;
        const si = (k) => v[k] !== 'no';
        const r = EF.ric14({ ...v, clima: si('clima'), luzExt: si('luzExt'), sanitario: si('sanitario'), ascensor: si('ascensor') });
        const out = [];
        if (!r.aplica) {
          out.push(`<div class="big">No aplica</div><p class="note">Exento por el punto ${r.razones.join('; ')} del RIC N°14. Los equipos que se instalen después en edificios existentes sí deben cumplirlo (2.2).</p>`);
          return out.join('') + ref('RIC N°14, puntos 2.1 a 2.3.');
        }
        out.push(`<div class="big">Aplica el RIC N°14</div>`);
        if (r.hospital) out.push('<p class="note">En hospitales se aplica ANSI/ASHRAE/IES 90.1 (5.4).</p>');
        if (r.viviendaExenta || r.comunExento) out.push(`<p class="note">${r.viviendaExenta ? 'Las viviendas de menos de 300 m² quedan exentas (2.3.2). ' : ''}${r.comunExento ? 'Los espacios comunes quedan exentos por tener menos de 5 pisos o menos de 1.000 m² (2.3.3).' : ''}</p>`);
        const c = r.caida;
        out.push(`<h4>Caída de tensión (5.1)</h4><table class="kv">
          ${fila('Alimentadores, a carga nominal', `máx. ${EF.CAIDA_RIC14.alim} %${c.alim != null ? ` · ${fmt(c.alim, 2)} % ${ok(c.cumpleAlim)}` : ''}`)}
          ${fila('Derivaciones (ramales), al punto más desfavorable', `máx. ${EF.CAIDA_RIC14.ramal} %${c.ramal != null ? ` · ${fmt(c.ramal, 2)} % ${ok(c.cumpleRamal)}` : ''}`)}</table>
          <p class="note">Es más exigente que el 3 % y 5 % del RIC N°03: dimensiona los alimentadores con 2 %.</p>`);
        if (c.cumpleAlim === false || c.cumpleRamal === false) out.push(caja({ que: 'la caída pasa los límites del RIC N°14.', pasos: ['<b>Sube la sección</b> del tramo que no cumple: usa la calculadora Caída de tensión con 2 % para alimentadores.', 'Acerca los tableros a las cargas (subtableros por piso) para acortar los ramales.'], ref: 'RIC N°14, 5.1.1 y 5.1.2.' }));
        out.push(`<h4>Medición separada (5.2)</h4><ul class="ge-lista">${r.medicion.map((m) => `<li>${m.texto} (${m.punto})</li>`).join('')}</ul>
          <p class="note">Registro cada 15 minutos o menos, con datos por hora, día, mes y año, guardados al menos 12 meses (5.2.3). En residencial, los servicios comunes y cada arrendatario por separado (5.2.2).</p>`);
        out.push(`<h4>Control del alumbrado (5.3)</h4><table class="kv">
          ${r.sensores ? fila('Sensores de presencia, zonas de hasta 200 m² (5.3.2.2)', `${r.sensores}${r.sobre1000 ? ' (el pliego fija 200 m² hasta 1.000 m²; sobre eso define las zonas en el proyecto)' : ''}`) : ''}
          ${r.zonasEst ? fila('Zonas de estacionamiento, hasta 350 m² cada una (5.3.3.2)', `${r.zonasEst}`) : ''}
          ${r.Priel ? fila('Potencia de cálculo de los rieles, mínimo 100 W/m (5.3.1.3)', `${fmt(r.Priel / 1000, 2)} kW`) : ''}
          ${r.pruebas ? fila('Prueba funcional de sensores (5.9.2.1)', r.pruebas === 'todos' ? 'todos los sensores' : 'cada combinación de tipo de sensor y forma del recinto') : ''}</table>
          <ul class="ge-lista">
          <li>Cada sensor con mando manual y un interruptor en la entrada; IP20 en oficinas, IP42 en circulaciones e IP44 en recintos húmedos (5.3.2.1 y 5.3.2.3).</li>
          <li>Espacios comunes: bajar la potencia tras 20 minutos sin actividad (5.3.2.7). Estacionamientos: bajar al menos 30 % tras 20 minutos (5.3.3.2).</li>
          ${si('luzExt') ? '<li>Exterior: apagado automático con luz natural (5.3.4.2); fachada y paisajismo apagados de medianoche a 6:00 (5.3.4.3); el resto baja al menos 30 % en ese horario o tras 15 minutos sin actividad (5.3.4.4); relojes con 10 h de reserva (5.3.4.5).</li>' : ''}</ul>`);
        out.push(`<h4>Documentos para el propietario (5.2.4)</h4><p class="note">Dentro de 30 días desde la recepción del sistema de medición: planos «as built» con el diagrama unilineal y la ubicación por piso de lo que se mide o controla, manuales de usuario, de operación y de mantenimiento, llaves de los tableros y claves del software.</p>`);
        out.push(`<p class="note">Motores con las menores pérdidas posibles según IEC TS 60034-31 (5.5). Preparación para electromovilidad según el punto 13.2.1 del RIC N°15 (5.6).</p>
          ${ref('RIC N°14: 2.1 a 2.3, 5.1 a 5.6 y 5.9.')}`);
        return out.join('');
      },
    },
  ];
}
