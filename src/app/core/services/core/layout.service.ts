import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LayoutService {

  private toggleMenuSource = new Subject<void>();

  toggleMenu$ = this.toggleMenuSource.asObservable();

  toggleMenu() {
    this.toggleMenuSource.next();
  }

  private abrirModuloSource = new Subject<number>();

  // id_menu del modulo que el menu lateral debe mostrar desplegado
  abrirModulo$ = this.abrirModuloSource.asObservable();

  abrirModulo(idMenu: number) {
    this.abrirModuloSource.next(idMenu);
  }

}