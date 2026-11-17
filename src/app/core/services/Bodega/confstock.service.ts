import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ConfStock } from '../../models/Bodega/ConfStock';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class ConfstockService {

  private url: string = `${environment.baseUrl}/bodega/confstock/`;

  constructor(private http: HttpClient) { }

  // Singleton por empresa - siempre devuelve algo (valores por defecto si la
  // empresa todavia no ha guardado ninguna configuracion), nunca 404.
  getConfStock(): Observable<ConfStock> {
    return this.http.get<ConfStock>(this.url + "search");
  }

  // Guarda toda la configuracion (general + inventario fisico) en una sola llamada.
  save(objeto: any): Observable<any> {
    return this.http.put<ApiResponse>(this.url + "save", objeto).pipe(
      map((response: ApiResponse) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'Error desconocido al guardar la configuración de stock.');
        }
        return response.data;
      })
    );
  }
}
