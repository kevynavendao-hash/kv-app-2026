// Sección Automatización: calculadoras (señales analógicas, sensores de temperatura, cilindros, redes) y
// guías (ISA 5.1, conexión de transmisores de temperatura, PLC con diagramas ladder, neumática e hidráulica,
// comunicaciones industriales).
// Mismo formato que CALCS y REFS de app.js.
import * as AU from './automatizacion.js';
import * as TX from './transmisor.js';
import { esquemaPlegado } from './esquemas-ui.js';
import { ISA_SIMBOLOS as IS, VALVULAS, ACCIONAMIENTOS as AC, COMPONENTES as CO, LADDER as LD, SENSORES } from './simbolos.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Diagramas ladder en SVG ----------
// Un peldaño: { serie: [elementos], paralelo: { en: índice del elemento de la serie, el: elemento }, bobina }
// elemento: { t: 'NA' | 'NC' | 'TON' | 'CTU', dir, txt }
const W_EL = 74;
function contacto(x, y, el) {
  const nc = el.t === 'NC';
  return `<line x1="${x}" y1="${y}" x2="${x + 27}" y2="${y}"/><line x1="${x + 27}" y1="${y - 11}" x2="${x + 27}" y2="${y + 11}"/>
    <line x1="${x + 39}" y1="${y - 11}" x2="${x + 39}" y2="${y + 11}"/><line x1="${x + 39}" y1="${y}" x2="${x + W_EL}" y2="${y}"/>
    ${nc ? `<line x1="${x + 23}" y1="${y + 12}" x2="${x + 43}" y2="${y - 12}"/>` : ''}
    <text x="${x + 33}" y="${y - 16}" text-anchor="middle" class="dir">${esc(el.dir)}</text>
    <text x="${x + 33}" y="${y + 25}" text-anchor="middle" class="txt">${esc(el.txt)}</text>`;
}
function caja(x, y, el) {
  return `<line x1="${x}" y1="${y}" x2="${x + 12}" y2="${y}"/><rect x="${x + 12}" y="${y - 18}" width="50" height="36" rx="3" fill="none"/>
    <line x1="${x + 62}" y1="${y}" x2="${x + W_EL}" y2="${y}"/>
    <text x="${x + 37}" y="${y - 3}" text-anchor="middle" class="dir">${esc(el.t)}</text><text x="${x + 37}" y="${y + 11}" text-anchor="middle" class="txt">${esc(el.dir)}</text>
    <text x="${x + 37}" y="${y + 31}" text-anchor="middle" class="txt">${esc(el.txt)}</text>`;
}
const elemento = (x, y, el) => (el.t === 'NA' || el.t === 'NC' ? contacto(x, y, el) : caja(x, y, el));

export function ladderSVG(peldanos) {
  const n = Math.max(...peldanos.map((p) => p.serie.length));
  const W = 30 + n * W_EL + 110;
  let y = 34; let out = '';
  for (const p of peldanos) {
    if (p.nombre) y += 14;
    let x = 10;
    if (p.nombre) out += `<text x="16" y="${y - 32}" class="dir" text-anchor="start">${esc(p.nombre)}</text>`;
    p.serie.forEach((el, i) => {
      out += elemento(x, y, el);
      if (p.paralelo && p.paralelo.en === i) {
        const y2 = y + 62;
        out += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y2}"/><line x1="${x + W_EL}" y1="${y}" x2="${x + W_EL}" y2="${y2}"/>${elemento(x, y2, p.paralelo.el)}`;
      }
      x += W_EL;
    });
    const xb = W - 70;
    out += `<line x1="${x}" y1="${y}" x2="${xb}" y2="${y}"/><path d="M${xb + 6} ${y - 12} q-8 12 0 24 M${xb + 26} ${y - 12} q8 12 0 24" fill="none"/>
      <line x1="${xb + 32}" y1="${y}" x2="${W - 10}" y2="${y}"/>
      <text x="${xb + 16}" y="${y - 16}" text-anchor="middle" class="dir">${esc(p.bobina.dir)}</text><text x="${xb + 16}" y="${y + 25}" text-anchor="middle" class="txt">${esc(p.bobina.txt)}</text>`;
    y += p.paralelo ? 122 : 70;
  }
  const H = y - 20;
  return `<svg class="ladder" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagrama ladder" stroke="currentColor" stroke-width="1.6" fill="none">
    <style>.ladder text{fill:currentColor;stroke:none;font:11px system-ui,sans-serif}.ladder .dir{font-weight:700}</style>
    <line x1="10" y1="8" x2="10" y2="${H - 6}" stroke-width="3"/><line x1="${W - 10}" y1="8" x2="${W - 10}" y2="${H - 6}" stroke-width="3"/>${out}</svg>`;
}

export const EJEMPLOS_LADDER = [
  {
    id: 'marcha', titulo: 'Partida y parada con autorretención',
    peldanos: [{ serie: [{ t: 'NA', dir: 'I0.0', txt: 'S0 parada' }, { t: 'NA', dir: 'I0.1', txt: 'S1 marcha' }, { t: 'NA', dir: 'I0.2', txt: 'F1 térmico' }], paralelo: { en: 1, el: { t: 'NA', dir: 'Q0.0', txt: 'KM1' } }, bobina: { dir: 'Q0.0', txt: 'KM1' } }],
    texto: 'El pulsador de parada S0 y el contacto 95-96 del térmico se cablean <b>normalmente cerrados</b> a las entradas: en reposo la entrada está en 1, por eso en el programa van como contacto abierto. Así, si se corta un cable, el motor se detiene (falla segura). El contacto Q0.0 en paralelo con S1 mantiene la bobina después de soltar el pulsador.',
  },
  {
    id: 'inversion', titulo: 'Inversión de giro con enclavamiento',
    peldanos: [
      { nombre: 'Giro derecha', serie: [{ t: 'NA', dir: 'I0.0', txt: 'S0 parada' }, { t: 'NA', dir: 'I0.1', txt: 'S1 derecha' }, { t: 'NC', dir: 'Q0.1', txt: 'KM2' }], paralelo: { en: 1, el: { t: 'NA', dir: 'Q0.0', txt: 'KM1' } }, bobina: { dir: 'Q0.0', txt: 'KM1' } },
      { nombre: 'Giro izquierda', serie: [{ t: 'NA', dir: 'I0.0', txt: 'S0 parada' }, { t: 'NA', dir: 'I0.2', txt: 'S2 izquierda' }, { t: 'NC', dir: 'Q0.0', txt: 'KM1' }], paralelo: { en: 1, el: { t: 'NA', dir: 'Q0.1', txt: 'KM2' } }, bobina: { dir: 'Q0.1', txt: 'KM2' } },
    ],
    texto: 'Cada salida bloquea a la otra con un contacto cerrado (enclavamiento por programa). Además se cablea un contacto auxiliar NC de cada contactor en la bobina del otro (enclavamiento eléctrico), porque si un contactor se pega el PLC no lo sabe. Para invertir el giro se intercambian dos fases en el circuito de fuerza.',
  },
  {
    id: 'ton', titulo: 'Temporizador a la conexión (TON)',
    peldanos: [
      { serie: [{ t: 'NA', dir: 'I0.3', txt: 'Presostato' }, { t: 'TON', dir: 'T1', txt: 'PT = 5 s' }], bobina: { dir: 'M0.0', txt: 'Marca' } },
      { serie: [{ t: 'NA', dir: 'T1.Q', txt: 'T1 terminó' }], bobina: { dir: 'Q0.2', txt: 'Bomba' } },
    ],
    texto: 'TON: la salida se activa cuando la entrada lleva activa el tiempo PT; si la entrada cae antes, vuelve a cero. TOF: la salida se activa al instante y se mantiene PT después de que la entrada cae (ventilador que sigue funcionando). TP: entrega un pulso de duración fija.',
  },
  {
    id: 'ctu', titulo: 'Contador ascendente (CTU)',
    peldanos: [
      { serie: [{ t: 'NA', dir: 'I0.4', txt: 'Sensor caja' }, { t: 'CTU', dir: 'C1', txt: 'PV = 12' }], bobina: { dir: 'M0.1', txt: 'Marca' } },
      { serie: [{ t: 'NA', dir: 'C1.Q', txt: 'Llegó a 12' }], bobina: { dir: 'Q0.3', txt: 'Luz lote lleno' } },
      { serie: [{ t: 'NA', dir: 'I0.5', txt: 'Pulsador reset' }], bobina: { dir: 'R C1', txt: 'Contador a cero' } },
    ],
    texto: 'Cada flanco de subida en la entrada suma 1. Cuando el valor actual (CV) llega al preseleccionado (PV), la salida del contador se activa. Se pone a cero con la entrada R (reset). CTD cuenta hacia abajo y CTUD en ambos sentidos.',
  },
];

export function calcsAutomatizacion({ fmt, ok }) {
  return [
    {
      id: 'senal-analogica', grupo: 'auto', icon: '🧭', titulo: 'Señal 4-20 mA y 0-10 V', sub: 'Escalamiento, valor del PLC y diagnóstico del lazo',
      fields: [
        { id: 'senal', label: 'Tipo de señal', type: 'seg', options: Object.entries(AU.SENALES).map(([k, s]) => [k, s.nombre]), def: '4-20' },
        { id: 'lo', label: 'Valor del proceso en el mínimo de la señal', def: '0', hint: 'Ej.: 0 bar, 0 °C, 0 m. Es el valor calibrado en el transmisor para 4 mA (o 0 V).' },
        { id: 'hi', label: 'Valor del proceso en el máximo de la señal', def: '10', hint: 'Ej.: 10 bar para 20 mA.' },
        { id: 'unidad', label: 'Unidad del proceso', type: 'select', options: [['bar', 'bar'], ['°C', '°C'], ['m', 'm'], ['%', '%'], ['m³/h', 'm³/h'], ['L/min', 'L/min'], ['rpm', 'rpm'], ['kPa', 'kPa']], def: 'bar' },
        { id: 'desde', label: 'Tengo', type: 'seg', options: [['senal', 'La señal medida'], ['valor', 'El valor del proceso'], ['cuentas', 'Las cuentas del PLC']], def: 'senal' },
        { id: 'x', label: 'Dato' },
        { id: 'cuentas', label: 'Convertidor del PLC', type: 'select', options: Object.entries(AU.CUENTAS).map(([k, c]) => [k, c.nombre]), def: 's7' },
      ],
      nota: 'Convierte entre la señal del transmisor (mA o V), el valor del proceso y las cuentas que ve el PLC. Sirve para comprobar un transmisor con el multímetro o para configurar la instrucción de escalamiento (NORM_X / SCALE_X en Siemens, SCP en Allen-Bradley).',
      ejemplo: { senal: '4-20', lo: '0', hi: '10', unidad: 'bar', desde: 'senal', x: '12', cuentas: 's7' },
      ejemploTxt: 'Transmisor de presión de 0 a 10 bar que entrega 12 mA.',
      calc(v) {
        const r = AU.escalar({ senal: v.senal, desde: v.desde, x: v.x, lo: v.lo, hi: v.hi, cuentas: v.cuentas });
        if (!r) return null;
        const s = AU.SENALES[v.senal]; const u = v.unidad || ''; const c = AU.rangoCuentas(v.senal, v.cuentas);
        const badge = { ok: 'ok', aviso: 'warn', falla: 'bad' }[r.diagnostico.nivel];
        const tabla = [0, 25, 50, 75, 100].map((p) => { const sig = s.min + (p / 100) * (s.max - s.min); return `<tr><td>${p} %</td><td>${fmt(sig, 2)} ${s.u}</td><td>${fmt(v.lo + (p / 100) * (v.hi - v.lo), 2)} ${esc(u)}</td><td>${fmt(c.min + (p / 100) * (c.max - c.min), 0)}</td></tr>`; }).join('');
        return `<div class="big">${fmt(r.valor, 2)} ${esc(u)}</div>
          <table class="kv"><tr><td>Señal</td><td>${fmt(r.senal, 3)} ${r.u}</td></tr>
          <tr><td>Porcentaje del rango</td><td>${fmt(r.pct, 1)} %</td></tr>
          <tr><td>Valor del proceso</td><td>${fmt(r.valor, 3)} ${esc(u)}</td></tr>
          <tr><td>Cuentas en el PLC</td><td>${fmt(r.cuentas, 0)}</td></tr>
          <tr><td>Estado del lazo</td><td><span class="badge ${badge}">${r.diagnostico.txt}</span></td></tr></table>
          <p class="formula">valor = mín + (señal − ${s.min}) · (máx − mín) / ${s.max - s.min}<br>pendiente = ${fmt(r.pendiente, 4)} ${esc(u)} por ${s.u}</p>
          <h4>Tabla de calibración (para comprobar en 5 puntos)</h4>
          <table class="grid"><tr><th>Rango</th><th>Señal</th><th>Proceso</th><th>Cuentas</th></tr>${tabla}</table>
          ${AU.CUENTAS[v.cuentas].desdeCero && s.min > 0 ? `<p class="note">Este equipo mide desde 0 ${s.u}: con ${s.min} ${s.u} ya entrega ${fmt(c.min, 0)} cuentas. Al escalar, el mínimo va en ese valor y no en 0.${v.cuentas === 'arduino' && s.u === 'mA' ? ' La cuenta supone una resistencia de 250 Ω y la referencia de 5 V.' : ''}</p>` : ''}
          ${v.senal === '4-20' ? `<p class="note">El "cero vivo" de 4 mA permite distinguir un valor cero de un cable cortado (0 mA). Para medir la corriente sin abrir el lazo se usa una pinza de mA o el borne de prueba del transmisor. Con una resistencia de 250 Ω en serie, 4-20 mA se convierte en 1-5 V.</p>` : ''}`;
      },
    },
    {
      id: 'lazo-corriente', grupo: 'auto', icon: '🔗', titulo: 'Lazo de 4-20 mA: ¿alcanza la fuente?', sub: 'Carga máxima y caída en el cable',
      esquemas: ['transmisor-2h'],
      fields: [
        { id: 'Vf', label: 'Tensión de la fuente (V CC)', def: '24' },
        { id: 'Vmin', label: 'Tensión mínima del transmisor (V)', def: '12', hint: 'De la ficha: casi todos los transmisores a 2 hilos necesitan entre 10 y 14 V.' },
        { id: 'Rc', label: 'Resistencia de la entrada del PLC y equipos en serie (Ω)', def: '250', hint: 'Entrada analógica típica: 250 Ω (a veces 50 a 500 Ω). Suma indicadores o barreras en el lazo.' },
        { id: 'L', label: 'Largo del cable (m, ida)', def: '100' },
        { id: 'S', label: 'Sección del cable (mm²)', def: '0,5' },
      ],
      ejemplo: { Vf: '24', Vmin: '12', Rc: '250', L: '300', S: '0,5' }, ejemploTxt: 'Transmisor a 300 m del tablero con cable de 0,5 mm².',
      calc(v) {
        if (!v.Vf || v.Vmin == null) return null;
        const r = AU.lazo({ Vfuente: v.Vf, Vmin: v.Vmin, Rcarga: v.Rc ?? 250, largo: v.L ?? 0, seccion: v.S ?? 0.5 });
        return `<div class="big">${fmt(r.Rtotal, 0)} Ω de ${fmt(r.Rmax, 0)} Ω ${ok(r.ok, 'Alcanza', 'No alcanza')}</div>
          <table class="kv"><tr><td>Carga máxima a 20 mA = (V fuente − V mín) / 0,02</td><td>${fmt(r.Rmax, 0)} Ω</td></tr>
          <tr><td>Resistencia del cable (ida y vuelta)</td><td>${fmt(r.Rcable, 1)} Ω</td></tr>
          <tr><td>Carga total del lazo</td><td>${fmt(r.Rtotal, 0)} Ω</td></tr>
          <tr><td>Tensión en la entrada del PLC a 20 mA</td><td>${fmt(r.Vcarga20, 1)} V</td></tr></table>
          ${r.ok ? '' : '<p class="warn">El transmisor no tendrá tensión suficiente cerca de 20 mA: la lectura se quedará pegada bajo el máximo. Sube la fuente, reduce equipos en serie o usa cable más grueso.</p>'}
          <p class="note">Usa cable de par trenzado con pantalla, con la pantalla a tierra solo en el extremo del tablero, y llévalo separado de los cables de fuerza y variadores.</p>`;
      },
    },
    {
      id: 'sensor-temp', grupo: 'auto', icon: '🌡️', titulo: 'PT100 y termocuplas', sub: 'Ω ↔ °C, mV ↔ °C y unión fría',
      nota: '<a class="linkbtn" href="#/transmisor-temp">🔌 Cómo conectar el sensor a un transmisor de 4-20 mA ›</a>',
      fields: [
        { id: 'sensor', label: 'Sensor', type: 'select', options: [['pt100', 'PT100 (RTD 100 Ω)'], ['pt1000', 'PT1000 (RTD 1.000 Ω)'], ['K', AU.TC.K.nombre], ['J', AU.TC.J.nombre], ['T', AU.TC.T.nombre]], def: 'pt100' },
        { id: 'modo', label: 'Tengo', type: 'seg', options: [['medida', 'La lectura (Ω o mV)'], ['temp', 'La temperatura']], def: 'medida' },
        { id: 'x', label: 'Dato (Ω, mV o °C)' },
        { id: 'Tamb', label: 'Temperatura en los bornes de medición (°C)', def: '25', hint: 'Para termocuplas: es la unión fría, donde el cable de compensación llega al instrumento.', show: (v) => !String(v.sensor || '').startsWith('pt') },
        { id: 'clase', label: 'Clase de la RTD', type: 'seg', options: [['A', 'Clase A'], ['B', 'Clase B']], def: 'B', show: (v) => String(v.sensor || '').startsWith('pt') },
        { id: 'largo', label: 'Largo del cable a 2 hilos (m), opcional', hint: 'Para ver el error que agrega el cable si la RTD está conectada a 2 hilos.', show: (v) => String(v.sensor || '').startsWith('pt') },
      ],
      ejemplo: { sensor: 'pt100', modo: 'medida', x: '138,5', clase: 'B', largo: '20' }, ejemploTxt: 'PT100 que marca 138,5 Ω, conectada con 20 m de cable a 2 hilos.',
      calc(v) {
        if (v.x == null) return null;
        if (String(v.sensor).startsWith('pt')) {
          const R0 = v.sensor === 'pt1000' ? 1000 : 100;
          const T = v.modo === 'temp' ? v.x : AU.rtdT(v.x, R0);
          const R = v.modo === 'temp' ? AU.rtdR(v.x, R0) : v.x;
          if (T == null) return null;
          const e2 = v.largo ? AU.errorDosHilos({ largo: v.largo, seccion: 0.5, R0 }) : null;
          return `<div class="big">${v.modo === 'temp' ? `${fmt(R, 2)} Ω` : `${fmt(T, 1)} °C`}</div>
            <table class="kv"><tr><td>Resistencia</td><td>${fmt(R, 3)} Ω</td></tr><tr><td>Temperatura</td><td>${fmt(T, 2)} °C</td></tr>
            <tr><td>Tolerancia clase ${v.clase || 'B'} a esa temperatura</td><td>± ${fmt(AU.toleranciaRTD(T, v.clase || 'B'), 2)} °C</td></tr>
            ${e2 ? `<tr><td>Error por ${fmt(v.largo, 0)} m a 2 hilos (0,5 mm²)</td><td>+${fmt(e2.errorC, 1)} °C (${fmt(e2.Rl, 2)} Ω de cable)</td></tr>` : ''}</table>
            <p class="formula">R = R0 · (1 + A·T + B·T²)<br>A = 3,9083·10⁻³ · B = −5,775·10⁻⁷ (IEC 60751)</p>
            <p class="note">Una PT100 cambia unos 0,385 Ω por °C. Comprobación rápida: a 0 °C mide 100 Ω y a 100 °C mide 138,51 Ω. Conéctala a 3 hilos (lo habitual) o a 4 hilos para que el cable no sume error. Mide con el sensor desconectado del transmisor.</p>`;
        }
        const t = AU.TC[v.sensor];
        if (v.modo === 'temp') {
          const E = AU.tcMV(v.sensor, v.x); const Ef = AU.tcMV(v.sensor, v.Tamb ?? 25);
          const fuera = v.x < t.pts[0][0] || v.x > t.pts[t.pts.length - 1][0];
          return `<div class="big">${fmt(E - Ef, 3)} mV</div>
            ${fuera ? `<p class="warn">${fmt(v.x, 0)} °C queda fuera de la tabla (${t.rango}): el valor es una extrapolación.</p>` : ''}
            <table class="kv"><tr><td>Tensión con referencia a 0 °C (tabla)</td><td>${fmt(E, 3)} mV</td></tr>
            <tr><td>Lo que mide el milivoltímetro con los bornes a ${fmt(v.Tamb ?? 25, 0)} °C</td><td>${fmt(E - Ef, 3)} mV</td></tr></table>
            <p class="note">${t.nombre}, rango habitual ${t.rango}. Valores interpolados de la tabla NIST (error típico menor a 1 °C).</p>`;
        }
        const r = AU.termocupla({ tipo: v.sensor, mV: v.x, Tamb: v.Tamb ?? 25 });
        return `<div class="big">${fmt(r.T, 1)} °C</div>
          ${r.fueraRango ? `<p class="warn">La tensión queda fuera de la tabla de la termocupla (${t.rango}): el valor es una extrapolación y puede tener mucho error. Revisa el tipo elegido y la conexión.</p>` : ''}
          <table class="kv"><tr><td>Tensión medida</td><td>${fmt(v.x, 3)} mV</td></tr>
          <tr><td>+ tensión de la unión fría a ${fmt(v.Tamb ?? 25, 0)} °C</td><td>${fmt(r.Efria, 3)} mV</td></tr>
          <tr><td>= tensión referida a 0 °C</td><td>${fmt(r.E, 3)} mV</td></tr>
          <tr><td>Sin compensar la unión fría (error típico)</td><td>${fmt(r.Tsin, 1)} °C</td></tr></table>
          <p class="note">${t.nombre}, rango habitual ${t.rango}. El instrumento mide la diferencia entre la punta y sus bornes, por eso hay que sumar la tensión de la unión fría. Entre los bornes y el sensor usa cable de compensación del mismo tipo y respeta la polaridad. Valores interpolados de la tabla NIST (error típico menor a 1 °C).</p>`;
      },
    },
    {
      id: 'cilindros', grupo: 'auto', icon: '🌬️', titulo: 'Cilindros neumáticos e hidráulicos', sub: 'Fuerza, consumo de aire, velocidad y bomba',
      fields: [
        { id: 'tipo', label: 'Sistema', type: 'seg', options: [['neu', 'Neumático'], ['hid', 'Hidráulico']], def: 'neu' },
        { id: 'D', label: 'Diámetro del émbolo (mm)', type: 'combo', options: AU.DIAMETROS_CIL.map((x) => [String(x), `${x} mm`]), def: '50' },
        { id: 'd', label: 'Diámetro del vástago (mm), opcional', hint: 'Si lo dejas en blanco se usa el típico de catálogo para ese diámetro.' },
        { id: 'p', label: 'Presión de trabajo (bar)', def: '6', hint: 'Neumática: 6 bar es lo habitual en la red de aire. Hidráulica: la de la válvula limitadora.' },
        { id: 'efecto', label: 'Cilindro', type: 'seg', options: [['doble', 'Doble efecto'], ['simple', 'Simple efecto']], def: 'doble', show: (v) => v.tipo !== 'hid' },
        { id: 'carrera', label: 'Carrera (mm)', def: '200' },
        { id: 'ciclos', label: 'Ciclos por minuto', def: '10', show: (v) => v.tipo !== 'hid' },
        { id: 'Q', label: 'Caudal de la bomba (L/min)', def: '20', show: (v) => v.tipo === 'hid' },
        { id: 'F', label: 'Fuerza que necesitas (N), opcional', hint: 'Para calcular el diámetro mínimo con un factor de seguridad de 1,5. 1 kgf ≈ 9,81 N.' },
      ],
      ejemplo: { tipo: 'neu', D: '50', p: '6', efecto: 'doble', carrera: '200', ciclos: '10', F: '600' }, ejemploTxt: 'Cilindro de 50 mm a 6 bar, carrera 200 mm, 10 ciclos por minuto.',
      calc(v) {
        if (!v.D || !v.p) return null;
        const D = Number(v.D);
        const dm = v.F ? AU.diametroMinimo({ F: v.F, p: v.p, eta: v.tipo === 'hid' ? 0.95 : 0.9 }) : null;
        const dmTxt = dm ? `<tr><td>Diámetro mínimo para ${fmt(v.F, 0)} N (× 1,5)</td><td>${fmt(dm.D, 1)} mm → ${dm.Dnorm ? `${dm.Dnorm} mm` : 'fuera de catálogo'} ${ok(D >= (dm.Dnorm ?? Infinity), 'El elegido sirve', 'El elegido no alcanza')}</td></tr>` : '';
        if (v.tipo === 'hid') {
          const r = AU.hidraulico({ D, d: v.d, p: v.p, Q: v.Q, carrera: v.carrera });
          if (r?.error) return `<p class="warn">${r.error}</p>`;
          return `<div class="big">${fmt(r.Fa / 1000, 1)} kN de avance</div>
            <table class="kv"><tr><td>Vástago</td><td>${fmt(r.vast, 0)} mm</td></tr>
            <tr><td>Fuerza de avance F = p · A</td><td>${fmt(r.Fa / 1000, 2)} kN (${fmt(r.Fa / 9810, 2)} t)</td></tr>
            <tr><td>Fuerza de retroceso (área anular)</td><td>${fmt(r.Fr / 1000, 2)} kN</td></tr>
            ${r.va ? `<tr><td>Velocidad de avance v = Q / A</td><td>${fmt(r.va * 1000, 0)} mm/s</td></tr><tr><td>Velocidad de retroceso</td><td>${fmt(r.vr * 1000, 0)} mm/s</td></tr>` : ''}
            ${r.ta ? `<tr><td>Tiempo de avance · retroceso</td><td>${fmt(r.ta, 1)} s · ${fmt(r.tr, 1)} s</td></tr>` : ''}
            ${r.Phid ? `<tr><td>Potencia hidráulica p · Q / 600</td><td>${fmt(r.Phid, 2)} kW</td></tr><tr><td>Motor de la bomba (η 85 %)</td><td>${fmt(r.Pmotor, 2)} kW · ${fmt(r.Pmotor / 0.746, 1)} HP</td></tr>` : ''}
            ${dmTxt}</table>
            <p class="note">El retroceso es más rápido y con menos fuerza que el avance porque el vástago ocupa parte del área. Para el motor de la bomba usa la calculadora Motor: cable y protecciones.</p>`;
        }
        const r = AU.cilindro({ D, d: v.d, p: v.p, carrera: v.carrera ?? 0, ciclos: v.ciclos ?? 0, simple: v.efecto === 'simple' });
        if (r?.error) return `<p class="warn">${r.error}</p>`;
        return `<div class="big">${fmt(r.Fa, 0)} N de avance</div>
          <table class="kv"><tr><td>Vástago</td><td>${fmt(r.vast, 0)} mm</td></tr>
          <tr><td>Fuerza de avance F = p · A · 0,9</td><td>${fmt(r.Fa, 0)} N (${fmt(r.kgA, 1)} kgf)</td></tr>
          ${r.Fr != null ? `<tr><td>Fuerza de retroceso</td><td>${fmt(r.Fr, 0)} N (${fmt(r.kgR, 1)} kgf)</td></tr>` : '<tr><td>Retroceso</td><td>por resorte</td></tr>'}
          <tr><td>Aire libre por ciclo</td><td>${fmt(r.Vciclo, 2)} L</td></tr>
          ${r.Qmin ? `<tr><td>Consumo con ${fmt(v.ciclos, 0)} ciclos/min</td><td>${fmt(r.Qmin, 1)} L/min (${fmt((r.Qmin * 60) / 1000, 2)} m³/h)</td></tr>` : ''}
          ${dmTxt}</table>
          <p class="formula">F = p · π · D² / 4 · η<br>aire = volumen · (p + 1,013) / 1,013</p>
          <p class="note">El 0,9 descuenta el roce de los sellos. Al elegir el compresor suma el consumo de todos los cilindros y herramientas, más 20 a 30 % por fugas y crecimiento.</p>`;
      },
    },
    {
      id: 'redes-ip', grupo: 'auto', icon: '🌐', titulo: 'Direcciones IP y Modbus', sub: 'Subred, rango de equipos y registros',
      fields: [
        { id: 'modo', label: 'Calcular', type: 'seg', options: [['ip', 'Red IP'], ['modbus', 'Dirección Modbus'], ['trama', 'Tiempo de trama RTU']], def: 'ip' },
        { id: 'ip', label: 'Dirección IP', type: 'text', placeholder: '192.168.0.10', show: (v) => v.modo === 'ip' },
        { id: 'mask', label: 'Máscara o prefijo', type: 'text', placeholder: '255.255.255.0 o 24', show: (v) => v.modo === 'ip' },
        { id: 'ip2', label: 'Otra IP para comparar (opcional)', type: 'text', placeholder: '192.168.0.1', show: (v) => v.modo === 'ip' },
        { id: 'dir', label: 'Dirección del manual (ej.: 40001)', show: (v) => v.modo === 'modbus' },
        { id: 'baud', label: 'Velocidad (baudios)', type: 'select', options: [['9600', '9.600'], ['19200', '19.200'], ['38400', '38.400'], ['115200', '115.200']], def: '9600', show: (v) => v.modo === 'trama' },
        { id: 'regs', label: 'Registros que pides en una lectura', def: '10', show: (v) => v.modo === 'trama' },
      ],
      ejemplo: { modo: 'ip', ip: '192.168.0.10', mask: '24', ip2: '192.168.1.20' }, ejemploTxt: 'PLC en 192.168.0.10/24 y notebook en 192.168.1.20.',
      calc(v) {
        if (v.modo === 'modbus') {
          const r = AU.direccionModbus(v.dir);
          if (!r) return v.dir == null ? null : '<p class="warn">Escribe una dirección entera desde 1.</p>';
          return `<div class="big">Desplazamiento ${r.offset}${r.hex ? ` (0x${r.hex})` : ''}</div>
            <table class="kv">${r.tabla ? `<tr><td>Tabla</td><td>${r.tabla.nombre}</td></tr><tr><td>Códigos de función</td><td>${r.tabla.fc}</td></tr>` : '<tr><td>Tabla</td><td>Sin prefijo: indica tú la tabla (función 03 o 04 para registros)</td></tr>'}</table>
            <p class="note">Los manuales numeran desde 1 con un prefijo (40001 = primer registro de retención), pero en la trama va el desplazamiento desde 0. Si al leer obtienes el valor del registro vecino, prueba restando o sumando 1: es el error más común. Valores de 32 bits (float) usan dos registros seguidos y el orden de las palabras cambia según el fabricante.</p>`;
        }
        if (v.modo === 'trama') {
          const bytesResp = 5 + 2 * (v.regs || 1);
          const r = AU.tramaRTU({ baudios: Number(v.baud) || 9600, bytes: bytesResp });
          const q = AU.tramaRTU({ baudios: Number(v.baud) || 9600, bytes: 8 });
          return `<div class="big">${fmt(q.tTrama + r.tTrama, 1)} ms por consulta</div>
            <table class="kv"><tr><td>Tiempo por carácter (11 bits)</td><td>${fmt(r.tCaracter, 3)} ms</td></tr>
            <tr><td>Pregunta (8 bytes + silencio de 3,5 caracteres)</td><td>${fmt(q.tTrama, 1)} ms</td></tr>
            <tr><td>Respuesta (${bytesResp} bytes + silencio)</td><td>${fmt(r.tTrama, 1)} ms</td></tr></table>
            <p class="note">Súmale el tiempo que tarda el esclavo en responder (de 5 a 50 ms). Con muchos equipos en el bus, el tiempo total de una vuelta es la suma de todas las consultas: sube la velocidad o pide bloques de registros seguidos en una sola lectura.</p>`;
        }
        const pref = /^\d{1,2}$/.test(String(v.mask || '').trim()) ? Number(v.mask) : AU.mascaraAPrefijo(v.mask);
        if (!v.ip || pref == null) return v.ip && v.mask ? '<p class="warn">Revisa la IP o la máscara (ej.: 255.255.255.0 o 24).</p>' : null;
        const r = AU.subred({ ip: v.ip, prefijo: pref });
        if (!r) return '<p class="warn">La IP no es válida: son 4 números de 0 a 255 separados por puntos.</p>';
        const misma = v.ip2 ? AU.mismaRed(v.ip, v.ip2, pref) : null;
        return `<div class="big">${r.red}/${pref}</div>
          <table class="kv"><tr><td>Máscara</td><td>${r.mascara}</td></tr><tr><td>Dirección de red</td><td>${r.red}</td></tr>
          <tr><td>Rango para equipos</td><td>${r.primera} a ${r.ultima}</td></tr><tr><td>Equipos posibles</td><td>${fmt(r.hosts, 0)}</td></tr>
          <tr><td>Broadcast</td><td>${r.broadcast}</td></tr><tr><td>Tipo</td><td>${r.privada ? 'Privada (red local)' : 'Pública'}</td></tr>
          ${misma != null ? `<tr><td>${esc(v.ip2)} en la misma red</td><td>${ok(misma, 'Sí, se ven directo', 'No, necesita router')}</td></tr>` : ''}</table>
          ${r.esRed || r.esBroadcast ? '<p class="warn">Esa dirección es la de red o la de broadcast: no se le puede asignar a un equipo.</p>' : ''}
          <p class="note">Para conectarte a un PLC, HMI o variador con el notebook, pon al notebook una IP fija de la misma red, distinta a la de todos los equipos, con la misma máscara. No repitas IP: dos equipos con la misma dirección se botan entre sí.</p>`;
      },
    },
  ];
}

// Conexión de transmisores de temperatura: modelo y sensor elegidos (se recuerdan mientras la app está abierta)
const txSel = { id: 'novus', s: 'rtd3' };

export function refsAutomatizacion({ ref }) {
  return [
    {
      id: 'isa', grupo: 'auto', icon: '🏷️', titulo: 'Instrumentos ISA 5.1 y P&ID', sub: 'Qué significa TIC-101, PDT, LSHH…',
      html: () => `<section class="result">
        <label class="field"><span>Escribe un tag para traducirlo</span><input id="isa-tag" value="TIC-101" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
        <div id="isa-res"></div>
        <h4>Cómo se lee un tag</h4>
        <p>La <b>primera letra</b> es la variable que se mide o controla. Puede seguirle una letra que la modifica (D diferencial, F relación, Q totalizada, y S en las protecciones que actúan solas: PSV, TSV). Las <b>letras siguientes</b> dicen qué hace el instrumento, en orden: indicar, registrar, controlar, transmitir, alarmar. El <b>número</b> es el lazo: todos los instrumentos del mismo lazo llevan el mismo número (TT-101 mide, TIC-101 controla, TV-101 es la válvula).</p>
        <table class="grid"><tr><th>Letra</th><th>Primera letra (variable)</th><th>Siguiente (función)</th></tr>
        ${AU.ISA_LETRAS.map(([l, a, ...b]) => `<tr><td><b>${l}</b></td><td>${a}</td><td>${b.filter(Boolean).join(' · ') || '—'}</td></tr>`).join('')}</table>
        <p>El nombre sale de lo que hace el instrumento, no de cómo está construido. Una celda de presión diferencial es FT sobre una placa de orificio, LT en un estanque y PDT en un filtro. Un manómetro es PG y un termómetro, TG.</p>
        <h4>Símbolos en el P&ID</h4>
        <table class="grid simb-tabla"><tr><th>Símbolo</th><th>Significa</th></tr>
        <tr><td>${IS.campo}<small>Círculo sin línea</small></td><td>Instrumento en terreno, fuera de un tablero</td></tr>
        <tr><td>${IS.panel}<small>Círculo con línea horizontal</small></td><td>En el tablero principal o la sala de control, a la vista del operador</td></tr>
        <tr><td>${IS.local}<small>Círculo con dos líneas</small></td><td>En un tablero local o secundario, a la vista</td></tr>
        <tr><td>${IS.oculto}<small>Círculo con línea punteada</small></td><td>Detrás del tablero principal, fuera de la vista del operador</td></tr>
        <tr><td>${IS.dcs}<small>Círculo dentro de un cuadrado</small></td><td>Función de un sistema con pantalla compartida: PLC, DCS o computador que controla el proceso</td></tr>
        <tr><td>${IS.sis}<small>Rombo dentro de un cuadrado</small></td><td>Sistema instrumentado de seguridad (SIS), u otro sistema que defina el proyecto. En planos antiguos significaba PLC</td></tr>
        <tr><td>${IS.computador}<small>Hexágono</small></td><td>Control de nivel superior o software, aparte del sistema que opera la planta</td></tr>
        <tr><td>${IS.valvula}<small>Dos triángulos con un actuador encima</small></td><td>Válvula de control (aquí con actuador de diafragma neumático)</td></tr>
        <tr><td>${IS.falla}<small>FO, FC o FL junto a la válvula</small></td><td>Qué hace si se queda sin aire o sin energía: FO se abre, FC se cierra y FL se queda donde estaba</td></tr>
        <tr><td>${IS.electrica}<small>Línea punteada</small></td><td>Señal eléctrica (4-20 mA, digital)</td></tr>
        <tr><td>${IS.neumatica}<small>Línea con dos rayas cruzadas</small></td><td>Señal neumática (aire de instrumentos, 3 a 15 psi)</td></tr>
        <tr><td>${IS.capilar}<small>Línea con cruces (X)</small></td><td>Tubo capilar lleno, de un termómetro de bulbo o de un sello de presión</td></tr>
        <tr><td>${IS.interno}<small>Línea con círculos vacíos</small></td><td>Enlace de datos dentro de un mismo PLC o DCS</td></tr>
        <tr><td>${IS.software}<small>Línea con círculos llenos</small></td><td>Enlace de datos entre sistemas distintos, como un PLC y un DCS</td></tr>
        <tr><td>${IS.proceso}<small>Línea continua gruesa</small></td><td>Cañería de proceso</td></tr></table>
        <p class="note">Letras y símbolos según ANSI/ISA-5.1-2024 (tablas 1, 2, 10 y 14). Los pliegos RIC no la mencionan: la industria la usa de forma voluntaria. Revisa siempre la hoja de simbología del propio proyecto, porque los planos antiguos y las letras "a elección del usuario" pueden tener otro significado.</p>
        <h4>Qué lleva un diagrama de lazo</h4>
        <p>Es la hoja que se lleva a terreno para cablear, probar y buscar fallas de un lazo. Lo mínimo, según ISA-5.4-1991 (5.2):</p>
        <ul><li>El tag del lazo y el de cada instrumento, iguales a los del P&ID.</li><li>En el título, con palabras, qué hace el lazo.</li><li>Los otros lazos con que se relaciona: enclavamientos, cascadas y paradas.</li><li>Cada conexión de punta a punta, con el número o el color de sus cables, y sus cajas, bornes y tierras.</li><li>Dónde está cada aparato: terreno, tablero o gabinete.</li><li>De dónde sale la energía: tensión y circuito, o presión del aire.</li><li>La parte del proceso que se mide y la que se controla.</li><li>La posición de falla o la acción de válvulas, solenoides y controladores.</li></ul>
        <h4>Sensores y transmisores habituales</h4>
        <table class="grid"><tr><th>Variable</th><th>Sensores</th><th>Para tener en cuenta</th></tr>
        <tr><td>Temperatura</td><td>PT100, termocupla, termistor, termostato</td><td>PT100 hasta ~600 °C y más exacta; termocupla para alta temperatura. Bornes en <a href="#/transmisor-temp">Conexión de transmisores</a></td></tr>
        <tr><td>Presión</td><td>Piezorresistivo, capacitivo, presostato</td><td>Manométrica (relativa) o absoluta; protege con sifón el vapor</td></tr>
        <tr><td>Nivel</td><td>Ultrasónico, radar, hidrostático, flotador, boya, conductivo</td><td>Vapor y espuma afectan al ultrasónico. Al radar no lo afecta el vapor, pero sí una espuma densa</td></tr>
        <tr><td>Caudal</td><td>Electromagnético, vórtex, ultrasónico, placa orificio, turbina</td><td>El electromagnético solo mide líquidos conductores; respeta tramos rectos</td></tr>
        <tr><td>Presencia</td><td>Inductivo (metal), capacitivo (cualquier material), fotoeléctrico, magnético (reed)</td><td>Ver conexión PNP/NPN en Sistemas PLC</td></tr></table>
        </section>`,
      despues(el) {
        const pintar = () => {
          const r = AU.decodificarTag(el.querySelector('#isa-tag').value);
          el.querySelector('#isa-res').innerHTML = r && r.variable
            ? `<table class="kv"><tr><td>Variable</td><td>${esc(r.variable)}${r.modif.length ? ` (${esc(r.modif.join(', '))})` : ''}</td></tr><tr><td>Funciones</td><td>${esc(r.funciones.filter(Boolean).join(' · ') || '—')}</td></tr>${r.lazo ? `<tr><td>Lazo</td><td>${esc(r.lazo)}</td></tr>` : ''}</table>`
            : '<p class="placeholder">Escribe letras y número, por ejemplo PDT-205 o LSHH-3.</p>';
        };
        el.querySelector('#isa-tag').addEventListener('input', pintar);
        pintar();
      },
    },
    {
      id: 'transmisor-temp', grupo: 'auto', icon: '🔌', titulo: 'Conexión de transmisores de temperatura', sub: 'Bornes para PT100, termocupla y mV según la marca',
      html: () => `<section class="result">
        <p>Transmisores de cabezal a 2 hilos: los dos cables del lazo de 4-20 mA también los alimentan. Elige el modelo antes de mirar el dibujo, porque los números y la polaridad cambian con la marca.</p>
        <label class="field"><span>Transmisor</span><select id="tx-modelo">${TX.TRANSMISORES.map((t) => `<option value="${t.id}"${t.id === txSel.id ? ' selected' : ''}>${esc(TX.nombreTx(t))}${TX.queAcepta(t) ? ` (${TX.queAcepta(t)})` : ''}</option>`).join('')}</select></label>
        <div class="field"><span>Sensor</span><div class="seg" id="tx-sensor" role="group" aria-label="Sensor">${Object.entries(TX.SENSORES_TX).map(([k, x]) => `<button type="button" data-v="${k}">${x.boton}</button>`).join('')}</div></div>
        <div id="tx-res"></div>
        <h4>La numeración cambia con la marca</h4>
        <p>Un esquema de otra marca puede dejar el lazo con la polaridad invertida o el sensor en otros bornes.</p>
        ${TX.htmlModelos()}
        <p class="note">Si el tuyo no está, usa el esquema de su etiqueta o de su manual. La versión para riel DIN de un mismo modelo puede tener otros bornes.</p>
        <h4>Pasos para conectarlo</h4>
        <ol><li>Corta la energía y aplica las 5 reglas de oro antes de tocar los cables (RIC N°17, 6.3.1 y 6.3.2). Usa el <a href="#/trabajo-seguro">Checklist de trabajo seguro</a>.</li>
          <li>Programa en el transmisor el tipo de sensor, la cantidad de hilos y el rango. El PLC debe usar el mismo rango: qué temperatura es 4 mA y cuál es 20 mA.</li>
          <li>Revisa el manual de la entrada del PLC. Algunas ya alimentan al transmisor a 2 hilos: en ese caso no pongas otra fuente y sigue el esquema del módulo.</li>
          <li>Con el lazo energizado, mide la tensión entre el + y el − del transmisor. No puede bajar del mínimo de su hoja, tampoco con 20 mA.</li>
          <li>Haz el ensayo funcional que pide el RIC N°19, 7.11.1. Por ejemplo, calienta el sensor o usa un simulador, y comprueba que el PLC muestra la misma temperatura.</li></ol>
        <p class="note">El RIC exige el corte de energía y el ensayo funcional. Los demás pasos y la tabla de fallas salen de los manuales de los fabricantes y de la práctica.</p>
        <details><summary><b>Si no funciona</b></summary>
        <table class="grid"><tr><th>Qué ves</th><th>Qué revisar</th></tr>
        <tr><td>0 mA</td><td>La fuente, un cable del lazo abierto, o el + y el − cruzados</td></tr>
        <tr><td>Fijo en 3,6 mA o menos, o en 21 mA o más</td><td>El transmisor avisa una falla del sensor: cortado, en corto o mal conectado. También pasa si se programó otro sensor u otra cantidad de hilos</td></tr>
        <tr><td>PT100 de 2 hilos que marca de más</td><td>La resistencia del cable se suma: unos 2,6 °C por cada ohm. Usa 3 o 4 hilos</td></tr>
        <tr><td>Termocupla que marca otra temperatura</td><td>El tipo programado, y que el cable de extensión sea del mismo tipo que la termocupla</td></tr>
        <tr><td>Baja cuando la temperatura sube</td><td>El + y el − de la termocupla están cruzados</td></tr>
        <tr><td>No llega a 20 mA</td><td>Falta tensión: hay demasiada resistencia en el lazo o la fuente es baja</td></tr>
        <tr><td>Lectura que salta</td><td>Ruido eléctrico: aleja el cable de la fuerza y de los variadores, y usa par trenzado con pantalla</td></tr></table></details>
        <details><summary><b>Colores de los cables</b></summary>
        <ul><li><b>PT100:</b> rojo a un lado y blanco al otro, según los códigos de la IEC 60751. El dibujo los usa en todas las marcas, aunque solo las hojas de Endress+Hauser los indican. En una PT100 doble, el segundo sensor es amarillo y negro o gris.</li>
          <li><b>Si los colores son otros,</b> mide con el sensor suelto: entre cables del mismo lado hay casi 0 Ω, y entre los dos lados, cerca de 108 Ω a 20 °C. La PT100 no tiene polaridad: lo que importa es que los cables de un mismo lado queden juntos, como en el dibujo.</li>
          <li><b>Termocupla:</b> llega al transmisor con cable de extensión o compensación de su mismo tipo, no con cobre. El negativo es blanco en el código IEC 60584-3 y rojo en el ANSI MC96.1. En cables DIN 43714 y JIS el rojo es el positivo.</li>
          <li><b>Si no sabes cuál es el positivo,</b> mide en mV y calienta la punta. Cuando la lectura sube, la punta roja del multímetro está en el positivo.</li></ul>
        ${TX.htmlColoresTC()}</details>
        <h4>Qué pide el RIC</h4>
        <p>El RIC no trata cómo se conecta un transmisor, una termocupla ni un lazo de 4-20 mA: los bornes salen de la hoja de cada fabricante. Estos puntos de la instalación sí se aplican.</p>
        ${TX.htmlRic()}
        <h4>Calculadoras relacionadas</h4>
        <p><a class="linkbtn" href="#/sensor-temp">🌡️ Probar el sensor solo: Ω o mV a °C ›</a><br><a class="linkbtn" href="#/lazo-corriente">🔗 Lazo de 4-20 mA: ¿alcanza la fuente? ›</a><br><a class="linkbtn" href="#/senal-analogica">🧭 Escala de la señal en el PLC ›</a></p>
        ${ref('Bornes y datos: hoja del fabricante citada en cada modelo. Colores: IEC 60751, IEC 60584-3 y ANSI MC96.1. Instalación: RIC N°02, N°04, N°05, N°07, N°11, N°12, N°13, N°17 y N°19, en los puntos citados.')}</section>`,
      despues(el) {
        const modelo = el.querySelector('#tx-modelo'); const botones = [...el.querySelectorAll('#tx-sensor button')];
        const pintar = () => {
          const t = TX.transmisorPorId(txSel.id);
          txSel.s = TX.sensorValido(t, txSel.s);
          botones.forEach((b) => {
            const on = b.dataset.v === txSel.s;
            b.disabled = !t.con[b.dataset.v];
            b.classList.toggle('on', on);
            b.setAttribute('aria-pressed', on);
          });
          el.querySelector('#tx-res').innerHTML = TX.htmlConexion(t, txSel.s);
        };
        modelo.addEventListener('change', () => { txSel.id = modelo.value; pintar(); });
        botones.forEach((b) => b.addEventListener('click', () => { txSel.s = b.dataset.v; pintar(); }));
        pintar();
      },
    },
    {
      id: 'plc', grupo: 'auto', icon: '🖲️', titulo: 'Sistemas PLC', sub: 'Cableado PNP/NPN, ladder, timers y contadores',
      html: () => `<section class="result">
        <h4>Partes de un PLC</h4>
        <ul><li><b>Fuente</b>: normalmente 24 V CC (o 220 V CA en algunos modelos).</li>
          <li><b>CPU</b>: lee las entradas, ejecuta el programa y escribe las salidas en un ciclo continuo (scan) de pocos milisegundos.</li>
          <li><b>Entradas digitales</b>: pulsadores, finales de carrera, sensores, contactos auxiliares.</li>
          <li><b>Salidas digitales</b>: bobinas de contactores, válvulas, pilotos.</li>
          <li><b>Analógicas</b>: 4-20 mA o 0-10 V de transmisores y hacia variadores (ver Señal 4-20 mA).</li>
          <li><b>Comunicación</b>: Ethernet (Profinet, Modbus TCP) o RS-485 (Modbus RTU).</li></ul>
        <p class="note">En el nombre del modelo suelen venir los tipos: CPU 1214C <b>DC/DC/RLY</b> = alimentación 24 V CC, entradas de 24 V CC y salidas a relé. <b>AC/DC/RLY</b> se alimenta con 220 V CA.</p>
        <h4>Direcciones según la marca</h4>
        <table class="grid"><tr><th>Marca</th><th>Entrada</th><th>Salida</th><th>Marca interna</th></tr>
        <tr><td>Siemens</td><td>I0.0 (%I0.0)</td><td>Q0.0</td><td>M0.0</td></tr><tr><td>Schneider</td><td>%I0.0</td><td>%Q0.0</td><td>%M0</td></tr>
        <tr><td>Allen-Bradley</td><td>I:0/0</td><td>O:0/0</td><td>B3:0/0</td></tr><tr><td>Delta, Mitsubishi</td><td>X0</td><td>Y0</td><td>M0</td></tr></table>
        <h4>Conexión de sensores de 3 hilos (24 V CC)</h4>
        <table class="grid"><tr><th></th><th>PNP (positivo)</th><th>NPN (negativo)</th></tr>
        <tr><td>Qué entrega al activarse</td><td>+24 V por el cable negro</td><td>0 V por el cable negro</td></tr>
        <tr><td>Común de las entradas del PLC (1M)</td><td>a 0 V (entrada sumidero, sink)</td><td>a +24 V (entrada fuente, source)</td></tr>
        <tr><td>Uso</td><td>El más común en Chile y Europa</td><td>Común en equipos asiáticos</td></tr></table>
        <div class="simb-par"><figure>${SENSORES.pnp}<figcaption>PNP: el sensor entrega +24 V a la entrada; el común 1M va a 0 V.</figcaption></figure>
        <figure>${SENSORES.npn}<figcaption>NPN: el sensor lleva la entrada a 0 V; el común 1M va a +24 V.</figcaption></figure></div>
        <p class="note">Colores de los sensores (IEC 60947-5-2): <b>café</b> +24 V, <b>azul</b> 0 V, <b>negro</b> señal. Un sensor PNP en una entrada configurada para NPN no funciona (y al revés).</p>
        <h4>Transmisores de presión, nivel o caudal en la entrada analógica</h4>
        <p>Cuenta los hilos del transmisor: con 2, la alimentación y la señal van juntas; con 3, comparten el 0 V; con 4, van separadas.</p>
        ${['transmisor-2h', 'transmisor-3h', 'transmisor-4h'].map(esquemaPlegado).join('')}
        <h4>Salidas: relé o transistor</h4>
        <table class="grid"><tr><th></th><th>Relé</th><th>Transistor</th></tr>
        <tr><td>Cargas</td><td>CA o CC (bobinas de 220 V, pilotos)</td><td>Solo CC 24 V</td></tr>
        <tr><td>Corriente</td><td>~2 A por salida</td><td>~0,5 A por salida</td></tr>
        <tr><td>Velocidad y vida</td><td>Lenta, desgaste mecánico</td><td>Rápida (pulsos, PWM), sin desgaste</td></tr></table>
        <p class="note">En salidas a relé se alimenta el común (1L, 2L) con la tensión de la carga. Las bobinas de contactores llevan supresor (RC o varistor en CA, diodo en CC) para no dañar las salidas.</p>
        <h4>Símbolos ladder</h4>
        <table class="grid simb-tabla"><tr><th>Símbolo</th><th>Qué hace</th></tr>
        <tr><td>${LD.na}<small>Contacto abierto (NA)</small></td><td>Deja pasar cuando la variable está en 1 (pulsador apretado, sensor activo)</td></tr>
        <tr><td>${LD.nc}<small>Contacto cerrado (NC)</small></td><td>Deja pasar cuando la variable está en 0; se abre al activarse</td></tr>
        <tr><td>${LD.flanco}<small>Flanco positivo (P)</small></td><td>Deja pasar un solo ciclo cuando la variable pasa de 0 a 1</td></tr>
        <tr><td>${LD.bobina}<small>Bobina</small></td><td>Escribe 1 mientras el peldaño conduce y 0 cuando deja de conducir</td></tr>
        <tr><td>${LD.negada}<small>Bobina negada</small></td><td>Lo contrario: escribe 0 mientras conduce</td></tr>
        <tr><td>${LD.set}<small>Bobina SET (S)</small></td><td>Pone la variable en 1 y la deja así aunque el peldaño deje de conducir</td></tr>
        <tr><td>${LD.reset}<small>Bobina RESET (R)</small></td><td>Vuelve la variable a 0</td></tr></table>
        <p class="note">Algunos programas (por ejemplo, de Allen-Bradley) dibujan la bobina como un círculo y SET/RESET como L (latch) y U (unlatch). Funcionan igual.</p>
        <h4>Lógica digital en ladder</h4>
        <table class="grid"><tr><th>Lógica</th><th>En ladder</th><th>Ejemplo</th></tr>
        <tr><td>Y (AND)</td><td>Contactos en serie</td><td>Partir solo si la puerta está cerrada y hay presión</td></tr>
        <tr><td>O (OR)</td><td>Contactos en paralelo</td><td>Partir desde la botonera o desde la pantalla</td></tr>
        <tr><td>NO (NOT)</td><td>Contacto cerrado</td><td>Encender la luz si NO hay marcha</td></tr>
        <tr><td>Memoria</td><td>Autorretención o SET/RESET</td><td>Mantener el motor después de soltar el pulsador</td></tr></table>
        ${EJEMPLOS_LADDER.map((e) => `<h4>${e.titulo}</h4><div class="svg-scroll">${ladderSVG(e.peldanos)}</div><p>${e.texto}</p>`).join('')}
        <h4>Seguridad</h4>
        <ul><li>El paro de emergencia se cablea para cortar directamente la fuerza o el mando (relé de seguridad), no solo como entrada del PLC (IEC 60204-1).</li>
          <li>Pulsadores de parada, finales de carrera de seguridad y térmicos se cablean normalmente cerrados: un cable cortado detiene la máquina.</li>
          <li>Después de un corte de energía la máquina no debe partir sola (RIC N°07, 5.6.3.14): no uses marcas remanentes para la marcha.</li>
          <li>Antes de cargar un programa nuevo, deja la máquina en condición segura y avisa al operador.</li></ul>
        <p class="note">Estos mismos circuitos con contactores, relés y temporizadores están en Motores › Esquemas de comandos.</p>
        ${ref('RIC N°07, 5.6.3 y 5.6.4 (partidores y circuitos de control).')}</section>`,
    },
    {
      id: 'neumatica', grupo: 'auto', icon: '💧', titulo: 'Neumática e hidráulica', sub: 'Válvulas, actuadores, electroválvulas y fallas',
      html: () => `<section class="result">
        <h4>Neumática o hidráulica</h4>
        <table class="grid"><tr><th></th><th>Neumática</th><th>Hidráulica</th></tr>
        <tr><td>Fluido</td><td>Aire comprimido (se descarga al ambiente)</td><td>Aceite (vuelve al estanque)</td></tr>
        <tr><td>Presión típica</td><td>6 a 8 bar</td><td>100 a 300 bar</td></tr>
        <tr><td>Fuerza</td><td>Baja a media</td><td>Muy alta</td></tr>
        <tr><td>Velocidad</td><td>Alta, difícil de controlar con precisión</td><td>Lenta y precisa (el aceite no se comprime)</td></tr>
        <tr><td>Uso</td><td>Sujeción, empuje, envasado, automatización liviana</td><td>Prensas, maquinaria pesada, elevadores</td></tr></table>
        <h4>Cómo se nombra una válvula</h4>
        <p><b>5/2</b> = 5 vías (conexiones) y 2 posiciones. Cada cuadro del símbolo es una posición; las flechas muestran por dónde pasa el aire en esa posición.</p>
        <table class="grid simb-tabla simb-ancha"><tr><th>Válvula</th><th>Uso típico</th></tr>
        <tr><td>${VALVULAS['2/2']}<small>2/2, pulsador y resorte</small></td><td>Abrir o cerrar un paso (corte general, soplado)</td></tr>
        <tr><td>${VALVULAS['3/2']}<small>3/2, solenoide y resorte</small></td><td>Cilindro de simple efecto, o como señal de mando</td></tr>
        <tr><td>${VALVULAS['5/2']}<small>5/2, solenoide y resorte</small></td><td>Cilindro de doble efecto (avanza y retrocede)</td></tr>
        <tr><td>${VALVULAS['5/3']}<small>5/3 centro cerrado, dos solenoides</small></td><td>Doble efecto con posición central para detenerlo a medio camino (centro cerrado, abierto o a escape)</td></tr>
        <tr><td>${VALVULAS['4/3']}<small>4/3 centro cerrado (hidráulica)</small></td><td>Lo mismo en hidráulica, con P, T, A y B</td></tr></table>
        <p class="note">Las conexiones se dibujan siempre en el cuadro de <b>reposo</b>, el que queda junto al resorte (o el del centro en las de 3 posiciones). Para leer otra posición, imagina que ese cuadro se desliza hasta las conexiones. La "T" significa vía bloqueada.</p>
        <p class="note">Numeración ISO 5599: <b>1</b> presión, <b>2 y 4</b> salidas al actuador, <b>3 y 5</b> escape (en hidráulica: P presión, T tanque, A y B al actuador). Los pilotajes se marcan 12 y 14: el 14 conecta la 1 con la 4.</p>
        <h4>Accionamientos</h4>
        <table class="grid simb-tabla"><tr><th>Símbolo</th><th>Tipo</th></tr>
        <tr><td>${AC.pulsador}<small>Pulsador</small></td><td>Manual (también palanca y pedal)</td></tr>
        <tr><td>${AC.palanca}<small>Palanca</small></td><td>Manual, queda en la posición elegida</td></tr>
        <tr><td>${AC.rodillo}<small>Rodillo</small></td><td>Mecánico: lo pisa una leva o el vástago (final de carrera)</td></tr>
        <tr><td>${AC.muelle}<small>Resorte</small></td><td>Devuelve la válvula a reposo</td></tr>
        <tr><td>${AC.piloto}<small>Pilotaje neumático</small></td><td>Lo mueve una señal de aire (línea punteada)</td></tr>
        <tr><td>${AC.solenoide}<small>Solenoide</small></td><td>Eléctrico, normalmente 24 V CC; monoestable (con resorte) o biestable (dos bobinas, memoria)</td></tr></table>
        <h4>Componentes de una instalación neumática</h4>
        <ol><li><b>Compresor</b> con estanque, presostato y purga de condensado.</li><li><b>Unidad FRL</b>: filtro (agua y partículas), regulador de presión con manómetro y lubricador (si los equipos lo piden).</li><li><b>Válvulas</b> direccionales, de bloqueo (antirretorno, selectora O, simultaneidad Y) y de caudal.</li><li><b>Actuadores</b>: cilindros de simple y doble efecto, pinzas, motores neumáticos.</li></ol>
        <h4>Símbolos de componentes</h4>
        <table class="grid simb-tabla"><tr><th>Símbolo</th><th>Componente</th></tr>
        <tr><td>${CO.compresor}<small>Compresor</small></td><td>Triángulo <b>vacío</b> = aire (neumática). Apunta hacia afuera: entrega energía</td></tr>
        <tr><td>${CO.bomba}<small>Bomba hidráulica</small></td><td>Triángulo <b>relleno</b> = aceite (hidráulica)</td></tr>
        <tr><td>${CO.motorHid}<small>Motor hidráulico</small></td><td>Triángulo hacia adentro: recibe energía y da giro</td></tr>
        <tr><td>${CO.cilSimple}<small>Cilindro de simple efecto</small></td><td>Una conexión; vuelve por resorte</td></tr>
        <tr><td>${CO.cilDoble}<small>Cilindro de doble efecto</small></td><td>Dos conexiones: avanza y retrocede con aire o aceite</td></tr>
        <tr><td>${CO.sensorMag}<small>Sensor magnético</small></td><td>Detecta el imán del pistón a través de la camisa</td></tr>
        <tr><td>${CO.filtro}<small>Filtro</small></td><td>Retiene agua y partículas</td></tr>
        <tr><td>${CO.regulador}<small>Regulador de presión</small></td><td>Fija la presión de trabajo</td></tr>
        <tr><td>${CO.lubricador}<small>Lubricador</small></td><td>Agrega neblina de aceite al aire</td></tr>
        <tr><td>${CO.frl}<small>Unidad FRL</small></td><td>Filtro, regulador y lubricador en un solo bloque</td></tr>
        <tr><td>${CO.manometro}<small>Manómetro</small></td><td>Indica la presión</td></tr>
        <tr><td>${CO.antirretorno}<small>Antirretorno</small></td><td>Deja pasar en un solo sentido</td></tr>
        <tr><td>${CO.reguladorCaudal}<small>Regulador de caudal unidireccional</small></td><td>Estrangula en un sentido y deja libre el otro (por el antirretorno)</td></tr>
        <tr><td>${CO.limitadora}<small>Limitadora de presión</small></td><td>Se abre y descarga al estanque si la presión supera el ajuste del resorte</td></tr>
        <tr><td>${CO.deposito}<small>Estanque</small></td><td>Retorno del aceite (en hidráulica)</td></tr>
        <tr><td>${CO.escape}<small>Escape</small></td><td>Salida de aire al ambiente (en neumática)</td></tr></table>
        <p class="note">La velocidad de un cilindro se regula con reguladores de caudal unidireccionales que estrangulan el <b>escape</b>: el movimiento queda más parejo que estrangulando la entrada.</p>
        <h4>Electroneumática</h4>
        <ul><li>La electroválvula une la parte eléctrica con la neumática: la bobina se maneja con relés, contactores o una salida del PLC.</li>
          <li>La posición del cilindro se detecta con sensores magnéticos (reed o efecto Hall) montados en la camisa, o con finales de carrera.</li>
          <li>Las secuencias se escriben con letras: A+ B+ A− B− significa avanza A, avanza B, retrocede A, retrocede B. Cada movimiento lo autoriza el sensor del paso anterior.</li>
          <li>Si dos señales se pisan (una bobina sigue activa cuando la otra quiere cambiar), hay que cortar la señal con un relé de memoria o un paso del programa: es el problema de "señales permanentes".</li></ul>
        <h4>Hidráulica: componentes</h4>
        <ul><li><b>Bomba</b>: de engranajes (simple, barata), de paletas (silenciosa) o de pistones (alta presión). Genera caudal; la presión la pone la carga.</li>
          <li><b>Válvula limitadora de presión</b>: obligatoria, protege el circuito descargando al estanque.</li>
          <li><b>Válvulas direccionales</b> 4/3, antirretorno, de secuencia y reguladoras de caudal.</li>
          <li><b>Estanque, filtros y enfriador</b>: el aceite debe trabajar bajo unos 60 °C.</li>
          <li><b>Acumulador</b>: guarda energía; antes de intervenir hay que descargarlo.</li></ul>
        <h4>Fallas frecuentes</h4>
        <table class="grid"><tr><th>Síntoma</th><th>Causas probables</th></tr>
        <tr><td>Cilindro lento o sin fuerza</td><td>Presión baja, fugas, regulador de caudal muy cerrado, sellos gastados</td></tr>
        <tr><td>Electroválvula no conmuta</td><td>Bobina sin tensión o quemada (mide resistencia), presión de pilotaje insuficiente, válvula pegada por suciedad</td></tr>
        <tr><td>Agua en las líneas</td><td>Falta purgar el estanque o el filtro, no hay secador</td></tr>
        <tr><td>Bomba ruidosa (hidráulica)</td><td>Cavitación por filtro de succión tapado, aceite frío o bajo nivel, aire en el circuito</td></tr>
        <tr><td>Aceite muy caliente</td><td>Limitadora descargando todo el tiempo, enfriador sucio, aceite inadecuado</td></tr></table>
        <p class="warn">Antes de intervenir: corta la energía eléctrica con bloqueo, descarga la presión del circuito (y los acumuladores) y apoya o bloquea las cargas que puedan caer.</p>
        <p class="note">Para el motor del compresor o de la bomba usa Motores; la partida con presostato está en Esquemas de comandos.</p></section>`,
    },
    {
      id: 'redes', grupo: 'auto', icon: '📡', titulo: 'Comunicaciones industriales', sub: 'RS-485, Modbus, Ethernet e IIoT',
      html: () => `<section class="result">
        <h4>RS-485 (Modbus RTU)</h4>
        <ul><li>Bus de dos hilos (A y B, a veces D+ y D−) más la referencia común (GND o 0 V), con cable de par trenzado apantallado.</li>
          <li>Conexión en cadena (de equipo en equipo), <b>no en estrella</b>. Ramales cortos, de pocos metros.</li>
          <li>Resistencia de terminación de 120 Ω solo en los <b>dos extremos</b> del bus.</li>
          <li>Hasta 32 equipos (más con transceptores de baja carga) y hasta 1.200 m a baja velocidad.</li>
          <li>Todos con la misma configuración: velocidad, paridad y bits de parada (ej.: 9.600 8N1 o 19.200 8E1). Cada esclavo con una dirección distinta, de 1 a 247.</li>
          <li>La pantalla del cable a tierra en un solo punto.</li></ul>
        <h4>Modbus</h4>
        <table class="grid"><tr><th>Código</th><th>Función</th></tr>
        <tr><td>01 · 02</td><td>Leer coils · leer entradas discretas</td></tr><tr><td>03 · 04</td><td>Leer registros de retención · de entrada</td></tr>
        <tr><td>05 · 06</td><td>Escribir un coil · un registro</td></tr><tr><td>15 · 16</td><td>Escribir varios coils · varios registros</td></tr></table>
        <p class="note">Modbus RTU va por RS-485 con un maestro que pregunta y esclavos que responden. Modbus TCP va por Ethernet al puerto 502 y la dirección del equipo es su IP. Para pasar las direcciones del manual a la trama usa la calculadora Direcciones IP y Modbus. Los inversores FV de más de 5 kW (o 20 kW sumando varios) deben tener comunicación Modbus (RGR N°02/2024).</p>
        <h4>Si no comunica, revisa en este orden</h4>
        <ol><li>A y B no invertidos (prueba cruzándolos: no daña nada).</li><li>Misma velocidad, paridad y bits de parada en todos.</li><li>Dirección del esclavo correcta y sin repetir.</li><li>Terminaciones de 120 Ω solo en los extremos (mide ~60 Ω entre A y B con todo apagado).</li><li>Referencia común conectada y pantalla a tierra en un punto.</li><li>Registro bien direccionado (el desfase de 1).</li></ol>
        <h4>Ethernet industrial</h4>
        <ul><li>Protocolos: Profinet (Siemens), EtherNet/IP (Allen-Bradley), Modbus TCP (abierto, casi todas las marcas).</li>
          <li>Cable Cat 5e o Cat 6, máximo 100 m por tramo entre switch y equipo. En tableros con variadores usa cable apantallado y switch industrial (riel DIN, 24 V).</li>
          <li>Norma de colores T568B (la más usada): blanco-naranjo, naranjo, blanco-verde, azul, blanco-azul, verde, blanco-café, café. T568A cambia el par naranjo por el verde. Con los dos extremos iguales el cable es directo.</li></ul>
        <h4>IIoT: llevar datos a la nube</h4>
        <ul><li>Un microcontrolador con WiFi (ESP32, ESP8266) o un gateway lee sensores o un equipo Modbus y publica los datos.</li>
          <li><b>MQTT</b> es el protocolo más usado: los equipos publican en un tema (topic, ej.: planta/bomba1/corriente) en un servidor (broker), y los paneles o aplicaciones se suscriben a ese tema. Es liviano y funciona con mala conexión.</li>
          <li>Plataformas de paneles: Ubidots, ThingSpeak, Node-RED, Grafana, entre otras.</li>
          <li>Para controlar desde la nube, el equipo se suscribe a un tema de comandos. Las acciones de seguridad (paros, enclavamientos) siempre quedan en terreno, nunca dependen de internet.</li></ul>
        <h4>Seguridad de la red</h4>
        <ul><li>Separa la red de la planta (OT) de la red de oficina e internet.</li><li>Cambia las claves de fábrica de PLC, HMI, routers y cámaras.</li><li>No expongas un PLC directo a internet: usa VPN.</li><li>Anota en un listado la IP, máscara y función de cada equipo.</li></ul></section>`,
    },
  ];
}
