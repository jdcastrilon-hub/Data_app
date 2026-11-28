import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Menu } from '../../interfaces/Core/Menu';
import { LoginService } from './login.service';

@Injectable({
  providedIn: 'root'
})
export class MenuService {

  private url: string = `${environment.baseUrl}/core/menu/`;

  private menuCompartido$: Observable<Menu[]> | null = null;
  private sesionMenu: string | null = null;

  constructor(private http: HttpClient, private loginService: LoginService) { }

  // Una sola peticion por sesion (token) para el menu lateral, la estrella de
  // accesos rapidos y la pantalla de inicio. Si falla, el siguiente reintenta.
  obtenerMenuCompartido(): Observable<Menu[]> {
    const sesion = this.loginService.getToken();
    if (!this.menuCompartido$ || sesion !== this.sesionMenu) {
      this.sesionMenu = sesion;
      this.menuCompartido$ = this.obtenerMenu().pipe(shareReplay({ bufferSize: 1, refCount: false }));
    }
    return this.menuCompartido$;
  }

  obtenerMenu(): Observable<Menu[]> {
    const params = new HttpParams();
    return this.http.get<Menu[]>(this.url + "menuxuser", { params });
  }
}
