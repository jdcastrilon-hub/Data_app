import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Titular } from '../../interfaces/Contabilidad/Titular';
import { PageResponse } from '../../models/core/PageResponse';

@Injectable({
  providedIn: 'root'
})
export class TitularesService {

  private url: string = `${environment.baseUrl}/contabilidad/titulares/`;

  constructor(private http: HttpClient) { }

  /** Terceros posibles de un asiento. `tipo` CLIENTE o PROVEEDOR filtra; sin tipo trae todas las personas. */
  listPaginacion(page: number, size: number, texto?: string, tipo?: string | null): Observable<PageResponse<Titular>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (texto) {
      params = params.set('texto', texto);
    }
    if (tipo) {
      params = params.set('tipo', tipo);
    }
    return this.http.get<PageResponse<Titular>>(this.url + "pagination", { params });
  }
}
