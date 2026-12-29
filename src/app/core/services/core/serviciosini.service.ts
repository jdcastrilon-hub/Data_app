import { ArticuloVentaPorCodigo } from 'src/app/core/interfaces/Comercial/ArticuloVentaPorCodigo';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { Numerador } from '../../models/core/Numerador';
import { Observable } from 'rxjs';
import { stkDisponibleCompra } from '../../interfaces/Compras/stkDisponibleCompra';
import { stkDisponibleVenta } from '../../interfaces/Comercial/stkDisponibleVenta';

@Injectable({
  providedIn: 'root'
})
export class ServiciosiniService {

  private url: string = `${environment.baseUrl}/core/services/ini/`;

  constructor(private http: HttpClient) { }

  numeradorNext(numerador: string): Observable<Numerador> {
    const params = new HttpParams()
      .set('numerador', numerador);
    return this.http.get<Numerador>(this.url + "numerador/next", { params });
  }


  stkCompraDisponible(idArticulo: number, idCodBarra: number, idBodega: number, idEstado: number): Observable<stkDisponibleCompra[]> {
    const params = new HttpParams()
      .set('idArticulo', idArticulo)
      .set('idACodBarra', idCodBarra)
      .set('idBodega', idBodega)
      .set('idEstado', idEstado)
      .set('idProveedor', 0);
    return this.http.get<stkDisponibleCompra[]>(this.url + "compraDisponiblexBodega", { params });
  }

  // Lectura con pistola: articulo por codigo de barras exacto, con precio y stock en la misma llamada.
  ventaPorCodigoBarra(codigo: string, idBodega: number, idEstado: number, idLista: number = 0): Observable<ArticuloVentaPorCodigo[]> {
    const params = new HttpParams()
      .set('codigo', codigo)
      .set('idBodega', idBodega)
      .set('idEstado', idEstado)
      .set('idLista', idLista);
    return this.http.get<ArticuloVentaPorCodigo[]>(this.url + "ventaPorCodigoBarra", { params });
  }

  stkVentaDisponible(idArticulo: number, idCodBarra: number, idBodega: number, idEstado: number, idLista: number = 0): Observable<stkDisponibleVenta[]> {
    const params = new HttpParams()
      .set('idArticulo', idArticulo)
      .set('idACodBarra', idCodBarra)
      .set('idBodega', idBodega)
      .set('idEstado', idEstado)
      .set('idLista', idLista);
    return this.http.get<stkDisponibleVenta[]>(this.url + "ventaDisponiblexBodega", { params });
  }

}
