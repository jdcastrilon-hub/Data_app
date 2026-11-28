// Armado de la tirilla del cierre de turno (papel termico de 58 u 80 mm). Funcion PURA: recibe el cierre ya resuelto
// (CierreImpresion) y los datos de la empresa (DatosImpresion) y devuelve la definicion para pdfMake. Sin consultas
// ni navegador, para poder probarla en Node. Estandar: docs/tecnica/specs/core/reportes-impresion.md
import type { CierreImpresion } from '../../interfaces/Comercial/CierreImpresion';
import type { DatosImpresion } from '../../interfaces/Comercial/ConfImpresion';
import { fechaHora } from '../base/formatos';

type Contenido = Record<string, unknown>;

export interface OpcionesCierre {
  // Reimpresion: la tirilla lleva la marca «COPIA»
  copia?: boolean;
}

const MM = 72 / 25.4;
const PT_POR_PUNTO_TERMICO = 72 / 203;

// Mismo formato de dinero de la tirilla de factura: "$13.923" (decimales solo si los hay)
const FORMATO_NUMERO = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const moneda = (v: unknown): string => {
  const n = Number(v ?? 0);
  return `${n < 0 ? '-' : ''}$${FORMATO_NUMERO.format(Math.abs(n))}`;
};

export function construirTirillaCierre(
  cierre: CierreImpresion, d: DatosImpresion, usuarioImprime: string, impresoEn: Date, op: OpcionesCierre = {}
): Record<string, unknown> {
  const angosto = d.anchoPapel === 58;
  const ancho = (angosto ? 58 : 80) * MM;
  const margen = 6;
  const util = ancho - margen * 2;
  const f = angosto ? 6.5 : 7.5;
  const sucursal = d.sucursales.find(s => s.idSucursal === cierre.idSucursal) ?? d.sucursales[0];

  const fila = (izq: string, der: string, estilo: Contenido = {}): Contenido => ({
    columns: [{ text: izq, width: '*' }, { text: der, width: 'auto', alignment: 'right' }],
    columnGap: 4, ...estilo
  });
  const centro = (texto: string, estilo: Contenido = {}): Contenido => ({ text: texto, alignment: 'center', ...estilo });
  const linea = (): Contenido => ({
    canvas: [{ type: 'line', x1: 0, y1: 0, x2: util, y2: 0, lineWidth: 0.5, dash: { length: 2, space: 2 } }],
    margin: [0, 3, 0, 3]
  });
  const seccion = (titulo: string): Contenido => ({ text: titulo, bold: true, margin: [0, 0, 0, 2] });
  // Espacio para firmar a mano: linea continua y debajo quien firma
  const firma = (titulo: string, nombre: string | null): Contenido => ({
    unbreakable: true,
    stack: [
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: util, y2: 0, lineWidth: 0.7 }], margin: [0, 28, 0, 2] },
      centro(titulo, { bold: true }),
      centro(nombre ?? 'Nombre: ____________________', { margin: [0, nombre ? 0 : 6, 0, 0] }),
      centro('C.C. ____________________', { margin: [0, 6, 0, 0] })
    ]
  });

  const c: Contenido[] = [];

  // A. Empresa
  if (d.logo) {
    c.push({
      image: d.logo.dataUrl, alignment: 'center', margin: [0, 0, 0, 3],
      width: Math.min(d.logo.ancho * PT_POR_PUNTO_TERMICO, util)
    });
  }
  c.push(centro(d.razonSocial, { bold: true, fontSize: f + 2.5 }));
  c.push(centro(`NIT ${d.nit}`, { bold: true }));
  if (sucursal?.nombre) {
    c.push(centro(sucursal.nombre));
  }
  if (sucursal?.direccion) {
    c.push(centro(sucursal.direccion));
  }
  c.push(linea());

  // B. Documento y turno
  c.push(centro('CIERRE DE TURNO', { bold: true, fontSize: f + 2 }));
  c.push(centro(`No. ${cierre.idTrans}`, { bold: true }));
  if (op.copia) {
    c.push(centro('*** COPIA ***', { bold: true, margin: [0, 2, 0, 0] }));
  }
  c.push({ ...fila('Caja', cierre.nomCaja), margin: [0, 3, 0, 0] });
  c.push(fila('Turno', `${cierre.numeroTurno} (No. ${cierre.idTurno})`));
  c.push(fila('Cajero', cierre.cajero));
  c.push(fila('Usuario', cierre.usuario));
  c.push(fila('Apertura', fechaHora(cierre.fechaApertura)));
  c.push(fila('Cierre', fechaHora(cierre.fechaCierre)));
  if (cierre.cerradoPor && cierre.cerradoPor !== cierre.usuario) {
    c.push(fila('Cerrado por', cierre.cerradoPor));
  }

  // C. Ventas por medio de pago
  c.push(linea());
  c.push(seccion('VENTAS'));
  c.push(fila('Facturas', String(cierre.facturas)));
  for (const m of cierre.medios) {
    c.push(fila(m.medio, moneda(m.importe)));
  }
  c.push(fila('Total vendido', moneda(cierre.vendido), { bold: true, fontSize: f + 1, margin: [0, 2, 0, 0] }));

  // D. Efectivo de la caja
  c.push(linea());
  c.push(seccion('EFECTIVO EN CAJA'));
  c.push(fila('Base de apertura', moneda(cierre.baseApertura)));
  c.push(fila('Efectivo (ventas)', moneda(cierre.efectivoVentas)));
  c.push(fila('Movimientos de caja', moneda(cierre.movimientosCaja)));
  // Un renglon por movimiento (sangrado): explica el neto de arriba, no se vuelve a sumar
  for (const m of cierre.movimientos ?? []) {
    const valor = Number(m.importe) || 0;
    c.push(fila(m.concepto, `${valor > 0 ? '+' : ''}${moneda(valor)}`, { margin: [7, 1, 0, 0], color: '#222222' }));
    if (m.observacion?.trim()) {
      c.push({ text: m.observacion.trim(), fontSize: f - 1, color: '#444444', margin: [14, 0, 0, 0] });
    }
  }
  c.push(fila('Total efectivo sistema', moneda(cierre.efectivoSistema), { bold: true, fontSize: f + 1, margin: [0, 2, 0, 0] }));

  // E. Arqueo
  c.push(linea());
  c.push(seccion('ARQUEO'));
  if (cierre.efectivoContado !== null && cierre.efectivoContado !== undefined) {
    c.push(fila('Efectivo contado', moneda(cierre.efectivoContado)));
  }
  const descuadre = Number(cierre.descuadre) || 0;
  const resultado = descuadre > 0 ? 'SOBRANTE' : descuadre < 0 ? 'FALTANTE' : 'CUADRADO';
  c.push(fila(resultado, moneda(Math.abs(descuadre)), { bold: true, fontSize: f + 1 }));

  if (cierre.devolucionesCantidad > 0) {
    c.push(linea());
    c.push(fila(`Devoluciones (informativo) · ${cierre.devolucionesCantidad}`, moneda(cierre.devolucionesValor)));
  }

  // F. Observacion
  c.push(linea());
  c.push(seccion('OBSERVACIÓN'));
  c.push({ text: cierre.observacion?.trim() || 'Sin observaciones.' });

  // G. Firmas
  c.push(linea());
  c.push(seccion('FIRMAS'));
  c.push(firma('Firma del cajero', cierre.cajero));
  c.push(firma('Firma de quien recibe', null));

  // H. Pie
  c.push(linea());
  c.push(centro(`Impreso el ${fechaHora(impresoEn)}${usuarioImprime ? ` · Usuario: ${usuarioImprime}` : ''}`, { fontSize: f - 1 }));
  c.push(centro(d.software.nombre, { fontSize: f - 1 }));

  return {
    pageSize: { width: ancho, height: 'auto' },
    pageMargins: [margen, 8, margen, 12],
    content: c,
    defaultStyle: { font: 'Roboto', fontSize: f, lineHeight: 1.1 }
  };
}
