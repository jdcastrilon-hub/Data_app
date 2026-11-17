import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { GrupoContable } from '../../models/Contabilidad/GrupoContable';
import { GrupoContableView } from '../../models/Contabilidad/GrupoContableView';
import { GrupoContableCombo } from '../../interfaces/Contabilidad/GrupoContableCombo';
import { PageResponse } from '../../models/core/PageResponse';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class GrupoContableService {

  private url: string = `${environment.baseUrl}/contabilidad/gruposcontables/`;

  constructor(private http: HttpClient) { }

  listCombo(): Observable<GrupoContableCombo[]> {
    return this.http.get<GrupoContableCombo[]>(this.url + "listCombo");
  }

  listPaginacion(page: number, size: number, texto?: string): Observable<PageResponse<GrupoContableView>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (texto) {
      params = params.set('texto', texto);
    }
    return this.http.get<PageResponse<GrupoContableView>>(this.url + "pagination", { params });
  }

  getById(id: number): Observable<GrupoContable> {
    const params = new HttpParams().set('id_grupocontable', id);
    return this.http.get<GrupoContable>(this.url + "search", { params });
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
    const params = new HttpParams().set('id_grupocontable', String(id));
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
    const params = new HttpParams().set('id_grupocontable', id.toString());
    return this.http.delete<void>(this.url + "delete", { params });
  }
}
