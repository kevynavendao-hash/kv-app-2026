import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../esquemas.js';
import * as D from '../esquemas-dibujos.js';
import { hoja, HILOS } from '../esquemas-svg.js';
import { rutaEsquemas, esquemaPlegado, esquemaDeGuia } from '../esquemas-ui.js';
import { GUIAS_MEDICION } from '../guias-medicion.js';
import { TIPOS_INFORME } from '../verificacion.js';
import { ZONAS } from '../zonas.js';
import { centrosMaximos } from '../calc.js';
import { MANUAL, seccionAyuda } from '../manual.js';

const RAIZ = new URL('../', import.meta.url);
const leer = (f) => fs.readFileSync(new URL(f, RAIZ), 'utf8');
const app = leer('app.js');
const una = E.esquemaPorId;
const ids = E.ESQUEMAS.map((e) => e.id);
const dibujos = E.ESQUEMAS.flatMap((e) => e.dibujos.map(([, f]) => [e, f]));

test('Los esquemas cubren los cinco grupos pedidos y cada ficha está completa', () => {
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual([...new Set(E.ESQUEMAS.map((e) => e.grupo))], E.GRUPOS_ESQUEMAS.map((g) => g.id));
  assert.deepEqual(ids, ['interruptor-simple', 'interruptor-doble', 'escalera', 'sensor-movimiento', 'fotocelda', 'fotocelda-contactor', 'enchufes',
    'medir-aislacion', 'medir-tierra', 'medir-bucle', 'medir-diferencial', 'transmisor-2h', 'transmisor-3h', 'transmisor-4h',
    'transferencia-manual', 'transferencia-auto', 'cargador-modo3', 'cctv-poe']);
  for (const e of E.ESQUEMAS) {
    for (const k of ['icon', 'titulo', 'sub', 'claves', 'resumen']) assert.ok(e[k], `${e.id}: falta ${k}`);
    assert.ok(e.dibujos.length && e.notas.length >= 5 && e.calcs.length, e.id);
    // Las de medición toman los pasos de la guía de los informes; las demás traen los suyos
    if (e.guia) assert.ok(!e.pasos && !e.prueba, `${e.id}: los pasos están en guias-medicion.js`);
    else assert.ok(e.pasos.length >= 3 && e.prueba.length >= 3, e.id);
  }
});

test('Cada dibujo es un SVG completo, con su descripción', () => {
  assert.equal(new Set(dibujos.map(([, f]) => f)).size, Object.keys(D).filter((k) => k.startsWith('dibujo')).length, 'hay dibujos sin ficha');
  for (const [e, f] of dibujos) {
    const s = hoja(f());
    assert.match(s, /^<svg [^>]*viewBox="0 0 400 \d+"[^>]*role="img" aria-label="[^"]{40,}"/, e.id);
    assert.doesNotMatch(s, /NaN|undefined|null|\[object/, e.id);
    for (const t of ['g', 'text', 'svg']) assert.equal(s.split(`<${t}`).filter((x) => /^[ >]/.test(x)).length, s.split(`</${t}>`).length - 1, `${e.id}: <${t}> sin cerrar`);
  }
  // Para compartir lleva el título y dice de dónde sale
  const comp = hoja(D.dibujoSimple(), { titulo: 'Interruptor simple (9/12)' });
  assert.match(comp, /Interruptor simple \(9\/12\)/); assert.match(comp, /Calculadoras RIC/);
});

test('Los conductores van con los colores del RIC N°04, 5.32, y el verde solo es protección (RIC N°04, 5.33)', () => {
  const tono = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return { r, g, b }; };
  const [azul, negro, rojo, blanco] = ['F1', 'F2', 'F3', 'N'].map((k) => tono(HILOS[k].c));
  assert.ok(azul.b > azul.r + 60 && azul.b > azul.g + 60);
  assert.ok(Math.max(negro.r, negro.g, negro.b) < 60);
  assert.ok(rojo.r > rojo.g + 90 && rojo.r > rojo.b + 90);
  assert.ok(Math.min(blanco.r, blanco.g, blanco.b) > 240);
  assert.equal(HILOS.F.c, HILOS.F1.c);
  // VERDE es la punta del instrumento que va a la protección
  for (const [k, { c }] of Object.entries(HILOS)) {
    const { r, g, b } = tono(c);
    assert.equal(g > r + 30 && g > b + 30, ['PE', 'VERDE'].includes(k), `${k} ${c}`);
  }
});

test('Cada nota cita pliego y punto, o dice que es analogía, criterio o ayuda de la app', () => {
  const punto = /RIC N°\d\d, (?:tabla |anexo |sección )?\d/;
  const etiqueta = /^(Analogía|Criterio|En la app): /;
  for (const e of E.ESQUEMAS) {
    for (const t of e.notas) assert.ok(etiqueta.test(t) || (punto.test(t) && /^[A-ZÁÉÍÓÚÑ][^:.(<]{1,45}: /.test(t)), `${e.id}: «${t.slice(0, 70)}»`);
    assert.equal(new Set(e.notas).size, e.notas.length, `${e.id}: nota repetida`);
    if (e.alcance) assert.match(e.alcance, /^Criterio: (?:el RIC no trata|ningún pliego del RIC trata)/, e.id);
    for (const t of [...e.notas, ...(e.alcance ? [e.alcance] : []), ...(e.prueba || []), ...(e.pasos || [])]) {
      // Ningún punto suelto: siempre con su pliego, así lo revisa citas.test.mjs
      const resto = t.replace(/RIC N°\d\d,(?: ?(?:y|a|o|en TN|en TT|tabla|anexo|nota|sección|,))*(?: ?\d+(?:\.\d+)+(?: [a-f]\b)?(?: ?(?:y|a|o|en TN|en TT|tabla|anexo|nota \d|,))*)+/g, '');
      assert.doesNotMatch(resto, /\d+\.\d+\.\d+/, `${e.id}: punto sin pliego en «${t.slice(0, 70)}»`);
      assert.doesNotMatch(t, /—|buena práctica/i, e.id);
    }
  }
});

test('Lo que el RIC exige está en la ficha y no como criterio', () => {
  const norma = (id) => una(id).notas.filter((t) => !/^Criterio/.test(t)).join(' ');
  // Tierra del generador: obligatoria, y en ferias 20 Ω, neutralización y corte del neutro
  for (const id of ['transferencia-manual', 'transferencia-auto']) {
    assert.match(norma(id), /Puesta a tierra del grupo: es obligatoria/);
    assert.match(norma(id), /jamás estén presentes a la vez/);
    assert.match(norma(id), /corta la fase y el neutro a la vez/);
  }
  for (const n of ['17.4.7.2', '17.4.2.3', '17.4.7.3', '17.4.2.4', '17.4.2.5']) assert.ok(norma('transferencia-manual').includes(n), n);
  assert.match(norma('transferencia-manual'), /tipo A o tipo B/);
  // Cargador: diferencial con las dos opciones completas y automático omnipolar
  assert.match(norma('cargador-modo3'), /tipo B, o tipo A de hasta 30 mA más un equipo que desconecte ante una fuga de corriente continua mayor a 6 mA/);
  assert.match(norma('cargador-modo3'), /omnipolar/);
  // Clase del diferencial completa, con las cargas no lineales que nombra el RIC
  for (const id of ['interruptor-simple', 'fotocelda-contactor', 'enchufes', 'medir-diferencial', 'transferencia-manual', 'transferencia-auto', 'cctv-poe']) {
    assert.match(norma(id), /A si la corriente de fuga puede no ser senoidal.* y de clase B si la carga puede no tener paso por cero \(RIC N°05, 7\.8\.3\)/, id);
    assert.match(norma(id), /iluminación LED y los sistemas informáticos son cargas no lineales \(RIC N°03, 6\.4\.3\)/, id);
  }
  // El mando de la fotocelda con contactor va en su propio circuito de 10 A
  assert.match(norma('fotocelda-contactor'), /circuito independiente, con protección de 10 A como máximo \(RIC N°02, 6\.2\.15\)/);
  assert.match(una('fotocelda-contactor').pasos[0], /automático de 10 A como máximo/);
  assert.match(hoja(D.dibujoFotoceldaContactor()), /10 A máximo/);
  for (const n of ['17.3.1', '17.3.2', '17.4.5.8']) assert.ok(norma('transferencia-manual').includes(n), n);
  // Intemperie: 10 mA para aparatos móviles o portátiles
  assert.match(norma('enchufes'), /10 mA o menos si el circuito alimenta aparatos móviles o portátiles, salvo que uses tensión extra baja/);
  assert.match(norma('sensor-movimiento'), /el interruptor en paralelo no es opcional/);
  // La calculadora del grupo muestra el mismo esquema: cita la misma regla
  assert.match(leer('calcs-respaldo.js'), /jamás estén presentes a la vez en la carga \(RIC N°02, 4\.25\.1\.9\)/);
  // El RIC no trata los transmisores ni las cámaras: se dice
  assert.deepEqual(E.ESQUEMAS.filter((e) => e.alcance).map((e) => e.id), ['transmisor-2h', 'transmisor-3h', 'transmisor-4h', 'cctv-poe']);
});

test('Los enchufes por circuito que dice la ficha salen de la misma cuenta que la calculadora', () => {
  assert.equal(centrosMaximos({ In: 16, V: 220, Pcentro: 250 }).n, 12);
  assert.ok(una('enchufes').notas.some((t) => t.includes('con 16 A en 220 V caben 12')));
});

test('Las guías de medición y sus esquemas se apuntan entre sí', () => {
  const conEsquema = Object.entries(GUIAS_MEDICION).filter(([, g]) => g.esquema);
  assert.deepEqual(conEsquema.map(([k]) => k).sort(), ['aislacion', 'diferencial', 'spt', 'zs']);
  for (const [k, g] of conEsquema) assert.equal(una(g.esquema)?.guia, k);
  assert.equal(E.ESQUEMAS.filter((e) => e.guia).length, conEsquema.length);
  // Los bornes del texto son los del dibujo
  const tierra = hoja(D.dibujoTierra62());
  const paso = GUIAS_MEDICION.spt.pasos.find((p) => /Conecta los bornes/.test(p));
  for (const b of ['E', 'ES', 'S', 'H']) { assert.ok(tierra.includes(`>${b}<`), b); assert.match(paso, new RegExp(`\\b${b}\\b`)); }
  assert.match(leer('verificacion-ui.js'), /G\.esquema \? esquemaDeGuia\(G\.esquema\)/);
});

test('Los enlaces de las fichas y los esquemas de las calculadoras existen', () => {
  const pantallas = new Set();
  for (const f of fs.readdirSync(RAIZ).filter((x) => x === 'app.js' || x.startsWith('calcs-') || x.endsWith('-ui.js'))) for (const m of leer(f).matchAll(/id: '([a-z0-9-]+)',(?: grupo: '[a-z-]+',)? icon:/g)) pantallas.add(m[1]);
  for (const e of E.ESQUEMAS) for (const [ruta, texto] of e.calcs) {
    const [id, sub] = ruta.split('?')[0].split('/');
    assert.ok(texto && pantallas.has(id), `${e.id} → ${ruta}`);
    if (id === 'zonas') assert.ok(ZONAS.some((z) => z.id === sub), ruta);
    if (id === 'esquemas') assert.ok(una(sub), ruta);
    if (id === 'verificacion' && sub) assert.ok(TIPOS_INFORME[ruta.split('tipo=')[1]], ruta);
  }
  const usados = [];
  for (const f of ['app.js', 'automatizacion-ui.js', ...fs.readdirSync(RAIZ).filter((x) => x.startsWith('calcs-'))]) for (const m of leer(f).matchAll(/esquemas: \[([^\]]*)\]/g)) usados.push(...[...m[1].matchAll(/'([a-z0-9-]+)'/g)].map((x) => x[1]));
  assert.deepEqual(usados.filter((id) => !una(id)), []);
  for (const id of ['transferencia-manual', 'transferencia-auto', 'cargador-modo3', 'cctv-poe']) assert.ok(usados.includes(id), id);
});

test('La pantalla está en Terreno, en el manual y guardada para usarse sin internet', () => {
  assert.match(app, /id === 'esquemas' \|\| id\.startsWith\('esquemas\/'\)/);
  assert.match(app, /id: 'terreno', titulo: '[^']+', ids: \[[^\]]*'esquemas'/);
  assert.equal(seccionAyuda('esquemas'), 'esquemas'); assert.equal(seccionAyuda('esquemas/escalera'), 'esquemas');
  assert.match(MANUAL.find((s) => s.id === 'novedades').html, new RegExp(`${E.ESQUEMAS.length} <a`));
  const sw = leer('sw.js');
  for (const f of ['esquemas.js', 'esquemas-ui.js', 'esquemas-svg.js', 'esquemas-dibujos.js']) assert.ok(sw.includes(`'./${f}'`), f);
});

test('Las tarjetas que el buscador descarta se esconden (también en Zonas de seguridad)', () => {
  // .tile{display:flex} anula el atributo hidden si no hay una regla propia
  assert.match(leer('styles.css'), /\.tile\[hidden\]\{display:none\}/);
});

test('El buscador de la pantalla encuentra por medida, por nombre de terreno y sin tildes', () => {
  const primero = (q) => E.buscarEsquemas(q).map((e) => e.id);
  assert.deepEqual(primero('9/24'), ['escalera']);
  assert.deepEqual(primero('fotocelda contactor'), ['fotocelda-contactor']);
  assert.deepEqual(primero('telurometro'), ['medir-tierra']);
  assert.deepEqual(primero('4-20'), ['transmisor-2h', 'transmisor-3h', 'transmisor-4h']);
  assert.deepEqual(primero('CÁMARA poe'), ['cctv-poe']);
  assert.ok(primero('generador').includes('transferencia-manual'));
  assert.equal(primero('').length, ids.length); assert.equal(primero('xyzzy').length, 0);
});

test('La ficha muestra el aviso de seguridad que corresponde, los pasos y las etiquetas', () => {
  const pantalla = (sub) => { const el = { innerHTML: '', querySelector: () => ({ addEventListener() {} }), querySelectorAll: () => [] }; let titulo = ''; rutaEsquemas(el, sub, { setTitle: (t) => { titulo = t; } }); return { html: el.innerHTML, titulo }; };
  const indice = pantalla();
  assert.equal(indice.titulo, 'Esquemas de conexión');
  for (const id of ids) assert.ok(indice.html.includes(`href="#/esquemas/${id}"`), id);
  assert.equal(pantalla('no-existe').titulo, 'Esquemas de conexión');
  for (const e of E.ESQUEMAS) {
    const { html, titulo } = pantalla(e.id);
    assert.equal(titulo, e.barra || e.titulo);
    assert.match(html, /sin punto citado son la forma recomendada/, e.id);
    if (e.alcance) assert.ok(html.indexOf('no trata') > 0 || html.indexOf('ningún pliego') > 0, e.id);
    assert.doesNotMatch(html, /undefined|NaN|\[object/, e.id);
    assert.match(html, /RIC N°17, 6\.3\.1 y 6\.3\.2/, e.id);
    assert.equal(html.split('data-esq-img').length - 1, e.dibujos.length, e.id);
    assert.doesNotMatch(html, /<li>Criterio:/, e.id); // sale con su etiqueta de color
    assert.match(html, /Pliegos citados: RIC N°\d\d/, e.id);
  }
  assert.match(pantalla('medir-bucle').html, /esta medición se hace con tensión/);
  assert.match(pantalla('medir-diferencial').html, /esta medición se hace con tensión/);
  assert.match(pantalla('transferencia-auto').html, /dos fuentes, la red y el grupo/);
  assert.match(pantalla('escalera').html, /Antes de tocar los conductores/);
  for (const h of [esquemaPlegado('cargador-modo3'), esquemaDeGuia('medir-bucle')]) { assert.match(h, /<svg /); assert.match(h, /href="#\/esquemas\//); assert.doesNotMatch(h, /undefined/); }
});
