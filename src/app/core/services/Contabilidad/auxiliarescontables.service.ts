import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AuxiliarContable } from '../../models/Contabilidad/AuxiliarContable';
import { AuxiliarContableView } from '../../models/Contabilidad/AuxiliarContableView';
import { AuxiliarContableCombo } from '../../interfaces/Contabilidad/AuxiliarContableCombo';
import { PageResponse } from '../../models/core/PageResponse';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class AuxiliarContableService {

  private url: string = `${environment.baseUrl}/contabilidad/auxiliares/`;

  constructor(private http: HttpClient) { }

  listCombo(): Observable<AuxiliarContableCombo[]> {
    return this.http.get<AuxiliarContableCombo[]>(this.url + "listCombo");
  }

  listPaginacion(page: number, size: number, texto?: string): Observable<PageResponse<AuxiliarContableView>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (texto) {
      params = params.set('texto', texto);
    }
    return this.http.get<PageResponse<AuxiliarContableView>>(this.url + "pagination", { params });
  }

  getById(id: number): Observable<AuxiliarContable> {
    const params = new HttpParams().set('id_auxiliar', id);
    return this.http.get<AuxiliarContable>(this.url + "search", { params });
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
    const params = new HttpParams().set('id_auxiliar', String(id));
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
    const params = new HttpParams().set('id_auxiliar', id.toString());
    return this.http.delete<void>(this.url + "delete", { params });
  }
}
