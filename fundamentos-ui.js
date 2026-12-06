// Fichas y calculadoras de fundamentos de corriente continua y alterna. Mismo formato que CALCS y REFS.
import * as FU from './fundamentos.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Ω con prefijo: 4.700 → 4,7 kΩ
const conPrefijo = (fmt, x, u = 'Ω') => {
  if (x == null || !Number.isFinite(x)) return '–';
  const a = Math.abs(x);
  if (a >= 1e6) return `${fmt(x / 1e6, 3)} M${u}`;
  if (a >= 1e3) return `${fmt(x / 1e3, 3)} k${u}`;
  if (a > 0 && a < 1e-3) return `${fmt(x * 1e6, 3)} µ${u}`;
  if (a > 0 && a < 1) return `${fmt(x * 1e3, 3)} m${u}`;
  return `${fmt(x, 3)} ${u}`;
};

function resistenciaSVG(colores, tol) {
  const c = (n) => FU.COLORES.find((x) => x[0] === n)?.[4] || 'transparent';
  const bandas = [...colores, ...(tol ? [tol] : [])];
  const xs = bandas.map((_, i) => (i === bandas.length - 1 && tol ? 150 : 62 + i * 18));
  return `<svg viewBox="0 0 220 60" class="resistor" role="img" aria-label="Resistencia con bandas ${esc(bandas.join(', '))}">
    <line x1="0" y1="30" x2="40" y2="30" stroke="#888" stroke-width="3"/><line x1="180" y1="30" x2="220" y2="30" stroke="#888" stroke-width="3"/>
    <rect x="40" y="12" width="140" height="36" rx="16" fill="#e8d3a8" stroke="#a88f5f"/>
    ${bandas.map((b, i) => `<rect x="${xs[i]}" y="12" width="10" height="36" fill="${c(b)}" stroke="rgba(0,0,0,.25)"/>`).join('')}</svg>`;
}

const opColor = (filtro) => FU.COLORES.filter(filtro).map(([n]) => [n, n]);

export function calcsFundamentos({ fmt, ok }) {
  return [
    {
      id: 'serie-paralelo', grupo: 'teoria', icon: 'Ω', titulo: 'Resistencias en serie y paralelo', sub: 'Equivalente, divisor de tensión y de corriente',
      fields: [
        { id: 'R', label: 'Resistencias (Ω)', type: 'text', placeholder: '100 220 4,7k', hint: 'Sepáralas con espacio o punto y coma. Acepta k y M: 4,7k = 4.700 Ω, 1M = 1.000.000 Ω.' },
        { id: 'modo', label: 'Conexión', type: 'seg', options: [['serie', 'Serie'], ['paralelo', 'Paralelo']], def: 'serie' },
        { id: 'V', label: 'Tensión aplicada (V), opcional' },
      ],
      nota: 'En serie la corriente es la misma y las tensiones se reparten (divisor de tensión). En paralelo la tensión es la misma y las corrientes se reparten (divisor de corriente).',
      ejemplo: { R: '100 220 330', modo: 'serie', V: '12' }, ejemploTxt: 'Tres resistencias de 100, 220 y 330 Ω en serie a 12 V.',
      calc(v) {
        const R = FU.leerLista(v.R);
        const r = FU.serieParalelo({ R, modo: v.modo, V: v.V });
        if (!r) return null;
        return `<div class="big">${conPrefijo(fmt, r.Req)}</div>
          <p class="formula">${v.modo === 'serie' ? 'Req = R1 + R2 + … + Rn' : '1 / Req = 1 / R1 + 1 / R2 + … + 1 / Rn'}</p>
          ${r.ramas ? `<table class="kv"><tr><td>Corriente total</td><td>${conPrefijo(fmt, r.I, 'A')}</td></tr><tr><td>Potencia total</td><td>${conPrefijo(fmt, r.P, 'W')}</td></tr></table>
          <table class="grid"><tr><th>R</th><th>V</th><th>I</th><th>P</th></tr>${r.ramas.map((x) => `<tr><td>${conPrefijo(fmt, x.R)}</td><td>${fmt(x.V, 3)} V</td><td>${conPrefijo(fmt, x.I, 'A')}</td><td>${conPrefijo(fmt, x.P, 'W')}</td></tr>`).join('')}</table>
          <p class="note">${v.modo === 'serie' ? 'La suma de las tensiones de cada resistencia es igual a la tensión aplicada (ley de voltajes de Kirchhoff). La resistencia mayor se lleva la mayor tensión.' : 'La suma de las corrientes de cada rama es igual a la corriente total (ley de corrientes de Kirchhoff). La equivalente siempre es menor que la menor de las resistencias.'}</p>` : ''}
          <p class="note">Comprueba que cada resistencia aguante su potencia: elige una de potencia nominal al menos el doble de la calculada.</p>`;
      },
    },
    {
      id: 'codigo-colores', grupo: 'teoria', icon: '🌈', titulo: 'Código de colores de resistencias', sub: '4 y 5 bandas · IEC 60062',
      fields: [
        { id: 'modo', label: 'Quiero', type: 'seg', options: [['leer', 'Leer los colores'], ['buscar', 'Saber los colores de un valor']], def: 'leer' },
        { id: 'bandas', label: 'Bandas', type: 'seg', options: [['4', '4 bandas'], ['5', '5 bandas (precisión)']], def: '4' },
        { id: 'b1', label: '1.ª banda (cifra)', type: 'select', options: opColor((c) => c[1] != null && c[1] > 0), def: 'Amarillo', show: (v) => v.modo !== 'buscar' },
        { id: 'b2', label: '2.ª banda (cifra)', type: 'select', options: opColor((c) => c[1] != null), def: 'Violeta', show: (v) => v.modo !== 'buscar' },
        { id: 'b3', label: '3.ª banda (cifra)', type: 'select', options: opColor((c) => c[1] != null), def: 'Negro', show: (v) => v.modo !== 'buscar' && v.bandas === '5' },
        { id: 'mult', label: 'Multiplicador', type: 'select', options: FU.COLORES.filter((c) => c[2] <= 1e9).map(([n, , m]) => [n, `${n} · × ${fmt(m, 2)}`]), def: 'Rojo', show: (v) => v.modo !== 'buscar' },
        { id: 'tol', label: 'Tolerancia', type: 'select', options: FU.COLORES.filter((c) => c[3] != null).map(([n, , , t]) => [n, `${n} · ± ${fmt(t, 2)} %`]), def: 'Dorado', show: (v) => v.modo !== 'buscar' },
        { id: 'R', label: 'Valor (Ω)', type: 'text', placeholder: '4,7k', hint: 'Acepta k y M.', show: (v) => v.modo === 'buscar' },
      ],
      nota: 'La banda de tolerancia (dorada o plateada en las de carbón, café en las de precisión) va separada de las otras: empieza a leer por el otro extremo.',
      ejemplo: { modo: 'leer', bandas: '4', b1: 'Amarillo', b2: 'Violeta', mult: 'Rojo', tol: 'Dorado' }, ejemploTxt: 'Amarillo, violeta, rojo y dorado.',
      calc(v) {
        const n = Number(v.bandas) || 4;
        if (v.modo === 'buscar') {
          const R = FU.leerValor(v.R || '');
          const r = FU.valorAColor(R, n);
          if (!r) return R ? '<p class="warn">Ese valor no se puede marcar con colores.</p>' : null;
          const e12 = FU.comercial(R, FU.E12); const e24 = FU.comercial(R, FU.E24);
          return `<div class="big">${r.colores.join(' · ')}</div>${resistenciaSVG(r.colores, n === 5 ? 'Café' : 'Dorado')}
            <table class="kv"><tr><td>Valor marcado</td><td>${conPrefijo(fmt, r.R)}${r.exacto ? '' : ' (redondeado)'}</td></tr>
            <tr><td>Comercial más cercano E12 (± 10 %)</td><td>${conPrefijo(fmt, e12)}</td></tr><tr><td>Comercial más cercano E24 (± 5 %)</td><td>${conPrefijo(fmt, e24)}</td></tr></table>`;
        }
        const r = FU.colorAValor({ bandas: n, b1: v.b1, b2: v.b2, b3: v.b3, mult: v.mult, tol: v.tol });
        if (!r) return null;
        const cols = n === 5 ? [v.b1, v.b2, v.b3, v.mult] : [v.b1, v.b2, v.mult];
        return `<div class="big">${conPrefijo(fmt, r.R)}${r.tol != null ? ` ± ${fmt(r.tol, 2)} %` : ''}</div>${resistenciaSVG(cols, v.tol)}
          ${r.tol != null ? `<table class="kv"><tr><td>Rango aceptable</td><td>${conPrefijo(fmt, r.R * (1 - r.tol / 100))} a ${conPrefijo(fmt, r.R * (1 + r.tol / 100))}</td></tr></table>` : ''}
          <p class="note">Mídela con el multímetro fuera del circuito: conectada, las otras piezas en paralelo cambian la lectura.</p>`;
      },
    },
    {
      id: 'rlc', grupo: 'teoria', icon: '〰️', titulo: 'Impedancia y circuitos RLC', sub: 'XL, XC, Z, ángulo, potencias y resonancia',
      fields: [
        { id: 'conexion', label: 'Conexión', type: 'seg', options: [['serie', 'Serie'], ['paralelo', 'Paralelo']], def: 'serie' },
        { id: 'R', label: 'Resistencia R (Ω)' },
        { id: 'L', label: 'Inductancia L (mH)' },
        { id: 'C', label: 'Capacidad C (µF)' },
        { id: 'f', label: 'Frecuencia (Hz)', def: '50' },
        { id: 'V', label: 'Tensión aplicada (V rms), opcional', def: '220' },
      ],
      nota: 'Deja en blanco el elemento que no está. La reactancia de la bobina sube con la frecuencia y la del condensador baja.',
      ejemplo: { conexion: 'serie', R: '30', L: '127', C: '', f: '50', V: '220' }, ejemploTxt: 'Bobina de 127 mH con 30 Ω de resistencia (como un motor pequeño) a 220 V.',
      calc(v) {
        const r = FU.rlc({ R: v.R || 0, L: (v.L || 0) / 1000, C: (v.C || 0) / 1e6, f: v.f || 50, V: v.V, conexion: v.conexion });
        if (!r) return null;
        return `<div class="big">Z = ${conPrefijo(fmt, r.Z)} ∠ ${fmt(r.phi, 1)}°</div>
          <table class="kv">${r.XL ? `<tr><td>XL = 2πfL</td><td>${conPrefijo(fmt, r.XL)}</td></tr>` : ''}${r.XC ? `<tr><td>XC = 1 / (2πfC)</td><td>${conPrefijo(fmt, r.XC)}</td></tr>` : ''}
          <tr><td>Forma rectangular</td><td>${fmt(r.Zr, 3)} ${r.Zx >= 0 ? '+' : '−'} j${fmt(Math.abs(r.Zx), 3)} Ω</td></tr>
          <tr><td>Factor de potencia cos φ</td><td>${fmt(r.fp, 3)} (${r.tipo})</td></tr>
          ${r.I != null ? `<tr><td>Corriente</td><td>${conPrefijo(fmt, r.I, 'A')}</td></tr><tr><td>P · Q · S</td><td>${fmt(r.P, 1)} W · ${fmt(r.Q, 1)} VAr · ${fmt(r.S, 1)} VA</td></tr>` : ''}
          ${r.VR != null ? `<tr><td>Tensión en R · L · C</td><td>${fmt(r.VR, 1)} · ${fmt(r.VL, 1)} · ${fmt(r.VC, 1)} V</td></tr>` : ''}
          ${r.IR != null ? `<tr><td>Corriente en R · L · C</td><td>${fmt(r.IR, 3)} · ${fmt(r.IL, 3)} · ${fmt(r.IC, 3)} A</td></tr>` : ''}
          ${r.f0 ? `<tr><td>Frecuencia de resonancia f0 = 1 / (2π√LC)</td><td>${fmt(r.f0, 2)} Hz</td></tr>` : ''}</table>
          <p class="formula">${v.conexion === 'serie' ? 'Z = √(R² + (XL − XC)²)' : '1/Z = √((1/R)² + (1/XC − 1/XL)²)'}<br>φ = arctan(X / R) · cos φ = R / Z</p>
          ${r.VR != null && (r.VL > (v.V || 0) || r.VC > (v.V || 0)) ? '<p class="warn">En serie, cerca de la resonancia la tensión en la bobina o el condensador puede ser mayor que la de la red: elige condensadores con tensión suficiente.</p>' : ''}
          <p class="note">Ángulo positivo: la corriente se atrasa (carga inductiva, como motores y transformadores). Negativo: se adelanta (capacitiva). Para corregir el factor de potencia usa Corriente y potencia o Condensador para el motor.</p>`;
      },
    },
    {
      id: 'estrella-triangulo', grupo: 'teoria', icon: '🔺', titulo: 'Estrella y triángulo', sub: 'Conversión Y ↔ Δ y cargas trifásicas',
      fields: [
        { id: 'modo', label: 'Calcular', type: 'seg', options: [['carga', 'Carga trifásica'], ['conv', 'Convertir Y ↔ Δ']], def: 'carga' },
        { id: 'conexion', label: 'Conexión de la carga', type: 'seg', options: [['estrella', 'Estrella (Y)'], ['triangulo', 'Triángulo (Δ)']], def: 'estrella', show: (v) => v.modo !== 'conv' },
        { id: 'VL', label: 'Tensión entre fases (V)', def: '380', show: (v) => v.modo !== 'conv' },
        { id: 'Z', label: 'Impedancia de cada fase (Ω)', show: (v) => v.modo !== 'conv' },
        { id: 'fp', label: 'Factor de potencia (cos φ)', def: '1', show: (v) => v.modo !== 'conv' },
        { id: 'desde', label: 'Tengo', type: 'seg', options: [['delta', 'Triángulo (Rab, Rbc, Rca)'], ['estrella', 'Estrella (Ra, Rb, Rc)']], def: 'delta', show: (v) => v.modo === 'conv' },
        { id: 'r1', label: 'Primera (Ω)', show: (v) => v.modo === 'conv' }, { id: 'r2', label: 'Segunda (Ω)', show: (v) => v.modo === 'conv' }, { id: 'r3', label: 'Tercera (Ω)', show: (v) => v.modo === 'conv' },
      ],
      ejemplo: { modo: 'carga', conexion: 'estrella', VL: '380', Z: '22', fp: '1' }, ejemploTxt: 'Calefactor trifásico de 22 Ω por fase en estrella a 380 V.',
      calc(v) {
        if (v.modo === 'conv') {
          const R = [v.r1, v.r2, v.r3];
          if (R.some((x) => !(x > 0))) return null;
          const r = v.desde === 'delta' ? FU.deltaAEstrella(R) : FU.estrellaADelta(R);
          const nombres = v.desde === 'delta' ? ['Ra', 'Rb', 'Rc'] : ['Rab', 'Rbc', 'Rca'];
          return `<div class="big">${r.map((x) => conPrefijo(fmt, x)).join(' · ')}</div>
            <table class="kv">${r.map((x, i) => `<tr><td>${nombres[i]}</td><td>${conPrefijo(fmt, x)}</td></tr>`).join('')}</table>
            <p class="formula">${v.desde === 'delta' ? 'Ra = Rab · Rca / (Rab + Rbc + Rca)' : 'Rab = (Ra·Rb + Rb·Rc + Rc·Ra) / Rc'}</p>
            <p class="note">Con las tres iguales: R estrella = R triángulo / 3. Sirve para simplificar redes de resistencias que no están ni en serie ni en paralelo (por ejemplo un puente).</p>`;
        }
        const r = FU.cargaTrifasica({ VL: v.VL, Z: v.Z, fp: v.fp ?? 1, conexion: v.conexion });
        if (!r) return null;
        const otra = FU.cargaTrifasica({ VL: v.VL, Z: v.Z, fp: v.fp ?? 1, conexion: v.conexion === 'estrella' ? 'triangulo' : 'estrella' });
        return `<div class="big">${fmt(r.IL, 2)} A de línea · ${fmt(r.P / 1000, 2)} kW</div>
          <table class="kv"><tr><td>Tensión en cada fase de la carga</td><td>${fmt(r.Vf, 1)} V</td></tr>
          <tr><td>Corriente de fase</td><td>${fmt(r.If, 2)} A</td></tr><tr><td>Corriente de línea</td><td>${fmt(r.IL, 2)} A</td></tr>
          <tr><td>P · Q · S</td><td>${fmt(r.P / 1000, 2)} kW · ${fmt(r.Q / 1000, 2)} kVAr · ${fmt(r.S / 1000, 2)} kVA</td></tr>
          <tr><td>La misma carga en ${v.conexion === 'estrella' ? 'triángulo' : 'estrella'}</td><td>${fmt(otra.IL, 2)} A · ${fmt(otra.P / 1000, 2)} kW</td></tr></table>
          <p class="formula">Estrella: VL = √3 · Vf · IL = If<br>Triángulo: VL = Vf · IL = √3 · If<br>P = √3 · VL · IL · cos φ</p>
          <p class="note">La misma carga conectada en triángulo consume 3 veces más que en estrella. Por eso la partida estrella-triángulo reduce la corriente de partida a un tercio, y por eso un motor 220/380 V en red de 380 V va en estrella (si se conecta en triángulo se quema).</p>`;
      },
    },
  ];
}

export function refsFundamentos({ ref }) {
  return [
    {
      id: 'ficha-cc', grupo: 'teoria', icon: '📖', titulo: 'Ficha: corriente continua', sub: 'Magnitudes, Ohm, Kirchhoff, Thevenin y medición',
      html: () => `<section class="result">
        <h4>Magnitudes eléctricas</h4>
        <table class="grid"><tr><th>Magnitud</th><th>Símbolo</th><th>Unidad</th><th>Qué es</th></tr>
        <tr><td>Tensión</td><td>V, U</td><td>volt (V)</td><td>Diferencia de potencial: lo que empuja a los electrones</td></tr>
        <tr><td>Corriente</td><td>I</td><td>ampere (A)</td><td>Cantidad de carga que pasa por segundo</td></tr>
        <tr><td>Resistencia</td><td>R</td><td>ohm (Ω)</td><td>Oposición al paso de la corriente</td></tr>
        <tr><td>Potencia</td><td>P</td><td>watt (W)</td><td>Energía por segundo: P = V · I</td></tr>
        <tr><td>Energía</td><td>E</td><td>joule (J), kWh</td><td>Potencia por tiempo: 1 kWh = 1.000 W durante 1 hora</td></tr>
        <tr><td>Carga</td><td>Q</td><td>coulomb (C), Ah</td><td>Capacidad de una batería: 1 Ah = 3.600 C</td></tr></table>
        <h4>Prefijos</h4>
        <table class="grid"><tr><th>Prefijo</th><th>Símbolo</th><th>Factor</th><th>Ejemplo</th></tr>
        <tr><td>mega</td><td>M</td><td>10⁶ = 1.000.000</td><td>Aislación de 500 MΩ</td></tr><tr><td>kilo</td><td>k</td><td>10³ = 1.000</td><td>4,7 kΩ = 4.700 Ω</td></tr>
        <tr><td>mili</td><td>m</td><td>10⁻³ = 0,001</td><td>30 mA = 0,03 A</td></tr><tr><td>micro</td><td>µ</td><td>10⁻⁶</td><td>Condensador de 25 µF</td></tr>
        <tr><td>nano</td><td>n</td><td>10⁻⁹</td><td>100 nF = 0,1 µF</td></tr></table>
        <h4>Leyes fundamentales</h4>
        <ul><li><b>Ley de Ohm:</b> V = I · R. Con dos datos se obtiene el tercero.</li>
          <li><b>Potencia:</b> P = V · I = I² · R = V² / R. Las pérdidas en un cable crecen con el cuadrado de la corriente.</li>
          <li><b>Resistencia de un conductor:</b> R = ρ · L / S. Cobre ρ ≈ 0,0172 Ω·mm²/m a 20 °C; sube cerca de 0,4 % por cada °C.</li>
          <li><b>Ley de voltajes de Kirchhoff (LVK):</b> en un camino cerrado (malla), la suma de las subidas de tensión es igual a la suma de las caídas.</li>
          <li><b>Ley de corrientes de Kirchhoff (LCK):</b> en un nodo, lo que entra es igual a lo que sale.</li></ul>
        <h4>Métodos de análisis</h4>
        <ul><li><b>Circuitos mixtos:</b> se reducen por bloques: primero los grupos en serie o en paralelo más internos, hasta llegar a una sola resistencia; luego se vuelve atrás repartiendo tensiones y corrientes.</li>
          <li><b>Mallas:</b> se asigna una corriente a cada malla y se escribe la LVK en cada una. Queda un sistema de ecuaciones con tantas incógnitas como mallas.</li>
          <li><b>Nodos:</b> se elige un nodo de referencia (0 V) y se escribe la LCK en cada uno de los demás, con sus tensiones como incógnitas.</li>
          <li><b>Thevenin:</b> cualquier red vista desde dos bornes se reemplaza por una fuente Vth en serie con Rth. Vth es la tensión en vacío entre los bornes; Rth es la resistencia entre ellos con las fuentes de tensión en cortocircuito y las de corriente abiertas.</li>
          <li><b>Norton:</b> lo mismo con una fuente de corriente IN = Vth / Rth en paralelo con Rth.</li>
          <li><b>Máxima transferencia de potencia:</b> la carga recibe la mayor potencia cuando su resistencia es igual a Rth.</li></ul>
        <h4>Medir con el multímetro</h4>
        <table class="grid"><tr><th>Medir</th><th>Cómo se conecta</th><th>Cuidado</th></tr>
        <tr><td>Tensión</td><td>En paralelo con el elemento</td><td>Elige V⎓ o V~ según corresponda</td></tr>
        <tr><td>Corriente</td><td>En serie (abriendo el circuito), o con pinza amperimétrica sin abrir</td><td>Nunca en paralelo con la fuente: es un cortocircuito y quema el fusible del instrumento</td></tr>
        <tr><td>Resistencia y continuidad</td><td>Con el circuito sin tensión y la pieza aislada</td><td>Descarga los condensadores antes</td></tr></table>
        <p class="note">Usa un instrumento de la categoría adecuada al punto donde mides: CAT III en tableros e instalación fija, CAT IV en el empalme y el medidor. Antes de confiar en que no hay tensión, prueba el instrumento en una fuente conocida.</p>
        ${ref('Las mediciones de verificación de la instalación están en el RIC N°19 (ver Informes de verificación).')}</section>`,
    },
    {
      id: 'ficha-ca', grupo: 'teoria', icon: '📖', titulo: 'Ficha: corriente alterna', sub: 'Senoidal, fasores, potencias y trifásico',
      html: () => {
        const o = FU.onda({ Vrms: 220, f: 50 });
        return `<section class="result">
        <h4>La onda senoidal</h4>
        <ul><li>v(t) = Vp · sen(ω · t + φ), con ω = 2π · f. En Chile f = 50 Hz, así que un ciclo dura 20 ms y ω ≈ 314 rad/s.</li>
          <li><b>Valor eficaz (rms):</b> el que produce el mismo calor que una corriente continua del mismo valor. Es el que miden los multímetros y el que se usa en los cálculos: 220 V es eficaz.</li>
          <li><b>Valor peak:</b> Vp = √2 · Vrms. Para 220 V: ${Math.round(o.Vp)} V peak y ${Math.round(o.Vpp)} V peak a peak. La aislación de los equipos debe soportar el peak.</li>
          <li><b>Valor medio</b> de media onda: 0,637 · Vp (${Math.round(o.Vmed)} V). El de una onda completa es cero.</li>
          <li><b>Desfase:</b> ángulo entre la tensión y la corriente. En una resistencia están en fase; en una bobina la corriente se atrasa 90°; en un condensador se adelanta 90°.</li></ul>
        <h4>Elementos en alterna</h4>
        <table class="grid"><tr><th>Elemento</th><th>Oposición</th><th>Fórmula</th><th>Con la frecuencia</th></tr>
        <tr><td>Resistencia</td><td>R</td><td>—</td><td>No cambia</td></tr>
        <tr><td>Bobina</td><td>Reactancia inductiva XL</td><td>XL = 2π · f · L</td><td>Aumenta</td></tr>
        <tr><td>Condensador</td><td>Reactancia capacitiva XC</td><td>XC = 1 / (2π · f · C)</td><td>Disminuye</td></tr></table>
        <ul><li><b>Impedancia</b> Z = R + jX, módulo √(R² + X²). La ley de Ohm sigue valiendo: V = I · Z.</li>
          <li><b>Admitancia</b> Y = 1 / Z = G + jB (conductancia y susceptancia), cómoda para circuitos en paralelo.</li>
          <li><b>Resonancia:</b> cuando XL = XC, a f0 = 1 / (2π√LC). En serie la impedancia es mínima (solo R) y la corriente máxima; en paralelo la impedancia es máxima.</li></ul>
        <h4>Fasores</h4>
        <p>Una magnitud senoidal se representa como un vector con su valor eficaz y su ángulo: 220 ∠ 0° V. Para sumar se usa la forma rectangular (a + jb); para multiplicar y dividir, la polar (módulo ∠ ángulo).</p>
        <h4>Triángulo de potencias</h4>
        <ul><li><b>Activa P</b> (W): la que se transforma en trabajo o calor. P = V · I · cos φ.</li>
          <li><b>Reactiva Q</b> (VAr): la que va y vuelve para formar campos magnéticos o eléctricos. Q = V · I · sen φ.</li>
          <li><b>Aparente S</b> (VA): la que deben soportar cables y transformadores. S = V · I = √(P² + Q²).</li>
          <li><b>Factor de potencia</b> cos φ = P / S. Con un cos φ bajo circula más corriente para la misma potencia útil; se corrige con condensadores.</li></ul>
        <h4>Sistemas trifásicos</h4>
        <ul><li>Tres tensiones iguales desfasadas 120°. En Chile: 380 V entre fases y 220 V entre fase y neutro (380 / √3).</li>
          <li><b>Secuencia de fases</b> (L1-L2-L3): define el sentido de giro de los motores. Se comprueba con un secuencímetro.</li>
          <li><b>Estrella (Y):</b> cada carga entre fase y neutro. VL = √3 · Vf, IL = If. Si la carga está equilibrada, por el neutro no circula corriente.</li>
          <li><b>Triángulo (Δ):</b> cada carga entre dos fases. VL = Vf, IL = √3 · If. No usa neutro.</li>
          <li><b>Potencia:</b> P = √3 · VL · IL · cos φ, en estrella y en triángulo.</li>
          <li><b>Carga desequilibrada en estrella:</b> el neutro lleva la diferencia. Si el neutro se corta, las tensiones de fase se desbalancean y pueden quemar equipos de 220 V. Por eso el neutro se corta junto con las fases y nunca por separado.</li></ul>
        <p class="note">Calculadoras relacionadas: Impedancia y circuitos RLC, Estrella y triángulo, y Corriente y potencia.</p>
        ${ref('Tensiones nominales de la red de distribución en el RIC N°01 (empalmes). Colores de las fases en el RIC N°04, 5.32.')}</section>`;
      },
    },
  ];
}
