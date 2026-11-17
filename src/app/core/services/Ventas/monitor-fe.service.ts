import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { DetalleFE, PaginaMonitorFE, ResultadoConexionFE, SaludFE } from '../../interfaces/Comercial/MonitorFE';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

export interface FiltrosMonitorFE {
  estado?: string;
  texto?: string;
  desde?: string;     // 'yyyy-MM-dd'
  hasta?: string;
}

@Injectable({
  providedIn: 'root'
})
export class MonitorFEService {

  // La empresa sale del token: ningun endpoint la recibe.
  private url: string = `${environment.baseUrl}/comercial/facturacionelectronica/monitor`;

  constructor(private http: HttpClient) { }

  listar(page: number, size: number, filtros: FiltrosMonitorFE): Observable<PaginaMonitorFE> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (filtros.estado) {
      params = params.set('estado', filtros.estado);
    }
    if (filtros.texto?.trim()) {
      params = params.set('texto', filtros.texto.trim());
    }
    if (filtros.desde) {
      params = params.set('desde', filtros.desde);
    }
    if (filtros.hasta) {
      params = params.set('hasta', filtros.hasta);
    }
    return this.http.get<PaginaMonitorFE>(this.url, { params });
  }

  salud(): Observable<SaludFE> {
    return this.http.get<SaludFE>(this.url + '/salud');
  }

  detalle(idTrans: number): Observable<DetalleFE> {
    return this.http.get<DetalleFE>(`${this.url}/${idTrans}`);
  }

  // Consulta al proveedor: autentica y trae los rangos y la cuota del paquete de documentos
  probarConexion(): Observable<ResultadoConexionFE> {
    return this.http.post<ResultadoConexionFE>(this.url + '/probar-conexion', {});
  }

  reenviar(idTrans: number): Observable<void> {
    return this.http.post<ApiResponse>(`${this.url}/${idTrans}/reenviar`, {}).pipe(
      map((r: ApiResponse) => {
        if (r.status !== 'success') {
          throw new Error(r.message || 'No se pudo reenviar la factura.');
        }
      })
    );
  }

  // Resuelve el 409 del proveedor: elimina la factura SIN validar alla y la reenvia. Devuelve el mensaje del servidor.
  eliminarEnProveedor(idTrans: number): Observable<string> {
    return this.http.post<ApiResponse>(`${this.url}/${idTrans}/eliminar-en-proveedor`, {}).pipe(
      map((r: ApiResponse) => {
        if (r.status !== 'success') {
          throw new Error(r.message || 'No se pudo eliminar en el proveedor.');
        }
        return r.message;
      })
    );
  }
}
