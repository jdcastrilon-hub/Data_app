import { Menu } from '../interfaces/Core/Menu';

export const SUFIJO_NUEVO = '/new';

export interface Pantalla {
  idMenu: number;
  codigo: string;
  nombre: string;
  // Ruta del listado (la del menu sin "/new")
  base: string;
  icono?: string;
  permiteFavorito: boolean;
  // Donde queda en el menu: "Modulo › Seccion"
  ubicacion: string;
}

/**
 * Algunas opciones del menu apuntan al listado ("/articulos") y otras directo
 * al alta ("/ventapos/new"). El listado es siempre la ruta sin "/new".
 */
export function baseDeRuta(ruta: string): string {
  return ruta.endsWith(SUFIJO_NUEVO) ? ruta.slice(0, -SUFIJO_NUEVO.length) : ruta;
}

export function rutaSinParametros(url: string): string {
  return url.split(/[?#]/)[0];
}

/** Pantallas navegables del arbol del menu, en el mismo orden en que se ven. */
export function aplanarMenu(menu: Menu[], padres: string[] = []): Pantalla[] {
  return menu.flatMap(nodo => {
    const propia: Pantalla[] = nodo.ruta && !nodo.children?.length
      ? [{
          idMenu: nodo.id_menu,
          codigo: nodo.codigo,
          nombre: nodo.nombre,
          base: baseDeRuta(nodo.ruta),
          icono: nodo.icono,
          permiteFavorito: nodo.permite_favorito,
          ubicacion: padres.join(' › ')
        }]
      : [];
    return [...propia, ...aplanarMenu(nodo.children ?? [], [...padres, nodo.nombre])];
  });
}
