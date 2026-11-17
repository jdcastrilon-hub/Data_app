import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ConfFacturacionElectronica } from '../../models/Ventas/ConfFacturacionElectronica';
import { ProveedorFE } from '../../interfaces/Comercial/ProveedorFE';
import { RangosProveedor } from '../../interfaces/Comercial/RangoProveedor';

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

  // Rangos de factura que la empresa tiene en su proveedor (consulta al proveedor; no falla si no esta configurado).
  listRangos(): Observable<RangosProveedor> {
    return this.http.get<RangosProveedor>(this.url + "rangos");
  }

  // «Reenviar» desde el monitor de ventas: reintenta la factura electronica de la venta (se envia en segundo plano).
  reenviar(idTrans: number): Observable<void> {
    return this.http.post<ApiResponse>(this.url + "reenviar/" + idTrans, {}).pipe(
      map((response: ApiResponse) => {
        if (response.status !== 'success') {
          throw new Error(response.message || 'No se pudo reenviar la factura.');
        }
      })
    );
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
