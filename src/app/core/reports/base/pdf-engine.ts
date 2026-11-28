import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';

// Motor de PDF compartido por todos los reportes imprimibles (ver docs/tecnica/specs/core/reportes-impresion.md).
//
// pdfMake es un modulo singleton y NO trae ningun vfs cargado por defecto: sin registrar las fuentes, createPdf()
// falla con "File 'Roboto-Medium.ttf' not found in virtual file system". Se usa el vfs YA EMBEBIDO en el paquete
// (Roboto en base64), sin bajarlo de un CDN, para no depender de internet al imprimir. El registro vive aqui, en
// un solo lugar, y no en cada servicio de reporte. (El de la factura todavia lo hace por su cuenta: es inofensivo,
// asigna lo mismo.)
const pdfMakeInstance: any = (pdfMake as any).default || pdfMake;
const fontsVfs = pdfFonts as any;
pdfMakeInstance.vfs = fontsVfs['pdfMake'] ? fontsVfs['pdfMake'].vfs : fontsVfs.vfs;

/**
 * Crea el PDF de una definicion de pdfMake y devuelve una URL temporal (Blob) para abrir en una pestana nueva.
 * Quien la pide debe revocarla con URL.revokeObjectURL cuando ya no la necesite.
 */
export async function crearUrlPdf(definicion: object): Promise<string> {
  const blob: Blob = await pdfMakeInstance.createPdf(definicion).getBlob();
  return URL.createObjectURL(blob);
}
