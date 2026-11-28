import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Comprobante } from '../../models/Contabilidad/Comprobante';
import { ComprobanteImpresion } from '../../interfaces/Contabilidad/ComprobanteImpresion';
import { ComprobanteView } from '../../models/Contabilidad/ComprobanteView';
import { TipoManualCombo } from '../../interfaces/Contabilidad/TipoManualCombo';
import { PageResponse } from '../../models/core/PageResponse';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

/** Lo que devuelve el servidor al crear: el numero asignado al comprobante. */
export interface ComprobanteCreado {
  idTrans: number;
  tipoComprobante: string;
  nroComprobante: number;
}

@Injectable({
  providedIn: 'root'
})
export class ComprobantesService {

  private url: string = `${environment.baseUrl}/contabilidad/comprobantes/`;

  constructor(private http: HttpClient) { }

  /** Tipos de comprobante activos que permiten asiento manual. */
  listTipos(): Observable<TipoManualCombo[]> {
    return this.http.get<TipoManualCombo[]>(this.url + "tipos");
  }

  /** Las fechas van como YYYY-MM-DD (la API espera fechas sin hora). */
  listPaginacion(page: number, size: number, texto?: string, idTipo?: number | null,
                 desde?: string | null, hasta?: string | null): Observable<PageResponse<ComprobanteView>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (texto) {
      params = params.set('texto', texto);
    }
    if (idTipo) {
      params = params.set('idTipocomprobante', idTipo);
    }
    if (desde) {
      params = params.set('desde', desde);
    }
    if (hasta) {
      params = params.set('hasta', hasta);
    }
    return this.http.get<PageResponse<ComprobanteView>>(this.url + "pagination", { params });
  }

  getById(id: number): Observable<Comprobante> {
    const params = new HttpParams().set('id_trans', id);
    return this.http.get<Comprobante>(this.url + "search", { params });
  }

  /** El comprobante con todo resuelto para armar su reporte en PDF. */
  getImpresion(id: number): Observable<ComprobanteImpresion> {
    const params = new HttpParams().set('id_trans', id);
    return this.http.get<ComprobanteImpresion>(this.url + "impresion", { params });
  }

  save(objeto: any): Observable<ComprobanteCreado | undefined> {
    return this.http.post<ApiResponse<ComprobanteCreado>>(this.url + "save", objeto).pipe(
      map((response) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'Error desconocido al guardar.');
        }
        return response.data;
      })
    );
  }

  edit(objeto: any, id: number): Observable<any> {
    const params = new HttpParams().set('id_trans', String(id));
    return this.http.put<ApiResponse>(this.url + "edit", objeto, { params }).pipe(
      map((response: ApiResponse) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'Error desconocido al editar.');
        }
        return response.data;
      })
    );
  }

  /** Elimina un comprobante de un periodo abierto; el motivo queda en la constancia. */
  eliminar(id: number, motivo: string): Observable<any> {
    const params = new HttpParams().set('id_trans', String(id));
    return this.http.post<ApiResponse>(this.url + "eliminar", { motivo }, { params }).pipe(
      map((response: ApiResponse) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'Error desconocido al eliminar.');
        }
        return response.data;
      })
    );
  }
}
