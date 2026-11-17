import { Injectable } from '@angular/core';

/**
 * Punto unico donde las pantallas de transaccion declaran si tienen trabajo sin
 * guardar. Lo consultan dos avisos: el del navegador al cerrar/recargar la
 * pestana (beforeunload, ver AppComponent) y el de navegacion dentro de la app
 * (cambiosSinGuardarGuard). Las pantallas que no se registran (listas, filtros,
 * modo "ver") nunca generan aviso.
 */
@Injectable({
  providedIn: 'root'
})
export class CambiosSinGuardarService {

  private readonly fuentes = new Set<() => boolean>();

  // Se activa al cerrar sesion (manual o por 401): el sistema mismo saca al
  // usuario de la pantalla y preguntarle "seguro que quiere salir" seria absurdo.
  private suspendido = false;

  /**
   * Registra una pantalla. `hayCambios` se evalua en el momento de cerrar/navegar,
   * no al registrarse. Devuelve la funcion que la retira (llamarla en ngOnDestroy).
   */
  registrar(hayCambios: () => boolean): () => void {
    this.suspendido = false;
    this.fuentes.add(hayCambios);
    return () => this.fuentes.delete(hayCambios);
  }

  hayCambios(): boolean {
    if (this.suspendido) {
      return false;
    }
    for (const fuente of this.fuentes) {
      if (fuente()) {
        return true;
      }
    }
    return false;
  }

  /** Desactiva los avisos hasta que otra pantalla se registre (ej. al cerrar sesion). */
  suspender(): void {
    this.suspendido = true;
  }
}
