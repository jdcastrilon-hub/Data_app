// Armado del reporte de un comprobante contable (hoja carta). Son funciones PURAS: reciben el comprobante ya
// resuelto (ComprobanteImpresion) y los datos de la empresa (DatosImpresion) y devuelven la definicion del
// documento para pdfMake. No hacen consultas ni tocan el navegador, para poder probarlas con datos reales en Node.
// Estandar: docs/tecnica/specs/core/reportes-impresion.md
import type { DatosImpresion } from '../../interfaces/Comercial/ConfImpresion';
import type { ComprobanteImpresion, LineaImpresion } from '../../interfaces/Contabilidad/ComprobanteImpresion';
import { Contenido, encabezadoEmpresa, pieDePagina } from '../base/bloques';
import { fechaCorta, importe, periodo } from '../base/formatos';

type DocDef = Record<string, unknown>;

const GRIS = '#666666';

/** Lo que se muestra bajo el nombre de la cuenta: tercero, documento, centro de costo, negocio y detalle. */
function textoTercero(l: LineaImpresion): Contenido[] {
  const partes: Contenido[] = [];
  if (l.codTercero || l.nomTercero) {
    partes.push({ text: [l.codTercero, l.nomTercero].filter(Boolean).join(' - ') });
  }
  if (l.documento && l.nroDocum != null) {
    const documento = [l.documento, l.serieDocum, l.nroDocum].filter(v => v != null && v !== '').join(' ');
    partes.push({ text: `Doc ${documento}${l.fecVenc ? ` · Vence ${fechaCorta(l.fecVenc)}` : ''}`, fontSize: 8, color: GRIS });
  } else if (l.fecVenc) {
    partes.push({ text: `Vence ${fechaCorta(l.fecVenc)}`, fontSize: 8, color: GRIS });
  }
  const dimensiones = [l.centroCosto ? `CC: ${l.centroCosto}` : '', l.negocio ? `Negocio: ${l.negocio}` : ''].filter(Boolean);
  if (dimensiones.length > 0) {
    partes.push({ text: dimensiones.join(' · '), fontSize: 8, color: GRIS });
  }
  if (l.detalle) {
    partes.push({ text: l.detalle, fontSize: 8, color: GRIS });
  }
  return partes.length > 0 ? partes : [{ text: '' }];
}

const dato = (etiqueta: string, valor: string, negrita = false): Contenido => ({
  stack: [{ text: etiqueta, fontSize: 8, color: GRIS }, { text: valor, fontSize: negrita ? 11 : 10, bold: negrita }]
});

/**
 * Comprobante contable en hoja carta: encabezado de empresa, datos del asiento, grilla de cuentas con debito y
 * credito, sumas iguales y pie estandar. `usuario` es quien imprime; `impresoEn`, el momento de la impresion.
 */
export function construirComprobante(
  c: ComprobanteImpresion, d: DatosImpresion, usuario: string, impresoEn: Date = new Date()): DocDef {

  const estado = c.reversadoPor
    ? `Anulado por ${c.reversadoPor.tipoComprobante} ${c.reversadoPor.nroComprobante}`
    : 'Contabilizado';

  const encabezadoTabla = ['#', 'Cuenta', 'Nombre', 'Tercero y detalle', 'Débito', 'Crédito'].map((texto, i) => ({
    text: texto, bold: true, fontSize: 9, fillColor: '#eeeeee', alignment: i >= 4 ? 'right' : 'left'
  }));

  const filas = c.lineas.map(l => [
    { text: String(l.linea), fontSize: 9, color: GRIS },
    { text: l.codCuenta, fontSize: 9 },
    { text: l.nomCuenta, fontSize: 9 },
    { stack: textoTercero(l), fontSize: 9 },
    { text: importe(l.debito, true), fontSize: 9, alignment: 'right' },
    { text: importe(l.credito, true), fontSize: 9, alignment: 'right' }
  ]);

  const sumas = [
    { text: 'Sumas iguales', colSpan: 4, bold: true, fontSize: 9, alignment: 'right' }, {}, {}, {},
    { text: importe(c.totalDebito), bold: true, fontSize: 9, alignment: 'right' },
    { text: importe(c.totalCredito), bold: true, fontSize: 9, alignment: 'right' }
  ];

  const contenido: Contenido[] = [
    ...encabezadoEmpresa(d, 'COMPROBANTE CONTABLE', c.nomTipo),
    {
      columns: [
        dato('Comprobante', `${c.tipoComprobante} ${c.nroComprobante}`, true),
        dato('Fecha contable', fechaCorta(c.fecDoc)),
        dato('Período', periodo(c.idPeriodo)),
        dato('Estado', estado)
      ],
      columnGap: 12, margin: [0, 0, 0, 6]
    },
    { ...dato('Referencia', c.referencia), margin: [0, 0, 0, 4] }
  ];
  if (c.reversaDe) {
    contenido.push({ text: `Anulación de ${c.reversaDe.tipoComprobante} ${c.reversaDe.nroComprobante}`, fontSize: 9, color: GRIS, margin: [0, 0, 0, 4] });
  }
  contenido.push({
    margin: [0, 6, 0, 0],
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: [20, 48, 120, '*', 68, 68],
      body: [encabezadoTabla, ...filas, sumas]
    },
    layout: {
      hLineWidth: (i: number, nodo: { table: { body: unknown[] } }) =>
        i === 0 || i === 1 ? 0.5 : i === nodo.table.body.length - 1 ? 1.5 : 0.25,
      vLineWidth: () => 0,
      hLineColor: () => '#999999',
      paddingTop: () => 4,
      paddingBottom: () => 4
    }
  });

  return {
    pageSize: 'LETTER',
    pageMargins: [40, 40, 40, 50],
    info: { title: `Comprobante ${c.tipoComprobante} ${c.nroComprobante}` },
    defaultStyle: { fontSize: 10 },
    content: contenido,
    footer: pieDePagina(usuario, impresoEn)
  };
}
