import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, finalize, map, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { FavoritosUsuario, TipoFavorito } from '../../interfaces/Core/Favorito';
import { LoginService } from './login.service';

interface RespuestaFavoritos {
  status: string;
  message: string;
  data: FavoritosUsuario;
}

/**
 * Accesos rapidos del usuario en la empresa activa. Los comparten la estrella
 * del layout y la pantalla de inicio, asi un cambio en una se ve en la otra.
 */
@Injectable({
  providedIn: 'root'
})
export class FavoritosService {

  private url: string = `${environment.baseUrl}/core/favoritos`;
  private readonly estado = new BehaviorSubject<FavoritosUsuario | null>(null);
  // Token con el que se cargo el estado: si cambia (otro login u otra empresa), no sirve
  private sesion: string | null = null;
  private sesionEnCarga: string | null = null;

  readonly favoritos$: Observable<FavoritosUsuario | null> = this.estado.asObservable();

  constructor(private http: HttpClient, private loginService: LoginService) { }

  get actual(): FavoritosUsuario | null {
    return this.estado.value;
  }

  cargar(): void {
    const sesion = this.loginService.getToken();
    if (sesion !== this.sesion) {
      this.sesion = sesion;
      this.estado.next(null);
    }
    // La estrella y el inicio la piden a la vez al abrir: basta una peticion
    if (sesion === this.sesionEnCarga) {
      return;
    }
    this.sesionEnCarga = sesion;
    this.http.get<FavoritosUsuario>(this.url).pipe(
      finalize(() => this.sesionEnCarga = null)
    ).subscribe({
      next: (data) => this.publicar(sesion, data),
      error: (err) => console.error('Error cargando accesos rapidos', err)
    });
  }

  agregar(idMenu: number, tipo: TipoFavorito): Observable<FavoritosUsuario> {
    const sesion = this.loginService.getToken();
    return this.http.post<RespuestaFavoritos>(this.url, { idMenu, tipo }).pipe(
      map(respuesta => respuesta.data),
      tap(data => this.publicar(sesion, data))
    );
  }

  quitar(idMenu: number, tipo: TipoFavorito): Observable<FavoritosUsuario> {
    const sesion = this.loginService.getToken();
    const params = new HttpParams().set('tipo', tipo);
    return this.http.delete<RespuestaFavoritos>(`${this.url}/${idMenu}`, { params }).pipe(
      map(respuesta => respuesta.data),
      tap(data => this.publicar(sesion, data))
    );
  }

  // Descarta respuestas que llegan despues de cambiar de sesion
  private publicar(sesion: string | null, data: FavoritosUsuario): void {
    if (sesion === this.sesion) {
      this.estado.next(data);
    }
  }
}
