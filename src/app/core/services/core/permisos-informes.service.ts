import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from 'src/environments/environment';

/** Un informe en el selector "Tipo de Informe" de un monitor. */
export interface OpcionInforme {
  // Valor que usa el monitor para saber que vista pintar
  valor: string;
  // Codigo del informe en el catalogo de permisos
  codigo: string;
  etiqueta: string;
}

/** {codigoInforme: [acciones]} que el usuario puede usar en la empresa activa. */
export type MisInformes = Record<string, string[]>;

/**
 * Lo que el usuario puede ver y hacer en los monitores. Solo sirve para mostrar
 * u ocultar: quien manda es el servidor, que valida cada consulta y operacion.
 */
@Injectable({
  providedIn: 'root'
})
export class PermisosInformesService {

  private http = inject(HttpClient);
  private url: string = `${environment.baseUrl}/core/informes/mis-permisos`;
  private permisos: MisInformes = {};

  // Se pide cada vez que se entra a un monitor, asi un cambio de permisos se ve
  // sin recargar. Si falla no se muestra nada (el interceptor ya avisa el error).
  cargar(): Observable<MisInformes> {
    this.permisos = {};
    return this.http.get<MisInformes>(this.url).pipe(
      catchError(() => of<MisInformes>({})),
      tap(permisos => this.permisos = permisos)
    );
  }

  /** Carga los permisos y devuelve los informes del monitor que el usuario puede ver. */
  opcionesPermitidas(opciones: OpcionInforme[]): Observable<OpcionInforme[]> {
    return this.cargar().pipe(map(() => opciones.filter(opcion => this.puede(opcion.codigo, 'VER'))));
  }

  // Las vistas solo se crean despues de cargar, por eso la consulta es directa
  puede(informe: string, accion: string): boolean {
    return !!this.permisos[informe]?.includes(accion);
  }
}
