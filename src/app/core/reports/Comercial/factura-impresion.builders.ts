// Armado de la tirilla (papel termico de 58 u 80 mm) y de la carta de una factura. Son funciones PURAS: reciben la
// venta ya resuelta (VentaImpresion) y los datos del emisor/configuracion (DatosImpresion) y devuelven la definicion
// del documento para pdfMake. No hacen consultas ni tocan el navegador, para poder probarlas con datos reales en Node.
import type { DatosImpresion, EmisorSucursal } from '../../interfaces/Comercial/ConfImpresion';
import type { VentaImpresion } from '../../interfaces/Comercial/VentaImpresion';

export type FormatoFactura = 'TIRILLA' | 'CARTA';

export interface OpcionesImpresion {
  // Reimpresion: la tirilla/carta lleva la marca «COPIA»
  copia?: boolean;
}

type DocDef = Record<string, unknown>;
type Contenido = Record<string, unknown>;

// 1 punto de impresora termica (a 203 dpi) = 72/203 puntos de PDF: el logo de 576 puntos mide 72 mm.
const PT_POR_PUNTO_TERMICO = 72 / 203;
const MM = 72 / 25.4;

// ------------------------------------------------------------------------------------------------ formatos
const num = (v: unknown): number => Number(v ?? 0);

const FORMATO_NUMERO = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const moneda = (v: unknown): string => `$${FORMATO_NUMERO.format(num(v))}`;
const cantidad = (v: unknown): string => FORMATO_NUMERO.format(num(v));

const FORMATO_FECHA_HORA = new Intl.DateTimeFormat('es-CO', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false
});
const fechaHora = (iso?: string | null): string => (iso ? FORMATO_FECHA_HORA.format(new Date(iso)).replace(',', '') : '');

// Las fechas sin hora ("2026-11-30") se leen por partes: new Date("2026-11-30") es medianoche UTC y en Colombia
// caeria el dia anterior.
const fechaCorta = (iso?: string | null): string => {
  if (!iso) {
    return '';
  }
  const [anio, mes, dia] = iso.substring(0, 10).split('-');
  return `${dia}/${mes}/${anio}`;
};

const partir = (texto: string, largo: number): string => (texto.match(new RegExp(`.{1,${largo}}`, 'g')) ?? [texto]).join('\n');

// ------------------------------------------------------------------------------------------------ estado fiscal
interface Fiscal {
  electronica: boolean;     // la empresa factura electronicamente esta venta
  validada: boolean;        // la DIAN ya la valido (hay numero oficial, CUFE y QR)
  provisional: boolean;     // electronica pero todavia sin validar
  titulo: string;
  numero: string | null;
}

function estadoFiscal(v: VentaImpresion): Fiscal {
  const fe = v.facturaElectronica;
  const electronica = !!fe;
  const validada = fe?.estado === 'VALIDADA';
  return {
    electronica, validada, provisional: electronica && !validada,
    titulo: electronica ? 'FACTURA ELECTRÓNICA DE VENTA' : 'FACTURA DE VENTA',
    // Sin validar, el numero fiscal todavia no existe (la cabecera lo trae vacio)
    numero: validada ? (fe?.numeroTexto ?? v.numero ?? null) : (electronica ? null : (v.numero ?? null))
  };
}

function sucursalDe(v: VentaImpresion, d: DatosImpresion): EmisorSucursal | undefined {
  return d.sucursales.find(s => s.idSucursal === v.idSucursal) ?? d.sucursales[0];
}

function textoResolucion(v: VentaImpresion): string | null {
  const r = v.facturaElectronica?.resolucion;
  if (!r) {
    return null;
  }
  const partes = [`Autorización DIAN No. ${r.numero}`];
  if (r.fecha) {
    partes[0] += ` del ${fechaCorta(r.fecha)}`;
  }
  if (r.vigenciaHasta) {
    partes.push(`vigente hasta ${fechaCorta(r.vigenciaHasta)}`);
  }
  if (r.prefijo && r.desde != null && r.hasta != null) {
    partes.push(`prefijo ${r.prefijo} del ${r.desde} al ${r.hasta}`);
  }
  return partes.join(', ') + '.';
}

function tipoIdentificacion(v: VentaImpresion): string {
  return v.clienteTipoDocumento ? `${v.clienteTipoDocumento} ` : '';
}

function ivaDeLinea(l: VentaImpresion['lineas'][number]): string {
  if (l.excluido) {
    return 'Excluido';
  }
  if (l.exento) {
    return 'Exento';
  }
  return `IVA ${cantidad(l.tarifaIva)}%`;
}

// ------------------------------------------------------------------------------------------------ TIRILLA
export function construirTirilla(v: VentaImpresion, d: DatosImpresion, op: OpcionesImpresion = {}): DocDef {
  const angosto = d.anchoPapel === 58;
  const ancho = (angosto ? 58 : 80) * MM;
  const margen = 6;
  const util = ancho - margen * 2;
  const f = angosto ? 6.5 : 7.5;                  // tamano base de la letra
  const largoCufe = angosto ? 26 : 34;
  const fiscal = estadoFiscal(v);
  const fe = v.facturaElectronica;
  const sucursal = sucursalDe(v, d);

  const fila = (izq: string, der: string, estilo: Contenido = {}): Contenido => ({
    columns: [{ text: izq, width: '*' }, { text: der, width: 'auto', alignment: 'right' }],
    columnGap: 4, ...estilo
  });
  const centro = (texto: string, estilo: Contenido = {}): Contenido => ({ text: texto, alignment: 'center', ...estilo });
  const linea = (): Contenido => ({
    canvas: [{ type: 'line', x1: 0, y1: 0, x2: util, y2: 0, lineWidth: 0.5, dash: { length: 2, space: 2 } }],
    margin: [0, 3, 0, 3]
  });

  const c: Contenido[] = [];

  // A. Emisor
  if (d.logo) {
    c.push({
      image: d.logo.dataUrl, alignment: 'center', margin: [0, 0, 0, 3],
      width: Math.min(d.logo.ancho * PT_POR_PUNTO_TERMICO, util)
    });
  }
  c.push(centro(d.razonSocial, { bold: true, fontSize: f + 2.5 }));
  if (d.nombreComercial && d.nombreComercial.toLowerCase() !== d.razonSocial.toLowerCase()) {
    c.push(centro(d.nombreComercial, { fontSize: f + 0.5 }));
  }
  c.push(centro(`NIT ${d.nit}`, { bold: true }));
  if (d.regimenFiscal) {
    c.push(centro(d.regimenFiscal));
  }
  if (d.codigoCiiu) {
    c.push(centro(`Actividad económica (CIIU) ${d.codigoCiiu}`));
  }
  if (sucursal?.direccion) {
    c.push(centro(sucursal.direccion));
  }
  const ciudad = [sucursal?.ciudad, sucursal?.departamento].filter(Boolean).join(', ');
  if (ciudad) {
    c.push(centro(ciudad));
  }
  if (sucursal?.telefono) {
    c.push(centro(`Tel. ${sucursal.telefono}`));
  }
  c.push(linea());

  // B. Documento
  c.push(centro(fiscal.titulo, { bold: true }));
  if (fiscal.numero) {
    c.push(centro(fiscal.numero, { bold: true, fontSize: f + 3 }));
  }
  if (fiscal.provisional) {
    c.push(centro('*** PROVISIONAL ***', { bold: true, fontSize: f + 2, margin: [0, 2, 0, 0] }));
    c.push(centro('Pendiente de validación ante la DIAN. El documento oficial se emitirá al validarse.', { fontSize: f - 0.5 }));
  }
  if (op.copia) {
    c.push(centro('*** COPIA ***', { bold: true, margin: [0, 2, 0, 0] }));
  }
  c.push({ ...fila('Fecha', fechaHora(v.fechaHora)), margin: [0, 3, 0, 0] });
  if (fiscal.validada && fe?.validadaEn) {
    c.push(fila('Validación DIAN', fechaHora(fe.validadaEn)));
  }
  c.push(fila('Forma de pago', v.esCredito ? 'Crédito' : 'Contado'));
  if (v.esCredito && v.fechaVenc) {
    c.push(fila('Vence', fechaCorta(v.fechaVenc)));
  }
  if (v.caja) {
    c.push(fila('Caja', v.caja));
  }
  if (v.cajero) {
    c.push(fila('Cajero', v.cajero));
  }

  // C. Autorizacion de numeracion
  const resolucion = textoResolucion(v);
  if (fiscal.validada && resolucion) {
    c.push(linea());
    c.push({ text: resolucion, fontSize: f - 0.5 });
  }

  // D. Adquirente
  c.push(linea());
  c.push({ text: [{ text: 'Cliente: ', bold: true }, v.clienteNombre] });
  c.push({ text: `${tipoIdentificacion(v)}${v.clienteIdentificacion}` });

  // E. Detalle
  c.push(linea());
  c.push(fila('Descripción', 'Valor', { bold: true }));
  for (const l of v.lineas) {
    c.push({ text: l.descripcion, bold: true, margin: [0, 2, 0, 0] });
    const dcto = num(l.porcDcto) > 0 ? ` · Dcto ${cantidad(l.porcDcto)}%` : '';
    c.push(fila(
      `${l.codigo} · ${cantidad(l.cantidad)} ${l.unidad} x ${moneda(l.precio)} · ${ivaDeLinea(l)}${dcto}`,
      moneda(l.neto), { fontSize: f - 0.5, color: '#333333' }));
  }

  // F. Totales
  c.push(linea());
  c.push(fila('Subtotal', moneda(v.subtotal)));
  if (num(v.descuento) > 0) {
    c.push(fila('Descuento', `-${moneda(v.descuento)}`));
  }
  // Solo el valor del IVA por tarifa (sin la base). El backend ya excluye exentos/excluidos/tarifa 0.
  for (const i of v.impuestos) {
    c.push(fila(`IVA ${cantidad(i.tarifa)}%`, moneda(i.impuesto)));
  }
  c.push({ ...fila('TOTAL', moneda(v.total), { bold: true, fontSize: f + 3 }), margin: [0, 3, 0, 3] });
  for (const p of v.pagos) {
    c.push(fila(p.medio, moneda(p.importe)));
  }
  if (num(v.vuelto) > 0) {
    c.push(fila('Recibido', moneda(v.recibido)));
    c.push(fila('Vuelto', moneda(v.vuelto)));
  }
  if (v.observacion && v.observacion.trim()) {
    c.push({ text: `Obs.: ${v.observacion.trim()}`, fontSize: f - 0.5, margin: [0, 3, 0, 0] });
  }

  // G. Cierre fiscal: solo cuando la DIAN ya valido la factura
  if (fiscal.validada && fe) {
    c.push(linea());
    if (fe.cufe) {
      c.push(centro('CUFE', { bold: true, fontSize: f - 0.5 }));
      c.push(centro(partir(fe.cufe, largoCufe), { fontSize: f - 1.5 }));
    }
    if (fe.qrUrl) {
      c.push({ qr: fe.qrUrl, fit: angosto ? 96 : 110, alignment: 'center', margin: [0, 4, 0, 2] });
    }
    c.push(centro('Representación gráfica de la factura electrónica de venta', { fontSize: f - 1 }));
    if (d.proveedor?.razonSocial) {
      c.push(centro(`Proveedor tecnológico: ${d.proveedor.razonSocial}${d.proveedor.nit ? ` NIT ${d.proveedor.nit}` : ''}`, { fontSize: f - 1 }));
    }
    c.push(centro(`Software: ${d.software.nombre}${d.software.nit ? ` NIT ${d.software.nit}` : ''}`, { fontSize: f - 1 }));
  }

  // H. Pie
  const pie = (d.textoPie ?? '').split('\n').map(t => t.trim()).filter(Boolean);
  if (pie.length) {
    c.push(linea());
    for (const t of pie) {
      c.push(centro(t));
    }
  }

  return {
    pageSize: { width: ancho, height: 'auto' },
    pageMargins: [margen, 8, margen, 12],
    content: c,
    defaultStyle: { font: 'Roboto', fontSize: f, lineHeight: 1.1 }
  };
}

// ------------------------------------------------------------------------------------------------ CARTA
export function construirCarta(v: VentaImpresion, d: DatosImpresion, op: OpcionesImpresion = {}): DocDef {
  const fiscal = estadoFiscal(v);
  const fe = v.facturaElectronica;
  const sucursal = sucursalDe(v, d);
  const ciudad = [sucursal?.ciudad, sucursal?.departamento].filter(Boolean).join(', ');

  const emisor: Contenido[] = [];
  if (d.logo) {
    emisor.push({ image: d.logo.dataUrl, width: Math.min(d.logo.ancho * 0.3, 150), margin: [0, 0, 0, 4] });
  }
  emisor.push({ text: d.razonSocial, bold: true, fontSize: 12 });
  emisor.push({ text: `NIT ${d.nit}`, fontSize: 9 });
  if (d.regimenFiscal) {
    emisor.push({ text: d.regimenFiscal, fontSize: 9 });
  }
  if (d.codigoCiiu) {
    emisor.push({ text: `Actividad económica (CIIU) ${d.codigoCiiu}`, fontSize: 9 });
  }
  if (sucursal?.direccion) {
    emisor.push({ text: [sucursal.direccion, ciudad].filter(Boolean).join(' · '), fontSize: 9 });
  }
  if (sucursal?.telefono) {
    emisor.push({ text: `Tel. ${sucursal.telefono}`, fontSize: 9 });
  }

  const documento: Contenido[] = [{ text: fiscal.titulo, bold: true, fontSize: 12, alignment: 'right' }];
  if (fiscal.numero) {
    documento.push({ text: `No. ${fiscal.numero}`, fontSize: 11, alignment: 'right' });
  }
  if (fiscal.provisional) {
    documento.push({ text: 'PROVISIONAL – pendiente de validación DIAN', bold: true, fontSize: 9, alignment: 'right', color: '#b3261e' });
  }
  if (op.copia) {
    documento.push({ text: 'COPIA', bold: true, fontSize: 10, alignment: 'right' });
  }
  documento.push({ text: `Fecha: ${fechaHora(v.fechaHora)}`, fontSize: 9, alignment: 'right' });
  if (fiscal.validada && fe?.validadaEn) {
    documento.push({ text: `Validación DIAN: ${fechaHora(fe.validadaEn)}`, fontSize: 9, alignment: 'right' });
  }
  documento.push({ text: `Forma de pago: ${v.esCredito ? 'Crédito' : 'Contado'}${v.esCredito && v.fechaVenc ? ` · vence ${fechaCorta(v.fechaVenc)}` : ''}`, fontSize: 9, alignment: 'right' });

  const encabezadoTabla = ['Código', 'Descripción', 'Cant.', 'Und.', 'Precio unit.', 'IVA', 'Valor'].map((t, i) => ({
    text: t, bold: true, fillColor: '#eeeeee', alignment: i >= 2 && i !== 3 ? 'right' : 'left'
  }));
  const filas = v.lineas.map(l => [
    { text: l.codigo },
    { text: l.descripcion },
    { text: cantidad(l.cantidad), alignment: 'right' },
    { text: l.unidad },
    { text: moneda(l.precio), alignment: 'right' },
    { text: l.excluido ? 'Excl.' : l.exento ? 'Exento' : `${cantidad(l.tarifaIva)}%`, alignment: 'right' },
    { text: moneda(l.neto), alignment: 'right' }
  ]);

  const totales: unknown[][] = [['Subtotal:', { text: moneda(v.subtotal), alignment: 'right' }]];
  if (num(v.descuento) > 0) {
    totales.push(['Descuento:', { text: `-${moneda(v.descuento)}`, alignment: 'right' }]);
  }
  for (const i of v.impuestos) {
    totales.push([`Base IVA ${cantidad(i.tarifa)}%:`, { text: moneda(i.base), alignment: 'right' }]);
    totales.push([`IVA ${cantidad(i.tarifa)}%:`, { text: moneda(i.impuesto), alignment: 'right' }]);
  }
  totales.push([{ text: 'TOTAL:', bold: true }, { text: moneda(v.total), bold: true, alignment: 'right' }]);
  for (const p of v.pagos) {
    totales.push([`${p.medio}:`, { text: moneda(p.importe), alignment: 'right' }]);
  }

  const resolucion = textoResolucion(v);
  const cierre: Contenido[] = [];
  if (fiscal.validada && fe) {
    cierre.push({
      margin: [0, 18, 0, 0], columns: [
        fe.qrUrl ? { qr: fe.qrUrl, fit: 90, width: 90 } : { text: '', width: 90 },
        {
          width: '*', fontSize: 8, stack: [
            { text: 'CUFE', bold: true },
            { text: fe.cufe ?? '', fontSize: 7 },
            { text: 'Representación gráfica de la factura electrónica de venta', margin: [0, 4, 0, 0] },
            ...(resolucion ? [{ text: resolucion }] : []),
            ...(d.proveedor?.razonSocial ? [{ text: `Proveedor tecnológico: ${d.proveedor.razonSocial}${d.proveedor.nit ? ` NIT ${d.proveedor.nit}` : ''}` }] : []),
            { text: `Software: ${d.software.nombre}${d.software.nit ? ` NIT ${d.software.nit}` : ''}` }
          ]
        }
      ], columnGap: 12
    });
  }

  const pie = (d.textoPie ?? '').split('\n').map(t => t.trim()).filter(Boolean).join(' ');

  return {
    pageSize: 'LETTER',
    pageMargins: [40, 40, 40, 50],
    footer: (pagina: number, total: number) => ({
      margin: [40, 0, 40, 20],
      columns: [{ text: pie, fontSize: 8 }, { text: `Página ${pagina} de ${total}`, fontSize: 8, alignment: 'right' }]
    }),
    content: [
      { columns: [{ stack: emisor, width: '*' }, { stack: documento, width: 'auto' }], columnGap: 20 },
      { text: [{ text: 'Cliente: ', bold: true }, `${v.clienteNombre} · ${tipoIdentificacion(v)}${v.clienteIdentificacion}`], margin: [0, 14, 0, 10] },
      {
        table: { headerRows: 1, widths: ['auto', '*', 'auto', 'auto', 'auto', 'auto', 'auto'], body: [encabezadoTabla, ...filas] },
        layout: { hLineWidth: () => 0.5, vLineWidth: () => 0, hLineColor: () => '#cccccc' }
      },
      {
        margin: [0, 12, 0, 0],
        columns: [{ text: '', width: '*' }, { width: 'auto', table: { body: totales }, layout: 'noBorders' }]
      },
      ...cierre
    ],
    defaultStyle: { font: 'Roboto', fontSize: 9 }
  };
}
