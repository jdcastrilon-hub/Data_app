import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ComprobantesService } from '../../services/Contabilidad/comprobantes.service';
import { ConfImpresionService } from '../../services/Ventas/confimpresion.service';
import { LoginService } from '../../services/core/login.service';
import { crearUrlPdf } from '../base/pdf-engine';
import { construirComprobante } from './comprobante-impresion.builders';

/**
 * Genera el PDF de un comprobante contable. Solo necesita el id: pide al servidor el comprobante ya resuelto y los
 * datos de la empresa (con cache), arma el documento y devuelve la URL para abrir en una pestana nueva (quien la
 * pide debe revocarla). Estandar: docs/tecnica/specs/core/reportes-impresion.md
 */
@Injectable({
  providedIn: 'root'
})
export class ComprobanteReporteService {

  constructor(
    private comprobantes: ComprobantesService,
    private impresion: ConfImpresionService,
    private login: LoginService
  ) { }

  async generarUrl(idTrans: number): Promise<string> {
    // El comprobante y los datos de la empresa no dependen entre si: se piden a la vez
    const [comprobante, datos] = await Promise.all([
      firstValueFrom(this.comprobantes.getImpresion(idTrans)),
      this.impresion.datosImpresionEnCache()
    ]);
    const usuario = this.login.getUsuarioActual()?.usuario ?? '';
    return crearUrlPdf(construirComprobante(comprobante, datos, usuario));
  }
}
