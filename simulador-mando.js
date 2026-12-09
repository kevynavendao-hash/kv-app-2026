// Simulador de los circuitos de mando de "Esquemas de comandos". Toma la misma escalera que se dibuja
// (comandos.js) y calcula, con el estado de pulsadores, selectores, sensores y protecciones, qué bobinas
// quedan energizadas, hasta qué punto llega la tensión y qué hacen los motores. Funciones puras: la
// interfaz está en comandos-ui.js y el dibujo en comandos-svg.js.

export const T_TIMER = 3; // s: en el simulador los temporizadores duran 3 s para no esperar
const T_PORTON = 6; // s que tarda el portón de un extremo al otro

const esCarga = (el) => el.t === 'bobina' || el.t === 'piloto' || el.t === 'sirena';
const esGuardamotor = (el) => el.a === 'aux' && /^Q/.test(el.tag);

// Recorre todos los elementos (también dentro de los paralelos)
function cada(items, fn) {
  for (const it of items) {
    if (it.par) it.par.forEach((r) => cada(r, fn));
    else fn(it);
  }
}
export function elementos(circuito) {
  const out = [];
  circuito.forEach((rama) => cada(rama, (el) => out.push(el)));
  return out;
}

// ---------- Controles que tiene un esquema ----------
// Devuelve lo que el usuario puede accionar, agrupado y sin repetir etiquetas.
export function controles(e) {
  const els = elementos(e.mando);
  const visto = new Set();
  const out = { pulsadores: [], emergencias: [], selectores: [], sensores: [], protecciones: [], nivel: false, red: false, porton: e.id === 'porton' };
  for (const el of els) {
    if (el.a === 'pulsador' && !visto.has(el.tag)) {
      visto.add(el.tag);
      // El texto que manda es el del contacto principal (NA de partida o NC de parada)
      const prin = els.find((x) => x.tag === el.tag && x.a === 'pulsador' && (x.pins === '13-14' || x.pins === '11-12')) || el;
      out.pulsadores.push({ tag: el.tag, txt: prin.txt, parada: prin.t === 'nc' });
    }
    if (el.a === 'emergencia' && !visto.has(el.tag)) { visto.add(el.tag); out.emergencias.push({ tag: el.tag, txt: el.txt }); }
    if (el.a === 'selector' && !visto.has(el.tag)) {
      visto.add(el.tag);
      const p1 = els.find((x) => x.tag === el.tag && String(x.pins).startsWith('1'));
      const p2 = els.find((x) => x.tag === el.tag && String(x.pins).startsWith('2'));
      const pos = p2 ? [p1?.txt ?? '1', '0', p2.txt] : ['0', p1?.txt ?? '1'];
      out.selectores.push({ tag: el.tag, pos, ini: p2 ? 1 : 0 });
    }
    if (['boya', 'presion', 'temperatura', 'flujo'].includes(el.a) && !visto.has(el.tag)) { visto.add(el.tag); out.sensores.push({ tag: el.tag, a: el.a, txt: el.txt }); }
    if (el.a === 'final' && !out.porton && !visto.has(el.tag)) { visto.add(el.tag); out.sensores.push({ tag: el.tag, a: el.a, txt: el.txt }); }
    if ((esGuardamotor(el) || el.a === 'termico') && !visto.has(el.tag)) { visto.add(el.tag); out.protecciones.push({ tag: el.tag, tipo: el.a === 'termico' ? 'termico' : 'guardamotor' }); }
    if (el.a === 'nivel') out.nivel = true;
    if (el.a === 'asimetria') out.red = true;
  }
  return out;
}

export function nuevoEstado(e) {
  const c = controles(e);
  const s = {
    luz: true, t: 0, pulsados: {}, enclavados: {}, selector: {}, sensores: {}, disparados: {},
    fallaRed: false, agua: true, bobinas: {}, desde: {}, oscila: false, eventos: [], pos: 0,
  };
  c.selectores.forEach((x) => { s.selector[x.tag] = x.ini; });
  if (c.porton) actualizarFinales(e, s);
  resolver(e, s, { sinEventos: true });
  return s;
}

// ---------- Estado de cada contacto ----------
export function timerListo(s, tag) {
  return !!s.bobinas[tag] && s.desde[tag] != null && s.t - s.desde[tag] >= T_TIMER - 1e-9;
}

// true si el elemento está accionado (fuera de su posición de reposo)
export function actuado(el, s) {
  switch (el.a) {
    case 'pulsador': return !!s.pulsados[el.tag];
    case 'emergencia': return !!s.enclavados[el.tag];
    case 'selector': return (s.selector[el.tag] ?? 0) === (String(el.pins).startsWith('2') ? 2 : 1);
    case 'boya': case 'presion': case 'temperatura': case 'flujo': case 'final': return !!s.sensores[el.tag];
    case 'termico': return !!s.disparados[el.tag];
    case 'asimetria': return s.luz && !s.fallaRed; // el relé está "tirado" mientras la red está bien
    case 'nivel': return !!s.bobinas[el.tag] && s.agua;
    case 'timer': return timerListo(s, el.tag);
    case 'aux':
      if (esGuardamotor(el)) return String(el.pins) === '97-98' ? !!s.disparados[el.tag] : !s.disparados[el.tag];
      return !!s.bobinas[el.tag];
    default: return false;
  }
}
export const cerrado = (el, s) => (el.t === 'nc' ? !actuado(el, s) : actuado(el, s));

// Un elemento o paralelo deja pasar la tensión (las cargas no: después de una bobina está el neutro)
function pasa(it, s) {
  if (it.par) return it.par.some((r) => r.every((x) => pasa(x, s)));
  if (esCarga(it)) return false;
  return cerrado(it, s);
}

// Tensión en cada punto de una serie. top: hay tensión arriba; fondo: hay tensión abajo (dentro de un
// paralelo, que llega por otra rama). Junta en "cargas" las bobinas, pilotos y sirenas con tensión.
// Devuelve { v: tensión en los n+1 nodos, det: por elemento { vin, vout, ramas? } }.
export function tension(items, top, fondo, s, cargas) {
  const n = items.length;
  const v = Array(n + 1).fill(false);
  v[0] = top;
  for (let i = 0; i < n; i++) v[i + 1] = v[i] && pasa(items[i], s);
  if (fondo) {
    v[n] = true;
    for (let i = n - 1; i >= 1; i--) if (v[i + 1] && pasa(items[i], s)) v[i] = true;
  }
  const det = items.map((it, i) => {
    if (it.par) return { vin: v[i], vout: v[i + 1], ramas: it.par.map((r) => tension(r, v[i], v[i + 1], s, cargas)) };
    if (esCarga(it) && v[i]) cargas.add(it.tag);
    return { vin: v[i], vout: v[i + 1] };
  });
  return { v, det };
}

export function bobinasDe(circuito) {
  return [...new Set(elementos(circuito).filter((el) => el.t === 'bobina').map((el) => el.tag))];
}

// Calcula el estado estable de las bobinas: cada bobina cambia y eso abre o cierra sus contactos, así que
// se repite hasta que nada cambie. Si nunca se estabiliza, el circuito "vibra".
export function resolver(e, s, { sinEventos = false } = {}) {
  const tags = bobinasDe(e.mando);
  for (const t of tags) s.bobinas[t] = !!s.bobinas[t];
  const antes = { ...s.bobinas };
  const timersAntes = Object.fromEntries(tags.map((t) => [t, timerListo(s, t)]));
  let cargas = new Set();
  let ramas = [];
  s.oscila = false;
  for (let k = 0; k < 40; k++) {
    cargas = new Set();
    ramas = e.mando.map((r) => tension(r, s.luz, false, s, cargas));
    let cambio = false;
    for (const t of tags) {
      const on = cargas.has(t);
      if (!!s.bobinas[t] !== on) {
        cambio = true;
        s.bobinas[t] = on;
        s.desde[t] = on ? s.t : null;
      }
    }
    if (!cambio) break;
    if (k === 39) s.oscila = true;
  }
  if (!sinEventos) {
    for (const t of tags) {
      if (!!antes[t] !== !!s.bobinas[t]) evento(s, `${t} ${s.bobinas[t] ? 'se energiza' : 'se suelta'}`);
      else if (!timersAntes[t] && timerListo(s, t)) evento(s, `${t} cumplió el tiempo: cambian sus contactos`);
    }
    if (s.oscila) evento(s, 'El circuito no se estabiliza: el contactor vibraría');
  }
  s.cargas = cargas;
  s.ramas = ramas;
  return s;
}

function evento(s, txt) {
  s.eventos.unshift({ t: Math.round(s.t * 10) / 10, txt });
  s.eventos.length = Math.min(s.eventos.length, 8);
}

// ---------- Motores ----------
// Lo que hace cada motor según los contactores cerrados (circuito de fuerza del esquema).
export function motores(e, s) {
  const k = (t) => !!s.bobinas[t] && s.luz;
  const ok = (q) => !s.disparados[q];
  switch (e.fuerza) {
    case 'inv': {
      if (k('KM1') && k('KM2')) return [{ tag: 'M1', estado: 'corto', txt: '¡Cortocircuito entre fases! KM1 y KM2 cerrados a la vez' }];
      if (!ok('Q2')) return [{ tag: 'M1', estado: 'parado', txt: 'Detenido: disparó Q2' }];
      if (k('KM1')) return [{ tag: 'M1', estado: 'gira', sentido: 1, txt: e.id === 'porton' ? 'Abriendo' : 'Gira a la derecha' }];
      if (k('KM2')) return [{ tag: 'M1', estado: 'gira', sentido: -1, txt: e.id === 'porton' ? 'Cerrando' : 'Gira a la izquierda' }];
      return [{ tag: 'M1', estado: 'parado', txt: 'Detenido' }];
    }
    case 'yd': {
      if (k('KM2') && k('KM3')) return [{ tag: 'M1', estado: 'corto', txt: '¡Cortocircuito! KM2 y KM3 cerrados a la vez' }];
      if (!ok('Q2')) return [{ tag: 'M1', estado: 'parado', txt: 'Detenido: disparó Q2' }];
      if (k('KM1') && k('KM3')) return [{ tag: 'M1', estado: 'gira', sentido: 1, txt: 'Partiendo en estrella (corriente reducida a 1/3)' }];
      if (k('KM1') && k('KM2')) return [{ tag: 'M1', estado: 'gira', sentido: 1, txt: 'En triángulo, a plena tensión' }];
      if (k('KM1')) return [{ tag: 'M1', estado: 'parado', txt: 'KM1 cerrado, pero sin estrella ni triángulo: no gira' }];
      return [{ tag: 'M1', estado: 'parado', txt: 'Detenido' }];
    }
    case 'dos': return [['M1', 'KM1', 'Q12'], ['M2', 'KM2', 'Q22']].map(([m, km, q]) => {
      if (!ok(q)) return { tag: m, estado: 'parado', txt: `Detenido: disparó ${q}` };
      return k(km) ? { tag: m, estado: 'gira', sentido: 1, txt: 'En marcha' } : { tag: m, estado: 'parado', txt: 'Detenido' };
    });
    default: {
      if (!ok('Q2')) return [{ tag: 'M1', estado: 'parado', txt: 'Detenido: disparó Q2' }];
      return [k('KM1') ? { tag: 'M1', estado: 'gira', sentido: 1, txt: 'En marcha' } : { tag: 'M1', estado: 'parado', txt: 'Detenido' }];
    }
  }
}

// ---------- Paso del tiempo ----------
function actualizarFinales(e, s) {
  s.sensores.S3 = s.pos >= 1 - 1e-9; // fin abierto
  s.sensores.S4 = s.pos <= 1e-9; // fin cerrado
}

// Avanza dt segundos: temporizadores y, en el portón, el recorrido hasta los finales de carrera.
export function avanzar(e, s, dt) {
  s.t += dt;
  if (e.id === 'porton') {
    const m = motores(e, s)[0];
    if (m.estado === 'gira') {
      s.pos = Math.min(1, Math.max(0, s.pos + (m.sentido * dt) / T_PORTON));
      const antes = [s.sensores.S3, s.sensores.S4];
      actualizarFinales(e, s);
      if (!antes[0] && s.sensores.S3) evento(s, 'El portón llegó al final: S3 abre');
      if (!antes[1] && s.sensores.S4) evento(s, 'El portón llegó al final: S4 abre');
    } else actualizarFinales(e, s);
  }
  return resolver(e, s);
}

// ¿Hay algo que siga cambiando con el tiempo? (para saber si el reloj debe seguir corriendo)
export function enMovimiento(e, s) {
  const timers = bobinasDe(e.mando).some((t) => s.bobinas[t] && s.desde[t] != null && !timerListo(s, t)
    && elementos(e.mando).some((el) => el.a === 'timer' && el.tag === t));
  const porton = e.id === 'porton' && motores(e, s)[0].estado === 'gira';
  return timers || porton;
}

// Cambia una entrada y recalcula. accion: { tipo, tag, valor }
export function accionar(e, s, { tipo, tag, valor }) {
  const nombre = (txt) => evento(s, txt);
  switch (tipo) {
    case 'pulsar': if (!!s.pulsados[tag] !== !!valor) { s.pulsados[tag] = !!valor; nombre(`${valor ? 'Pulsas' : 'Sueltas'} ${tag}`); } break;
    case 'emergencia': s.enclavados[tag] = !s.enclavados[tag]; nombre(s.enclavados[tag] ? `Golpeas la emergencia ${tag}: queda enclavada` : `Desenclavas ${tag}`); break;
    case 'selector': {
      s.selector[tag] = valor;
      const pos = controles(e).selectores.find((x) => x.tag === tag)?.pos;
      nombre(`Giras ${tag} a «${pos?.[valor] ?? valor}»`);
      break;
    }
    case 'sensor': s.sensores[tag] = !s.sensores[tag]; nombre(`${tag} ${s.sensores[tag] ? 'se activa' : 'vuelve a reposo'}`); break;
    case 'disparo': s.disparados[tag] = !s.disparados[tag]; nombre(s.disparados[tag] ? `Dispara ${tag}` : `Rearmas ${tag}`); break;
    case 'red': s.fallaRed = !s.fallaRed; nombre(s.fallaRed ? 'Se pierde una fase' : 'Vuelven las tres fases'); break;
    case 'agua': s.agua = !s.agua; nombre(s.agua ? 'Vuelve el agua al pozo' : 'El pozo se queda sin agua'); break;
    case 'luz': s.luz = !s.luz; nombre(s.luz ? 'Vuelve la luz' : 'Se corta la luz'); break;
    default: break;
  }
  return resolver(e, s);
}
