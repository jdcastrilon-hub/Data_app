import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import {
  AvanceConteo, FiltroDiferencias, InventarioAbiertoCombo, PageDiferencias, ResultadoAprobacion, ResultadoCargaConteo
} from '../../interfaces/Bodega/CargaResultado';

@Injectable({
  providedIn: 'root'
})
export class CargaresultadoService {

  private url: string = `${environment.baseUrl}/bodega/cargaresultado/`;

  constructor(private http: HttpClient) { }

  // Inventarios sin cerrar de la empresa (selector de la pantalla).
  // Inventarios en curso. `incluir` suma uno cerrado para verlo en solo lectura (viene del paso 1).
  listCombo(incluir?: number): Observable<InventarioAbiertoCombo[]> {
    let params = new HttpParams();
    if (incluir) { params = params.set('incluir', incluir); }
    return this.http.get<InventarioAbiertoCombo[]>(this.url + "combo", { params });
  }

  // Cabecera + avance del conteo por equipo.
  getAvance(idTrans: number): Observable<AvanceConteo> {
    const params = new HttpParams().set('id_trans', idTrans);
    return this.http.get<AvanceConteo>(this.url + "avance", { params });
  }

  descargarExcelEquipo(idTrans: number, nroEquipo: number): Observable<Blob> {
    const params = new HttpParams().set('id_trans', idTrans).set('nro_equipo', nroEquipo);
    return this.http.get(this.url + "excel", { params, responseType: 'blob' });
  }

  descargarExcelTodos(idTrans: number): Observable<Blob> {
    const params = new HttpParams().set('id_trans', idTrans);
    return this.http.get(this.url + "excel-zip", { params, responseType: 'blob' });
  }

  // Valida y, si no tiene errores, carga el conteo del equipo (reemplaza el anterior).
  cargar(idTrans: number, nroEquipo: number, archivo: File): Observable<ResultadoCargaConteo> {
    const formData = new FormData();
    formData.append('id_trans', String(idTrans));
    formData.append('nro_equipo', String(nroEquipo));
    formData.append('archivo', archivo);
    return this.http.post<ResultadoCargaConteo>(this.url + "cargar", formData);
  }

  // Grilla de revision (paginada, con filtros) + totales de todo el inventario.
  getDiferencias(idTrans: number, page: number, size: number, filtro: FiltroDiferencias,
                 idCategoria?: number | null, idSubcategoria?: number | null, texto?: string | null): Observable<PageDiferencias> {
    let params = new HttpParams()
      .set('id_trans', idTrans)
      .set('page', page)
      .set('size', size)
      .set('filtro', filtro);
    if (idCategoria) { params = params.set('id_categoria', idCategoria); }
    if (idSubcategoria) { params = params.set('id_subcategoria', idSubcategoria); }
    if (texto) { params = params.set('texto', texto); }
    return this.http.get<PageDiferencias>(this.url + "diferencias", { params });
  }

  // Guarda (o borra, con null) el reconteo de una linea.
  guardarReconteo(idTrans: number, linea: number, cantReconteo: number | null): Observable<unknown> {
    return this.http.put(this.url + "reconteo", { idTrans, linea, cantReconteo });
  }

  // Aprueba y cierra el inventario: genera los movimientos de stock (un solo documento).
  aprobar(idTrans: number, confirmarSinContar: boolean): Observable<ResultadoAprobacion> {
    const params = new HttpParams().set('id_trans', idTrans).set('confirmar_sin_contar', confirmarSinContar);
    return this.http.post<ResultadoAprobacion>(this.url + "aprobar", null, { params });
  }

  // Da por terminado el conteo aunque queden lineas sin contar.
  finalizar(idTrans: number): Observable<{ estado_inventario: string }> {
    const params = new HttpParams().set('id_trans', idTrans);
    return this.http.post<{ estado_inventario: string }>(this.url + "finalizar", null, { params });
  }
}
