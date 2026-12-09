import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularTableros, memoriaVacia } from '../memoria.js';
import * as LL from '../llevar.js';
import { parsearCargas } from '../calidad.js';
import * as F from '../fallas-casa.js';

const memo = () => {
  const m = memoriaVacia();
  m.tableros[0].circuitos = [
    { id: 'a', nombre: 'Alumbrado', fases: '1', centros: '10', W: '22', fp: '1', cant: '1' },
    { id: 'b', nombre: 'Enchufes', fases: '1', centros: '1', W: '1100', fp: '1', cant: '2' },
    { id: 'c', nombre: 'Bomba', fases: '3', centros: '1', W: '3000', fp: '0.8', eta: '1', cant: '1' },
  ];
  m.tableros.push({ id: 'sub', nombre: 'T.D. casino', desde: 'tg', fases: '1', fd: '1', L: '10', metodo: 'B1', tipo: '90', temp: '30', fa: '1', fs: '1', serie: 'mm2', circuitos: [{ id: 'd', nombre: 'Hervidor', fases: '1', centros: '1', W: '2200', fp: '1', cant: '1' }] });
  return m;
};

test('balance desde un tablero de la memoria: monofásicos en A, trifásicos aparte', () => {
  const tab = calcularTableros(memo());
  const tg = tab.tableros.find((t) => t.id === 'tg');
  const b = LL.balanceDesdeTablero(tg, tab);
  assert.equal(b.n, 4);
  const cs = parsearCargas(b.cargas);
  assert.deepEqual(cs.map((c) => c.nombre), ['Alumbrado', 'Enchufes (1 de 2)', 'Enchufes (2 de 2)', 'T.D. casino']);
  assert.ok(Math.abs(cs[0].A - 1) < 0.01); // 220 W a 220 V
  assert.ok(Math.abs(cs[1].A - 5) < 0.01);
  assert.ok(Math.abs(cs[3].A - 10) < 0.01);
  assert.equal(b.tri, '3');
  assert.equal(b.fp, '0,8');
  assert.equal(b.V, '220');
  // Un tablero monofásico no se balancea
  assert.equal(LL.balanceDesdeTablero(tab.tableros.find((t) => t.id === 'sub'), tab), null);
  assert.deepEqual(LL.tablerosParaBalance(tab).map((t) => t.id), ['tg']);
});

test('grupo electrógeno y RIC N°14 desde la memoria', () => {
  const tab = calcularTableros(memo());
  const g = LL.grupoDesdeMemoria(tab);
  assert.equal(g.P, String(Math.round(tab.P / 100) / 10).replace('.', ','));
  assert.equal(g.V, '380');
  assert.ok(Number(g.fp.replace(',', '.')) < 1);
  const r = LL.ric14DesdeMemoria(tab);
  assert.ok(Number(r.dvAlim.replace(',', '.')) >= 0);
  assert.equal(LL.grupoDesdeMemoria({ P: 0 }), null);
});

test('informe de diagnóstico: síntomas y pasos marcados en la guía', () => {
  const f = F.FALLAS_CASA[0];
  const otro = F.FALLAS_CASA[1];
  const marc = { [`${f.id}-0`]: true, [`${f.id}-2`]: true, [`${otro.id}-1`]: false };
  const d = F.nuevoDiagnostico({ marc, tension: { esquema: 'TN-S', V0: '221', Vc: '182', Ipe: '4' } }, new Date(2026, 11, 7));
  assert.deepEqual(d.sintomas, [f.id]);
  assert.equal(d.fecha, '2026-12-07');
  assert.equal(d.conTension, true);
  const rev = F.revisadoDiagnostico(d);
  assert.equal(rev[0].pasos.length, 2);
  assert.equal(rev[0].pasos[1], f.pasos[2]);
  const r = F.analizarTensionInforme(d.tension);
  assert.equal(r.nivel, 'falla');
  assert.equal(r.sospecha, 'neutro-acometida');
  assert.equal(F.diagnosticoVacio(F.nuevoDiagnostico()), true);
  assert.equal(F.diagnosticoVacio(d), false);
  assert.equal(F.tensionParaInforme({ V0: '220' }), null);
});

test('paso y contacto desde el SEV: ρ equivalente con las medidas de la malla del SEV y capa 1 para Cs', async () => {
  const { rhoEquivalente } = await import('../sev.js');
  const capas = [{ rho: 300, h: 2 }, { rho: 60, h: 10 }, { rho: 1200 }];
  const state = { sev: { manual: capas, malla: { A: '20', B: '20', he: '0.6' } } };
  const r = LL.pasoContactoDesdeSEV(state, {});
  const eq = rhoEquivalente({ A: 20, B: 20, he: 0.6, capas }).rhoEq;
  assert.equal(r.valores.Lx, '20'); assert.equal(r.valores.h, '0,6');
  assert.ok(Math.abs(Number(r.valores.rho.replace(',', '.')) - eq) / eq < 0.01);
  assert.equal(r.valores.rhoSuelo, '300');
  assert.match(r.origen.rho, /Burgsdorf-Yakobs/);
  // Con otras medidas escritas en la calculadora se usan esas
  const r2 = LL.pasoContactoDesdeSEV({ sev: { manual: capas, malla: { A: '', B: '', he: '0.6' } } }, { Lx: '40', Ly: '30', h: '0,8' });
  const eq2 = rhoEquivalente({ A: 40, B: 30, he: 0.8, capas }).rhoEq;
  assert.equal(r2.valores.Lx, undefined);
  assert.ok(Math.abs(Number(r2.valores.rho.replace(',', '.')) - eq2) / eq2 < 0.01);
  // Recalcular al cambiar las medidas
  const rr = LL.rhoParaMalla(r.capas, { Lx: '40', Ly: '30', h: '0,8' });
  assert.equal(rr.rho, r2.valores.rho);
  // Sin medidas pide escribirlas
  const r3 = LL.pasoContactoDesdeSEV({ sev: { manual: capas, malla: { A: '', B: '', he: '0.6' } } }, {});
  assert.equal(r3.valores.rho, ''); assert.match(r3.avisos[0], /largo/);
  // Sin sondeo
  assert.ok(LL.pasoContactoDesdeSEV({}, {}).error);
});

test('paso y contacto desde el SEV trae la malla de la memoria y la malla vuelve a la memoria', () => {
  const m = memoriaVacia();
  Object.assign(m.tierra, { electrodo: 'malla', A: '30', B: '20', he: '0.8', ret: '5', Sc: '67.4', nB: '4', Lr: '3', If: '2', t: '0.3', rhoS: '3000', hs: '0.15', subestacion: true });
  const capas = [{ rho: 150, h: 3 }, { rho: 40 }];
  const r = LL.pasoContactoDesdeSEV({ sev: { manual: capas, malla: { A: '10', B: '10', he: '1' } }, memoria: m }, { Lx: '99' });
  assert.equal(r.valores.Lx, '30'); assert.equal(r.valores.Ly, '20'); assert.equal(r.valores.D, '5');
  assert.equal(r.valores.nB, '4'); assert.equal(r.valores.IG, '2000'); assert.equal(r.valores.ts, '0,3');
  assert.equal(r.valores.S, '67,4'); assert.equal(r.valores.rhoS, '3000'); assert.equal(r.valores.hs, '0,15');
  assert.ok(r.mallaMemo);
  // De vuelta: otra malla escrita en la calculadora reemplaza la de la memoria, con las capas del SEV
  const state = { memoria: memoriaVacia() };
  LL.mallaAMemoria(state, { Lx: 25, Ly: 15, h: 0.6, D: 3, S: 53.5, nB: 0, ts: 0.5, IG: 1500, capa: 'si', rhoS: 3000, hs: 0.1, rho: 100 }, r.capas);
  const t = state.memoria.tierra;
  assert.equal(t.A, '25'); assert.equal(t.ret, '3'); assert.equal(t.If, '1.5'); assert.equal(t.subestacion, true);
  assert.deepEqual(t.capas.map((c) => [c.E, c.rho]), [['3', '150'], ['', '40']]);
});

test('malla del proyecto: una sola para SEV, paso y contacto y memoria', async () => {
  const MC = await import('../malla-comun.js');
  const state = { memoria: memoriaVacia(), sev: { malla: { A: '20', B: '20', he: '0.6' } }, 'paso-contacto': { Lx: '70', Ly: '70', D: '7', h: '0,5', _ej: true } };
  Object.assign(state.memoria.tierra, { electrodo: 'malla', A: '30', B: '20', he: '0.8', ret: '5', Sc: '67.4' });
  // La primera vez se arma con la de la memoria
  assert.deepEqual(MC.mallaComun(state), { A: '30', B: '20', he: '0.8', ret: '5', Sc: '67.4' });
  // El SEV la toma
  assert.deepEqual(MC.traerComun(state, 'sev', state.sev.malla), ['A', 'he']);
  assert.deepEqual(state.sev.malla, { A: '30', B: '20', he: '0.8' });
  // Paso y contacto la toma con coma
  const pc = { Lx: '70', Ly: '70', D: '7', h: '0,5', S: '78,5' };
  MC.traerComun(state, 'paso', pc);
  assert.deepEqual(pc, { Lx: '30', Ly: '20', D: '5', h: '0,8', S: '67,4' });
  // Un cambio en paso y contacto llega a la memoria y al SEV
  pc.Lx = '35,5';
  MC.guardarComun(state, 'paso', pc);
  MC.traerComun(state, 'memoria', state.memoria.tierra); MC.traerComun(state, 'sev', state.sev.malla);
  assert.equal(state.memoria.tierra.A, '35.5'); assert.equal(state.sev.malla.A, '35.5');
  assert.match(MC.textoMalla(state.malla), /35,5 × 20 m a 0,8 m, retícula 5 m, 67,4 mm²/);
  // Sin malla en ningún lado no se inventa una
  assert.equal(MC.mallaComun({ sev: { malla: { A: '', B: '', he: '0.6' } } }), null);
});

test('paso y contacto: Traer del SEV usa la malla del proyecto y refresca las capas al abrir', () => {
  const capas = [{ rho: 300, h: 2 }, { rho: 60, h: 10 }, { rho: 1200 }];
  const state = { sev: { manual: capas, malla: { A: '20', B: '20', he: '0.6' } }, malla: { A: '40', B: '30', he: '0.8', ret: '4' } };
  const r = LL.pasoContactoDesdeSEV(state, {});
  assert.equal(r.valores.Lx, '40'); assert.equal(r.valores.D, '4');
  const raw = { ...r.valores, _origen: r.origen, _sev: { capas: r.capas, fuente: r.fuente } };
  state.sev.manual = [{ rho: 300, h: 2 }, { rho: 30 }];
  assert.ok(LL.refrescarDesdeSEV(state, raw));
  assert.equal(raw._sev.capas.length, 2);
  assert.notEqual(raw.rho, r.valores.rho);
  // Si la ρ se escribió a mano no se toca
  delete raw._origen.rho; raw.rho = '99';
  assert.equal(LL.refrescarDesdeSEV(state, raw), false); assert.equal(raw.rho, '99');
});
