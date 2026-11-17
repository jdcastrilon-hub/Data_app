import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ConfContable } from '../../models/Contabilidad/ConfContable';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

export interface ResumenPlantilla {
  plantilla: string;
  auxiliares: number;
  rubros: number;
  cuentas: number;
  tiposComprobante: number;
  grupos: number;
}

@Injectable({
  providedIn: 'root'
})
export class ConfContableService {

  private url: string = `${environment.baseUrl}/contabilidad/confcontable/`;

  constructor(private http: HttpClient) { }

  get(): Observable<ConfContable> {
    return this.http.get<ConfContable>(this.url + "search");
  }

  save(objeto: any): Observable<any> {
    return this.http.put<ApiResponse>(this.url + "save", objeto).pipe(
      map((response: ApiResponse) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'Error desconocido al guardar la configuración contable.');
        }
        return response.data;
      })
    );
  }

  aplicarPlantilla(plantilla: string): Observable<ResumenPlantilla | undefined> {
    const params = new HttpParams().set('plantilla', plantilla);
    return this.http.post<ApiResponse<ResumenPlantilla>>(this.url + "aplicar-plantilla", null, { params }).pipe(
      map((response) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'No se pudo aplicar la plantilla.');
        }
        return response.data;
      })
    );
  }
}
