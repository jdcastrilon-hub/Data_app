import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CierreTurnoService } from '../../services/Ventas/cierreturno.service';
import { ConfImpresionService } from '../../services/Ventas/confimpresion.service';
import { LoginService } from '../../services/core/login.service';
import { crearUrlPdf } from '../base/pdf-engine';
import { construirTirillaCierre, OpcionesCierre } from './cierre-impresion.builders';

/**
 * Genera el PDF de la tirilla de un cierre de turno. Solo necesita el id del cierre: pide al servidor el cierre ya
 * resuelto y los datos de la empresa (con cache) y devuelve la URL para abrir en una pestana nueva (quien la pide
 * debe revocarla). Estandar: docs/tecnica/specs/core/reportes-impresion.md
 */
@Injectable({
  providedIn: 'root'
})
export class CierreReporteService {

  constructor(
    private cierres: CierreTurnoService,
    private impresion: ConfImpresionService,
    private login: LoginService
  ) { }

  async generarUrl(idTrans: number, opciones: OpcionesCierre = {}): Promise<string> {
    // El cierre y los datos de la empresa no dependen entre si: se piden a la vez
    const [cierre, datos] = await Promise.all([
      firstValueFrom(this.cierres.getImpresion(idTrans)),
      this.impresion.datosImpresionEnCache()
    ]);
    const usuario = this.login.getUsuarioActual()?.usuario ?? '';
    return crearUrlPdf(construirTirillaCierre(cierre, datos, usuario, new Date(), opciones));
  }
}
