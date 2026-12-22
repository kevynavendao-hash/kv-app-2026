// Biblioteca: pliegos RIC e instrucciones RGR con enlace al PDF oficial de la SEC y búsqueda en su texto.
import { cargarIndice, buscar, norm } from './buscador.js';
import { abrirExterno } from './nativo.js';

const SEC = 'https://www.sec.cl/sitio-web/wp-content/uploads/';
export const PAGINA_RIC = 'https://www.sec.cl/reglamento-de-seguridad-de-las-instalaciones-de-consumo-de-energia-electrica-decreto-08/';
export const PAGINA_RGR = 'https://www.sec.cl/gda/marco-regulatorio/';

// [código del índice, número, título, descripción, palabras clave, ruta del PDF oficial]
export const DOCUMENTOS = [
  ['RIC N°01', '01', 'Empalmes', 'Tipos de empalme, acometidas, medidores y protección del empalme.', 'empalme medidor acometida aereo subterraneo poste', '2021/01/RIC-N01-Empalmes.pdf'],
  ['RIC N°02', '02', 'Tableros eléctricos', 'Construcción, ubicación, grado IP, espacios y rotulación de tableros.', 'tablero gabinete rotulacion barras ip', '2021/06/RIC-N02-Tableros-Electricos-170621-2.pdf'],
  ['RIC N°03', '03', 'Alimentadores y demanda', 'Demanda de la instalación, factores de demanda y caída de tensión.', 'alimentador demanda caida tension factor', '2021/03/RIC-N03-Alimentadores-y-demanda-de-una-instalacion-V1.1-1.pdf'],
  ['RIC N°04', '04', 'Conductores y canalizaciones', 'Tipos de cable, capacidad de corriente, ductos, bandejas y colores.', 'conductor cable seccion ducto tuberia bandeja canalizacion color awg', '2021/01/RIC-N04-Conductores-y-Canalizaciones.pdf'],
  ['RIC N°05', '05', 'Protección contra tensiones peligrosas', 'Contactos directos e indirectos, diferenciales y sobretensiones.', 'diferencial proteccion contacto sobretension aislacion', '2021/01/RIC-N05-Medidas-de-Proteccion-Contra-Tensiones-Peligrosas.pdf'],
  ['RIC N°06', '06', 'Puesta a tierra y enlace equipotencial', 'Tierras de servicio y de protección, mallas, electrodos y medición.', 'tierra malla electrodo barra resistividad equipotencial pararrayos', '2021/01/RIC-N06-Puesta-a-Tierra.pdf'],
  ['RIC N°07', '07', 'Instalaciones de equipos', 'Motores, climatización, soldadoras y otros equipos.', 'motor climatizacion aire acondicionado soldadora equipo', '2021/03/RIC-N07-Instalaciones-de-Equipos-V1.1-1.pdf'],
  ['RIC N°08', '08', 'Sistemas de emergencia', 'Grupos electrógenos, UPS, iluminación de emergencia y red de bomberos.', 'emergencia grupo electrogeno ups iluminacion evacuacion', '2021/01/RIC-N08-Sistemas-de-Emergencia.pdf'],
  ['RIC N°09', '09', 'Sistemas de autogeneración', 'Generación propia y su conexión con la instalación de consumo.', 'autogeneracion generador transferencia', '2021/01/RIC-N09-Sistemas-de-autogeneracion.pdf'],
  ['RIC N°10', '10', 'Instalaciones de uso general', 'Viviendas, oficinas y locales: circuitos, enchufes y alumbrado.', 'vivienda casa circuito enchufe alumbrado centro oficina local', '2021/01/RIC-N10-Instalaciones-de-uso-general.pdf'],
  ['RIC N°11', '11', 'Instalaciones especiales', 'Baños, piscinas, locales húmedos, recintos asistenciales y provisorias.', 'bano piscina humedo hospital feria provisoria', '2021/01/RIC-N11-Instalaciones-Especiales.pdf'],
  ['RIC N°12', '12', 'Ambientes explosivos', 'Clasificación de áreas y equipos para atmósferas explosivas.', 'explosivo atex gas combustible zona', '2021/01/RIC-N12-Instalaciones-en-Ambientes-Explosivos.pdf'],
  ['RIC N°13', '13', 'Subestaciones y salas eléctricas', 'Transformadores, celdas y salas eléctricas de consumo.', 'subestacion transformador sala electrica media tension', '2021/01/RIC-N13-Subestaciones-y-Salas-Electricas.pdf'],
  ['RIC N°14', '14', 'Eficiencia energética en edificios', 'Exigencias de eficiencia y control de iluminación en edificios.', 'eficiencia energetica edificio iluminacion sensor', '2021/01/RIC-N14-Exigencias-de-eficiencia-energetica-para-edificios.pdf'],
  ['RIC N°15', '15', 'Recarga de vehículos eléctricos', 'Cargadores (SAVE), circuitos y protecciones. Versión 2024.', 'vehiculo electrico cargador electromovilidad save', '2024/03/RIC-N15-Version-2024.pdf'],
  ['RIC N°16', '16', 'Subsistemas de distribución', 'Redes internas de distribución de la instalación de consumo.', 'distribucion red interna', '2021/01/RIC-N16-Subsistemas-de-Distribucio%CC%81n.pdf'],
  ['RIC N°17', '17', 'Operación y mantenimiento', 'Mantenimiento y operación segura de las instalaciones.', 'mantenimiento operacion', '2021/01/RIC-N17-Operacion-y-Mantenimiento.pdf'],
  ['RIC N°18', '18', 'Presentación de proyectos', 'Memoria explicativa, planos, simbología y documentos del TE1.', 'proyecto memoria plano simbologia te1 declaracion', '2021/01/RIC-N18-Presentacion-de-Proyectos.pdf'],
  ['RIC N°19', '19', 'Puesta en servicio', 'Inspección, ensayos y mediciones antes de energizar.', 'puesta en servicio aislamiento medicion ensayo inspeccion', '2021/06/RIC-N19-Puesta-en-Servicio-080621.pdf'],
  ['RGR N°01', '01', 'Energización de generadoras', 'Procedimiento de comunicación de energización (TE4) de generación residencial y comunitaria. Versión 2024.', 'te4 energizacion generacion distribuida netbilling', '2025/01/RGR-N-01-2024-V8.pdf'],
  ['RGR N°02', '02', 'Instalaciones fotovoltaicas', 'Diseño y ejecución de plantas fotovoltaicas conectadas a la red. Versión 2024 con REX 33.038.', 'fotovoltaica solar panel inversor string afci', '2025/07/RGR_N_02-2024_V11_REX_33038-1.pdf'],
  ['RGR N°03', '03', 'Generación eólica', 'Instalaciones eólicas conectadas a redes de distribución. Versión 2020.', 'eolica viento aerogenerador', '2020/11/RGR-N03-2020-2.pdf'],
  ['RGR N°04', '04', 'Centrales hidroeléctricas', 'Micro y minicentrales hidroeléctricas conectadas a la red. Versión 2020.', 'hidroelectrica turbina agua', '2022/12/RGR-N%C2%B004-2020-v1.pdf'],
  ['RGR N°05', '05', 'Cogeneración eficiente', 'Instalaciones de cogeneración conectadas a la red. Versión 2020.', 'cogeneracion', '2022/12/RGR-N%C2%B005-2020-v1.pdf'],
  ['RGR N°06', '06', 'Almacenamiento con baterías', 'Sistemas de baterías (BESS) en instalaciones eléctricas. Versión 2024 con REX 33.038.', 'bateria bess almacenamiento litio', '2025/07/RGR_N_06-2024_v4_REX_33038.pdf'],
].map(([cod, num, titulo, desc, tags, ruta]) => ({ cod, num, titulo, desc, tags, url: SEC + ruta, tipo: cod.slice(0, 3) }))
  .concat([
    // [código, ícono, título, descripción, palabras clave, URL oficial, ¿su texto está en el buscador?]
    ['DS N°8', '📕', 'Reglamento de instalaciones de consumo', 'Decreto 8 de 2019: declaración TE1, modificaciones, energización y responsabilidades.', 'decreto ds8 reglamento declaracion modificacion energizacion propietario', 'https://www.sec.cl/sitio-web/descargar/469/decreto-08/27652/decreto8.pdf', true],
    ['Consultas DS8', '💬', 'Consultas y respuestas DS N°8', 'Respuestas oficiales de la SEC sobre la aplicación del DS 8 y los pliegos RIC.', 'consulta respuesta faq ds8', SEC + '2022/01/Consultas-y-respuestas-DS8.pdf'],
    ['Instructivo DS8', '🗂️', 'Instructivo TE1 con DS N°8', 'Cómo declarar en e-Declarador los proyectos con los pliegos RIC.', 'instructivo te1 edeclarador declarar', SEC + '2022/01/instructivo-para-declarar-proyectos-que-les-aplique-el-DS8.pdf'],
    ['Instructivo NCh4', '🗂️', 'Instructivo TE1 con NCh 4/2003', 'Cómo declarar los proyectos a los que no aplica el DS 8.', 'instructivo te1 nch4 2003 norma antigua', SEC + '2022/01/instructivo-que-no-es-aplicable-el-DS-8-Ex-Norma-4-2003.pdf'],
    ['Manual e-Declarador', '🗂️', 'Manual del usuario declarador', 'Uso del e-Declarador para TE1, TE2 y TE3 (versión 2022).', 'manual edeclarador usuario', SEC + '2022/01/Manual-Usuario-Declarador-13.01.2022.pdf'],
    ['R.E. 12.397', '📄', 'Correcciones y adendum', 'Resolución exenta 12.397 de 2016: qué datos se corrigen con adendum.', 'adendum correccion resolucion 12397', SEC + '2019/09/RE12397.pdf'],
    ['Manual TE2', '🛣️', 'Manual del instalador TE2', 'Declaración de alumbrado público.', 'te2 alumbrado publico manual', SEC + '2020/07/Manual-Instalador-TE2.pdf'],
    ['Memoria TE2', '🛣️', 'Manual de memoria de alumbrado TE2', 'Cómo preparar la memoria de alumbrado público.', 'te2 alumbrado memoria', SEC + '2020/07/Manual-Memoria-Alumbrado-Publico-TE2.pdf'],
    ['Manual TE4', '☀️', 'Manual de la plataforma TE4', 'Declaración de generación distribuida (versión 2023).', 'te4 manual plataforma netbilling', SEC + '2023/12/Manual-usuario-te4-2023.pdf'],
    ['NT Net Billing', '⚡', 'Norma técnica de conexión net billing', 'Conexión y operación de equipamiento de generación en BT y MT (2019).', 'norma tecnica netbilling conexion ntco proteccion ri', SEC + '2019/09/NORMA-TECNICA-NETBILLING-2019.pdf', true],
    ['RI en MT', '⚡', 'Declaración RI en empalme MT', 'Formato de declaración de ajustes de la protección RI en media tensión.', 'ri media tension mt proteccion declaracion', SEC + '2020/05/DECLARACI%C3%93N-RI-en-empalme-MT-1.pdf'],
    ['Guía FV SEC', '☀️', 'Guía de evaluación de sistemas FV', 'Criterios de la SEC para evaluar instalaciones fotovoltaicas.', 'guia fotovoltaica evaluacion', SEC + '2019/07/GUIA_EVALUACION_SISTEMA_FV.pdf', true],
    ['Buenas prácticas FV', '☀️', 'Buenas y malas prácticas FV', 'Ejemplos con fotos de errores frecuentes en instalaciones fotovoltaicas.', 'buenas malas practicas fotovoltaica errores', SEC + '2019/07/GUCDA-DE-BUENAS-Y-MALAS-PRC1CTICAS-DE-INSTALACIONES-FOTOVOLTAICAS..pdf'],
    ['O&M FV', '☀️', 'Guía de operación y mantenimiento FV', 'Mantenimiento de sistemas fotovoltaicos.', 'mantenimiento operacion fotovoltaica limpieza', SEC + '2019/07/GUIA_OPERACION_MANTENIMIENTO.pdf'],
    ['ITG RIC N°9.1', '🔋', 'FV aislada de la red', 'Instrucción técnica 9.1 de 2021: diseño y ejecución de instalaciones FV off-grid.', 'aislada off grid itg 9.1 bateria', SEC + '2021/05/ITG-RIC-N9.1-2021.pdf', true],
    ['Guía almacenamiento', '🔋', 'Guía de sistemas de almacenamiento', 'Baterías y BESS: tecnologías, riesgos y buenas prácticas.', 'bateria bess almacenamiento litio guia', 'https://www.sec.cl/sitio-web/descargar/625/baterias-bess/31937/sistemas-de-almacenamiento_web.pdf', true],
    ['Ley 21.118', '⚖️', 'Ley 21.118 (net billing)', 'Modifica la Ley 20.571 de generación distribuida.', 'ley 21118 20571 netbilling generacion distribuida', SEC + '2020/10/Ley-21118_17-NOV-2018.pdf'],
    ['DS N°57', '⚖️', 'DS N°57/2019 (reglamento net billing)', 'Plazos y etapas de la conexión, valorización y pago de los remanentes.', 'ds57 decreto 57 2019 reglamento netbilling generacion distribuida plazos', SEC + '2020/10/publicacion_decreto_57_de_2019.pdf'],
    ['Pliegos RPTD', '🏗️', 'Pliegos RPTD del DS 109', 'Líneas, postes, subestaciones y distribución (RPTD 01 al 17).', 'rptd ds109 lineas postes distribucion subestacion', 'https://www.sec.cl/centro-de-descargas/#64-287-wpfd-decreto-109'],
  ].map(([cod, num, titulo, desc, tags, url, busca]) => ({ cod, num, titulo, desc, tags, url, tipo: 'DOC', busca: !!busca })));

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Filtra por título, descripción y palabras clave; suma los puntos del texto que responden la búsqueda
export function filtrarDocumentos(q, idx = null) {
  const t = norm(q || '').trim();
  if (!t) return DOCUMENTOS.map((d) => ({ ...d, puntos: 0, coincide: true }));
  const palabras = t.split(/\s+/).filter(Boolean);
  const cuenta = {};
  if (idx) for (const r of buscar(idx, q, 300)) cuenta[r.pliego] = (cuenta[r.pliego] || 0) + 1;
  const num = t.match(/^(?:ric|rgr)?\s*n?°?\s*(\d{1,2})$/);
  return DOCUMENTOS.map((d) => {
    const txt = norm(`${d.cod} ${d.titulo} ${d.desc} ${d.tags}`);
    const coincide = num ? Number(d.num) === Number(num[1]) && (!/^rg|^ri/.test(t) || t.startsWith(d.tipo.toLowerCase())) : palabras.every((p) => txt.includes(p));
    return { ...d, puntos: cuenta[d.cod] || 0, coincide };
  }).filter((d) => d.coincide || d.puntos > 0)
    .sort((a, b) => (b.coincide - a.coincide) || (b.puntos - a.puntos));
}

export function vistaBiblioteca(app, setTitle) {
  setTitle('Biblioteca');
  let idx = null;
  const host = document.createElement('div');
  app.replaceChildren(host);
  host.innerHTML = `<form class="calc" id="bf" autocomplete="off">
      <label class="field"><span>Buscar un pliego o un tema</span><input id="bq" type="search" enterkeyhint="search" placeholder="Ej: empalme, tablero, baño, inversor"></label>
    </form>
    <div id="blista"></div>
    <p class="disclaimer">Los PDF se abren desde el sitio de la SEC, así siempre ves la versión publicada. La búsqueda en el texto funciona sin internet con los 19 pliegos RIC, las 6 instrucciones RGR (N°01, 02 y 06 de 2024; N°03, 04 y 05 de 2020), el DS N°8, la ITG 9.1, la norma técnica net billing y las guías FV y de almacenamiento. Revisa en la <a href="${PAGINA_RIC}" data-ext>página de los pliegos RIC</a> y en la <a href="${PAGINA_RGR}" data-ext>de generación distribuida</a> si hay modificaciones.</p>`;
  const input = host.querySelector('#bq');
  const lista = host.querySelector('#blista');
  const fila = (d) => `<article class="doc doc-${d.tipo.toLowerCase()}">
      <span class="doc-n">${d.num}</span>
      <div class="doc-t"><b>${d.tipo === 'DOC' ? esc(d.titulo) : `${d.cod} · ${esc(d.titulo)}`}</b><small>${esc(d.desc)}</small>
        ${d.puntos ? `<button type="button" class="link" data-ver="${d.cod}">${d.puntos} punto${d.puntos > 1 ? 's' : ''} sobre "${esc(input.value.trim())}" ›</button>` : ''}
        ${!input.value.trim() && (d.tipo === 'RIC' || d.tipo === 'RGR' || d.busca) ? `<button type="button" class="link" data-buscar="${d.cod}">Buscar en su texto ›</button>` : ''}</div>
      <button type="button" class="doc-pdf" data-pdf="${esc(d.url)}" aria-label="Abrir ${d.cod}">${/\.pdf$/i.test(d.url) ? 'PDF' : 'Ver'}</button>
    </article>`;
  const pintar = () => {
    const ds = filtrarDocumentos(input.value, idx);
    const grupo = (tipo, nombre) => {
      const xs = ds.filter((d) => d.tipo === tipo);
      return xs.length ? `<h3 class="grupo">${nombre} <small>${xs.length} documento${xs.length > 1 ? 's' : ''}</small></h3>${xs.map(fila).join('')}` : '';
    };
    lista.innerHTML = (grupo('RIC', '⚡ Pliegos técnicos RIC (DS N°8)') + grupo('RGR', '☀️ Instrucciones técnicas RGR (generación distribuida)') + grupo('DOC', '📎 Reglamentos, manuales y guías SEC'))
      || '<p class="placeholder">No encontré documentos con esas palabras.</p>';
  };
  input.addEventListener('input', pintar);
  host.querySelector('#bf').addEventListener('submit', (e) => { e.preventDefault(); input.blur(); });
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pdf],[data-ver],[data-buscar],[data-ext]');
    if (!b) return;
    e.preventDefault();
    if (b.dataset.pdf) abrirExterno(b.dataset.pdf);
    else if (b.dataset.ext !== undefined) abrirExterno(b.href);
    else if (b.dataset.ver) location.hash = `#/preguntas?p=${encodeURIComponent(b.dataset.ver)}&q=${encodeURIComponent(input.value.trim())}`;
    else location.hash = `#/preguntas?p=${encodeURIComponent(b.dataset.buscar)}`;
  });
  pintar();
  cargarIndice().then((i) => { idx = i; if (input.value.trim()) pintar(); }).catch(() => {});
}
