import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { CuentaContable } from '../../models/Contabilidad/CuentaContable';
import { CuentaContableView } from '../../models/Contabilidad/CuentaContableView';
import { CuentaContableCombo } from '../../interfaces/Contabilidad/CuentaContableCombo';
import { PageResponse } from '../../models/core/PageResponse';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class CuentaContableService {

  private url: string = `${environment.baseUrl}/contabilidad/cuentas/`;

  constructor(private http: HttpClient) { }

  listCombo(soloImputables: boolean = false): Observable<CuentaContableCombo[]> {
    return this.http.get<CuentaContableCombo[]>(this.url + "listCombo", { params: new HttpParams().set('soloImputables', String(soloImputables)) });
  }

  listPaginacion(page: number, size: number, texto?: string): Observable<PageResponse<CuentaContableView>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (texto) {
      params = params.set('texto', texto);
    }
    return this.http.get<PageResponse<CuentaContableView>>(this.url + "pagination", { params });
  }

  getById(id: number): Observable<CuentaContable> {
    const params = new HttpParams().set('id_cuenta', id);
    return this.http.get<CuentaContable>(this.url + "search", { params });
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
    const params = new HttpParams().set('id_cuenta', String(id));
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
    const params = new HttpParams().set('id_cuenta', id.toString());
    return this.http.delete<void>(this.url + "delete", { params });
  }
}
