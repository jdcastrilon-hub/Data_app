import { Menu } from '../interfaces/Core/Menu';
import { sinAcentos } from './texto';

/**
 * Arma la vista de detalle de un modulo a partir de su rama del menu. No hay
 * nada escrito a mano por modulo: una pantalla nueva en el menu aparece sola.
 */

export interface EnlaceModulo {
  idMenu: number;
  nombre: string;
  ruta: string;
  icono: string;
}

// Una tarjeta es una pantalla, o un subgrupo del menu con sus pantallas dentro
export type TarjetaModulo =
  | { tipo: 'pantalla'; idMenu: number; pantalla: EnlaceModulo }
  | { tipo: 'grupo'; idMenu: number; nombre: string; icono: string; pantallas: EnlaceModulo[] };

export interface SeccionModulo {
  titulo: string;
  // Tarjeta baja con icono al lado del nombre (lo que se usa poco o es una sola)
  compacta: boolean;
  tarjetas: TarjetaModulo[];
}

interface TipoSeccion {
  // Primero el trabajo diario y de ultima la configuracion
  posicion: number;
  compacta: boolean;
  // Icono de las pantallas que no tienen uno propio en el menu
  icono: string;
}

const SECCIONES: Record<string, TipoSeccion> = {
  procesos: { posicion: 0, compacta: false, icono: 'receipt_long' },
  reportes: { posicion: 2, compacta: true, icono: 'monitor' },
  catalogos: { posicion: 3, compacta: true, icono: 'list_alt' },
  configuracion: { posicion: 4, compacta: true, icono: 'settings' }
};

// Secciones propias de un modulo (ej. Factura Electronica): despues de Procesos
const OTRA_SECCION: TipoSeccion = { posicion: 1, compacta: false, icono: 'article' };

const ICONO_GRUPO = 'folder';
const TITULO_REPORTES = 'Reportes';
const TITULO_SUELTAS = 'General';

/** "ADMINISTRACIÓN" -> "administracion": parte de la direccion /inicio/:modulo */
export function slugDeModulo(nombre: string): string {
  return sinAcentos(nombre).trim().replace(/[^a-z0-9]+/g, '-');
}

/** Un modulo de una sola pantalla (sin secciones) abre directo, sin vista de detalle. */
export function rutaDeModulo(modulo: Menu): string {
  return !modulo.children.length && modulo.ruta ? modulo.ruta : `/inicio/${slugDeModulo(modulo.nombre)}`;
}

function tipoDeSeccion(titulo: string): TipoSeccion {
  return SECCIONES[sinAcentos(titulo).trim()] ?? OTRA_SECCION;
}

function enlace(nodo: Menu, iconoPorDefecto: string): EnlaceModulo {
  return {
    idMenu: nodo.id_menu,
    nombre: nodo.nombre,
    ruta: nodo.ruta ?? '',
    icono: nodo.icono || iconoPorDefecto
  };
}

// Pantallas navegables que cuelgan de un nodo, a cualquier profundidad
function enlacesDe(nodo: Menu, iconoPorDefecto: string): EnlaceModulo[] {
  if (!nodo.children.length) {
    return nodo.ruta ? [enlace(nodo, iconoPorDefecto)] : [];
  }
  return nodo.children.flatMap(hijo => enlacesDe(hijo, iconoPorDefecto));
}

function tarjetas(nodo: Menu, iconoPorDefecto: string): TarjetaModulo[] {
  const pantallas = enlacesDe(nodo, iconoPorDefecto);
  if (!pantallas.length) {
    return [];
  }
  if (!nodo.children.length) {
    return [{ tipo: 'pantalla', idMenu: nodo.id_menu, pantalla: pantallas[0] }];
  }
  return [{
    tipo: 'grupo', idMenu: nodo.id_menu, nombre: nodo.nombre,
    icono: nodo.icono || ICONO_GRUPO, pantallas
  }];
}

export function armarSecciones(modulo: Menu): SeccionModulo[] {
  const porTitulo = new Map<string, Menu[]>();
  const agregar = (titulo: string, nodos: Menu[]) =>
    porTitulo.set(titulo, [...(porTitulo.get(titulo) ?? []), ...nodos]);

  for (const hijo of modulo.children) {
    if (hijo.children.length) {
      agregar(hijo.nombre, hijo.children);
    } else {
      // Pantalla colgada directo del modulo: si no admite favorito es un monitor
      agregar(hijo.permite_favorito ? TITULO_SUELTAS : TITULO_REPORTES, [hijo]);
    }
  }

  return [...porTitulo.entries()]
    .map(([titulo, nodos]) => {
      const tipo = tipoDeSeccion(titulo);
      return {
        posicion: tipo.posicion,
        titulo,
        compacta: tipo.compacta,
        tarjetas: nodos.flatMap(nodo => tarjetas(nodo, tipo.icono))
      };
    })
    .filter(seccion => seccion.tarjetas.length)
    // sort estable: entre secciones de la misma posicion manda el orden del menu
    .sort((a, b) => a.posicion - b.posicion)
    .map(({ titulo, compacta, tarjetas }) => ({ titulo, compacta, tarjetas }));
}
