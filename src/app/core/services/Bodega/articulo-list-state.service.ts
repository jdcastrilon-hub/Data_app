import { Injectable } from '@angular/core';
import { PuertaArticulo } from '../../models/Bodega/PuertaArticulo';

export interface EstadoListaArticulos {
  texto: string;
  page: number;
  size: number;
}

/**
 * Recuerda el filtro/pagina en la que se quedo la lista de articulos, para que al
 * volver desde "ver"/"editar"/"nuevo" (sin importar de donde se venia antes) se
 * restaure el mismo estado. Usar el historial del navegador (Location.back()) no
 * sirve aqui porque el usuario puede llegar a /articulos/new desde cualquier otra
 * pantalla, no necesariamente desde la lista.
 *
 * Cada puerta de entrada (Inventario / Servicios) recuerda el suyo: la busqueda de
 * "aceite" en Inventario no debe aparecer al abrir la lista de Servicios.
 */
@Injectable({
  providedIn: 'root'
})
export class ArticuloListStateService {
  private estados: Record<PuertaArticulo, EstadoListaArticulos> = {
    inventario: { texto: '', page: 0, size: 15 },
    servicio: { texto: '', page: 0, size: 15 }
  };

  de(puerta: PuertaArticulo): EstadoListaArticulos {
    return this.estados[puerta];
  }
}
