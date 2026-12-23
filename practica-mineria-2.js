// Modo práctica, ruta Minería, niveles 6 a 10: aislar la correa para trabajar en ella, luz en el túnel, bomba de
// drenaje, zonas con vapores inflamables y puesta en marcha de la mina.
import { punto, num, elegida, revisaOrden, minus } from './practica-motor.js';
import { corrienteMotor, caidaTension, RHO_CAIDA_CU, X_CAIDA } from './calc.js';
import * as D from './practica-dibujos.js';

const { texto, rect, circ, linea, trazo, corre, visto, panel, jumbo, minero, TINTA, GRIS, ROCA, TIERRA } = D;

// ============================== 6. Bloqueo de la correa ==============================
// Qué pasa con cada maniobra. arco: el seccionador se movió con la correa andando. suelta: la traba se puso con la banda
// en movimiento. probado: se dio la marcha con el seccionador abierto y con candado.
export function aislar6(r) {
  const v = { q1: true, s1: true, ca: false, cp: false, pm: false, q2: true }; let arco = false; let suelta = false; let probado = false;
  for (const x of r) {
    const anda = v.q1 && v.s1;
    if (x === 'pm') { v.pm = true; probado = probado || (v.ca && !v.s1); continue; }
    if (x === 's1' && v.ca) continue; // el candado no deja moverlo
    if (x === 's1' && v.q1) arco = true;
    if (x === 'cp' && !v.cp && anda) suelta = true;
    v[x] = !v[x];
  }
  return { v, anda: v.q1 && v.s1, arco, suelta, probado };
}
const candado = (x, y, k = 1, c = '#d6453d') => D.en(x, y, k, `${trazo('M-7 -2 V-9 a7 7 0 0 1 14 0 V-2', { c: '#64748b', g: 3.4 })}${rect(-11, -3, 22, 18, { f: c, b: '#3b0d0a', g: 1.6, r: 4 })}${circ(0, 5, 2.4, { f: '#fff', g: 0.8 })}`);
// Correa vista de lado, con su contrapeso. suelo: y del piso
function correa6({ anda = false, traba = false, guarda = true, rodillo = true, peso = 0 } = {}) {
  let s = [40, 232, 322].map((x) => trazo(`M${x} 206 L${x - 9} 284 M${x} 206 L${x + 9} 284`, { c: '#64748b', g: 3 })).join('') + rect(118, 196, 8, 90, { f: '#94a3b8', b: '#475569', g: 1.4, r: 1 }) + rect(174, 196, 8, 90, { f: '#94a3b8', b: '#475569', g: 1.4, r: 1 });
  const y = 236 + peso; s += trazo(`M24 206 H128 Q136 206 136 214 V${y} A14 14 0 0 0 164 ${y} V214 Q164 206 172 206 H340`, { c: '#1f2933', g: 5 }) + rect(24, 183, 318, 9, { f: '#1f2933', b: '#0b1520', g: 1, r: 4.5 }) + (anda ? corre('M30 183 H338', '#ffd23f', 2.6, '9 7') : '');
  s += [40, 84, 128, 172, 216, 262, 306].map((x) => (x === 262 && !rodillo ? circ(x, 196, 5, { f: 'none', b: D.MAL, g: 1.8, d: '3 3' }) : circ(x, 196, 5, { f: '#e2e8f0', b: '#475569', g: 1.6 }))).join('') + [24, 342].map((x) => circ(x, 194, 12, { f: '#94a3b8', b: '#334155', g: 2 })).join('');
  s += circ(150, y, 11, { f: '#94a3b8', b: '#334155', g: 2 }) + rect(134, y + 13, 32, 26, { f: '#475569', b: '#1f2933', g: 1.8, r: 3 }) + (traba ? trazo(`M122 ${y + 26} H178`, { c: '#ffb703', g: 5 }) + trazo(`M122 ${y + 26} H178`, { c: '#7a5200', g: 1.4, dash: '4 3' }) : '');
  return s + rect(362, 182, 32, 26, { f: '#2f7fb8', b: '#163b58', g: 2, r: 4 }) + linea(354, 194, 362, 194, { c: '#475569', g: 6 }) + (guarda ? rect(351, 184, 14, 20, { f: '#ffd23f', b: '#8a6500', g: 1.8, r: 2 }) : '');
}
const FONDO6 = `<rect width="400" height="300" fill="#dcebf3"/><rect y="284" width="400" height="16" fill="${TIERRA}"/>`;
const seccionador = (abierto, x = 240, y = 66) => circ(x, y, 18, { f: '#fff', b: '#475569', g: 2 }) + linea(x, y + (abierto ? 0 : 13), x, y - (abierto ? 0 : 13), { c: D.MAL, g: 7 }) + (abierto ? linea(x - 13, y, x + 13, y, { c: D.MAL, g: 7 }) : '') + circ(x, y, 3, { f: '#7d1f14', g: 0.6 })
  + rect(x + 26, y - 20, 34, 40, { f: '#0f1b2a', b: '#475569', g: 1.8, r: 4 }) + [34, 43, 52].map((d) => linea(x + d, y - 15, x + d, y - 8, { c: '#cbd5e1', g: 2 }) + linea(x + d, y + 8, x + d, y + 15, { c: '#cbd5e1', g: 2 }) + linea(x + d, y + 8, abierto ? x + d - 6 : x + d, y - 8, { c: abierto ? '#ffb4a8' : '#9ff2b8', g: 2.4 })).join('');
function dibBloqueo(r, { viva = false, hecho = false } = {}) {
  const m = aislar6(r); const { v } = m; const parte = viva && !m.arco && (v.s1 || !v.ca); // si algo quedó sin bloquear, otra persona la hace partir
  const [q1, s1] = [v.q1 || parte, v.s1 || parte]; const caja = (x, w, t) => D.cuerpo(x, 8, w, 112, { f: '#fdfefe', b: '#475569', g: 2, r: 12 }) + texto(x + w / 2, 26, t, { s: 12, a: 'middle', b: true });
  let s = FONDO6 + linea(152, 66, 206, 66, { c: q1 ? '#d9480f' : '#94a3b8', g: 4 }) + trazo('M378 116 V182', { c: m.anda || parte ? '#d9480f' : '#94a3b8', g: 4 }) + (q1 && s1 ? corre('M152 66 H206') : '') + (m.anda || parte ? corre('M378 118 V182') : '');
  s += caja(6, 146, 'Sala eléctrica') + D.din(34, 33, { txt: ['Q1'], on: q1, h: 66, w: 30 }) + D.din(96, 33, { txt: ['Q2'], on: v.q2, h: 66, w: 30 }) + texto(49, 111, 'Correa', { s: 11, a: 'middle' }) + texto(111, 111, 'Drenaje', { s: 11, a: 'middle' });
  s += caja(206, 188, 'Al lado de la correa') + seccionador(!s1) + texto(252, 111, 'S1', { s: 11.5, a: 'middle', b: true }) + (v.ca ? candado(322, 64, 1.05) + rect(311, 82, 22, 13, { f: '#fff', b: '#7d1f14', g: 1.2, r: 2 }) + texto(322, 92, 'NO', { s: 9.5, a: 'middle', b: true, c: D.MAL }) : circ(322, 66, 14, { f: 'none', b: '#94a3b8', g: 1.8, d: '4 4' })) + texto(322, 111, 'Candado', { s: 11, a: 'middle' });
  s += circ(371, 66, 13, { f: D.BIEN, b: '#0d4a27', g: 2.4 }) + trazo('M367 59 L378 66 L367 73 Z', { f: '#fff', c: '#fff', g: 1 }) + texto(372, 111, 'Marcha', { s: 11, a: 'middle' });
  s += correa6({ anda: m.anda || parte, traba: v.cp, rodillo: false, peso: viva && !v.cp ? 8 : 0 }) + texto(68, 174, 'CV-401', { s: 12.5, a: 'middle', b: true }) + (v.cp ? '' : circ(196, 262, 13, { f: '#fff', b: '#94a3b8', g: 1.8, d: '4 4' })) + (v.cp ? trazo('M182 262 H204', { c: '#ffb703', g: 5 }) : '') + texto(196, 244, 'Traba', { s: 11, a: 'middle' });
  // Bomba de drenaje y el agua que saca
  s += D.agua(50, 254, 66, 44, v.q2 ? 0.14 : viva ? 0.9 : 0.32, viva && !v.q2 ? { sigue: D.hacia(0.32, 0.9) } : {}) + D.bomba(84, 262, { r: 12, on: v.q2 }) + texto(84, 238, 'Drenaje', { s: 11, a: 'middle' });
  s += (parte ? D.late(D.resplandor(286, 260, 30, { c: '#ff5a36', o: 0.9 })) : '') + minero(286, 286, { k: 1 }) + rect(254, 274, 20, 9, { f: '#e2e8f0', b: '#475569', g: 1.6, r: 4 }) + texto(236, 172, 'Rodillo trabado', { s: 11.5, a: 'start', c: D.MAL, b: true }) + trazo('M262 176 V188', { c: D.MAL, g: 2 });
  if (viva && m.arco) s += D.chispa(272, 62, 1.5);
  if (viva && !hecho) s += D.late(D.etiqueta(262, 142, m.arco ? 'Un arco en el seccionador' : parte ? (m.anda ? 'La correa sigue andando' : 'Alguien la hizo partir') : !v.cp || m.suelta ? 'La banda se movió' : !v.q2 ? 'El túnel se inunda' : 'Nadie lo comprobó', { f: D.MAL, s: 11.5 }));
  if (hecho) s += D.etiqueta(262, 142, 'Se puede entrar', { f: D.BIEN, s: 12.5 });
  return { h: 300, cuerpo: s, alt: `Correa CV-401 con un rodillo trabado. ${m.anda ? 'Está andando' : parte ? 'Otra persona la hizo partir' : 'Está detenida'}. Automático Q1 ${v.q1 ? 'conectado' : 'cortado'}, seccionador S1 ${v.s1 ? 'cerrado' : 'abierto'}, candado ${v.ca ? 'puesto' : 'sin poner'}, contrapeso ${v.cp ? 'trabado' : 'suelto'}, bomba de drenaje ${v.q2 ? 'funcionando' : 'detenida'}.` };
}
const T6 = [
  { id: 'can', n: 'Cada persona saca su candado' }, { id: 'mar', n: 'Conectar Q1 y dar marcha' }, { id: 'con', n: 'Contar a las personas y avisar que se va a energizar' },
  { id: 'gua', n: 'Poner las guardas y soltar el contrapeso' }, { id: 'cie', n: 'Cerrar el seccionador S1' }, { id: 'her', n: 'Retirar herramientas y repuestos' },
];
const N6 = { can: 'sacar los candados', mar: 'la marcha', con: 'contar a las personas', gua: 'poner las guardas', cie: 'cerrar S1', her: 'retirar las herramientas' };
function dibEntrega(r, { viva = false, hecho = false } = {}) {
  const ya = (x) => r.includes(x); const antes = (a, b) => ya(a) && (!ya(b) || r.indexOf(a) < r.indexOf(b)); const anda = ya('mar') && antes('cie', 'mar'); let s = FONDO6;
  s += D.cuerpo(206, 8, 188, 112, { f: '#fdfefe', b: '#475569', g: 2, r: 12 }) + texto(300, 26, 'Al lado de la correa', { s: 12, a: 'middle', b: true }) + seccionador(!ya('cie')) + texto(252, 111, 'S1', { s: 11.5, a: 'middle', b: true }) + (ya('can') ? texto(350, 70, 'Sin candados', { s: 11.5, a: 'middle', c: GRIS }) : [['#d6453d', 326], ['#2f7fb8', 350], ['#2e9d3a', 374]].map(([c, x]) => candado(x, 60, 0.92, c)).join('') + texto(350, 96, 'Tres personas', { s: 11, a: 'middle' }));
  s += D.cuerpo(6, 8, 188, 112, { f: '#fdfefe', b: '#475569', g: 2, r: 12 }) + texto(100, 26, 'Lo que llevas', { s: 12, a: 'middle', b: true }) + T6.map((_, i) => { const [x, y] = [34 + (i % 3) * 66, 54 + Math.floor(i / 3) * 40]; const puesta = i < r.length; return circ(x, y, 14, { f: puesta ? '#12324f' : '#fff', b: puesta ? '#12324f' : '#94a3b8', g: 1.8, ...(puesta ? {} : { d: '4 4' }) }) + texto(x, y + 5, String(i + 1), { s: 13.5, a: 'middle', b: true, c: puesta ? '#fff' : GRIS }); }).join('');
  s += correa6({ anda, traba: !ya('gua'), guarda: ya('gua') }) + texto(68, 174, 'CV-401', { s: 12.5, a: 'middle', b: true });
  s += ya('her') ? '' : trazo('M214 180 l22 -8 M228 178 l16 -3', { c: '#475569', g: 4.4 }) + rect(246, 168, 26, 14, { f: '#d6453d', b: '#7d1f14', g: 1.6, r: 3 });
  // Dos personas trabajan junto a la banda y una queda al otro lado, donde no se ve desde S1
  const falta = viva && !hecho && !antes('con', 'can');
  s += (falta ? D.late(D.resplandor(100, 262, 30, { c: '#ff5a36', o: 0.9 })) : '') + (viva && !antes('cie', 'mar') ? D.chispa(272, 62, 1.5) : '') + (falta ? [330, 354, 100] : ya('con') ? [330, 354, 378] : [286, 210, 100]).map((x, i) => minero(x, 286, { k: 0.92, c: ['#e8590c', '#2f7fb8', '#2e9d3a'][i] })).join('');
  if (viva && !hecho) s += D.late(D.etiqueta(200, 142, !antes('con', 'can') || !antes('con', 'mar') ? 'Quedó una persona en la correa' : !antes('gua', 'can') ? 'El acoplamiento gira sin guarda' : !antes('cie', 'mar') ? 'S1 se cerró con la marcha dada' : 'Alguien volvió a entrar', { f: D.MAL, s: 11.5 }));
  if (hecho) s += D.etiqueta(200, 142, 'La correa anda y no hay nadie adentro', { f: D.BIEN, s: 12 });
  return { h: 300, cuerpo: s, alt: `Correa CV-401 después de cambiar el rodillo. ${r.length} de 6 pasos en orden. Seccionador ${ya('cie') ? 'cerrado' : 'abierto'}, ${ya('can') ? 'sin candados' : 'con tres candados'}, personas ${ya('con') ? 'afuera' : 'junto a la correa'}. La correa ${anda ? 'anda' : 'está detenida'}.` };
}
const VOZ_Q = { si: 'Conectado', no: 'Cortado', poner: 'conectar', sacar: 'cortar', el: 'el' };
const M6 = {
  id: 'm6', titulo: 'Manos en la correa', sub: 'Bloqueo, candado y vuelta al servicio', pieza: 'El seccionador con sus candados',
  orden: 'Un rodillo se trabó y hay que cambiarlo a mano, dentro de la correa. Déjala sin energía para que nadie la haga partir, y después devuélvela al servicio.',
  datos: [['Correa', 'CV-401, 30 kW, andando'], ['Automáticos', 'En la sala eléctrica, sin vista a la correa'], ['Seccionador S1', 'Al lado de la correa, con porta candado. No es para cortar con carga'], ['Contrapeso', 'Mantiene tensa la banda']],
  etapas: [
    {
      tipo: 'maniobrar', titulo: 'Deja la correa sin energía', pide: 'Toca cada elemento en el orden en que lo harías. Lo que muevas cambia en el dibujo.', boton: 'Entrar a cambiar el rodillo', logro: 'La correa está cortada, con tu candado puesto y comprobada. Nadie la puede hacer partir mientras trabajas.',
      mandosN: 'Maniobras', mandos: [
        { id: 'q1', n: 'Automático Q1, correa', x: 49, y: 66, voz: VOZ_Q }, { id: 'q2', n: 'Automático Q2, drenaje', x: 111, y: 66, voz: VOZ_Q },
        { id: 's1', n: 'Seccionador S1', x: 240, y: 66, voz: { si: 'Cerrado', no: 'Abierto', poner: 'cerrar', sacar: 'abrir', el: 'el' } }, { id: 'ca', n: 'Candado y tarjeta en S1', x: 322, y: 66, voz: { si: 'Puesto', no: 'Sin poner', poner: 'poner', sacar: 'sacar', el: 'el' } },
        { id: 'pm', n: 'Botón de marcha', x: 371, y: 66, voz: { si: 'Ya lo probaste', no: 'Sin probar', poner: 'probar', sacar: 'probar otra vez', el: 'el' } }, { id: 'cp', n: 'Traba del contrapeso', x: 196, y: 262, voz: { si: 'Puesta', no: 'Sin poner', poner: 'poner', sacar: 'sacar' } },
      ],
      estado: (r) => aislar6(r).v, impide: (r, x) => (x === 's1' && aislar6(r).v.ca ? 'El candado no deja mover el seccionador. Si te equivocaste, sácalo primero.' : ''), dibujo: dibBloqueo, solucion: ['q1', 's1', 'ca', 'pm', 'cp'],
      pistas: ['Un seccionador no está hecho para cortar corriente. ¿Quién detiene la correa primero?', 'El candado sirve si S1 quedó abierto. Después se comprueba que la correa no parte.', 'La banda está tensa por un peso que cuelga. Eso no se corta con un automático.'],
      revisar(r) {
        const m = aislar6(r); const { v } = m;
        return [
          punto(!m.arco, 'El seccionador se movió sin corriente', 'Moviste S1 con la correa alimentada desde Q1. Entre los contactos se forma un arco que lo destruye.', 'Criterio: un seccionador común no está hecho para cortar corriente de carga. Primero se corta con el automático y después se abre el seccionador.'),
          punto(!v.s1, 'La correa quedó cortada a la vista de quien trabaja', v.q1 ? 'La correa sigue andando. El rodillo te toma la mano apenas lo tocas.' : 'Cortaste en la sala y S1 quedó cerrado. Allá alguien conecta Q1 sin saber que estás adentro.', 'El tablero de comando va con vista a la máquina (RIC N°07, 5.1.5). Si por operación o por terreno no se puede, un enclavamiento impide alimentarla mientras se trabaja en ella. Puede ser un interruptor manual con vista al equipo, que además se pueda bloquear (RIC N°07, 5.1.6).'),
          punto(v.ca && !v.s1, 'El corte quedó con candado y tarjeta', v.ca ? 'Pusiste el candado con S1 cerrado. Lo que quedó bloqueado es la correa con energía.' : 'Un compañero ve la correa detenida, cierra S1 y da la marcha.', 'Mientras se trabaja en una máquina, los medios de desconexión quedan bloqueados con un sello o mecanismo inviolable y etiquetados en la posición abierta (RIC N°11, 13.5.6).'),
          punto(m.probado, 'Se comprobó que la correa no parte', v.pm ? 'Diste la marcha antes de tener S1 abierto y con candado. Esa prueba no dice nada.' : 'Nadie lo comprobó. El rótulo estaba cambiado, y lo que quedó sin energía fue otra correa.', 'Criterio: con el candado puesto se da la marcha para comprobar que no parte. Si hay que tocar partes eléctricas, además se mide la ausencia de tensión (RIC N°17, 6.3.2.3).'),
          punto(v.cp && !m.suelta, 'El contrapeso está trabado', m.suelta ? 'Pusiste la traba con la banda en movimiento y salió volando.' : 'Al soltar el rodillo, el contrapeso baja de golpe, tira la banda y te aprieta la mano.', 'Criterio: cortar la electricidad no quita la energía de un peso colgado. Se traba antes de entrar. El RIC no trata esta energía.'),
          punto(v.q2, 'La bomba de drenaje sigue funcionando', 'Q2 no es de la correa. Cortaste el drenaje y el túnel se empieza a llenar de agua.', 'Los aparatos de maniobra van rotulados con su número de circuito y servicio (RIC N°02, 5.3.7). Se lee el rótulo antes de cortar.'),
        ];
      },
    },
    {
      tipo: 'ordenar', titulo: 'Devuelve la energía', pide: 'El rodillo nuevo está puesto. Ordena los pasos para que la correa vuelva a andar sin dejar a nadie adentro.', boton: 'Volver al servicio', logro: 'La correa vuelve a andar con sus guardas puestas y con las tres personas afuera.',
      tarjetas: T6, dibujo: dibEntrega, solucion: ['her', 'gua', 'con', 'can', 'cie', 'mar'],
      pistas: ['El candado es lo que protege a cada persona. ¿Qué tiene que estar listo antes de sacarlo?', 'Se cierra el seccionador sin carga, y recién entonces se da la marcha.'],
      revisar: revisaOrden([
        ['her', 'con', 'Contaste a las tres personas, y una volvió a entrar a buscar una llave.', 'Criterio: primero se termina de trabajar y después se cuenta. El RIC no fija este orden.'],
        ['gua', 'can', 'Sin los candados, la correa partió con el acoplamiento a la vista.', 'El acoplamiento lleva una barrera que evita el contacto con la parte que gira (RIC N°07, 5.4.10). Se repone antes de poder energizar.'],
        ['con', 'can', 'Sacaron los candados sin contar. Una persona seguía al otro lado, donde no se ve desde S1.', 'Criterio: nadie saca su candado hasta que todos están afuera y avisados. Los pasos los fija el procedimiento escrito, que el RIC N°07, 5.1.6 c) pide cuando el bloqueo está sin vista al equipo.'],
        ['can', 'cie', 'S1 no se mueve: todavía tiene tres candados. Alguien lo fuerza con una barra.', 'El bloqueo es un sello o mecanismo inviolable (RIC N°11, 13.5.6). No se fuerza: cada persona saca el suyo.'],
        ['cie', 'mar', 'Diste la marcha con S1 abierto y después lo cerraste. La correa partió de golpe y S1 hizo un arco.', 'Criterio: el seccionador se cierra sin carga, igual que se abre.'],
      ], N6),
    },
  ],
  aprendiste: ['Mientras se trabaja en una máquina, su desconexión queda bloqueada y con tarjeta en la posición abierta (RIC N°11, 13.5.6).', 'El tablero de comando va con vista a la máquina (RIC N°07, 5.1.5). Si no se puede, un enclavamiento impide alimentarla mientras se trabaja en ella (RIC N°07, 5.1.6).', 'En minería la operación y la mantención cumplen además con la norma NFPA 70E (RIC N°17, 5.2).', 'El RIC no trata las energías que no son eléctricas, como un contrapeso. También se traban antes de entrar.'],
  enlaces: [['trabajo-seguro', 'Trabajo seguro: las 5 reglas de oro'], ['zonas/mineria', 'Faenas mineras: lo que pide el RIC N°11']],
};

// ============================== 7. Luz en el túnel ==============================
export const LUG7 = [
  { id: 'A', n: 'A. Frente de trabajo', x: 44, y: 150 }, { id: 'B', n: 'B. Retorno de la correa', x: 112, y: 150 }, { id: 'C', n: 'C. Galería tapiada', x: 156, y: 52 },
  { id: 'D', n: 'D. Bodega cerrada', x: 188, y: 238 }, { id: 'E', n: 'E. Tensado de la correa', x: 226, y: 150 }, { id: 'F', n: 'F. Cruce a la salida', x: 292, y: 100 }, { id: 'G', n: 'G. Descarga en el patio', x: 366, y: 150 },
];
const LUCES7 = ['l1', 'l2', 'l3', 'l4'];
const alumbra = (r, id) => LUCES7.some((l) => r[l] === id);
const casco = (x, y, c = '#fff') => circ(x, y, 5, { f: c, b: '#334155', g: 1.4 });
const lampara = (x, y) => `${D.resplandor(x, y, 38, { o: 0.75 })}${circ(x, y, 9, { f: '#fff3b0', b: '#d99a00', g: 2.4 })}`;
const senalSalida = (x, y, k = 1) => D.en(x, y, k, `${rect(-25, -11, 50, 22, { f: D.BIEN, b: '#fff', g: 1.8, r: 4 })}${texto(0, 4.2, 'SALIDA', { s: 11.5, a: 'middle', b: true, c: '#fff' })}`);
function dibTunel(r, { viva = false, hecho = false } = {}) {
  const suelo = '#6b5d50'; let s = `<rect width="400" height="288" fill="#3a322b"/>${[[20, 40], [92, 30], [236, 40], [60, 236], [268, 226], [120, 252]].map(([x, y]) => trazo(`M${x} ${y} l14 -8 l12 9 l-10 10 Z`, { c: '#4b4138', f: '#443a32', g: 1.4 })).join('')}`;
  // Galerías vistas desde arriba y el patio a la derecha
  s += rect(12, 106, 66, 88, { f: suelo, b: 'none', g: 0, r: 12 }) + rect(60, 124, 280, 52, { f: suelo, b: 'none', g: 0, r: 0 }) + rect(134, 26, 44, 104, { f: suelo, b: 'none', g: 0, r: 4 }) + rect(166, 170, 44, 88, { f: suelo, b: 'none', g: 0, r: 4 }) + rect(272, 0, 40, 130, { f: suelo, b: 'none', g: 0, r: 0 });
  s += `<path d="M334 0 H400 V288 H336 L342 214 L330 178 V122 L342 74 Z" fill="#e6d3ad"/>` + [0, 1, 2, 3, 4].map((i) => rect(134 + i * 9, 84, 8, 10, { f: '#a1553b', b: '#5b2c1c', g: 1.2, r: 1 }) + rect(134 + i * 9, 95, 8, 10, { f: '#a1553b', b: '#5b2c1c', g: 1.2, r: 1 })).join('') + rect(168, 186, 40, 9, { f: '#64748b', b: '#1f2933', g: 1.6, r: 2 }) + candado(188, 199, 0.62, '#94a3b8');
  s += rect(100, 142, 270, 16, { f: '#1f2933', b: '#0b1520', g: 1.6, r: 7 }) + corre('M112 150 H358', '#8b98a8', 2.4, '8 8') + [104, 220, 232, 366].map((x) => rect(x - 3, 138, 6, 24, { f: '#94a3b8', b: '#334155', g: 1.4, r: 2 })).join('');
  s += rect(20, 116, 26, 13, { f: '#f2a900', b: '#7a5200', g: 1.6, r: 3 }) + linea(20, 122, 12, 122, { c: '#7a5200', g: 4 }) + [[28, 182], [46, 186], [64, 180], [62, 118]].map(([x, y]) => casco(x, y)).join('') + `<path d="M376 176 q12 -18 24 -10 V206 H372 Z" fill="#a8703a" stroke="#6b4422" stroke-width="1.6"/>`;
  const t = (x, y, a, o = {}) => texto(x, y, a, { s: 11.5, a: 'middle', b: true, c: '#fff', ...o });
  const letras = t(45, 100, 'Frente') + t(112, 192, 'Retorno') + t(240, 192, 'Tensado') + t(367, 128, 'Descarga', { c: TINTA }) + t(186, 40, ['Galería', 'tapiada'], { a: 'start' }) + t(216, 232, ['Bodega', 'cerrada'], { a: 'start' }) + t(262, 18, 'Salida', { a: 'end' }) + trazo('M292 30 V12 M285 19 L292 10 L299 19', { c: '#fff', g: 2.6 });
  s += LUG7.filter((l) => alumbra(r, l.id)).map((l) => lampara(l.x, l.y)).join('') + letras;
  for (const l of LUG7) { if (alumbra(r, l.id)) continue; if (r.sal === l.id) s += senalSalida(l.x, l.y); else s += D.marca(l.x, l.y, l.id, viva && 'ABEG'.includes(l.id) ? { f: D.MAL } : {}); }
  if (viva && !hecho) s += D.late([['A', 44, 214], ['B', 122, 210], ['E', 240, 210], ['G', 364, 232]].filter(([id]) => !alumbra(r, id)).map(([, x, y]) => D.etiqueta(x, y, 'A oscuras', { f: D.MAL, s: 11 })).join('') + (r.sal === 'F' ? '' : D.etiqueta(292, 74, '¿Por dónde?', { f: D.MAL, s: 11 })));
  if (hecho) s += D.etiqueta(200, 276, 'Se ve dónde se trabaja y por dónde salir', { f: D.BIEN, s: 11.5 });
  const con = LUG7.filter((l) => alumbra(r, l.id)).map((l) => l.n.slice(3).toLowerCase());
  return { h: 288, cuerpo: s, alt: `Plano del túnel visto desde arriba, con la correa que sale al patio. Con luz: ${con.length ? con.join(', ') : 'ningún lugar'}. Señal de salida: ${r.sal ? LUG7.find((l) => l.id === r.sal).n.slice(3).toLowerCase() : 'sin ubicar'}.` };
}
const RED7 = { V: 220, aisla: 8 }; // volts entre fase y tierra, y kΩ de aislación el día que entra agua
export const umbral7 = (V = RED7.V) => (50 * V) / 1000; // kΩ
const H7 = [
  { id: 'ten', n: 'Tensión del alumbrado', caja: [6, 178, 92, 98], ops: [{ id: '380', n: '380 V', d: 'Directo de la red de fuerza', V: 380 }, { id: '220', n: '220 V', d: 'Con un transformador de alumbrado', V: 220 }] },
  { id: 'tab', n: 'Tablero', caja: [104, 178, 92, 98], ops: [{ id: 'cor', n: 'El de la correa', d: 'Tiene un espacio libre' }, { id: 'ded', n: 'Uno solo para la luz', d: 'Con sus propios automáticos' }] },
  { id: 'cab', n: 'Cable del túnel', caja: [202, 178, 92, 98], ops: [{ id: 'rvk', n: 'RV-K', d: 'Con cubierta de PVC' }, { id: 'rz1', n: 'RZ1-K', d: 'Cubierta libre de halógenos' }] },
  { id: 'aut', n: 'Señal de salida', caja: [300, 178, 94, 98], ops: [{ id: '60', n: '60 minutos', d: 'La de una oficina', m: 60 }, { id: '90', n: '90 minutos', d: 'Un equipo intermedio', m: 90 }, { id: '120', n: '120 minutos', d: 'Batería más grande', m: 120 }] },
  { id: 'lam', n: 'Lámpara de aviso', caja: [8, 10, 134, 76], ops: [{ id: '1.1', n: 'Bajo 1,1 kΩ', d: '5 Ω por cada volt', k: 1.1 }, { id: '11', n: 'Bajo 11 kΩ', d: '50 Ω por cada volt', k: 11 }, { id: '110', n: 'Bajo 110 kΩ', d: '500 Ω por cada volt', k: 110 }] },
];
function dibLuz(r, { viva = false } = {}) {
  const [ten, tab, cab, aut, lam] = H7.map((h) => elegida(h, r)); const luz = viva && ten && ten.V <= 240; const humo = viva && cab?.id === 'rvk'; const avisa = viva && lam && RED7.aisla < lam.k; const comparte = tab?.id === 'cor'; const tono = (ok) => (viva ? { c: ok ? D.BIEN : D.MAL, b: true } : {});
  // En el tablero compartido, una falla de la correa se lleva también la luz
  const dura = (q) => (comparte ? D.hasta(1.4, q) : q);
  let s = `<rect width="400" height="284" fill="#4d4238"/><path d="M0 172 V60 Q0 34 26 30 H400 V172 Z" fill="#3a322b"/><rect y="150" width="400" height="22" fill="#6b5a49"/>` + trazo('M150 44 H400', { c: cab ? (cab.id === 'rz1' ? '#e2e8f0' : '#111827') : '#64748b', g: 5 }) + (luz ? dura(corre('M150 44 H398', D.LUZ, 2)) : '');
  s += [190, 262, 334].map((x) => (luz ? dura(D.resplandor(x, 64, 46, { o: 0.8 })) : '') + linea(x, 44, x, 54, { c: '#94a3b8', g: 3 }) + rect(x - 18, 53, 36, 10, { f: luz && !comparte ? '#fff3b0' : '#94a3b8', b: '#475569', g: 1.6, r: 5 })).join('') + (luz && comparte && !humo ? D.luego(1.6, D.etiqueta(262, 88, 'Se apagó con la correa', { f: D.MAL, s: 11 })) : '');
  s += senalSalida(362, 100, 1.05) + texto(362, 124, aut ? `${aut.m} min` : '', { s: 11.5, a: 'middle', b: true, c: '#fff' }) + [214, 240].map((x, i) => minero(x, 154, { k: 0.95, c: i ? '#2f7fb8' : '#e8590c' })).join('') + trazo('M280 146 H318 M310 140 L319 146 L310 152', { c: '#cbd5e1', g: 2.4 });
  if (humo) s += [[176, 40, 16], [196, 30, 20], [222, 42, 17], [246, 30, 22], [274, 40, 18]].map(([x, y, q], i) => D.luego(i * 0.35, D.llega(150 - x, 48 - y, circ(x, y, q, { f: '#111827', b: 'none', g: 0 }).replace('/>', ' opacity="0.72"/>')))).join('') + D.luego(1.8, D.etiqueta(226, 88, 'Humo en la vía de escape', { f: D.MAL, s: 11 }));
  if (viva && ten?.V > 240) s += D.late(D.chispa(262, 60, 1.3));
  // Vigilante de aislación con su lámpara
  s += D.cuerpo(8, 10, 134, 76, { f: '#fdfefe', b: '#475569', g: 1.8, r: 10 }) + texto(20, 28, 'Aislación de la red', { s: 11.5, b: true }) + D.pantalla(18, 38, 70, 30, viva ? num(RED7.aisla) : '—', { u: viva ? 'kΩ' : '', s: 16, c: viva ? '#ffb4a8' : '#9ff2b8' }) + circ(116, 54, 11, { f: '#e2e8f0', b: '#8a4b00', g: 2 }) + (avisa ? D.late(D.resplandor(116, 54, 26, { c: '#ff9f1c', o: 0.9 }) + circ(116, 54, 11, { f: '#ff9f1c', b: '#8a4b00', g: 2 })) : '') + texto(75, 81, lam ? `Avisa ${minus(lam.n)}` : '', { s: 11, a: 'middle', c: GRIS });
  s += H7.slice(0, 4).map((h, i) => panel(...h.caja, ['Tensión', 'Tablero', 'Cable', 'Señal'][i])).join('');
  if (ten) s += rect(26, 200, 52, 44, { f: '#dbe4ee', b: '#475569', g: 2, r: 5 }) + (ten.id === '220' ? circ(44, 222, 11, { f: 'none', b: '#2f7fb8', g: 3 }) + circ(59, 222, 11, { f: 'none', b: '#d9480f', g: 3 }) : trazo('M55 206 l-9 15 h11 l-6 15', { c: '#d9480f', g: 3.4 })) + texto(52, 264, ten.n, { s: 13, a: 'middle', b: true, ...tono(ten.V <= 240) });
  if (tab) s += rect(124, 198, 52, 50, { f: '#dbe4ee', b: '#475569', g: 2, r: 4 }) + [130, 142, 154, 166].slice(0, tab.id === 'cor' ? 4 : 3).map((x, i) => rect(x, 208, 9, 26, { f: tab.id === 'cor' && i < 3 ? '#94a3b8' : '#fff3b0', b: '#475569', g: 1.2, r: 1.5 })).join('') + texto(150, 264, comparte ? 'Compartido' : 'Dedicado', { s: 11.5, a: 'middle', ...tono(!comparte) });
  if (cab) s += circ(248, 222, 24, { f: cab.id === 'rz1' ? '#e2e8f0' : '#111827', b: '#1f2933', g: 2 }) + [[-9, -6, '#1f5fbf'], [9, -6, '#ffffff'], [0, 10, '#2e9d3a']].map(([dx, dy, c]) => circ(248 + dx, 222 + dy, 7.4, { f: c, b: '#475569', g: 1.2 }) + circ(248 + dx, 222 + dy, 3.4, { f: '#d08a4c', b: '#8d5524', g: 0.8 })).join('') + texto(248, 264, cab.n, { s: 12, a: 'middle', b: true, ...tono(cab.id === 'rz1') });
  if (aut) s += senalSalida(347, 214, 1) + rect(324, 232, 46, 13, { f: '#fff', b: '#475569', g: 1.6, r: 2 }) + rect(326, 234, (42 * aut.m) / 120, 9, { f: aut.m >= 120 || !viva ? D.BIEN : '#d9a400', b: 'none', g: 0, r: 1 }) + rect(370, 235, 4, 7, { f: '#475569', b: 'none', g: 0, r: 1 }) + texto(347, 264, aut.n, { s: 11.5, a: 'middle', ...tono(aut.m >= 120) });
  return { h: 284, cuerpo: s, alt: `Alumbrado del túnel. Tensión: ${ten ? ten.n : 'sin elegir'}. Tablero: ${tab ? tab.n.toLowerCase() : 'sin elegir'}. Cable: ${cab ? cab.n : 'sin elegir'}. Señal de salida: ${aut ? aut.n : 'sin elegir'}. Lámpara de aviso: ${lam ? minus(lam.n) : 'sin elegir'}.` };
}
const M7 = {
  id: 'm7', titulo: 'Luz en el túnel', sub: 'Dónde iluminar y cómo alimentarlo', pieza: 'La luz del túnel',
  orden: 'El túnel está a oscuras. Decide qué lugares se iluminan y dónde va la señal de salida, y después arma el circuito de alumbrado.',
  datos: [['Luminarias', '4'], ['Señal de salida', '1, con batería propia'], ['Red de alumbrado', `${RED7.V} V entre fase y tierra, sin conexión directa a tierra`]],
  etapas: [
    {
      tipo: 'ubicar', titulo: 'Reparte la luz', pide: 'Toca dónde va cada luminaria y dónde va la señal de salida. Hay más lugares que luminarias.', boton: 'Encender', logro: 'Hay luz donde se trabaja y en las partes de la correa que hay que atender, y se sabe por dónde salir.',
      piezas: [...LUCES7.map((id, i) => ({ id, n: `Luminaria ${i + 1}` })), { id: 'sal', n: 'Señal de salida' }], cabe: 1, lugares: LUG7, dibujo: dibTunel, solucion: { l1: 'A', l2: 'B', l3: 'E', l4: 'G', sal: 'F' },
      pistas: ['La sección minera nombra tres partes de una correa que se iluminan.', 'También se ilumina donde trabaja un grupo.', 'La señal de salida sirve donde hay que elegir el camino.'],
      revisar(r) {
        const COR = 'Se iluminan las zonas de descarga, de tensado y de retorno de las correas (RIC N°11, 13.7.5.1).';
        return [
          punto(alumbra(r, 'A'), 'Hay luz donde trabaja un grupo', 'En el frente hay cuatro personas a oscuras alrededor del jumbo.', 'Se ilumina cualquier parte donde se trabaje en la explotación y pueda intervenir un grupo de personas (RIC N°11, 13.7.5.1).'),
          punto(alumbra(r, 'G'), 'Hay luz en la descarga', 'De noche nadie ve que la descarga está atollada.', COR),
          punto(alumbra(r, 'E'), 'Hay luz en el tensado', 'Quien revisa el tensado mete la mano a oscuras, al lado del contrapeso.', COR),
          punto(alumbra(r, 'B'), 'Hay luz en el retorno', 'En el retorno se junta mineral entre la banda y el tambor, y nadie lo ve.', COR),
          punto(r.sal === 'F', 'La señal de salida está donde hay que elegir el camino', 'Se corta la luz. En el cruce nadie sabe por dónde se sale.', 'Si una falla de la iluminación puede poner en peligro a las personas, va alumbrado de emergencia y señalética de evacuación con energía propia (RIC N°11, 13.5.14). Va en toda intersección y en todo cambio de dirección de la vía de escape (RIC N°08, 10.7 e) y f)), con paneles que guían hacia la salida (RIC N°08, 10.14).'),
        ];
      },
    },
    {
      tipo: 'montar', titulo: 'Arma el circuito de alumbrado', pide: 'Toca cada recuadro y elige con qué se alimenta la luz del túnel.', boton: 'Probar un día con agua', logro: 'Las luces andan, y la lámpara avisó que el agua bajó la aislación a 8 kΩ.',
      huecos: H7, dibujo: dibLuz, solucion: { ten: '220', tab: 'ded', cab: 'rz1', aut: '120', lam: '11' },
      pistas: ['La sección minera pone un límite de tensión a los circuitos de alumbrado: 240 V.', 'El cable va por la vía de escape. Piensa en el humo.', 'La lámpara se prende bajo 50 Ω por cada volt entre fase y tierra. Haz la cuenta con 220 V.'],
      revisar(r) {
        const [ten, tab, cab, aut, lam] = H7.map((h) => elegida(h, r)); const U = umbral7();
        const LAM = `En redes de hasta 1.000 V va una lámpara intermitente en las zonas donde permanecen personas. Se prende si la aislación baja de 50 Ω por cada volt entre fase y tierra (RIC N°11, 13.6.3). Con ${RED7.V} V son ${num(U)} kΩ.`;
        return [
          punto(ten.V <= 240, 'El alumbrado trabaja con 240 V o menos', 'Las luminarias quedaron conectadas a 380 V. Se queman, y quien cambia una trabaja con esa tensión.', 'Los circuitos de alumbrado no pasan de 240 V ca. Si hace falta se usa un transformador o cofre de alumbrado (RIC N°11, 13.7.5.3).'),
          punto(tab.id === 'ded', 'La iluminación tiene su propio tablero', 'Una falla de la correa corta el tablero que comparten. El túnel queda a oscuras justo cuando hay que ir a mirar.', 'Se proveen cofres o tableros dedicados al control de la iluminación (RIC N°11, 13.7.5.2).'),
          punto(cab.id === 'rz1', 'El cable emite poco humo en la vía de escape', 'Se quema un tramo. El PVC suelta un humo negro y ácido, y nadie ve la salida.', 'Los cables del interior de la mina y de sus vías de escape no propagan la llama, emiten poco humo y son libres de halógenos (RIC N°11, 13.5.8).'),
          punto(aut.m >= 120, 'La señal de salida dura 120 minutos', `A los ${aut.m} minutos la señal se apaga, y todavía hay gente caminando hacia la salida.`, 'En una mina la autonomía mínima es de 120 minutos (RIC N°11, 13.5.14). La hora de la regla general de evacuación (RIC N°08, tabla 8.3) aquí no alcanza.'),
          punto(lam.k >= U, 'La lámpara avisa a tiempo', `Entra agua y la aislación baja a ${RED7.aisla} kΩ. La lámpara sigue apagada, y la segunda falla ya es un cortocircuito.`, LAM),
          punto(lam.k <= U, 'La lámpara se prende solo cuando hay algo que revisar', 'Cumple, pero se prende con la humedad normal del túnel. A la semana nadie le hace caso.', 'Criterio: el umbral se ajusta cerca del valor exigido, para que un aviso signifique algo.', { aviso: true }),
        ];
      },
    },
  ],
  aprendiste: ['En una correa se iluminan la descarga, el tensado y el retorno, y también donde trabaja un grupo (RIC N°11, 13.7.5.1).', 'El alumbrado de la mina no pasa de 240 V ca y tiene su propio tablero (RIC N°11, 13.7.5.2 y 13.7.5.3).', 'Bajo tierra los cables son libres de halógenos y de poco humo (RIC N°11, 13.5.8), y la señal de salida dura 120 minutos (RIC N°11, 13.5.14).', 'Una falla a tierra en una red sin conexión a tierra se investiga y se elimina tan pronto como se pueda (RIC N°11, 13.6.4).'],
  enlaces: [['zonas/mineria', 'Faenas mineras: lo que pide el RIC N°11'], ['iluminacion-emergencia', 'Alumbrado de emergencia']],
};

// ============================== 8. Bomba de drenaje ==============================
export const BOMBA8 = { kW: 22, V: 380, fp: 0.86, eta: 0.92, lejos: 250 }; // lejos: metros que alcanzan las rocas de la tronadura
export const In8 = corrienteMotor({ PkW: BOMBA8.kW, V: BOMBA8.V, fp: BOMBA8.fp, eta: BOMBA8.eta, sistema: 'tri' });
export const SECC8 = ['16', '25', '35', '50', '70'];
export const caida8 = (d, s) => caidaTension({ sistema: 'tri', V: BOMBA8.V, I: In8, L: d, S: Number(s), fp: BOMBA8.fp, rho: RHO_CAIDA_CU, X: X_CAIDA });
function dibDrenaje(r, { viva = false, hecho = false } = {}) {
  const X = (d) => 48 + d * 0.8; const k = caida8(r.d, r.s); const lejos = r.d >= BOMBA8.lejos; const bien = k.pct <= 3; const x = X(r.d); const g = { 16: 4, 25: 5, 35: 6.4, 50: 8, 70: 10 }[r.s];
  let s = `<rect width="400" height="270" fill="#4d4238"/><path d="M0 0 H400 V42 L356 34 L306 46 L250 34 L200 45 L140 34 L86 46 L40 38 L22 52 L30 88 L18 118 L26 164 H0 Z" fill="#2f2822"/><path d="M0 164 H400 V186 H78 V206 H28 V186 H0 Z" fill="#6b5a49"/><rect y="186" width="28" height="84" fill="#6b5a49"/><rect x="28" y="206" width="372" height="64" fill="#6b5a49"/><rect x="78" y="186" width="322" height="24" fill="#6b5a49"/>`;
  if (viva) s += `<rect x="22" y="46" width="${(X(BOMBA8.lejos) - 22).toFixed(0)}" height="118" fill="${D.MAL}" opacity="0.16"/>` + linea(X(BOMBA8.lejos), 44, X(BOMBA8.lejos), 164, { c: '#ff8a7f', g: 2, d: '5 5' }) + texto(X(BOMBA8.lejos) - 6, 60, 'Alcance de las rocas', { s: 11.5, a: 'end', b: true, c: '#ffb4a8' }) + [[70, 92], [112, 78], [150, 100], [186, 86], [94, 126]].map(([a, b], i) => D.llega(34 - a, 110 - b, trazo(`M${a} ${b} l8 -5 l7 5 l-5 7 l-8 -1 Z`, { f: '#a89683', c: '#5b4c3d', g: 1.4 }), { seg: 0.8 + i * 0.15 })).join('');
  // Pozo con agua, bomba y tubería de salida
  const nivel = viva ? (bien ? 0.3 : 1) : 0.8; s += D.agua(29, 184, 48, 22, nivel, viva ? { sigue: D.hacia(0.8, nivel) } : {}) + D.canieria([[56, 176], [56, 150], [392, 150]], { w: 6, agua: viva && bien }) + D.bomba(56, 186, { r: 13, on: viva && bien }) + texto(40, 136, 'Bomba', { s: 11.5, b: true, c: '#fff' });
  s += linea(68, 176, x, 176, { c: '#111827', g: g + 2.4 }) + linea(68, 176, x, 176, { c: '#e07a1f', g }) + rect(x - 19, 122, 38, 44, { f: '#dbe4ee', b: '#475569', g: 2.2, r: 4 }) + circ(x - 5, 144, 9, { f: 'none', b: '#2f7fb8', g: 2.6 }) + circ(x + 6, 144, 9, { f: 'none', b: '#d9480f', g: 2.6 }) + (viva ? corre(`M${x - 19} 176 H70`) : '') + (viva && !lejos ? D.llega(40 - x, -20, trazo(`M${x - 4} 118 l12 -8 l11 8 l-8 10 l-12 -1 Z`, { f: '#a89683', c: '#5b4c3d', g: 1.6 }), { seg: 1, cae: true }) + D.luego(1, D.late(D.chispa(x + 2, 126, 1.5))) : '') + (viva && !bien ? D.late(D.etiqueta(98, 112, 'Le falta tensión', { f: D.MAL })) : '');
  s += [100, 200, 300, 400].map((d) => linea(X(d), 188, X(d), 196, { c: '#fff', g: 2 }) + texto(X(d), 209, `${d} m`, { s: 11, a: d === 400 ? 'end' : 'middle', c: '#fff' })).join('') + linea(X(0), 188, X(400), 188, { c: '#fff', g: 1.4 });
  s += D.cuerpo(8, 218, 384, 46, { f: '#fdfefe', b: '#475569', g: 1.8, r: 10 }) + texto(20, 237, 'Tensión en la bomba', { s: 12, b: true }) + texto(20, 254, `Sale con ${BOMBA8.V} V`, { s: 11.5, c: GRIS }) + D.pantalla(150, 225, 84, 32, num(k.Vfinal, 0), { u: 'V', s: 18, c: viva && !bien ? '#ffb4a8' : '#9ff2b8' }) + texto(246, 237, `${num(r.d, 0)} m de cable`, { s: 12, b: true }) + texto(246, 254, `${r.s} mm² de cobre`, { s: 12, b: true });
  if (hecho) s += D.etiqueta(210, 92, 'El pozo se vacía', { f: D.BIEN, s: 13 });
  return { h: 270, cuerpo: s, alt: `Túnel de lado. La bomba está en el pozo, junto al frente. El transformador auxiliar queda a ${num(r.d, 0)} m, con cable de ${r.s} mm², y a la bomba le llegan ${num(k.Vfinal, 0)} V.` };
}
const H8 = [
  { id: 'par', n: 'Parada de emergencia', caja: [28, 100, 150, 118], ops: [{ id: 'mot', n: 'Botón de paro de la bomba', d: 'Detiene el motor' }, { id: 'lat', n: 'Al costado', d: 'Corta todo el tablero' }, { id: 'pue', n: 'En la puerta delantera', d: 'Corta todo el tablero' }] },
  { id: 'env', n: 'Gabinete', caja: [28, 28, 150, 62], ops: [{ id: '44', n: 'IP44 e IK07', d: 'Aguanta salpicaduras', ip: 44 }, { id: '55', n: 'IP55 e IK08', d: 'Aguanta chorros de agua', ip: 55 }, { id: '56', n: 'IP56 e IK07', d: 'Aguanta chorros fuertes', ip: 56 }] },
  { id: 'cab', n: 'Cable', caja: [222, 12, 170, 124], ops: [{ id: 'rvk', n: 'RV-K', d: 'Para tendido fijo' }, { id: 'h07', n: 'H07RN-F', d: 'Cordón de goma, sin pantalla' }, { id: 'shd', n: 'SHD-GC', d: 'Con pantalla, tierra y chequeo' }] },
  { id: 'tie', n: 'Vigilancia de la tierra', caja: [222, 146, 170, 124], ops: [{ id: 'no', n: 'Solo la tierra del cable', d: 'Se revisa una vez al mes' }, { id: 'mon', n: 'Protección y monitor', d: 'En el lado de la fuente' }, { id: 'equ', n: 'Conductor adicional', d: 'Hasta la red equipotencial' }] },
];
function dibPortatil(r, { viva = false, hecho = false } = {}) {
  const [par, env, cab, tie] = H8.map((h) => elegida(h, r)); const dice = (x, y, ok, si, no) => (viva ? texto(x, y, ok ? si : no, { s: 11.5, a: 'middle', b: true, c: ok ? D.BIEN : D.MAL }) : '');
  let s = `<rect width="400" height="284" fill="#4d4238"/><rect y="252" width="400" height="32" fill="#6b5a49"/>`;
  s += trazo('M36 250 V262 M170 250 V262', { c: '#1f2933', g: 8 }) + D.cuerpo(16, 14, 174, 238, { f: '#f2a900', b: '#7a5200', g: 3, r: 10 }) + rect(28, 94, 150, 146, { f: '#ffd166', b: '#7a5200', g: 1.8, r: 6 }) + rect(168, 158, 6, 22, { f: '#475569', g: 1, r: 2 }) + texto(103, 232, 'Bomba P-405', { s: 12, a: 'middle', b: true });
  if (env) s += rect(38, 36, 130, 46, { f: '#fdfefe', b: '#475569', g: 1.6, r: 5 }) + texto(103, 56, env.n.replace(' e ', ', '), { s: 14, a: 'middle', b: true }) + dice(103, 74, env.ip >= 56, 'Seco por dentro', 'Entra agua'); else s += texto(103, 62, 'Grado IP e IK', { s: 12, a: 'middle' });
  if (viva && env?.ip < 56) s += [[2, 20], [2, 40], [2, 62]].map(([x, y]) => corre(`M${x} ${y} l32 10`, '#9bd3f0', 3, '5 3')).join('') + D.late(D.chispa(164, 58, 1));
  if (par) s += par.id === 'mot' ? circ(103, 156, 12, { f: D.MAL, b: '#7d1f14', g: 2 }) + texto(103, 184, 'Paro de la bomba', { s: 11.5, a: 'middle' }) : par.id === 'lat' ? rect(188, 142, 12, 26, { f: '#ffd23f', b: '#7a5200', g: 1.6, r: 2 }) + rect(199, 145, 13, 20, { f: D.MAL, b: '#7d1f14', g: 1.8, r: 4 }) : circ(103, 150, 27, { f: '#ffe066', b: '#7a5200', g: 2 }) + circ(103, 150, 17, { f: D.MAL, b: '#7d1f14', g: 2.4 }) + texto(103, 194, 'EMERGENCIA', { s: 11.5, a: 'middle', b: true });
  else s += texto(103, 156, 'Parada', { s: 12, a: 'middle' });
  if (par) s += dice(103, 212, par.id === 'pue', 'Corta todo', par.id === 'mot' ? 'Sigue con 380 V' : 'No se alcanza');
  s += panel(...H8[2].caja, 'Cable desde la subestación') + panel(...H8[3].caja, 'Tierra del tablero');
  if (cab) {
    const [cx, cy] = [264, 80]; const [c, R] = { rvk: ['#111827', 32], h07: ['#2b2f36', 33], shd: ['#e07a1f', 38] }[cab.id]; s += circ(cx, cy, R, { f: c, b: '#0b1520', g: 2 }) + [[0, -15, '#1f5fbf'], [-14, 9, '#4b5563'], [14, 9, '#c62828']].map(([dx, dy, q]) => (cab.id === 'shd' ? circ(cx + dx, cy + dy, 13, { f: '#f1f5f9', b: '#94a3b8', g: 1.6, d: '2 1.6' }) : '') + circ(cx + dx, cy + dy, 10.5, { f: q, g: 1 }) + circ(cx + dx, cy + dy, 5.4, { f: '#d08a4c', b: '#8d5524', g: 1 })).join('') + (cab.id === 'shd' ? [[-23, -10, '#2e9d3a'], [23, -10, '#2e9d3a'], [0, 25, '#8e3fb5']] : [[0, 22, '#2e9d3a']]).map(([dx, dy, q]) => circ(cx + dx, cy + dy, 5.6, { f: q, g: 1 }) + circ(cx + dx, cy + dy, 2.6, { f: '#d08a4c', b: '#8d5524', g: 0.8 })).join('');
    s += texto(348, 76, cab.n, { s: 13.5, a: 'middle', b: true }) + dice(348, 98, cab.id === 'shd', 'Es minero', cab.id === 'h07' ? 'Sin pantalla' : 'No es portátil');
  }
  if (tie) s += rect(238, 176, 44, 30, { f: '#dbe4ee', b: '#475569', g: 1.8, r: 3 }) + texto(260, 195, 'Fuente', { s: 10.5, a: 'middle' }) + rect(336, 176, 44, 30, { f: '#f2a900', b: '#7a5200', g: 1.8, r: 3 }) + texto(358, 195, 'Tablero', { s: 10.5, a: 'middle' }) + linea(282, 184, 336, 184, { c: '#e07a1f', g: 5 }) + linea(282, 198, 336, 198, { c: '#2e9d3a', g: 3.4 }) + (viva ? corre('M282 184 H336') + (tie.id === 'no' ? D.late(trazo('M302 191 l14 14 M316 191 l-14 14', { c: D.MAL, g: 3.6 })) : '') : '') + (tie.id === 'mon' ? circ(248, 218, 7, { f: viva ? '#37c871' : '#94a3b8', g: 1.6 }) + (viva ? D.viaja('M338 198 H284', '#8e3fb5', 5) : '') + texto(260, 222, 'Monitor', { s: 11.5, b: true }) : tie.id === 'equ' ? trazo('M250 206 V226 H368 V206', { c: '#2e9d3a', g: 5 }) + trazo('M250 206 V226 H368 V206', { c: '#ffd23f', g: 2, dash: '6 6' }) : '') + dice(307, 252, tie.id !== 'no', 'La tierra no se pierde', 'Nadie nota si se corta');
  if (hecho) s += visto(176, 28);
  return { h: 284, cuerpo: s, alt: `Tablero portátil de la bomba de drenaje. Parada: ${par ? minus(par.n) : 'sin elegir'}. Gabinete: ${env ? env.n : 'sin elegir'}. Cable: ${cab ? cab.n : 'sin elegir'}. Tierra: ${tie ? minus(tie.n) : 'sin elegir'}.` };
}
const M8 = {
  id: 'm8', titulo: 'Sacar el agua', sub: 'Cable largo y tablero portátil', pieza: 'La bomba de drenaje',
  orden: 'El agua se junta en un pozo al lado del frente. La bomba tiene que estar ahí, pero el transformador no puede quedar donde caen las rocas de la tronadura.',
  datos: [['Bomba', `P-405, ${BOMBA8.kW} kW, ${BOMBA8.V} V, ${num(In8, 0)} A, funciona siempre`], ['Rocas de la tronadura', `Alcanzan ${BOMBA8.lejos} m desde el frente`], ['Pozo', 'Al lado del frente']],
  etapas: [
    {
      tipo: 'ajustar', titulo: 'Elige la distancia y el cable', pide: 'Mueve el transformador auxiliar y cambia la sección del cable. Mira con cuántos volts llega a la bomba.', boton: 'Partir la bomba', logro: 'La bomba recibe la tensión que necesita y el transformador quedó lejos de las rocas.',
      controles: [{ id: 'd', n: 'Distancia del transformador', t: 'rango', min: 150, max: 400, paso: 10, u: 'm' }, { id: 's', n: 'Sección del cable, en mm²', t: 'lista', ops: SECC8.map((x) => [x, x]) }],
      inicial: { d: 150, s: '16' }, dibujo: dibDrenaje, solucion: { d: 250, s: '35' },
      pistas: ['La caída en el cable no puede pasar del 3 % de 380 V. ¿Cuántos volts son?', 'Primero deja el transformador fuera del alcance de las rocas, y después busca la sección.'],
      revisar(r) {
        const k = caida8(r.d, r.s); const i = SECC8.indexOf(r.s); const chico = i > 0 && caida8(r.d, SECC8[i - 1]).pct <= 3;
        return [
          punto(k.pct <= 3, 'La caída en el cable queda dentro del 3 %', `La caída es de ${num(k.pct)} % y a la bomba le llegan ${num(k.Vfinal, 0)} V. Parte con menos fuerza y trabaja más caliente.`, 'La caída de tensión en un alimentador no pasa del 3 % de la tensión nominal, y la total hasta el punto más desfavorable no pasa del 5 % (RIC N°03, 5.1.3).'),
          punto(r.d >= BOMBA8.lejos, 'El transformador queda fuera del alcance de las rocas', `Quedó a ${num(r.d, 0)} m del frente. En la primera tronadura una roca lo golpea y el túnel se queda sin drenaje.`, 'Criterio: esta distancia la fija el plan de tronadura de la faena. El RIC no la da.'),
          punto(k.pct > 3 ? null : !chico, 'El cable es el más liviano que sirve', `Cumple, pero con ${SECC8[Math.max(0, i - 1)]} mm² también alcanzaba. Uno más grueso cuesta más y se arrastra peor.`, 'Criterio: se elige la menor sección que cumple con la caída y con la corriente.', { aviso: true }),
        ];
      },
    },
    {
      tipo: 'montar', titulo: 'Arma el tablero portátil', pide: 'El tablero se mueve con la bomba, entre barro y goteras. Toca cada recuadro y elige.', boton: 'Llevarlo al pozo', logro: 'El tablero aguanta el agua, se corta entero desde la puerta y su tierra está cuidada.',
      huecos: H8, dibujo: dibPortatil, solucion: { par: 'pue', env: '56', cab: 'shd', tie: 'mon' },
      pistas: ['La parada tiene que quitar la energía de todo el tablero, y desde un lugar preciso.', 'Son 380 V: sobre 300 V la sección minera pide un cable con tierra, chequeo y pantalla.', 'Para la tierra hay dos caminos que cumplen.'],
      revisar(r) {
        const [par, env, cab, tie] = H8.map((h) => elegida(h, r));
        return [
          punto(par.id === 'pue', 'La parada está en la puerta y corta todo el tablero', par.id === 'mot' ? 'Aprietas el paro y la bomba se detiene. El tablero, que se está llenando de agua, sigue con 380 V.' : 'El tablero quedó apoyado contra la roca y nadie alcanza el costado.', 'Los tableros portátiles llevan en la puerta delantera una parada de emergencia que quita la energía de todo el tablero a la vez (RIC N°11, 13.7.3). En un tablero móvil es un pulsador exterior con enclavamiento, visible y señalado (RIC N°02, 6.7.1).'),
          punto(env.ip >= 56, 'El gabinete aguanta el agua y los golpes', 'Lavan el tablero con un chorro fuerte y el agua entra.', 'Los tableros móviles son de IP56 e IK07 como mínimo (RIC N°02, 6.7.3).'),
          punto(cab.id === 'shd', 'El cable es el que pide la sección minera', cab.id === 'rvk' ? 'El RV-K es para tendido fijo. A los pocos traslados se le abre la cubierta.' : 'Una roca aplasta el cable. Sin pantalla ni conductor de chequeo, la falla no se nota hasta que alguien toca el tablero.', 'Sobre 300 V, un equipo portátil usa cable con tierra, conductor de chequeo y apantallado total para 1.000 V o más, como el SHD-GC (RIC N°11, 13.7.1.1). El H07RN-F o equivalente es la regla general de los tableros móviles (RIC N°02, 6.7.2).'),
          punto(tie.id !== 'no', 'La tierra del tablero está cuidada', 'La tierra se cortó con un tirón. El tablero sigue funcionando y su gabinete queda con tensión en la primera falla.', 'O la fuente tiene protección de falla a tierra y monitoreo del conductor de tierra, o el equipo se une a la red equipotencial con un conductor adicional de capacidad equivalente (RIC N°11, 13.7.1.2).'),
        ];
      },
    },
  ],
  aprendiste: ['La caída en el alimentador no pasa del 3 %, y la total no pasa del 5 % (RIC N°03, 5.1.3).', 'El cable de un motor de régimen permanente soporta al menos 1,25 veces su corriente (RIC N°07, 5.5.2).', 'La parada de un tablero portátil va en la puerta y lo corta entero (RIC N°11, 13.7.3).', 'Sobre 300 V los equipos portátiles usan cable del tipo SHD-GC o similar (RIC N°11, 13.7.1.1).'],
  enlaces: [['caida', 'Caída de tensión'], ['cableprot', 'Cable y protección'], ['zonas/mineria', 'Faenas mineras: lo que pide el RIC N°11']],
};

// ============================== 9. Vapores inflamables ==============================
export const LUG9 = [
  { id: '0', n: 'Zona 0, dentro del estanque', x: 104, y: 190 }, { id: '1', n: 'Zona 1, a menos de 1 m del venteo', x: 150, y: 99 },
  { id: '2', n: 'Zona 2, entre 1 y 2 m del venteo', x: 222, y: 99 }, { id: 'F', n: 'Caseta, fuera de las zonas', x: 345, y: 190 },
];
// Zonas en que sirve cada modo de protección para gases y vapores (RIC N°12, 5.1.1, 5.2.1 y 5.3.1)
export const SIRVE9 = { son: ['0', '1', '2', 'F'], lum: ['1', '2', 'F'], caj: ['2', 'F'], tab: ['F'] };
const P9 = [{ id: 'son', n: 'Sonda de nivel, Ex ia', m: 'Ex ia' }, { id: 'lum', n: 'Luminaria, Ex d', m: 'Ex d' }, { id: 'caj', n: 'Caja de conexiones, Ex nA', m: 'Ex nA' }, { id: 'tab', n: 'Tablero común, sin marca Ex', m: 'Común' }];
const pieza9 = (id, x, y, mal = false) => ({
  son: () => linea(x, y - 20, x, y + 14, { c: '#475569', g: 4 }) + circ(x, y + 8, 8, { f: '#e2e8f0', b: '#1f2933', g: 2 }), lum: () => rect(x - 19, y - 11, 38, 17, { f: '#fff3b0', b: '#475569', g: 2, r: 8 }) + rect(x - 7, y - 18, 14, 8, { f: '#64748b', b: '#334155', g: 1.4, r: 2 }),
  caj: () => rect(x - 15, y - 14, 30, 24, { f: '#cbd5e1', b: '#334155', g: 2, r: 3 }) + [[-10, -9], [10, -9], [-10, 5], [10, 5]].map(([a, b]) => circ(x + a, y + b, 1.8, { f: '#475569', g: 0.6 })).join(''), tab: () => rect(x - 17, y - 20, 34, 32, { f: '#fdfefe', b: '#334155', g: 2, r: 3 }) + [-10, -2, 6].map((d) => rect(x + d, y - 13, 6, 15, { f: '#334155', b: 'none', g: 0, r: 1 })).join(''),
}[id]()) + D.etiqueta(x, y + 28, P9.find((p) => p.id === id).m, { f: mal ? D.MAL : '#12324f', s: 11 }) + (mal ? D.chispa(x + 25, y + 2, 0.9) : '');
function dibZonas(r, { viva = false, hecho = false } = {}) {
  // A escala: 50 unidades son un metro. La zona 1 llega a 1 m de la salida del venteo, y la zona 2, a 2 m
  let s = `<rect width="400" height="290" fill="#dcebf3"/><rect y="244" width="400" height="46" fill="${TIERRA}"/>`;
  s += [[100, '#ffd23f', '#b98a00', 0.34], [50, '#ff9f43', '#c2570c', 0.5]].map(([R, f, b, o]) => circ(150, 109, R, { f, b, g: 1.8, d: '6 4' }).replace('/>', ` fill-opacity="${o}"/>`)).join('');
  s += rect(143, 109, 14, 43, { f: '#cbd5e1', b: '#475569', g: 2, r: 2 }) + linea(222, 103, 222, 160, { c: '#64748b', g: 4 }) + trazo('M80 236 V252 M196 236 V252', { c: '#475569', g: 8 });
  s += rect(46, 148, 184, 90, { f: '#fdfefe', b: '#475569', g: 3, r: 34 }) + `<path d="M50 176 H226 V206 Q224 234 196 234 H80 Q52 234 50 206 Z" fill="#f2c14e"/><path d="M50 176 Q52 152 80 152 H196 Q224 152 226 176 Z" fill="${D.MAL}" opacity="0.34"/>` + texto(170, 200, ['Bencina', 'Zona 0'], { s: 12.5, a: 'middle', b: true });
  s += texto(150, 74, 'Zona 1', { s: 12.5, a: 'middle', b: true }) + texto(150, 38, 'Zona 2', { s: 12.5, a: 'middle', b: true }) + linea(14, 276, 64, 276, { g: 2.2 }) + linea(14, 271, 14, 281, { g: 2.2 }) + linea(64, 271, 64, 281, { g: 2.2 }) + texto(39, 268, '1 m', { s: 11.5, a: 'middle', b: true }) + `<path d="M302 156 L345 128 L388 156 Z" fill="#475569"/>` + rect(308, 156, 74, 90, { f: '#fdfefe', b: '#475569', g: 2.4, r: 2 }) + texto(346, 118, 'Caseta', { s: 12.5, a: 'middle', b: true });
  const en9 = (l) => P9.find((p) => r[p.id] === l.id); const enciende = viva && P9.some((p) => r[p.id] && !SIRVE9[p.id].includes(r[p.id]));
  if (viva) s += ['M150 104 C140 90 160 78 150 60', 'M146 104 C126 94 128 78 112 68', 'M154 104 C174 94 172 78 188 68'].map((d) => corre(d, '#c2570c', 2.4, '3 5')).join('') + (enciende ? D.late(D.resplandor(150, 104, 62, { c: '#ff5a36', o: 0.9 })) : '') + (r.son && r.son !== '0' ? trazo('M54 152 q-14 34 -10 92', { c: '#f2c14e', g: 7 }) + corre('M54 152 q-14 34 -10 92', '#fff3c4', 2, '5 11') : '');
  for (const l of LUG9) { const p = en9(l); s += p ? pieza9(p.id, l.x, l.y, viva && !SIRVE9[p.id].includes(l.id)) : D.marca(l.x, l.y, l.id === 'F' ? 'F' : l.id); }
  if (hecho) s += D.etiqueta(232, 280, 'Ninguno puede encender el vapor', { f: D.BIEN, s: 12 });
  else if (enciende) s += D.late(D.etiqueta(232, 280, 'Hay una fuente de encendido en la zona', { f: D.MAL, s: 12 }));
  else if (viva) s += D.late(D.etiqueta(232, 280, 'Se rebalsa y nadie lo sabe', { f: D.MAL, s: 12 }));
  return { h: 290, cuerpo: s, alt: `Estanque de bencina con su venteo y una caseta afuera. La zona 1 llega a 1 m de la salida del venteo y la zona 2, a 2 m. ${LUG9.map((l) => `${l.n}: ${en9(l) ? en9(l).n : 'vacía'}`).join('. ')}.` };
}
export const CIRC9 = { carga: 20, cable: 30 }; // A: lo que piden las luminarias y lo que soporta el cable en una instalación común
const H9 = [
  { id: 'cab', n: 'Cable', caja: [137, 162, 126, 116], ops: [{ id: 'h05', n: 'H05VV-F', d: 'Cordón de 300/500 V' }, { id: 'rvk', n: 'RV-K a la vista', d: 'De 0,6/1 kV, sin armadura' }, { id: 'arm', n: 'Cable armado', d: 'De 0,6/1 kV, con alambre de acero' }] },
  { id: 'ent', n: 'Entrada que sobra', caja: [6, 162, 126, 116], ops: [{ id: 'cin', n: 'Cinta y silicona', d: 'Lo que hay a mano' }, { id: 'pla', n: 'Tapón plástico', d: 'Entra a presión' }, { id: 'cer', n: 'Tapón certificado', d: 'Con hilo, marcado Ex d' }] },
  { id: 'sel', n: 'Paso a la caseta', caja: [268, 162, 126, 116], ops: [{ id: 'abi', n: 'Tubería abierta', d: 'El cable pasa holgado' }, { id: 'sel', n: 'Tubería sellada', d: 'Con pasta en el paso' }] },
  { id: 'aut', n: 'Automático', caja: [260, 38, 64, 104], ops: [{ id: '32', n: '32 A', d: 'Para el cable en una instalación común', A: 32 }, { id: '25', n: '25 A', d: 'Un tamaño menos', A: 25 }, { id: '16', n: '16 A', d: 'El más chico', A: 16 }] },
  { id: 'arc', n: 'Detector de arco', caja: [328, 38, 62, 104], ops: [{ id: 'no', n: 'No lleva', d: 'El automático basta' }, { id: 'si', n: 'Con detector', d: 'Según IEC 62606' }] },
];
function dibExplosivo(r, { viva = false, hecho = false } = {}) {
  const [cab, ent, sel, aut, arc] = H9.map((h) => elegida(h, r)); const dice = (x, ok, si, no) => (viva ? texto(x, 268, ok ? si : no, { s: 11.5, a: 'middle', b: true, c: ok ? D.BIEN : D.MAL }) : '');
  const corta = viva && aut?.A < CIRC9.carga; const calienta = viva && aut?.A > CIRC9.cable * 0.85; const anda = viva && !corta;
  let s = `<rect width="400" height="284" fill="#dcebf3"/><rect width="236" height="154" fill="#ffdcb3"/>` + rect(236, 0, 9, 154, { f: '#94a3b8', b: '#475569', g: 1.4, r: 0 }) + rect(245, 0, 155, 154, { f: '#fdfefe', b: 'none', g: 0, r: 0 }) + texto(12, 22, 'Zona 1', { s: 13, b: true }) + texto(326, 22, 'Caseta', { s: 13, a: 'middle', b: true });
  s += (anda ? D.resplandor(56, 84, 44, { o: 0.8 }) : '') + pieza9('lum', 56, 84) + trazo('M75 80 H112', { c: '#475569', g: 6 }) + rect(112, 60, 44, 40, { f: '#cbd5e1', b: '#334155', g: 2.4, r: 5 }) + texto(134, 50, 'Caja Ex d', { s: 11.5, a: 'middle', b: true }) + rect(127, 100, 14, 12, { f: ent?.id === 'cer' ? '#b08d57' : ent ? '#e2e8f0' : '#1f2933', b: '#334155', g: 1.6, r: 2 }) + trazo('M156 80 H264', { c: cab?.id === 'arm' ? '#64748b' : cab ? '#1f2933' : '#94a3b8', g: 7 }) + (calienta ? D.late(trazo('M158 80 H226', { c: '#ff4d2e', g: 7 })) : '') + (anda ? corre('M264 80 H158') + corre('M112 80 H76') : '') + rect(228, 68, 25, 24, { f: sel?.id === 'sel' ? '#8a4b2a' : '#e2e8f0', b: '#334155', g: 2, r: 3 });
  if (corta || calienta) s += D.late(D.etiqueta(192, corta ? 116 : 112, corta ? 'A oscuras' : 'Caliente', { f: D.MAL }));
  if (viva && arc?.id === 'no') s += D.late(D.chispa(150, 74, 0.8)); // un borne flojo, que el automático no nota
  s += D.cuerpo(256, 32, 138, 116, { f: '#eef2f6', b: '#475569', g: 2, r: 8 }) + (aut ? D.din(276, 50, { txt: [`${aut.A} A`], h: 80, w: 34, on: !corta }) : texto(292, 92, 'Automático', { s: 10.5, a: 'middle' })) + (arc ? (arc.id === 'si' ? rect(333, 50, 52, 80, { f: '#e3f5e8', b: '#1f8a4c', g: 1.8, r: 4 }) + texto(359, 67, 'Detector', { s: 11, a: 'middle', b: true }) + trazo('M362 74 l-8 14 h12 l-7 14', { c: '#d9480f', g: 2.8 }) + texto(359, 122, 'de arco', { s: 11, a: 'middle', b: true }) : texto(359, 86, ['Sin', 'detector'], { s: 11, a: 'middle', c: GRIS })) : texto(359, 88, ['Detector', 'de arco'], { s: 10.5, a: 'middle' }));
  s += panel(...H9[1].caja, 'Entrada que sobra') + panel(...H9[0].caja, 'Cable') + panel(...H9[2].caja, 'Paso a la caseta');
  if (ent) s += rect(30, 192, 78, 26, { f: '#cbd5e1', b: '#334155', g: 2.2, r: 4 }) + rect(56, 218, 26, 12, { f: '#94a3b8', b: '#334155', g: 1.8, r: 1 }) + (ent.id === 'cer' ? rect(58, 212, 22, 26, { f: '#b08d57', b: '#5b4327', g: 1.8, r: 2 }) + [217, 222, 227].map((y) => linea(60, y, 78, y, { c: '#5b4327', g: 1.4 })).join('') + rect(53, 236, 32, 9, { f: '#b08d57', b: '#5b4327', g: 1.8, r: 2 }) : ent.id === 'pla' ? rect(54, 228, 30, 9, { f: '#f8fafc', b: '#94a3b8', g: 1.8, r: 4 }) : trazo('M52 224 H86 M52 230 H86', { c: '#475569', g: 5 }) + trazo('M84 232 q8 4 4 10', { c: '#475569', g: 3 })) + (viva && ent.id !== 'cer' ? D.late(trazo('M66 242 q-6 8 2 14 q10 -4 4 -14', { f: '#ffb703', c: '#d9480f', g: 1.8 })) : '') + dice(69, ent.id === 'cer', 'La llama no sale', 'Por aquí sale');
  if (cab) s += linea(152, 216, 248, 216, { c: cab.id === 'arm' ? '#94a3b8' : '#1f2933', g: 22 }) + (cab.id === 'arm' ? Array.from({ length: 9 }, (_, i) => linea(156 + i * 11, 207, 163 + i * 11, 225, { c: '#475569', g: 2 })).join('') : cab.id === 'h05' ? texto(200, 220, '300/500 V', { s: 11.5, a: 'middle', b: true, c: '#fff' }) : viva ? trazo('M188 208 l8 8 l-6 9 l10 2', { c: '#ffd23f', g: 2.6 }) : texto(200, 220, '0,6/1 kV', { s: 11.5, a: 'middle', b: true, c: '#fff' })) + texto(200, 248, cab.n, { s: 12, a: 'middle', b: true }) + dice(200, cab.id === 'arm', 'Protegido', cab.id === 'h05' ? 'Poca tensión' : 'Se golpea');
  if (sel) s += rect(276, 198, 110, 32, { f: '#e2e8f0', b: '#475569', g: 2, r: 3 }) + rect(326, 188, 10, 52, { f: '#94a3b8', b: '#475569', g: 1.4, r: 0 }) + linea(276, 214, 386, 214, { c: '#1f2933', g: 9 }) + (sel.id === 'sel' ? rect(314, 200, 34, 28, { f: '#8a4b2a', b: '#4a2614', g: 1.6, r: 2 }) + linea(314, 214, 348, 214, { c: '#1f2933', g: 9 }) : viva ? corre('M280 203 H382', '#ff8a3d', 3, '9 7') : '') + dice(331, sel.id === 'sel', 'El vapor no pasa', 'Pasa el vapor');
  return { h: 284, cuerpo: s, alt: `Circuito que alimenta las luminarias de la zona 1 desde una caseta. Cable: ${cab ? cab.n : 'sin elegir'}. Entrada que sobra: ${ent ? minus(ent.n) : 'sin elegir'}. Paso a la caseta: ${sel ? minus(sel.n) : 'sin elegir'}. Automático: ${aut ? aut.n : 'sin elegir'}. Detector de arco: ${arc ? minus(arc.n) : 'sin elegir'}.` };
}
const M9 = {
  id: 'm9', titulo: 'Donde no puede haber chispas', sub: 'Zonas y equipos Ex', pieza: 'El estanque de bencina',
  orden: 'La mina tiene un estanque de bencina para las camionetas. Alrededor hay vapor, y una chispa basta para encenderlo. Pon cada equipo donde puede estar y después alimenta las luminarias.',
  datos: [['Zona 0', 'Dentro del estanque: hay vapor siempre'], ['Zona 1', 'Hasta 1 m de la salida del venteo: se forma vapor a ratos'], ['Zona 2', 'De ahí hasta 2 m: rara vez hay vapor, y dura muy poco'], ['Luminarias', `${CIRC9.carga} A en total`], ['Cable del circuito', `Soporta ${CIRC9.cable} A en una instalación común`]],
  etapas: [
    {
      tipo: 'ubicar', titulo: 'Pon cada equipo en su zona', pide: 'La marca Ex dice cómo está protegido cada equipo. Toca en qué zona va.', boton: 'Llenar el estanque', logro: 'Cada equipo está en una zona donde su protección alcanza, y el tablero común quedó afuera.',
      piezas: P9.map(({ id, n }) => ({ id, n })), cabe: 1, lugares: LUG9, dibujo: dibZonas, solucion: { son: '0', lum: '1', caj: '2', tab: 'F' },
      pistas: ['Mientras más seguido hay vapor, más exigente es la protección. El orden es «ia», «d» y «nA».', 'El tablero común hace chispas en trabajo normal.'],
      revisar(r) {
        const nom = (id) => ({ 0: 'dentro del estanque', 1: 'junto al venteo', 2: 'a menos de 2 m del venteo', F: 'en la caseta' }[r[id]]);
        return [
          punto(r.tab === 'F', 'El tablero común está fuera de las zonas', `Un contactor del tablero abre con su chispa ${nom('tab')}, donde puede haber vapor.`, 'En lo posible los equipos eléctricos van en áreas no peligrosas (RIC N°12, 8.3.1). Uno sin modo de protección no sirve en ninguna de las tres zonas (RIC N°12, 5.1 a 5.3).'),
          punto(r.lum !== '0', 'La luminaria «d» está fuera del estanque', 'Dentro del estanque hay vapor siempre, y la protección «d» no alcanza para eso.', 'La envolvente antideflagrante «d» sirve en zona 1 y en zona 2 (RIC N°12, 5.2.1 y 5.3.1). En zona 0 van modos más exigentes, como «ia» (RIC N°12, 5.1.1).'),
          punto(SIRVE9.caj.includes(r.caj), 'La caja «nA» está lejos de las zonas 0 y 1', `La caja quedó ${nom('caj')}. Ahí se forma vapor en el trabajo normal, y «nA» está pensada para que casi nunca lo haya.`, 'Los modos «nA», «nL» y «nC» sirven en zona 2 (RIC N°12, 5.3.1). No aparecen en las listas de las zonas 0 y 1.'),
          punto(r.son === '0', 'La sonda mide dentro del estanque', `La sonda quedó ${nom('son')}. Nadie sabe cuánta bencina hay, y el estanque se rebalsa al llenarlo.`, 'Criterio: la sonda va donde está el líquido. Puede estar ahí porque «ia» es un modo que sirve en zona 0 (RIC N°12, 5.1.1).'),
        ];
      },
    },
    {
      tipo: 'montar', titulo: 'Alimenta las luminarias', pide: 'El circuito sale de la caseta y entra a la zona 1. Toca cada recuadro y elige.', boton: 'Energizar', logro: 'Las luminarias andan. Si algo falla adentro de la caja la llama no sale, y el vapor no llega a la caseta.',
      huecos: H9, dibujo: dibExplosivo, solucion: { cab: 'arm', ent: 'cer', sel: 'sel', aut: '25', arc: 'si' },
      pistas: ['En estas zonas el cable se carga un 15 % menos. Haz la cuenta con 30 A.', 'Una caja «d» deja de proteger si queda un agujero mal tapado.', 'Hay un dispositivo que el RIC N°12 pide en todos los circuitos que entran a un área peligrosa.'],
      revisar(r) {
        const [cab, ent, sel, aut, arc] = H9.map((h) => elegida(h, r)); const max = CIRC9.cable * 0.85;
        return [
          punto(cab.id === 'arm', 'El cable tiene la tensión y la protección que corresponden', cab.id === 'h05' ? 'Es un cordón de 300/500 V. No llega a la tensión mínima que se pide aquí.' : 'Una camioneta roza el cable y le abre la cubierta, en plena zona 1.', 'Los cables son de 450/750 V como mínimo (RIC N°12, 11.1.2). En una instalación fija van en tubería metálica o tienen protección mecánica propia, como la armadura de alambre de acero (RIC N°12, 11.2.1).'),
          punto(ent.id === 'cer', 'La entrada que sobra quedó bien cerrada', ent.id === 'cin' ? 'La cinta se seca y se cae. Una chispa dentro de la caja enciende el vapor de afuera.' : 'Hay una explosión dentro de la caja. El tapón plástico salta y la llama sale por ahí.', 'Las entradas que no se usan se cierran con piezas certificadas para el modo de protección del equipo (RIC N°12, 11.1.3).'),
          punto(sel.id === 'sel', 'La tubería corta el paso del vapor', 'El vapor camina por la tubería hasta la caseta, donde está el tablero que hace chispas.', 'Al pasar de una zona a otra, o a un área no peligrosa, se impide el paso de gases, vapores y líquidos inflamables. Puede ser con un sello (RIC N°12, 11.1.6).'),
          punto(aut.A <= max, 'El automático cuida al cable en esta zona', `Con ${aut.A} A el cable se calienta más de lo que se permite donde hay vapor.`, `La corriente admisible baja un 15 % respecto de una instalación convencional, y la protección contra sobrecargas se elige con ese valor (RIC N°12, 11.1.5). Aquí son ${CIRC9.cable} × 0,85 = ${num(max)} A.`),
          punto(aut.A >= CIRC9.carga, 'El automático deja trabajar a las luminarias', `Las luminarias piden ${CIRC9.carga} A y el automático es de ${aut.A} A. La zona queda a oscuras a cada rato.`, 'Criterio: la corriente nominal del automático no es menor que la de la carga.'),
          punto(arc.id === 'si', 'Un arco se corta aunque la corriente sea baja', 'Un borne flojo hace un arco de pocos amperes. El automático no lo nota y el arco sigue.', 'Todos los circuitos que alimentan equipos en áreas peligrosas llevan un detector de falla de arco, según IEC 62606 (RIC N°12, 8.3.3).'),
        ];
      },
    },
  ],
  aprendiste: ['En una mina, los lugares con vapores explosivos y los que guardan explosivos o detonadores cumplen el RIC N°12 (RIC N°11, 13.5.11).', 'Donde se carga combustible a vehículos, el interior del estanque es zona 0. Un venteo bien ventilado tiene zona 1 hasta 1 m de su salida y zona 2 hasta 2 m (RIC N°12, 12.2.2.4.7).', 'Cada zona acepta ciertos modos de protección (RIC N°12, 5.1 a 5.3), pero lo primero es poner los equipos fuera de ellas (RIC N°12, 8.3.1).', 'Una caja Ex se cierra con piezas certificadas (RIC N°12, 11.1.3) y su circuito lleva detector de arco (RIC N°12, 8.3.3).', 'Clasificar, diseñar, montar y mantener estos lugares lo hace un instalador autorizado con conocimientos específicos (RIC N°12, 6.4).'],
  enlaces: [['zonas/explosivo', 'Ambientes explosivos: lo que pide el RIC N°12'], ['zonas/mineria', 'Faenas mineras: lo que pide el RIC N°11']],
};

// ============================== 10. Primer día de producción ==============================
export const TIERRA10 = { diagonal: 5, I: 5, Umax: 24 }; // m, A de falla que deja pasar la resistencia del neutro y V de contacto límite
// Resistencia de verdad según las barras que se clavan, en un suelo parejo de 40 Ω·m
export const real10 = (n) => 14 / n ** 0.85;
// Lo que marca el instrumento con la estaca de potencial al p % de la distancia C a la estaca de corriente. La puesta a
// tierra se toma como una semiesfera que tiene la misma resistencia.
export function lee10({ n, c, p }) {
  const R = real10(n); const a = 40 / (2 * Math.PI * R); const x = (c * p) / 100;
  return R * (1 - a / x - a / c + a / (c - x));
}
function dibMedir(r, { viva = false, hecho = false } = {}) {
  const { n, c, p } = r; const X = (m) => 70 + m * 6; const x = (c * p) / 100; const lee = lee10(r); const lim = TIERRA10.Umax / TIERRA10.I; const pts = [];
  for (let q = 14; q <= 90; q += 2) pts.push([(c * q) / 100, lee10({ n, c, p: q })]);
  let s = `<rect width="400" height="298" fill="#dcebf3"/><rect y="86" width="400" height="58" fill="${TIERRA}"/><rect y="86" width="400" height="5" fill="#a5835a"/>`;
  // La corriente del ensayo va por el suelo entre C y las barras
  const [ida, vuelta] = [n * 3.2 + 14, X(c)]; for (const h of [10, 24, 38]) s += corre(`M${vuelta} ${97 + h * 0.3} C${(vuelta - (vuelta - ida) * 0.18).toFixed(0)} ${97 + h * 1.35} ${(ida + (vuelta - ida) * 0.18).toFixed(0)} ${97 + h * 1.35} ${ida} ${97 + h * 0.3}`, D.LUZ, 1.8);
  // Subestación con sus barras, estacas y cables hasta el instrumento
  s += rect(20, 46, 40, 36, { f: '#dbe4ee', b: '#475569', g: 2.2, r: 4 }) + trazo('M42 52 l-8 12 h10 l-7 11', { c: '#d9480f', g: 2.8 }) + rect(14, 82, 52, 6, { f: '#475569', b: '#1f2933', g: 1.4, r: 2 }) + Array.from({ length: n }, (_, i) => linea(18 + i * 6.4, 88, 18 + i * 6.4, 122, { c: '#b5651d', g: 2.8 })).join('') + texto(12, 138, `${n} ${n === 1 ? 'barra' : 'barras'}`, { s: 11.5, b: true });
  s += D.cuerpo(96, 8, 86, 48, { f: '#f2b705', b: '#8a6500', g: 2, r: 8 }) + D.pantalla(102, 14, 74, 28, num(lee), { u: 'Ω', s: 16, c: viva && lee > lim ? '#ffb4a8' : '#9ff2b8' }) + trazo(`M104 56 C98 78 86 84 64 86`, { c: '#2e9d3a', g: 2.6 }) + trazo(`M140 56 C140 74 ${X(x)} 60 ${X(x)} 78`, { c: '#ffd23f', g: 2.6 }) + trazo(`M174 56 C200 52 ${X(c) - 20} 46 ${X(c)} 78`, { c: '#c62828', g: 2.6 });
  s += corre(`M174 56 C200 52 ${X(c) - 20} 46 ${X(c)} 78`);
  const abre = Math.max(0, 22 - (X(c) - X(x))) / 2; // separa las letras cuando las estacas quedan muy juntas
  s += [[x, 'P', '#b98a00', -abre], [c, 'C', '#c62828', abre]].map(([m, t, k, dx]) => linea(X(m), 76, X(m), 104, { c: '#475569', g: 4 }) + D.marca(X(m) + dx, 118, t, { f: k, r: 9.5 })).join('');
  s += texto(392, 30, [`C a ${num(c, 0)} m`, `P a ${num(x)} m`], { s: 12.5, a: 'end', b: true });
  s += D.grafico({ x: 40, y: 168, w: 346, h: 92, x0: 0, x1: 50, y0: 0, y1: 16, ejeY: 'Lectura según dónde se clava P, en Ω', ejeX: 'Metros', marcasY: [[0, '0'], [4, '4'], [8, '8'], [12, '12'], [16, '16']], marcasX: [[0, '0'], [10, '10'], [20, '20'], [30, '30'], [40, '40'], [50, '50']], series: [{ pts, c: '#59d38c', g: 3 }, ...(viva ? [{ pts: [[0, lim], [50, lim]], c: '#ff6b5e', g: 2, d: '6 5' }] : [])] });
  s += circ(40 + (x / 50) * 346, 260 - (Math.min(16, Math.max(0, lee)) / 16) * 92, 6, { f: '#ffd23f', b: '#fff', g: 2 }) + (viva ? texto(382, 256 - (lim / 16) * 92 - 1, `Límite ${num(lim)} Ω`, { s: 11.5, a: 'end', b: true, c: '#ff8a7f' }) : '');
  if (hecho) s += visto(188, 14);
  else if (viva) {
    if (c < 6 * TIERRA10.diagonal) s += D.late(D.etiqueta(X(c) + 18, 122, 'C está muy cerca', { f: D.MAL, a: 'start' }));
    if (Math.abs(p - 62) > 4) s += D.late(D.etiqueta(378, 188, 'P no está en la parte plana', { f: D.MAL, a: 'end', s: 11 }));
    if (real10(n) > lim) s += D.late(D.etiqueta(392, 146, `El chasis queda a ${num(real10(n) * TIERRA10.I, 0)} V`, { f: D.MAL, a: 'end' }));
  }
  return { h: 298, cuerpo: s, alt: `Medición de la puesta a tierra de la subestación con ${n} ${n === 1 ? 'barra' : 'barras'}. Estaca de corriente a ${num(c, 0)} m y estaca de potencial a ${num(x)} m. El instrumento marca ${num(lee)} Ω.` };
}
const T10 = [
  { id: 'pro', n: 'Partir con la producción' }, { id: 'fal', n: 'Energizar y probar la protección de falla a tierra' }, { id: 'pla', n: 'Poner al día los planos y dejarlos a mano' },
  { id: 'niv', n: 'Nivelar la subestación y cerrar su reja' }, { id: 'par', n: 'Probar el cordón y las paradas de la correa' }, { id: 'med', n: 'Medir la puesta a tierra' },
];
const N10 = { pro: 'partir con la producción', fal: 'probar la protección de falla a tierra', pla: 'poner al día los planos', niv: 'nivelar la subestación', par: 'probar el cordón y las paradas', med: 'medir la puesta a tierra' };
function dibPartida(r, { viva = false, hecho = false } = {}) {
  const ya = (x) => r.includes(x); const dia = ya('pro');
  let s = `<rect width="400" height="284" fill="${dia ? '#bfe3f5' : '#33476b'}"/>${dia ? circ(330, 44, 20, { f: '#ffd23f', b: '#f2a900', g: 2 }) : circ(330, 44, 13, { f: '#f1f5f9', b: 'none', g: 0 }) + [[40, 24], [110, 44], [190, 20], [262, 34], [376, 80]].map(([x, y]) => circ(x, y, 1.6, { f: '#fff', b: 'none', g: 0 })).join('')}`;
  s += `<path d="M0 224 L0 110 L46 74 L96 92 L138 60 L176 104 L188 224 Z" fill="${ROCA}"/><path d="M0 224 V158 Q8 138 44 138 H150 Q176 142 178 170 V224 Z" fill="#3a322b"/><rect y="222" width="400" height="62" fill="${TIERRA}"/>`;
  const reja = ya('niv'); s += D.en(236, 222, 1, `<g transform="rotate(${reja ? 0 : -5})">${rect(-4, -8, 62, 8, { f: '#475569', b: '#1f2933', g: 1.6, r: 2 })}${rect(2, -48, 48, 40, { f: '#dbe4ee', b: '#475569', g: 2, r: 4 })}${trazo('M30 -42 l-9 13 h11 l-7 12', { c: '#d9480f', g: 2.8 })}</g>`) + (reja ? [222, 244, 266, 288, 306].map((x) => linea(x, 222, x, 182, { c: '#64748b', g: 2.4 })).join('') + [186, 196, 206, 216].map((y) => linea(222, y, 306, y, { c: '#94a3b8', g: 1.3 })).join('') : '');
  s += ya('med') ? [236, 250, 264, 278].map((x) => linea(x, 224, x, 246, { c: '#b5651d', g: 3 })).join('') + D.etiqueta(264, 172, '4,3 Ω', { f: '#12324f', s: 11 }) : '';
  s += rect(30, 194, 150, 8, { f: '#1f2933', b: '#0b1520', g: 1.2, r: 4 }) + linea(176, 196, 206, 176, { c: '#1f2933', g: 8 }) + (dia && !(viva && !hecho) ? corre('M34 194 H176', '#ffd23f', 2.4, '9 7') : '') + (ya('par') ? linea(34, 184, 176, 184, { c: '#ff5a4d', g: 2.4 }) + [34, 80, 128, 176].map((x) => circ(x, 184, 3, { f: '#ffd23f', g: 1 })).join('') : '') + (ya('fal') ? [60, 108, 156].map((x) => D.resplandor(x, 156, 20, { o: 0.8 }) + circ(x, 154, 4, { f: '#fff3b0', b: '#d99a00', g: 1.6 })).join('') : '');
  s += ya('pla') ? D.en(338, 176, 1, `${rect(-22, -28, 48, 60, { f: '#fff', b: '#475569', g: 2, r: 2 })}${trazo('M-14 -16 H16 M-14 -6 H6 M-14 4 H16 M-14 14 H8', { c: '#2f7fb8', g: 2.4 })}`) : rect(316, 148, 48, 60, { f: 'none', b: '#e2e8f0', g: 1.8, r: 2, d: '5 5' });
  s += dia ? `<path d="M186 222 q18 -30 42 0 Z" fill="#a8703a" stroke="#6b4422" stroke-width="1.6"/>` + minero(200, 250, { k: 0.8 }) + minero(318, 250, { k: 0.95, c: '#2f7fb8' }) : minero(318, 250, { k: 0.95 });
  s += texto(12, 274, `Paso ${r.length} de 6`, { s: 12.5, b: true });
  if (viva && !hecho) s += D.late(D.etiqueta(214, 274, 'Falta algo antes de producir', { f: D.MAL, s: 11.5 }));
  if (hecho) s += D.etiqueta(214, 274, 'La mina está en producción', { f: D.BIEN, s: 12.5 });
  return { h: 284, cuerpo: s, alt: `La mina antes de producir, con ${r.length} de 6 pasos en orden. Subestación ${reja ? 'nivelada y cerrada' : 'inclinada y sin reja'}, puesta a tierra ${ya('med') ? 'medida' : 'sin medir'}, ${ya('fal') ? 'con energía' : 'sin energía'}, paradas ${ya('par') ? 'probadas' : 'sin probar'}, planos ${ya('pla') ? 'al día' : 'antiguos'}. ${dia ? 'La correa saca mineral.' : ''}` };
}
const M10 = {
  id: 'm10', titulo: 'Primer día de producción', sub: 'Medir la tierra y poner en marcha', pieza: 'La mina en producción',
  orden: 'La subestación se movió cerca del nuevo frente. Antes de producir hay que medir su puesta a tierra, corregirla si hace falta y hacer las últimas pruebas.',
  datos: [['Diagonal de la puesta a tierra', `${TIERRA10.diagonal} m`], ['Corriente de falla', `${TIERRA10.I} A, limitada por la resistencia del neutro`], ['Lugar', `Mojado, contacto límite de ${TIERRA10.Umax} V`]],
  etapas: [
    {
      tipo: 'ajustar', titulo: 'Mide y corrige la puesta a tierra', pide: 'Ubica las dos estacas para que la lectura sirva, y clava barras hasta que la resistencia alcance.', boton: 'Anotar la medida', logro: 'La lectura es confiable y el chasis no pasa de 24 V con una falla.',
      controles: [{ id: 'n', n: 'Barras de tierra', t: 'rango', min: 1, max: 8, paso: 1, u: '' }, { id: 'c', n: 'Estaca de corriente, C', t: 'rango', min: 10, max: 50, paso: 5, u: 'm' }, { id: 'p', n: 'Estaca de potencial, P, en % de C', t: 'rango', min: 40, max: 80, paso: 2, u: '%' }],
      inicial: { n: 1, c: 10, p: 50 }, dibujo: dibMedir, solucion: { n: 4, c: 30, p: 62 },
      pistas: ['La estaca C va lejos: al menos 6 veces la diagonal de la puesta a tierra.', 'La lectura sirve donde la curva es plana, cerca del 62 %.', 'Son 5 A de falla y 24 V como máximo. ¿Cuántos ohms son?'],
      revisar(r) {
        const min = 6 * TIERRA10.diagonal; const lim = TIERRA10.Umax / TIERRA10.I; const lee = lee10(r); const R = real10(r.n); const bien = r.c >= min && Math.abs(r.p - 62) <= 4;
        return [
          punto(r.c >= min, 'La estaca de corriente está bastante lejos', `Quedó a ${num(r.c, 0)} m. Las dos zonas de influencia se juntan, la curva no tiene parte plana y la lectura no sirve.`, `La estaca de corriente va como mínimo a 6 veces la diagonal más grande de la puesta a tierra (RIC N°06, 11.1 y anexo 6.3). Aquí son ${min} m.`),
          punto(Math.abs(r.p - 62) <= 4, 'La estaca de potencial está en la parte plana', `Quedó al ${num(r.p, 0)} % y el instrumento marca ${num(lee)} Ω. La resistencia de verdad es de ${num(R)} Ω.`, 'La estaca de potencial va aproximadamente al 62 % de la distancia a la estaca de corriente (RIC N°06, 11.1 y anexo 6.3). Criterio: aquí se aceptan 4 puntos de diferencia.'),
          punto(R <= lim, 'La resistencia deja el chasis en una tensión segura', `Con ${num(R)} Ω y ${TIERRA10.I} A el chasis queda a ${num(R * TIERRA10.I, 0)} V.${bien || lee > lim ? '' : ' La lectura mal tomada lo escondió.'}`, `La resistencia por la corriente de falla no pasa de la tensión de contacto límite (RIC N°05, 8.7.8.5 y 5.8): ${TIERRA10.Umax} V entre ${TIERRA10.I} A son ${num(lim)} Ω. Al mover la subestación se mide y se corrige hasta no pasar los límites de tensión de paso y de contacto (RIC N°11, 13.7.4.5).`),
        ];
      },
    },
    {
      tipo: 'ordenar', titulo: 'Pon la mina en marcha', pide: 'Ordena lo que falta hacer antes de sacar el primer mineral.', boton: 'Empezar el turno', logro: 'La mina produce, con su tierra medida, sus protecciones probadas y los planos al día.',
      tarjetas: T10, dibujo: dibPartida, solucion: ['niv', 'med', 'fal', 'par', 'pla', 'pro'],
      pistas: ['La medida de la tierra vale para el lugar donde quedó la subestación.', 'La correa necesita energía para probar sus paradas, y la energía necesita una protección probada.'],
      revisar: revisaOrden([
        ['niv', 'med', 'Mediste, y después levantaron la subestación para nivelarla. Se cortó una unión y la medida ya no vale.', 'Después de cada instalación o cambio de ubicación de la subestación móvil se mide la resistencia de su puesta a tierra (RIC N°11, 13.7.4.5).'],
        ['med', 'fal', 'Energizaste sin saber cuánta resistencia hay. La primera falla deja el chasis del jumbo con tensión.', 'La puesta a tierra se mide antes de poner en funcionamiento el sistema (RIC N°06, 11.1 y anexo 6.3).'],
        ['fal', 'par', 'Pusiste a andar la correa para probarla, y una falla a tierra en su motor no hizo cortar nada.', 'Al cambiar de lugar la subestación también se prueba la protección de falla a tierra (RIC N°11, 13.7.4.5). Los ensayos llevan un orden: el de la desconexión automática va antes que las pruebas de funcionalidad (RIC N°19, 7.1.3).'],
        ['par', 'pro', 'La correa partió cargada. Tiraron el cordón y no se detuvo.', 'El cordón de seguridad tiene que parar la banda en una emergencia (RIC N°11, 13.5.15). Los mandos y los enclavamientos pasan por un ensayo funcional (RIC N°19, 7.11.1), y la verificación inicial se hace antes de la puesta en servicio (RIC N°19, sección 8).'],
        ['niv', 'pla', 'Dibujaste la subestación antes de ubicarla. Quedó en otro lugar.', 'Los cambios en la instalación se llevan a los planos y esquemas (RIC N°11, 13.5.3).'],
        ['pla', 'pro', 'Hay una emergencia y la brigada llega con un plano que muestra la subestación en el lugar antiguo.', 'La mina tiene planos con información actualizada, siempre disponibles para la operación, la mantención y los servicios de emergencia y rescate (RIC N°11, 13.5.2).'],
      ], N10),
    },
  ],
  aprendiste: ['Cada vez que se mueve la subestación se mide su puesta a tierra y se prueba la protección de falla a tierra (RIC N°11, 13.7.4.5).', 'La estaca de corriente va a 6 veces la diagonal o más, y la de potencial cerca del 62 % (RIC N°06, 11.1 y anexo 6.3).', 'El medidor de pinza no sirve para la recepción inicial de una puesta a tierra (RIC N°06, 11.1 y anexo 6.3).', 'Los planos están al día y siempre disponibles, también para los servicios de rescate (RIC N°11, 13.5.2).'],
  enlaces: [['esquemas/medir-tierra', 'Medir la puesta a tierra'], ['tierra', 'Puesta a tierra'], ['zonas/mineria', 'Faenas mineras: lo que pide el RIC N°11']],
};

export const MINERIA_2 = [M6, M7, M8, M9, M10];
