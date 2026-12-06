import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import {
  CambioPermisos, CambioPlantilla, InformeEmpresa, PermisosInformesUsuario, PlantillaRol, RolInformes,
  UsuarioInformes
} from '../../interfaces/Core/Informe';

interface RespuestaInformes<T = null> {
  status: string;
  message: string;
  data: T;
}

/** Asignacion de informes e interruptor por empresa. La empresa sale del token. */
@Injectable({
  providedIn: 'root'
})
export class InformesService {

  private url: string = `${environment.baseUrl}/core/informes`;

  constructor(private http: HttpClient) { }

  roles(): Observable<RolInformes[]> {
    return this.http.get<RolInformes[]>(`${this.url}/roles`);
  }

  plantilla(idRol: number): Observable<PlantillaRol> {
    return this.http.get<PlantillaRol>(`${this.url}/rol/${idRol}`);
  }

  guardarPlantilla(idRol: number, cambio: CambioPlantilla):
    Observable<RespuestaInformes<{ usuariosActualizados: number }>> {
    return this.http.put<RespuestaInformes<{ usuariosActualizados: number }>>(`${this.url}/rol/${idRol}`, cambio);
  }

  usuarios(idRol: number | null, texto: string): Observable<UsuarioInformes[]> {
    let params = new HttpParams();
    if (idRol !== null) {
      params = params.set('id_rol', idRol);
    }
    if (texto) {
      params = params.set('texto', texto);
    }
    return this.http.get<UsuarioInformes[]>(`${this.url}/usuarios`, { params });
  }

  permisosUsuario(idUsuario: number): Observable<PermisosInformesUsuario> {
    return this.http.get<PermisosInformesUsuario>(`${this.url}/usuario/${idUsuario}`);
  }

  guardarUsuario(idUsuario: number, cambio: CambioPermisos): Observable<RespuestaInformes> {
    return this.http.put<RespuestaInformes>(`${this.url}/usuario/${idUsuario}`, cambio);
  }

  restablecer(idUsuario: number): Observable<RespuestaInformes> {
    return this.http.post<RespuestaInformes>(`${this.url}/usuario/${idUsuario}/restablecer`, {});
  }

  informesEmpresa(): Observable<InformeEmpresa[]> {
    return this.http.get<InformeEmpresa[]>(`${this.url}/empresa`);
  }

  cambiarInformeEmpresa(idReporte: number, activo: boolean): Observable<RespuestaInformes> {
    return this.http.put<RespuestaInformes>(`${this.url}/empresa`, { idReporte, activo });
  }
}
