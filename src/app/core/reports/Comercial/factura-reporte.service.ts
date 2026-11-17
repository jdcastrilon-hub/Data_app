import { Injectable } from '@angular/core';
import * as pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { firstValueFrom } from 'rxjs';
import { ConfImpresionService } from 'src/app/core/services/Ventas/confimpresion.service';
import { VentaServiceService } from 'src/app/core/services/Ventas/venta-service.service';
import { construirCarta, construirTirilla, FormatoFactura, OpcionesImpresion } from './factura-impresion.builders';

// Extraemos la instancia real de ejecución sin modificarla
const pdfMakeInstance: any = (pdfMake as any).default || pdfMake;

// pdfMake es un modulo singleton (compartido con cualquier otro punto de la
// app que lo importe) y NO trae ningun vfs cargado por defecto - sin esto,
// pdfMakeInstance.fonts.Roboto (que el propio pdfmake ya trae predefinido,
// apuntando a 'Roboto-Medium.ttf' para bold) no logra resolver el archivo y
// createPdf() falla con "File 'Roboto-Medium.ttf' not found in virtual file
// system". Se usa el vfs YA EMBEBIDO en el paquete (Roboto Regular/Medium/
// Italic/MediumItalic en base64) en vez de bajarlo de un CDN externo, para
// no depender de internet en tiempo de impresion.
const fontsVfs = pdfFonts as any;
pdfMakeInstance.vfs = fontsVfs['pdfMake'] ? fontsVfs['pdfMake'].vfs : fontsVfs.vfs;

export type { FormatoFactura, OpcionesImpresion } from './factura-impresion.builders';

/**
 * Genera el PDF de una factura (tirilla de 58/80 mm o carta). Solo necesita el id de la venta: pide al servidor la
 * venta ya resuelta para imprimir (incluido el estado de su factura electronica, CUFE y QR) y los datos del emisor
 * y la configuracion de impresion (con cache). No llama al proveedor de facturacion electronica.
 */
@Injectable({
  providedIn: 'root'
})
export class FacturaReporteService {

  constructor(
    private ventasService: VentaServiceService,
    private impresionService: ConfImpresionService
  ) { }

  /**
   * Retorna la URL para abrir en pestaña nueva. Tirilla: un PDF propio (URL temporal Blob que quien la pide debe revocar).
   * Carta: si la factura ya esta VALIDADA, la factura oficial del proveedor (su pagina publica: sin llamadas al API del
   * proveedor); si no (sin facturacion electronica o pendiente de validar) un PDF propio como respaldo.
   */
  public async generarUrlFactura(idTrans: number, formato: FormatoFactura = 'TIRILLA', opciones: OpcionesImpresion = {}): Promise<string> {
    // Venta y datos del emisor no dependen entre si: se piden a la vez
    const [venta, datos] = await Promise.all([
      firstValueFrom(this.ventasService.getImpresion(idTrans)),
      this.impresionService.datosImpresionEnCache()
    ]);

    const oficial = venta.facturaElectronica;
    if (formato === 'CARTA' && oficial?.estado === 'VALIDADA' && oficial.publicUrl) {
      return oficial.publicUrl;
    }

    const docDefinition = formato === 'CARTA'
      ? construirCarta(venta, datos, opciones)
      : construirTirilla(venta, datos, opciones);

    const blob: Blob = await pdfMakeInstance.createPdf(docDefinition).getBlob();
    return URL.createObjectURL(blob);
  }
}
