import { Injectable } from '@angular/core';

/**
 * Recuerda el filtro/pagina en la que se quedo la lista de rubros, para que al volver desde
 * "ver"/"editar"/"nuevo" se restaure el mismo estado.
 */
@Injectable({
  providedIn: 'root'
})
export class RubroContableListStateService {
  texto: string = '';
  page: number = 0;
  size: number = 10;
}
