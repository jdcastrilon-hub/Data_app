import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { TipoComprobante } from '../../models/Contabilidad/TipoComprobante';
import { TipoComprobanteView } from '../../models/Contabilidad/TipoComprobanteView';
import { TipoComprobanteCombo } from '../../interfaces/Contabilidad/TipoComprobanteCombo';
import { PageResponse } from '../../models/core/PageResponse';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class TipoComprobanteService {

  private url: string = `${environment.baseUrl}/contabilidad/tiposcomprobante/`;

  constructor(private http: HttpClient) { }

  listCombo(): Observable<TipoComprobanteCombo[]> {
    return this.http.get<TipoComprobanteCombo[]>(this.url + "listCombo");
  }

  listPaginacion(page: number, size: number, texto?: string): Observable<PageResponse<TipoComprobanteView>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (texto) {
      params = params.set('texto', texto);
    }
    return this.http.get<PageResponse<TipoComprobanteView>>(this.url + "pagination", { params });
  }

  getById(id: number): Observable<TipoComprobante> {
    const params = new HttpParams().set('id_tipocomprobante', id);
    return this.http.get<TipoComprobante>(this.url + "search", { params });
  }

  save(objeto: any): Observable<any> {
    return this.http.post<ApiResponse>(this.url + "save", objeto).pipe(
      map((response: ApiResponse) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'Error desconocido al guardar.');
        }
        return response.data;
      })
    );
  }

  edit(objeto: any, id: number): Observable<any> {
    const params = new HttpParams().set('id_tipocomprobante', String(id));
    return this.http.put<ApiResponse>(this.url + "edit", objeto, { params }).pipe(
      map((response: ApiResponse) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'Error desconocido al editar.');
        }
        return response.data;
      })
    );
  }

  delete(id: number): Observable<void> {
    const params = new HttpParams().set('id_tipocomprobante', id.toString());
    return this.http.delete<void>(this.url + "delete", { params });
  }
}
