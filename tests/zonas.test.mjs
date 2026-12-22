import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as Z from '../zonas.js';
import { svgBano, svgPiscina, svgTablero, svgIsla, svgAlcance, svgCerco } from '../zonas-ui.js';
import { seccionAyuda, buscarManual } from '../manual.js';

test('baño con bañera: volúmenes 0 a 3 según distancia y altura (RIC N°11, 6.4.1)', () => {
  const v = (d, h, o = {}) => Z.volumenBano({ tipo: 'banera', d, h, techo: 2.4, hR: 0.5, ...o })?.vol;
  assert.equal(v(0, 0.3), 0);
  assert.equal(v(0, 1.8), 1);
  assert.equal(v(0, 2.3), 2); // sobre 2,25 m y bajo el cielo, encima del volumen 1
  assert.equal(v(0.6, 1.2), 2);
  assert.equal(v(0.61, 1.2), 3);
  assert.equal(v(0.3, 2.35), 3);
  assert.equal(v(3.0, 1.0), 3);
  assert.equal(v(3.05, 1.0), null);
  assert.equal(v(1.0, 2.3), null); // en la franja del volumen 3 solo hasta 2,25 m
  assert.equal(v(0, 2.9, { techo: 3.5 }), 2); // hasta 3 m
  assert.equal(v(0, 3.1, { techo: 3.5 }), null);
});

test('ducha sin receptáculo: radio 1,2 m con difusor móvil y 0,6 m con difusor fijo', () => {
  assert.equal(Z.volumenBano({ tipo: 'ducha-movil', d: 1.1, h: 0.03 }).vol, 0);
  assert.equal(Z.volumenBano({ tipo: 'ducha-movil', d: 1.1, h: 1.5 }).vol, 1);
  assert.equal(Z.volumenBano({ tipo: 'ducha-movil', d: 1.5, h: 1.5 }).vol, 2);
  assert.equal(Z.volumenBano({ tipo: 'ducha-fija', d: 0.7, h: 1.5 }).vol, 2);
  assert.equal(Z.volumenBano({ tipo: 'ducha-fija', d: 1.3, h: 1.5 }).vol, 3);
  assert.equal(Z.volumenBano({ tipo: 'ducha-fija', d: 4.0, h: 1.5 }).vol, null);
});

test('lavamanos o lavaplatos: volumen 2 hasta 0,3 m alrededor y sobre el borde (6.4.1.3 c)', () => {
  assert.equal(Z.volumenBano({ tipo: 'lavamanos', d: 0.2, h: 1.1, hR: 0.85 }).vol, 2);
  assert.equal(Z.volumenBano({ tipo: 'lavamanos', d: 0.35, h: 1.0, hR: 0.85 }).vol, null);
  assert.equal(Z.volumenBano({ tipo: 'lavamanos', d: 0.1, h: 1.2, hR: 0.85 }).vol, null);
  assert.equal(Z.volumenBano({ tipo: 'banera', d: -1, h: 1 }), null);
});

test('tabla 6.4.3: IP y lo que se permite en cada volumen', () => {
  assert.deepEqual(Z.VOLUMENES_BANO.map((x) => x.ip.split(' ')[0]), ['IPX7', 'IPX4', 'IPX4', 'IPX5']);
  assert.match(Z.VOLUMENES_BANO[1].aparatos, /10 mA/);
  assert.match(Z.VOLUMENES_BANO[2].aparatos, /30 mA/);
  assert.match(Z.VOLUMENES_BANO[0].mecanismos, /No se permiten/);
});

test('piscina: zonas 0, 1 (2 m) y 2 (+1,5 m) hasta 2,5 m, e IP de 5.7.3.4', () => {
  assert.equal(Z.zonaPiscina({ dentro: true }).zona, 0);
  assert.equal(Z.zonaPiscina({ d: 1.9, h: 2 }).zona, 1);
  assert.equal(Z.zonaPiscina({ d: 3.4, h: 1 }).zona, 2);
  assert.equal(Z.zonaPiscina({ d: 3.6, h: 1 }).zona, null);
  assert.equal(Z.zonaPiscina({ d: 1, h: 2.6 }).zona, null);
  assert.equal(Z.ipPiscina(0), 'IPX8');
  assert.equal(Z.ipPiscina(1), 'IPX4');
  assert.equal(Z.ipPiscina(1, { exterior: true }), 'IPX5');
  assert.equal(Z.ipPiscina(2), 'IPX2');
  assert.equal(Z.ipPiscina(2, { exterior: true }), 'IPX4');
  assert.equal(Z.ipPiscina(2, { chorros: true }), 'IPX5');
});

test('fuente: solo volúmenes 0 y 1 (5.8.1)', () => {
  assert.equal(Z.zonaPiscina({ d: 1.5, h: 1, fuente: true }).zona, 1);
  assert.equal(Z.zonaPiscina({ d: 3, h: 1, fuente: true }).zona, null);
  assert.equal(Z.ipPiscina(1, { fuente: true }), 'IPX5');
});

test('isla de combustible: esferas de 1 m (zona 1) y 2 m (zona 2) (RIC N°12, 12.2.2.4.7)', () => {
  assert.equal(Z.zonaIsla(0.8).zona, 1);
  assert.equal(Z.zonaIsla(1.5).zona, 2);
  assert.equal(Z.zonaIsla(2.5).zona, null);
});

test('espacio de trabajo frente a tableros (RIC N°02, tabla 2.1 y 5.4.3)', () => {
  assert.equal(Z.espacioTrabajo({ cond: '1' }).espacio, 0.9);
  assert.equal(Z.espacioTrabajo({ cond: '2' }).espacio, 1.2);
  assert.equal(Z.espacioTrabajo({ cond: '3' }).espacio, 1.5);
  assert.equal(Z.espacioTrabajo({ cond: '1', frenteDescubierto: true }).espacio, 1.5);
});

test('subestación: alcance + 1 cm por kV y tabla 13.2', () => {
  assert.deepEqual(Z.alcanceSubestacion(13.2), { arriba: 2.63, lado: 1.13, abajo: 1.13 });
  assert.equal(Z.barreraSubestacion(13.2).caja, 150);
  assert.equal(Z.barreraSubestacion(12).kV, 13.2);
  assert.equal(Z.barreraSubestacion(33), null);
});

test('alcance de la mano: 2,5 m arriba y 1,25 m al lado (RIC N°05, anexo 5.1)', () => {
  assert.equal(Z.alAlcance({ h: 2.4, l: 0 }).alcance, true);
  assert.equal(Z.alAlcance({ h: 2.6, l: 0 }).alcance, false);
  assert.equal(Z.alAlcance({ h: 1, l: 1.3 }).alcance, false);
  assert.equal(Z.alAlcance({ h: -0.5, l: 0.5 }).alcance, true);
  assert.equal(Z.alAlcance({ h: -1.2, l: 0.5 }).alcance, false);
  assert.equal(Z.alAlcance({ h: 2, l: 0 }).faltaArriba, 0.5);
});

test('cada ficha tiene zonas con dónde, qué se permite y referencia al RIC', () => {
  const ids = Z.ZONAS.map((z) => z.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(Z.ZONAS.length >= 30);
  const grupos = new Set(Z.GRUPOS_ZONAS.map((g) => g.id));
  for (const z of Z.ZONAS) {
    assert.ok(grupos.has(z.grupo), z.id);
    assert.ok(z.titulo && z.icon && z.aplica && z.zonas.length, z.id);
    assert.match(z.ref, /RIC N°\d\d/, z.id);
    for (const x of z.zonas) assert.ok(x.nombre && x.donde && x.permite.length && /^#[0-9a-f]{6}$/.test(x.color), `${z.id} ${x.nombre}`);
  }
  for (const g of grupos) assert.ok(Z.ZONAS.some((z) => z.grupo === g), g);
});

test('buscar: por palabra y sin tildes', () => {
  assert.ok(Z.buscarZonas('food truck').some((z) => z.id === 'feria'));
  assert.ok(Z.buscarZonas('piscina').some((z) => z.id === 'piscina'));
  assert.ok(Z.buscarZonas('baño').some((z) => z.id === 'bano'));
  assert.ok(Z.buscarZonas('polvo').some((z) => z.id === 'explosivo'));
  assert.equal(Z.buscarZonas('xyzzy').length, 0);
  assert.equal(Z.buscarZonas('').length, Z.ZONAS.length);
});

test('esquemas SVG con el punto marcado', () => {
  for (const tipo of ['banera', 'ducha-movil', 'ducha-fija', 'lavamanos']) {
    const s = svgBano({ tipo, d: 0.4, h: 1.2, techo: 2.4 });
    assert.match(s, /<svg/); assert.match(s, /<circle/, tipo);
  }
  assert.match(svgPiscina({ d: 1, h: 1 }), /Zona 2/);
  assert.doesNotMatch(svgPiscina({ d: 1, h: 1, fuente: true }), /Zona 2/);
  assert.match(svgTablero(1.2, '2'), /1,2 m/);
  assert.match(svgIsla(1.5), /<circle/);
  assert.match(svgAlcance(2, 0.5), /<circle/);
});

test('la pantalla está en el inicio, la ruta, el manual y el modo sin conexión', () => {
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(app, /\{ id: 'zonas', icon: '🚿', titulo: 'Zonas de seguridad'/);
  assert.match(app, /ids: \['zonas', 'trabajo-seguro'/);
  assert.match(app, /rutaZonas\(app, id\.split\('\/'\)\[1\]/);
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes("'./zonas.js'") && sw.includes("'./zonas-ui.js'"));
  assert.equal(seccionAyuda('zonas', 'seguridad'), 'zonas');
  assert.equal(seccionAyuda('zonas/bano', 'seguridad'), 'zonas');
  assert.ok(buscarManual('zonas de seguridad').some((s) => s.id === 'zonas'));
});

test('cada ítem cita su punto del RIC o se marca como analogía, criterio o ayuda de la app', () => {
  const cita = (t) => /\((?:[^()]*?)(\d+\.\d|tabla|figura|nota|anexo)/i.test(t) || /^(Analogía|Criterio|En la app):/.test(t);
  for (const z of Z.ZONAS) {
    for (const x of z.zonas) for (const p of x.permite) assert.ok(cita(p), `${z.id} · ${x.nombre}: ${p}`);
    for (const r of z.reglas || []) assert.ok(cita(r), `${z.id}: ${r}`);
  }
  // Los carros de comida no tienen sección propia en el RIC: sus reglas van como analogía
  assert.match(Z.zonaPorId('feria').aplica, /no tienen una sección para carros de comida/);
  assert.ok(Z.zonaPorId('feria').reglas.some((r) => r.startsWith('Analogía: en carros de comida')));
});

test('textos corregidos contra el pliego', () => {
  assert.match(Z.VOLUMENES_BANO[1].aparatos, /Calentadores de agua/);
  assert.doesNotMatch(Z.VOLUMENES_BANO[1].aparatos, /Calef/);
  assert.match(Z.VOLUMENES_BANO[3].mecanismos, /automático bipolar/);
  assert.match(Z.zonaPorId('fuente').zonas[1].donde, /figura 11\.5\.3/);
});

test('ferias: lo que exige la sección 17 del RIC N°11 no queda fuera ni recortado', () => {
  const f = Z.zonaPorId('feria');
  const todo = [...f.reglas, ...f.zonas.flatMap((x) => x.permite)].join(' ');
  assert.match(todo, /20 Ω \(17\.4\.2\.3\)/); // tierra de protección exigida, no buena práctica
  assert.match(todo, /todas las fases y el neutro/); // 17.4.1.7
  assert.match(todo, /17\.4\.2\.4/); // termomagnéticas: polos activos y tierra de servicio
  assert.match(todo, /tipo A o tipo B/); // 17.4.2.5: las dos opciones, no solo tipo A
  // 17.4.5.8: toda unión o derivación en caja IP45, no solo a la intemperie
  assert.ok(f.reglas.some((r) => /Toda unión o derivación.*IP45.*estén o no a la intemperie.*17\.4\.5\.8/.test(r)));
  assert.ok(!f.zonas.find((x) => x.nombre === 'Intemperie').permite.some((p) => /^Uniones y derivaciones en cajas IP45/.test(p)));
  const prov = Z.zonaPorId('provisional').reglas.join(' ');
  assert.match(prov, /corte omnipolar en carga \(16\.4\.3\.7\)/);
});

test('ferias: tubería según el código del RIC N°04 (anexos 4.11 y 4.12), no por nombre', () => {
  const r = Z.zonaPorId('feria').reglas;
  const tuberia = r.find((x) => x.startsWith('Tuberías a la vista'));
  assert.ok(tuberia);
  assert.match(tuberia, /432211542010/); // metálica rígida sobrepuesta (anexo 4.12)
  assert.match(tuberia, /432211544010 \(RIC N°04, anexo 4\.12\)/); // exterior húmedo con químicos o costa
  assert.match(tuberia, /electrozincada.*galvanizado en caliente.*\(anexo 4\.11\)/);
  assert.ok(r.some((x) => /mismo tubo \(RIC N°04, 7\.16\.2\.1\)/.test(x)));
  // La elección EMT / galvanizada es criterio de la app, no texto del pliego
  assert.ok(r.some((x) => x.startsWith('Criterio:') && /EMT/.test(x) && /galvanizada/.test(x)));
  assert.ok(!r.some((x) => !x.startsWith('Criterio:') && /\bEMT\b/.test(x) && !/no pide «EMT»/.test(x)));
});

test('ferias: portátiles a la intemperie con 10 mA o tensión extra baja (RIC N°11, 5.6.1 y 5.6.2)', () => {
  const f = Z.zonaPorId('feria');
  const intemperie = f.zonas.find((x) => x.nombre === 'Intemperie').permite.join(' ');
  assert.match(intemperie, /portátiles a la intemperie: diferencial tipo A o tipo B de 10 mA como máximo, o tensión extra baja \(RIC N°11, 5\.6\.1/);
  assert.ok(f.reglas.some((r) => /17\.4\.2\.5\); los de aparatos móviles o portátiles a la intemperie, de 10 mA \(5\.6\.1\)/.test(r)));
});

test('ferias: selector de diferencial (RIC N°11, 17.3.1, 17.4.2.5 y 5.6.1)', () => {
  const d = (o) => Z.diferencialFeria(o);
  // Portátil a la intemperie: 10 mA obligatorio; 30 mA no cumple
  assert.equal(d({ uso: 'portatil', lugar: 'ext', mA: '30' }).max, 10);
  assert.equal(d({ uso: 'portatil', lugar: 'ext', mA: '30' }).elegido.cumple, false);
  assert.equal(d({ uso: 'portatil', lugar: 'ext', mA: '10' }).elegido.cumple, true);
  // Bajo techo, 30 mA cumple; elegir 10 mA también cumple y explica para qué es ideal
  assert.equal(d({ uso: 'portatil', lugar: 'int', mA: '30' }).elegido.cumple, true);
  assert.match(d({ uso: 'portatil', lugar: 'int', mA: '10' }).elegido.ideal.join(' '), /5\.6\.1/);
  // Enchufes a la intemperie: 30 mA solo si no se conectan portátiles
  const e = d({ uso: 'enchufe', lugar: 'ext', mA: '30' });
  assert.equal(e.elegido.aviso, true);
  assert.match(e.condicion, /10 mA/);
  // Tipo A o B según la componente continua (17.4.2.5)
  assert.equal(d({ cc: 'no' }).tipo, 'A');
  assert.equal(d({ cc: 'si' }).tipo, 'B');
  assert.equal(d({ cc: 'nose' }).tipo, 'A o B');
  assert.ok(d({ uso: 'ilum' }).exige.some((x) => /tipo A o tipo B de 30 mA.*17\.4\.2\.5/.test(x)));
  // Lo que no es texto del pliego va marcado como criterio
  for (const t of [...Z.IDEAL_DIF_FERIA[30], ...Z.IDEAL_DIF_FERIA[10]]) assert.ok(/\(\d|RIC N°|^Criterio:/.test(t), t);
  assert.equal(Z.zonaPorId('feria').herramienta, 'diferencial');
});

test('todas las secciones de recintos del RIC N°11 (3 a 22) tienen ficha', () => {
  const DE = { 3: 'medico', 4: 'educacional', 5: 'humedo', 6: 'bano', 7: 'grua', 8: 'ascensor', 9: 'datacenter', 10: 'prefabricada', 11: 'agricola', 12: 'cerco', 13: 'mineria', 14: 'flotante', 15: 'muelle', 16: 'provisional', 17: 'feria', 18: 'teatro', 19: 'publico', 20: 'letrero', 21: 'deportivo', 22: 'inteligente' };
  for (const [n, id] of Object.entries(DE)) {
    const z = Z.zonaPorId(id);
    assert.ok(z, id);
    assert.match(z.ref, new RegExp(`RIC N°11,[^;]*\\b${n}(\\.\\d|\\b)`), `${id}: sección ${n}`);
  }
  // Las secciones nuevas se citan por su número en el subtítulo de la ficha
  for (const n of [7, 8, 9, 10, 12, 13, 14, 18, 20, 21, 22]) assert.match(Z.zonaPorId(DE[n]).sub, new RegExp(`RIC N°11 sección ${n}$`));
  const ui = fs.readFileSync(new URL('../zonas-ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(ui, /no tienen ficha/);
});

test('las herramientas y las calculadoras de cada ficha existen', () => {
  const ui = fs.readFileSync(new URL('../zonas-ui.js', import.meta.url), 'utf8');
  const bloque = (n) => ui.slice(ui.indexOf(`const ${n} = {`), ui.indexOf('\n};', ui.indexOf(`const ${n} = {`)));
  for (const { herramienta: h } of Z.ZONAS.filter((z) => z.herramienta)) {
    for (const n of ['TITULOS', 'DEFECTOS', 'FORMS']) assert.match(bloque(n), new RegExp(`\\b${h}: `), `${n}.${h}`);
    assert.match(bloque('RESULTADOS'), new RegExp(`\\n  ${h}(\\(|: )`), `RESULTADOS.${h}`);
  }
  const fuentes = fs.readdirSync(new URL('..', import.meta.url)).filter((f) => f === 'app.js' || /^calcs-.*\.js$/.test(f)).map((f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).join('\n');
  const conCalcs = Z.ZONAS.filter((z) => z.calcs);
  assert.ok(conCalcs.length >= 6);
  for (const z of conCalcs) for (const [id, texto] of z.calcs) { assert.ok(texto); assert.match(fuentes, new RegExp(`\\bid: '${id}',[^\\n]*titulo: '`), `${z.id} → ${id}`); }
});

test('ascensores: factor de demanda de la tabla 11.1 y alimentador (RIC N°11, 8.5.2.4 y 8.6.1)', () => {
  assert.deepEqual(Z.FACTORES_ASCENSOR, [1, 0.95, 0.9, 0.85, 0.82, 0.79, 0.77, 0.75, 0.73, 0.72]);
  const r = Z.alimentadorAscensores({ grupos: [[3, 25]] });
  assert.equal(r.suma, 75); assert.equal(r.factor, 0.9); assert.equal(Math.round(r.I * 100) / 100, 67.5);
  // Más de diez: el factor queda en 0,72. Las otras cargas no se reducen (criterio de la app)
  const m = Z.alimentadorAscensores({ grupos: [[8, 20], [4, 30]], otras: 12 });
  assert.equal(m.n, 12); assert.equal(m.factor, 0.72); assert.equal(m.sinFactor, 292);
  assert.equal(Math.round(m.I * 100) / 100, 213.6);
  assert.equal(Z.alimentadorAscensores({ grupos: [[1, 25]] }).factor, 1);
  assert.equal(Z.alimentadorAscensores({ grupos: [[0, 25], [null, null]] }), null);
});

test('cerco eléctrico cerca de una línea: tabla 11.2, franja de 3 m de alto y cruces (RIC N°11, 12.4)', () => {
  const c = (o) => Z.cercoLinea(o);
  assert.deepEqual([0.38, 0.99, 1, 13.2, 32.9, 33, 66].map((kV) => c({ kV, d: 20, h: 2 }).min), [3, 3, 4, 4, 4, 8, 8]);
  assert.deepEqual([0.38, 1, 13.2].map((kV) => c({ kV, d: 20, h: 2 }).franja), [2, 2, 15]);
  // Con la altura de la línea se usa la distancia real
  const bt = c({ kV: 0.38, d: 1, h: 2.4, H: 6 });
  assert.equal(bt.distancia, 3.74); assert.equal(bt.cumple, true);
  assert.equal(c({ kV: 23, d: 0, h: 2.5, H: 6.4 }).cumple, false); // 3,9 m bajo una línea de 23 kV
  // Sin ella no se asegura nada si la horizontal no alcanza
  const falta = c({ kV: 13.2, d: 3, h: 2.8 });
  assert.equal(falta.distOk, null); assert.equal(falta.cumple, null);
  assert.equal(c({ kV: 13.2, d: 5, h: 2.8 }).cumple, true);
  // En la franja, 3 m de alto como máximo; fuera de ella no rige ese límite
  assert.equal(c({ kV: 13.2, d: 10, h: 3.2 }).cumple, false);
  assert.equal(c({ kV: 13.2, d: 15.1, h: 3.2 }).cumple, true);
  assert.equal(c({ kV: 0.38, d: 0, h: 7, H: 6 }).porArriba, true); // nunca por arriba de la línea
  assert.equal(c({ kV: 0, d: 1, h: 2 }), null);
  for (const o of [{ kV: 13.2, d: 5, h: 2.8 }, { kV: 33, d: 9, h: 3, H: 12 }, { kV: 0.38, d: 0, h: 2.4, H: 6 }]) {
    const s = svgCerco({ ...o, ...c(o) });
    assert.match(s, /<svg/); assert.match(s, /cerco</); assert.doesNotMatch(s, /NaN|undefined|Infinity/);
  }
});

test('cerco eléctrico: letreros cada 10 m como máximo y en cada acceso (RIC N°11, 12.5.9)', () => {
  assert.deepEqual(Z.letrerosCerco({ largo: 120, accesos: 2 }), { tramos: 12, accesos: 2, total: 14 });
  assert.equal(Z.letrerosCerco({ largo: 81 }).tramos, 9);
  assert.equal(Z.letrerosCerco({ largo: 0 }), null);
});

test('fichas nuevas: las cifras del pliego y lo que no es texto literal va marcado', () => {
  const todo = (id) => { const z = Z.zonaPorId(id); return [z.aplica, ...(z.reglas || []), ...z.zonas.flatMap((x) => [x.donde, ...x.permite])].join('\n'); };
  assert.match(todo('ascensor'), /30 mA tipo A \(8\.18\.4 y 8\.18\.5\)/);
  assert.match(todo('ascensor'), /400 V entre conductores como máximo \(8\.3\.1\)/);
  assert.match(todo('datacenter'), /tipo A, tipo B o monitor de corriente residual \(RCM\).*\(9\.5\.3\.1\)/); // las tres opciones
  assert.match(todo('datacenter'), /IEC 62606 \(9\.5\.3\.5\)/);
  assert.match(todo('grua'), /50 % de la suma.*corta duración.*75 %.*\(7\.4\.4\)/);
  assert.match(todo('mineria'), /120 minutos.*\(13\.5\.14\)/);
  assert.match(todo('mineria'), /1,5 s como máximo.*\(13\.6\.1\)/);
  assert.match(todo('flotante'), /diferencial de cabecera de 30 mA como máximo \(14\.3\.2\.1\)/);
  assert.match(todo('flotante'), /Cada circuito con su propio diferencial.*\(14\.3\.2\.5\)/);
  assert.match(todo('teatro'), /diferenciales y con un detector de falla de arco IEC 62606 \(18\.4\.11\)/);
  assert.match(todo('letrero'), /corte omnipolar\) \(20\.5\.1\)/);
  assert.match(todo('letrero'), /20 A como máximo.*\(20\.3\.3\).*30 A.*\(20\.3\.4\)/);
  assert.match(todo('deportivo'), /lugar de reunión de personas \(21\.4\.2\)/);
  assert.match(todo('inteligente'), /50 V en corriente alterna o 120 V en continua/);
  assert.match(todo('prefabricada'), /casas rodantes.*\(10\.3\.7\)/);
  assert.match(todo('cerco'), /2,5 m entre sus alambres.*\(12\.4\.2\)/);
  assert.match(todo('cerco'), /100 mm por 200 mm.*25 mm.*\(12\.5\.10\)/);
  // El RIC escribe IK44 en los lugares públicos, un grado que la escala IK no tiene: se muestra y se advierte
  assert.match(todo('publico'), /Criterio: el pliego escribe IK44/);
  // Los números que calcula la app a partir del texto del pliego van como criterio
  for (const [id, re] of [['datacenter', /3 × 1,5 mm²/], ['mineria', /11 kΩ/], ['flotante', /tipo S/]]) assert.ok(todo(id).split('\n').filter((x) => re.test(x)).every((x) => x.startsWith('Criterio:')), id);
});
