import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

// Celular y tablet en vertical: el menu lateral se superpone y arranca cerrado.
// Mismo corte que fxLayout.lt-md. Los .scss lo repiten en sus @media.
export const CONSULTA_PANTALLA_PEQUENA = '(max-width: 959.98px)';

@Injectable({
  providedIn: 'root'
})
export class LayoutService {

  private toggleMenuSource = new Subject<void>();

  toggleMenu$ = this.toggleMenuSource.asObservable();

  toggleMenu() {
    this.toggleMenuSource.next();
  }

  private opcionElegidaSource = new Subject<void>();

  // Se eligio una pantalla en el menu lateral (aunque sea la que ya esta abierta)
  opcionElegida$ = this.opcionElegidaSource.asObservable();

  opcionElegida() {
    this.opcionElegidaSource.next();
  }

  private abrirModuloSource = new Subject<number>();

  // id_menu del modulo que el menu lateral debe mostrar desplegado
  abrirModulo$ = this.abrirModuloSource.asObservable();

  abrirModulo(idMenu: number) {
    this.abrirModuloSource.next(idMenu);
  }

}