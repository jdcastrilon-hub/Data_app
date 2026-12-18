import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AvatarGato } from '../../utils/avatares';
import { LoginService } from './login.service';

/** Gato del usuario. Lo comparten la barra superior y el inicio, asi el cambio se ve en los dos. */
@Injectable({
  providedIn: 'root'
})
export class AvatarService {

  private url: string = `${environment.baseUrl}/core/usuarios/mi-avatar`;
  // null = no ha escogido (o todavia no ha llegado la respuesta)
  private readonly estado = new BehaviorSubject<AvatarGato | null>(null);
  // Token con el que se pidio: si cambia (otro usuario en el mismo equipo), no sirve
  private sesion: string | null = null;

  readonly avatar$: Observable<AvatarGato | null> = this.estado.asObservable();

  constructor(private http: HttpClient, private loginService: LoginService) { }

  /** Se pide una vez por sesion; la barra y el inicio pueden llamarlo sin repetir la peticion. */
  cargar(): void {
    const sesion = this.loginService.getToken();
    if (sesion === this.sesion) {
      return;
    }
    this.sesion = sesion;
    this.estado.next(null);
    this.http.get<{ avatar: AvatarGato | null }>(this.url).subscribe({
      next: (data) => {
        // Se descarta si ya cambio la sesion o el usuario escogio otro mientras llegaba
        if (sesion === this.sesion && this.estado.value === null) {
          this.estado.next(data.avatar);
        }
      },
      error: (err) => {
        this.sesion = null; // se reintenta la proxima vez
        console.error('Error cargando el avatar', err);
      }
    });
  }

  guardar(avatar: AvatarGato): Observable<unknown> {
    const sesion = this.loginService.getToken();
    return this.http.put(this.url, { avatar }).pipe(
      tap(() => {
        if (sesion === this.sesion) {
          this.estado.next(avatar);
        }
      })
    );
  }
}
