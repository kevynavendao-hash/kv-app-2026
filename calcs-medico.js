// Calculadora del sistema IT médico (RIC N°11, sección 3). El cálculo está en it-medico.js; aquí van los campos y el
// resultado, con el formato de CALCS de app.js.
import * as IT from './it-medico.js';
import * as D from './data.js';
import { caja } from './que-hacer.js';
import { unido } from './filas.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fila = (a, b) => `<tr><td>${a}</td><td>${unido(b)}</td></tr>`;
const lista = (xs) => `<ul class="small">${xs.filter(Boolean).map((x) => `<li>${x}</li>`).join('')}</ul>`;
const pl = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

export function calcsMedico({ fmt, ok, ref, secLabel }) {
  return [
    {
      id: 'it-medico', icon: '🩺', titulo: 'Sistema IT médico', sub: 'RIC N°11, 3.8.3 · transformador de aislación y vigilante',
      nota: 'Transformadores de aislación, vigilantes, circuitos y equipotencial para salas del grupo 2, como pabellones y cuidados intensivos. Las reglas de cada grupo están en la ficha <a href="#/zonas/medico">Recintos asistenciales</a>.',
      fields: [
        { id: 'sala', label: 'Tipo de sala', type: 'select', options: Object.entries(IT.SALAS_IT).map(([k, x]) => [k, x.n]), def: 'operaciones' },
        { id: 'salas', label: 'Cantidad de salas iguales', def: '1' },
        { id: 'puestos', label: 'Puestos de paciente en cada sala', def: '1', hint: 'Mesas, camas o sillones.' },
        {
          id: 'equipos', type: 'filas', label: 'Equipos de un puesto', uno: 'Equipo', agregar: 'Agregar equipo', hint: 'Los que funcionan sobre un mismo paciente, con la potencia aparente de su placa. Si la placa da watts, divídelos por el factor de potencia.',
          def: [{ nombre: '', tipo: 'it', VA: '', n: '1' }],
          cols: [
            { id: 'nombre', label: 'Nombre', type: 'text', placeholder: 'Monitor', ancho: true },
            { id: 'tipo', label: 'Tipo', type: 'select', options: Object.entries(IT.TIPOS_EQUIPO), def: 'it', ancho: true },
            { id: 'VA', label: 'Potencia de cada uno (VA)' },
            { id: 'n', label: 'Cantidad', def: '1' },
          ],
        },
        { id: 'simult', label: 'Simultaneidad (%)', def: '100', hint: 'Criterio tuyo. El RIC pide diseñar para los equipos que necesiten operar a la vez (3.9.5.1).' },
        { id: 'reserva', label: 'Reserva para crecer (%)', def: '20', hint: 'Criterio tuyo.' },
        { id: 'V', label: 'Tensión del secundario (V)', def: '220' },
        { id: 'L', label: 'Del transformador al equipo más lejano (m), opcional' },
        { id: 'Leq', label: 'Conductor equipotencial más largo (m), opcional' },
        { id: 'Seq', label: 'Sección del conductor equipotencial (mm²)', type: 'select', options: ['2.5', '4', '6', '10', '16'].map((x) => [x, x.replace('.', ',')]), def: '4' },
        { id: 'tipo', label: 'Tipo de cable', type: 'select', options: Object.entries(D.TIPOS_CABLE), def: '90' },
        { id: 'metodo', label: 'Método de instalación', type: 'select', options: (v) => Object.keys(D.AMPACIDAD[v.tipo || 90]).map((k) => [k, D.METODOS[k]]), def: 'B1' },
        { id: 'temp', label: 'Temperatura ambiente (°C)', def: '30' },
      ],
      ejemplo: {
        sala: 'operaciones', salas: '2', puestos: '1',
        equipos: [
          { nombre: 'Máquina de anestesia', tipo: 'it', VA: '600', n: '1' },
          { nombre: 'Monitor de signos vitales', tipo: 'it', VA: '150', n: '1' },
          { nombre: 'Electrobisturí', tipo: 'it', VA: '1000', n: '1' },
          { nombre: 'Lámpara de operaciones', tipo: 'it', VA: '150', n: '2' },
          { nombre: 'Torre de laparoscopía', tipo: 'it', VA: '800', n: '1' },
          { nombre: 'Bombas de infusión', tipo: 'it', VA: '50', n: '4' },
          { nombre: 'Aspirador', tipo: 'it', VA: '300', n: '1' },
          { nombre: 'Mesa de operaciones', tipo: 'mesa', VA: '1000', n: '1' },
          { nombre: 'Arco en C', tipo: 'rx', VA: '2500', n: '1' },
        ],
        simult: '100', reserva: '20', V: '220', L: '15', Leq: '12', Seq: '4', tipo: '90', metodo: 'B1', temp: '30',
      },
      ejemploTxt: 'Dos pabellones de cirugía iguales, con los equipos de cada mesa. Las potencias son de ejemplo: usa las de la placa.',
      calc(v) {
        const r = IT.sistemaIT(v);
        if (!r) return null;
        const { sala } = r;
        const out = [];
        const grupo = sala.g == null ? '1 o 2' : String(sala.g);
        const lugar = sala.propio ? 'mesa' : 'puesto';

        // Lo que queda fuera del IT, con lo que pide el RIC para cada caso
        const nombres = (m) => r.fuera.filter((e) => m.includes(e.motivo)).map((e) => esc(e.nombre)).join(', ');
        const fuera = r.fuera.length ? `<h4>Fuera del sistema IT (anexo 11.3.1)</h4>${lista([
          nombres(['mesa', 'nocritico']) && `<b>${nombres(['mesa', 'nocritico'])}:</b> en circuitos comunes. Analogía: con diferencial tipo A de hasta 30 mA, como en los grupos 0 y 1 (3.8.1.1).`,
          nombres(['rx', 'grande']) && `<b>${nombres(['rx', 'grande'])}:</b> los rayos X y los equipos de más de 5 kVA se conectan sin transformador de aislación, incluso en 380 V, si cumplen una de estas condiciones (3.9.6.1): doble aislación; conductor de protección según la sección 7 del RIC N°06 y no más de 220 V; 24 V o menos; o diferencial tipo A o B de 30 mA como máximo.`,
        ])}` : '';
        if (r.sinCarga) return `<div class="big">Sin carga para el sistema IT</div><p class="note">Ninguno de los equipos va en el IT. Agrega los electromédicos, de soporte vital y quirúrgicos del área del paciente (3.8.3.1).</p>${fuera}${ref('RIC N°11, 3.8.3.1, 3.9.6.1 y anexo 11.3.1.')}`;
        const detalle = `${fmt(r.VA, 0)} VA × ${fmt(v.simult > 0 ? v.simult : 100, 0)} % + ${fmt(v.reserva >= 0 ? v.reserva : 20, 0)} % de reserva`;
        if (r.imposible) {
          return `<div class="big">${fmt(r.kVA, 2)} kVA por ${lugar}: no cabe en un transformador</div>${caja({
            que: `cada ${lugar} pide ${fmt(r.kVA, 2)} kVA (${detalle}) y el transformador médico llega a 10 kVA. No se puede repartir en dos: sobre el paciente solo puede actuar un transformador a la vez, y no se conectan en paralelo.`,
            pasos: ['<b>Revisa la simultaneidad</b>: cuenta solo lo que funciona a la vez.', '<b>Saca del IT lo que no va</b>: mesa de operaciones, rayos X, equipos de 5 kVA o más y equipos no críticos.'], ref: 'RIC N°11, 3.9.1.6 y anexo 11.3.1.',
          })}${fuera}`;
        }

        out.push(`<div class="big">${pl(r.n, 'transformador', 'transformadores')} de ${fmt(r.S)} kVA</div>
          <p class="formula">Cada ${lugar}: ${detalle} = ${fmt(r.kVA, 2)} kVA</p>`);
        if (sala.g === 1) out.push('<p class="warn">El RIC exige el sistema IT en el grupo 2 (3.8.3.1). Esta sala es del grupo 1: sus circuitos finales llevan diferencial tipo A de hasta 30 mA (3.8.1.1), o en su lugar un monitor de corriente residual (3.8.1.2), y equipotencial suplementaria (3.8.4.1). El cálculo sirve si igual quieres instalar un IT.</p>');
        if (sala.g == null) out.push('<p class="warn">La tabla del anexo 11.3.2 pone la resonancia magnética en el grupo 1 y en el 2. Es grupo 2, con IT, cuando el equipo hace un tratamiento invasivo del que depende la vida del paciente (3.4.4.3): defínelo con el centro asistencial.</p>');
        if (sala.guia) out.push(`<p class="warn">El punto 3.4.4.3 pone esta sala en el grupo 2, y la tabla guía del anexo 11.3.2 en el grupo ${sala.guia}. Criterio: la app usa el grupo 2, que es el texto del pliego y el más exigente. Confírmalo con el centro asistencial.</p>`);

        const L = v.L > 0 ? v.L : null;
        out.push(`<table class="kv">
          ${fila('Grupo de la sala', `${grupo} (${sala.ref})`)}
          ${sala.propio ? fila('Transformadores por sala (3.9.1.7)', `${r.porSala} para la sala y sus recintos anexos`) : fila('Reparto', `${pl(r.total, 'puesto', 'puestos')}, hasta ${r.pt} por transformador`)}
          ${fila('Carga del transformador', `${fmt(r.carga, 2)} kVA, el ${fmt((r.carga / r.S) * 100, 0)} %`)}
          ${fila('Potencia entre 0,5 y 10 kVA (3.9.1.6)', `${fmt(r.S)} kVA ${ok(true)}`)}
          ${fila('Secundario de 250 V o menos (3.9.1.1)', `${fmt(r.V, 0)} V ${ok(r.V <= IT.LIMITES_IT.Vmax)}`)}
          ${fila('Corriente nominal, primario a 220 V y secundario', `${fmt(r.I1, 1)} A y ${fmt(r.I, 1)} A`)}
          ${fila('25 m como máximo hasta los equipos (3.9.1.4)', L ? `${fmt(L)} m ${ok(L <= IT.LIMITES_IT.Lmax)}` : 'escribe la distancia para revisarlo')}
        </table>
        <p class="note">Criterio: el RIC no da un método para la potencia. La app suma los equipos de un puesto, aplica tu simultaneidad y tu reserva, deja cada puesto en un solo transformador y elige entre 3,15, 4, 5, 6,3, 8 y 10 kVA, que son los tamaños de un fabricante (Bender ES710); otros usan 3, 5, 7,5 y 10 kVA (ABB TI).${sala.propio ? '' : ' El RIC pide al menos un sistema IT por cada grupo de habitaciones con la misma función (3.8.3.2).'}</p>`);
        if (L > IT.LIMITES_IT.Lmax) out.push(caja({ que: `el transformador queda a ${fmt(L)} m del equipo más lejano, y el máximo es 25 m.`, pasos: ['<b>Acerca el armario del transformador</b>: va fuera de la sala del grupo 2 o lo más próximo a ella.', `Si las salas están repartidas, pon un transformador para cada zona, aunque la carga quepa en uno.`], ref: 'RIC N°11, 3.9.1.3 y 3.9.1.4.' }));
        if (r.V > IT.LIMITES_IT.Vmax) out.push('<p class="warn">El secundario no puede pasar de 250 V de corriente alterna (3.9.1.1).</p>');
        out.push(fuera);

        // Alimentación del transformador y lado aislado
        const c = IT.conductoresIT({ gG: r.gG, I: r.I, tipo: Number(v.tipo || 90), metodo: v.metodo || 'B1', temp: v.temp ?? 30 });
        out.push(`<h4>Circuito que alimenta cada transformador</h4><table class="kv">
          ${fila('Fusible previo de referencia', `gG de ${r.gG} A`)}
          ${fila('Conductor', c.primario ? `${secLabel(c.primario.S)} · soporta ${fmt(c.primario.Iz, 0)} A` : 'sobre la tabla')}
          ${fila('Conductor principal del secundario', c.secundario ? `${secLabel(c.secundario.S)} · soporta ${fmt(c.secundario.Iz, 0)} A` : 'sobre la tabla')}</table>
          ${lista([
            sala.propio ? 'Es exclusivo: no alimenta otros consumos, y el secundario no alimenta otros recintos (3.9.1.8).' : 'Analogía: circuito exclusivo, como el RIC pide en salas de operaciones (3.9.1.8).',
            'Transformador monofásico para uso médico, según el protocolo de certificación de la SEC o, si no hay uno, la IEC 61558-2-15 o la NFPA 99 (3.9.1.2 y 3.9.1.6).',
            r.n > 1 && 'Los transformadores no se conectan en paralelo, y cada uno tiene su propio vigilante (3.9.1.6).',
            'Criterio: el transformador se protege solo contra cortocircuito, para no cortar por una sobrecarga pasajera; la sobrecarga la avisa el monitor de carga y temperatura (3.8.3.3). Así lo pide la norma alemana DIN VDE 0100-710, según la ficha del Bender ES710. El fusible de referencia es el de esa ficha: es mayor que la corriente nominal porque al energizar toma hasta 12 veces esa corriente. Usa el que indique la ficha de tu transformador.',
            'El conductor del primario soporta el calibre completo del fusible, así queda protegido contra sobrecarga y cortocircuito.',
          ])}`);
        out.push(`<h4>Circuitos del lado aislado</h4><table class="kv">
          ${fila('Circuitos: 2 como mínimo por puesto, con alimentaciones separadas (3.9.8.2 a.1)', `${r.circuitos} en total`)}
          ${fila(`Enchufes: ${sala.g === 1 ? 4 : 6} como mínimo (3.9.5.1)`, `${r.enchufes} en total, contados por puesto`)}</table>
          ${lista([
            'Protección de sobrecarga y cortocircuito en cada circuito terminal (3.9.7.1), que corte todos los conductores (3.9.1.9). Cada toma de enchufe va además protegida en forma individual contra sobrecarga (3.9.8.2 a.2).',
            'En un esquema IT se deben usar vigilante permanente, diferenciales de 30 mA como máximo y protecciones de máxima corriente (RIC N°05, 8.7.8.6). Con la primera falla a tierra la corriente es muy baja y no es obligatorio cortar (RIC N°05, 8.7.8.2): avisa el vigilante.',
            sala.dif && 'En esta sala todos los circuitos llevan protección diferencial adecuada al tipo de carga, y conexiones equipotenciales (3.6.3).',
            'Los enchufes del IT no se pueden usar en otros sistemas, ni los equipos del IT en enchufes comunes, y son polarizados (3.9.5.9 y 3.9.8.2 b).',
            sala.propio && 'Enchufes fuera del área del paciente y del tipo de seguridad (3.9.5.12).',
            `Canalización exclusiva de la sala, no flexible e IK08 como mínimo, sin compartirla con circuitos comunes (3.9.4.1 a 3.9.4.3)${sala.propio ? '. En salas de operaciones, en tubería metálica (3.9.4.4)' : ''}.`,
            'Sin condensadores en los transformadores del IT (3.9.1.10) y sin extensiones eléctricas en cirugía ni en cuidados críticos (3.9.5.5).',
            'Criterio: el pliego no explica qué son «alimentaciones separadas». La app entiende dos circuitos independientes, cada uno con su protección, desde el mismo transformador, porque sobre el paciente solo puede actuar uno a la vez (3.9.1.6).',
          ])}`);

        out.push(`<h4>Vigilante y alarmas (uno por transformador)</h4>${lista([
          'Vigilante de aislamiento con impedancia interna de 100 kΩ o más en alterna, tensión de prueba de 25 V CC o menos y corriente inyectada de 1 mA peak o menos (3.8.3.2 a, b y c).',
          'Avisa cuando la aislación baja de 50 kΩ y trae un dispositivo de prueba (3.8.3.2 d y e).',
          'Panel a la vista permanente del personal médico: luz verde de funcionamiento normal, luz amarilla que no se puede cancelar y se apaga al eliminar la falla, alarma acústica que sí se puede silenciar, y botonera de prueba (3.8.3.2 f).',
          'Monitoreo de la carga y de la temperatura del transformador, con alarma (3.8.3.3).',
        ])}`);

        // Equipotencial
        const S = Number(v.Seq || 4);
        const eq = IT.equipotencialIT({ L: v.Leq > 0 ? v.Leq : 0, S });
        out.push(`<h4>Equipotencial suplementaria (3.8.4)</h4><table class="kv">
          ${fila('Sección de 4 mm² o más', `${fmt(S)} mm² ${ok(S >= IT.LIMITES_IT.Seq)}`)}
          ${v.Leq > 0 ? fila('Resistencia del conductor, sin las conexiones', `${fmt(eq.R, 3)} Ω, máximo 0,2 Ω ${ok(eq.R <= IT.LIMITES_IT.Req + 1e-9)}`) : ''}
          ${fila(`Largo máximo con ${fmt(S)} mm²`, `${fmt(Math.floor(eq.Lmax), 0)} m`)}</table>
          ${lista([
            'Une en el área del paciente los conductores de protección, las partes conductoras ajenas, los equipos de «screening», la red del piso conductivo, la pantalla del transformador y las mesas de quirófano, sofás de fisioterapia y sillas dentales que no estén aisladas de tierra (3.8.4.1).',
            'Los 0,2 Ω incluyen las conexiones, desde el borne de tierra del enchufe o equipo hasta la barra (3.8.4.2). Criterio: el cálculo usa cobre a 0,018 Ω·mm²/m; el valor final se mide.',
            'Barra dentro o cerca de la sala, con conexiones a la vista que se puedan soltar una por una, y otra en cada tablero de distribución para el conductor equipotencial y el de protección (3.8.4.3).',
          ])}`);

        const ups = r.n * r.carga;
        out.push(`<h4>Ubicación y respaldo</h4>${lista([
          `Transformadores en armarios identificados y sin acceso de personas no autorizadas, de preferencia fuera de la sala del grupo 2 o lo más cerca posible. Adentro, solo en casos justificados y con armarios que cumplan la NFPA 99 (3.9.1.3).${sala.propio ? ' Los de varias salas de operaciones pueden ir en un recinto común, con las dimensiones del RIC N°13 y ventilación (3.6.4.4).' : ''}`,
          `Las luminarias y los equipos de soporte de vida del grupo 2 no toleran ninguna interrupción (3.6.4.5 y RIC N°08, 7.1). Criterio: una UPS para ${fmt(ups, 1)} kVA o más, respaldada por un <a href="#/grupo-electrogeno">grupo electrógeno</a>, y que soporte la energización de los transformadores.`,
          'El paso entre la red y las fuentes de emergencia es automático (3.4.6), y los grupos 0, 1 y 2 tienen respaldo con grupo electrógeno u otra generación local (3.4.8).',
          'Iluminación desde dos fuentes, y una es el circuito de emergencia (3.9.8.1 a).',
        ])}`);
        out.push(`<h4>Antes de usar la sala, y después</h4>${lista([
          'Fuga del secundario a tierra y de la envolvente: 0,5 mA como máximo, medida en vacío (3.9.1.5 y 3.11.2.1 e).',
          'Probar el vigilante con sus alarmas, medir la equipotencial y verificar la selectividad (3.11.2.1 a, b y f). El resultado va en un informe escrito antes de la puesta en marcha (3.10.3).',
          'Cada mes: circuitos respaldados, con traspaso de carga. Cada 12 meses: vigilante, conmutación, protecciones y diferenciales. Cada 36 meses: equipotencial y corrientes de fuga de los transformadores (3.11.3.1).',
          'Libro de mantenimiento por quirófano o sala de intervención (3.10.2).',
        ])}`);
        out.push(`<h4>Además</h4>${lista([
          'Diseña, construye y prueba un instalador clase A o B (3.4.1.2). La memoria explicativa lleva el listado de circuitos con su grupo y su sistema de emergencia (3.4.5).',
          'También se acepta una instalación que cumpla completa la IEC 60364-7-710 o la NFPA 99, sin mezclar normas de forma peligrosa (3.4.1.1).',
          'Con anestésicos combustibles, todo el recinto hasta 1,20 m del piso es zona con peligro de explosión (3.6.4.2) y se aplican además los puntos 3.9.4.5 a 3.9.4.7 y el RIC N°12.',
        ])}
          <p><a class="linkbtn" href="#/zonas/medico">🏥 Ficha de recintos asistenciales: grupos 0, 1 y 2 ›</a><br><a class="linkbtn" href="#/iluminacion-emergencia">💡 Alumbrado de emergencia ›</a></p>
          ${ref('RIC N°11, 3.4, 3.6.3, 3.6.4, 3.8.3, 3.8.4, 3.9.1, 3.9.4 a 3.9.8, 3.10, 3.11 y anexos 11.3.1 y 11.3.2. RIC N°05, 8.7.8. RIC N°08, 7.1. Tamaños y fusible: ficha Bender ES710 (IEC 61558-2-15).')}`);
        return out.join('');
      },
    },
  ];
}
