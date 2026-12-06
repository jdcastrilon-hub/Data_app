import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { DianCatalogoCombo, TipoCatalogoDian } from '../../interfaces/Core/DianCatalogoCombo';

@Injectable({
  providedIn: 'root'
})
export class DianService {

  private url: string = `${environment.baseUrl}/core/dian/`;
  constructor(private http: HttpClient) { }

  // Valores activos de un tipo del catalogo DIAN (referencia global, igual para todas las empresas).
  listCatalogoCombo(tipo: TipoCatalogoDian): Observable<DianCatalogoCombo[]> {
    const params = new HttpParams().set('tipo', tipo);
    return this.http.get<DianCatalogoCombo[]>(this.url + 'catalogo/listCombo', { params });
  }
}
