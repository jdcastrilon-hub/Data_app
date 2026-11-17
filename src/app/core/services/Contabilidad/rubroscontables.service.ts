import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { RubroContable } from '../../models/Contabilidad/RubroContable';
import { RubroContableView } from '../../models/Contabilidad/RubroContableView';
import { RubroContableCombo } from '../../interfaces/Contabilidad/RubroContableCombo';
import { PageResponse } from '../../models/core/PageResponse';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class RubroContableService {

  private url: string = `${environment.baseUrl}/contabilidad/rubros/`;

  constructor(private http: HttpClient) { }

  listCombo(): Observable<RubroContableCombo[]> {
    return this.http.get<RubroContableCombo[]>(this.url + "listCombo");
  }

  listPaginacion(page: number, size: number, texto?: string): Observable<PageResponse<RubroContableView>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (texto) {
      params = params.set('texto', texto);
    }
    return this.http.get<PageResponse<RubroContableView>>(this.url + "pagination", { params });
  }

  getById(id: number): Observable<RubroContable> {
    const params = new HttpParams().set('id_rubro', id);
    return this.http.get<RubroContable>(this.url + "search", { params });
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
    const params = new HttpParams().set('id_rubro', String(id));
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
    const params = new HttpParams().set('id_rubro', id.toString());
    return this.http.delete<void>(this.url + "delete", { params });
  }
}
