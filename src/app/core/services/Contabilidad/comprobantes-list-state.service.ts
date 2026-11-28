import { Injectable } from '@angular/core';

/**
 * Recuerda los filtros y la pagina en la que se quedo la lista de comprobantes, para que al volver desde
 * "ver"/"editar"/"nuevo" se restaure el mismo estado.
 */
@Injectable({
  providedIn: 'root'
})
export class ComprobantesListStateService {
  texto: string = '';
  idTipo: number | null = null;
  desde: Date | null = null;
  hasta: Date | null = null;
  page: number = 0;
  size: number = 10;
}
