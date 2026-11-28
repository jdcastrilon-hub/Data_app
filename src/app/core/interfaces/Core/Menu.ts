export interface Menu {

  id_menu: number;
  codigo: string;
  nombre: string;
  ruta?: string;
  icono?: string;
  es_contenedor: boolean;
  // false en monitores y reportes: no admiten acceso rapido
  permite_favorito: boolean;
  children: Menu[];

}