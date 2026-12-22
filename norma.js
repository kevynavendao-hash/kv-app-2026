// ¿NCh Elec. 4/2003 o pliegos RIC (DS N°8/2019)? Según el artículo único transitorio del DS N°8 y los
// oficios SEC 9677 y 89015 (2021), 100543 (2021), 120076 (2022), 291953 (2025) y 338253 (2026).

export const VIGENCIA_RIC = '2021-07-12';
export const PLAZO_ETAPAS = '2026-12-31';
// Con un permiso otorgado antes de esta fecha se pide además una carta de la DOM (OC 120076/2022)
export const PERMISO_SIN_CARTA = '2018-07-12';
export const CARTA_DOM = 'Carta de la Dirección de Obras Municipales que diga que la obra estaba en ejecución el 12-07-2021 (permiso vigente a esa fecha) y que el permiso contemplaba desde el inicio lo que declaras';

// d: { obra: 'nueva'|'modificacion', permiso: 'otorgado'|'solicitado'|'ninguno', fecha, caducado, etapas, inicioEtapa, mop, fechaMOP, hoy }
export function queNormaAplica(d) {
  const antes = (f) => !!f && f < VIGENCIA_RIC;
  if (d.obra === 'modificacion') {
    return { norma: 'RIC', motivo: 'Las modificaciones hechas después de la entrada en vigencia del DS N°8 se rigen por los pliegos RIC vigentes, aunque la instalación original sea de la NCh 4/2003 (artículo único transitorio del DS N°8; oficio 120076).', docs: [], refs: ['DS N°8, artículo transitorio', 'OC 120076/2022'] };
  }
  if (d.permiso === 'ninguno') {
    if (d.mop && antes(d.fechaMOP)) {
      return { norma: 'NCh4', motivo: 'Obra pública sin permiso de edificación con un documento de la inversión anterior al 12-07-2021.', docs: ['Decreto o certificado de identificación presupuestaria, certificado de suficiencia o adjudicación de la licitación pública, con fecha anterior al 12-07-2021, adjunto al TE1'], refs: ['OO 100543/2021'] };
    }
    return { norma: 'RIC', motivo: d.mop ? 'La obra pública no tiene un documento de la inversión anterior al 12-07-2021.' : 'Sin permiso de edificación anterior al 12-07-2021 no hay excepción: se aplican los pliegos RIC.', docs: [], refs: d.mop ? ['OO 100543/2021'] : ['DS N°8, artículo transitorio'] };
  }
  if (!d.fecha) return null;
  if (!antes(d.fecha)) {
    return { norma: 'RIC', motivo: `El permiso de edificación ${d.permiso === 'solicitado' ? 'se solicitó' : 'se otorgó'} desde el 12-07-2021, cuando ya regían los pliegos RIC.`, docs: [], refs: ['OC 9677/2021', 'OC 89015/2021'] };
  }
  if (d.caducado) {
    const r = { norma: 'RIC', motivo: 'El permiso caducó: no se iniciaron las obras dentro de 3 años o estuvieron paralizadas 3 años (OGUC 1.4.17). Un permiso caducado no permite usar la NCh 4/2003.', docs: [], refs: ['OC 120076/2022', 'OC 291953/2025'] };
    // La prórroga solo alcanza a permisos otorgados desde el 30-09-2021: con permiso anterior al 12-07-2021 ya habían caducado
    if (d.permiso === 'solicitado') r.aviso = 'Revisa la prórroga: los permisos vigentes el 30-09-2024 que no habían iniciado obras tienen 30 meses adicionales (artículo transitorio de la OGUC, DS N°33/2024 y DS N°2/2026 del MINVU). Si es tu caso y siguen corriendo, el permiso no ha caducado.';
    return r;
  }
  const docsBase = [d.permiso === 'solicitado' ? 'Comprobante de ingreso de la solicitud del permiso de edificación a la DOM (anterior al 12-07-2021) y el permiso obtenido' : 'Copia del permiso de edificación (anterior al 12-07-2021)'];
  if (d.fecha < PERMISO_SIN_CARTA) docsBase.push(d.permiso === 'solicitado' ? `Si el permiso se otorgó antes del 12-07-2018: ${CARTA_DOM[0].toLowerCase()}${CARTA_DOM.slice(1)}` : `${CARTA_DOM}. Se pide porque el permiso es anterior al 12-07-2018`);
  if (d.etapas) {
    const hoy = d.hoy || new Date().toISOString().slice(0, 10);
    if (d.inicioEtapa === 'no' && hoy > PLAZO_ETAPAS) {
      return { norma: 'RIC', motivo: 'Proyecto por etapas: esta etapa no tenía inicio de obras al 31-12-2026, así que se rige por el DS N°8.', docs: [], refs: ['OC 338253/2026'] };
    }
    const r = {
      norma: 'NCh4', motivo: 'Proyecto por etapas con permiso anterior al 12-07-2021 (el permiso debe decir de forma inequívoca que es por etapas). Cada etapa puede usar la NCh 4/2003 si tiene inicio de obras (trazados y excavaciones, OGUC 1.4.17) al 31-12-2026, y la usa durante esa etapa. Las modificaciones del permiso no pueden cambiar en lo sustancial el número de unidades, la superficie ni el destino.',
      docs: [...docsBase, 'Fotografías del inicio de las obras de edificación', 'Permiso de obras preliminares o de demolición, si existe', 'Carátula y primeras páginas del libro de obras que muestren el trazado y las excavaciones'],
      refs: ['OC 120076/2022', 'OC 291953/2025', 'OC 338253/2026'],
    };
    if (d.inicioEtapa === 'no') r.aviso = `Esta etapa aún no inicia obras: si no las inicia a más tardar el ${PLAZO_ETAPAS.split('-').reverse().join('-')}, se regirá por los pliegos RIC.`;
    return r;
  }
  return { norma: 'NCh4', motivo: `Permiso de edificación ${d.permiso === 'solicitado' ? 'solicitado' : 'otorgado'} antes de la entrada en vigencia de los pliegos (12-07-2021): el proyecto puede terminarse con la NCh 4/2003 sin adecuarse a los RIC.`, docs: docsBase, refs: ['OC 9677/2021', 'OC 89015/2021', 'OC 120076/2022'] };
}

// Distribuidoras: enlace a sus estándares constructivos de empalmes, tal como los publica la SEC
// (https://www.sec.cl/pliegos-ric-estandares-constructivos-empalmes/), según el RIC N°01, 5.1
export const PAGINA_EMPALMES_SEC = 'https://www.sec.cl/pliegos-ric-estandares-constructivos-empalmes/';
export const DISTRIBUIDORAS = [
  ['CGE', 'https://www.cge.cl/informacion-comercial/norma-tecnica/'],
  ['Enel', 'https://www.enel.cl/es/empresas/regulado/documentacion-empalmes.html'],
  ['SAESA', 'https://web.gruposaesa.cl/web/saesa/instaladores'],
  ['Frontel', 'https://web.gruposaesa.cl/web/frontel/instaladores'],
  ['Edelaysen', 'https://web.gruposaesa.cl/web/edelaysen/instaladores'],
  ['Luz Osorno', 'https://web.gruposaesa.cl/web/luz-osorno/instaladores'],
  ['Chilquinta', 'https://www.chilquinta.cl/quiero-luz/normas-constructivas-de-empalmes'],
  ['Codiner', 'https://www.codiner.cl/estructura.php'],
  ['Edelmag', 'https://www.edelmag.cl/informacion-comercial/norma-tecnica/'],
  ['EEPA', 'https://eepa.cl/factibilidad-de-suministro/'],
  ['Casablanca', 'https://www.casablanca.cl/nuevos-clientes/normas-constructivas'],
  ['Luz Linares', 'https://www.luzlinares.cl/normas-de-construccion-empalme'],
  ['Luz Parral', 'https://www.luzparral.cl/normas-de-construccion-empalme'],
  ['Litoral', 'https://www.litoral.cl/nuevos-clientes/normas-constructivas'],
  ['Crell', 'https://www.crell.cl/info_exigencias'],
  ['CEC', 'https://cecltda.cl/manual-de-empalmes-electricos-de-baja-y-media-tension/'],
  ['Copelec', 'https://www.copelec.cl/holding/index.php/accesos/estandares-construccion-de-empalmes'],
  ['Coopelan', 'https://www.coopelan.cl/informacion-comercial/norma-tecnica'],
  ['Cooperativa Río Bueno', 'https://electrica.cooprel.cl//informaciones/estandar-empalme/Archivos/Estandar_Constructivo_Empalme_BT_MT.pdf'],
  ['Coelcha', 'https://www.coelcha.cl/construccion_empalmes.php'],
].map(([nombre, url]) => ({ nombre, url, pdf: url.endsWith('.pdf') }));
