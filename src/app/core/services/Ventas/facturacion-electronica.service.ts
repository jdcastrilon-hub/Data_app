import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ConfFacturacionElectronica } from '../../models/Ventas/ConfFacturacionElectronica';
import { ProveedorFE } from '../../interfaces/Comercial/ProveedorFE';

interface ApiResponse<T = void> {
  status: 'success' | 'error';
  message: string;
  data?: T;
}

@Injectable({
  providedIn: 'root'
})
export class FacturacionElectronicaService {

  // La empresa sale del token: ningun endpoint la recibe.
  private url: string = `${environment.baseUrl}/comercial/facturacionelectronica/`;

  constructor(private http: HttpClient) { }

  listProveedores(): Observable<ProveedorFE[]> {
    return this.http.get<ProveedorFE[]>(this.url + "proveedores");
  }

  getConfig(): Observable<ConfFacturacionElectronica> {
    return this.http.get<ConfFacturacionElectronica>(this.url + "config");
  }

  save(objecto: any): Observable<any> {
    return this.http.put<ApiResponse>(this.url + "config", objecto).pipe(
      map((response: ApiResponse) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'Error desconocido al guardar la configuración.');
        }
        return response.data;
      })
    );
  }
}
