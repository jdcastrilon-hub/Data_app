import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { PageResponse } from '../../models/core/PageResponse';
import {
  InventarioFisicoCreate, InventarioFisicoDetalle, InventarioFisicoListView, InventarioIniciado,
  ResumenAlcance, TipoAlcanceInventario
} from '../../interfaces/Bodega/InventarioFisico';

@Injectable({
  providedIn: 'root'
})
export class InventariofisicoService {

  private url: string = `${environment.baseUrl}/bodega/inventariofisico/`;

  constructor(private http: HttpClient) { }

  listPaginacion(page: number, size: number, texto?: string): Observable<PageResponse<InventarioFisicoListView>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (texto) {
      params = params.set('texto', texto);
    }

    return this.http.get<PageResponse<InventarioFisicoListView>>(this.url + "pagination", { params });
  }

  getById(id: number): Observable<InventarioFisicoDetalle> {
    const params = new HttpParams().set('id_trans', id);
    return this.http.get<InventarioFisicoDetalle>(this.url + "search", { params });
  }

  // Subcategorias (con su cantidad de articulos) que entrarian al inventario con este alcance.
  resumenAlcance(filtro: {
    idBodega: number, tipoAlcance: TipoAlcanceInventario, idsCategorias?: number[],
    idsSubcategorias?: number[], idNegocio?: number | null, incluirSinExistencias: boolean
  }): Observable<ResumenAlcance> {
    let params = new HttpParams()
      .set('id_bodega', filtro.idBodega)
      .set('tipo_alcance', filtro.tipoAlcance)
      .set('incluir_sin_existencias', filtro.incluirSinExistencias);

    if (filtro.idNegocio) {
      params = params.set('id_negocio', filtro.idNegocio);
    }
    (filtro.idsCategorias ?? []).forEach(id => params = params.append('ids_categorias', id));
    (filtro.idsSubcategorias ?? []).forEach(id => params = params.append('ids_subcategorias', id));

    return this.http.get<ResumenAlcance>(this.url + "resumen-alcance", { params });
  }

  // Paso 1 + paso 2 en una sola llamada: crea el inventario y congela la foto de stock.
  iniciar(objeto: InventarioFisicoCreate): Observable<InventarioIniciado> {
    return this.http.post<InventarioIniciado>(this.url + "iniciar", objeto);
  }

  // Solo un inventario ABIERTO (sin conteos) se puede eliminar.
  delete(id: number): Observable<void> {
    const params = new HttpParams().set('id_trans', id);
    return this.http.delete<void>(this.url + "delete", { params });
  }
}
