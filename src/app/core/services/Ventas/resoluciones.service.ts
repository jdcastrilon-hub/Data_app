import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Resolucion } from '../../models/Ventas/Resolucion';
import { PageResponse } from '../../models/core/PageResponse';
import { ResolucionListView } from '../../interfaces/Comercial/ResolucionListView';
import { ResolucionCombo, ResolucionPreview } from '../../interfaces/Comercial/ResolucionCombo';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class ResolucionesService {

  // La empresa sale del token: ningun endpoint de resoluciones la recibe.
  private url: string = `${environment.baseUrl}/comercial/resoluciones/`;

  constructor(private http: HttpClient) { }

  listPaginacion(page: number, size: number, texto?: string): Observable<PageResponse<ResolucionListView>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto) {
      params = params.set('texto', texto);
    }

    return this.http.get<PageResponse<ResolucionListView>>(this.url + "pagination", { params });
  }

  // Resoluciones activas de una clase, de toda la empresa o de la sucursal indicada.
  listCombo(clase: string, idSucursal?: number): Observable<ResolucionCombo[]> {
    let params = new HttpParams().set('clase', clase);
    if (idSucursal !== undefined) {
      params = params.set('id_sucursal', idSucursal.toString());
    }
    return this.http.get<ResolucionCombo[]>(this.url + "listCombo", { params });
  }

  getById(id: number): Observable<Resolucion> {
    const params = new HttpParams().set('id', id.toString());
    return this.http.get<Resolucion>(this.url + "search", { params });
  }

  // Siguiente numero tentativo de la resolucion, sin consumirlo.
  preview(id: number): Observable<ResolucionPreview> {
    const params = new HttpParams().set('id', id.toString());
    return this.http.get<ResolucionPreview>(this.url + "preview", { params });
  }

  save(objecto: any): Observable<any> {
    return this.http.post<ApiResponse>(this.url + "save", objecto).pipe(
      map((response: ApiResponse) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'Error desconocido al guardar la resolución.');
        }
        return response.data;
      })
    );
  }

  edit(id: number, objecto: any): Observable<any> {
    return this.http.put<ApiResponse>(this.url + "edit/" + id, objecto).pipe(
      map((response: ApiResponse) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'Error desconocido al editar la resolución.');
        }
        return response.data;
      })
    );
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(this.url + "delete/" + id);
  }
}
