/** LISTA = abre el listado de la pantalla; NUEVO = abre directo el formulario de alta. */
export type TipoFavorito = 'LISTA' | 'NUEVO';

export interface Favorito {
  idMenu: number;
  tipo: TipoFavorito;
  orden: number;
  codigo: string;
  nombre: string;
  ruta: string;
  icono?: string | null;
}

export interface FavoritosUsuario {
  items: Favorito[];
  // Cupos ocupados: incluye los ocultos porque el usuario perdio el permiso de esa pantalla
  usados: number;
  maximo: number;
}
