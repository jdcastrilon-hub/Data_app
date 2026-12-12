import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { CorreoEmpresa, CorreoEmpresaGuardar, ResultadoPruebaCorreo } from '../../interfaces/Core/CorreoEmpresa';

// Correo de la empresa activa (la empresa sale de la sesion). Spec: docs/tecnica/specs/core/notificaciones.md
@Injectable({
  providedIn: 'root'
})
export class CorreoEmpresaService {

  private url: string = `${environment.baseUrl}/core/empresas/correo`;

  constructor(private http: HttpClient) { }

  get(): Observable<CorreoEmpresa> {
    return this.http.get<CorreoEmpresa>(this.url);
  }

  save(objeto: CorreoEmpresaGuardar): Observable<CorreoEmpresa> {
    return this.http.put<CorreoEmpresa>(this.url, objeto);
  }

  // Envia un correo de prueba con lo que esta GUARDADO (servidor propio si esta encendido, si no el estandar de Nekoor)
  probar(destino: string): Observable<ResultadoPruebaCorreo> {
    return this.http.post<ResultadoPruebaCorreo>(this.url + '/probar', { destino });
  }
}
