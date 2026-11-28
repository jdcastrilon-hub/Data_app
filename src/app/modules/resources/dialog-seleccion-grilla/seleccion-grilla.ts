import { Observable, of } from 'rxjs';

/**
 * Tipos compartidos por el selector con grilla (`dialog-seleccion-grilla` y `campo-seleccion`): sirve para elegir
 * una fila de cualquier catalogo (terceros, centros de costo, negocios, sucursales...). Cada uso solo declara
 * sus columnas y de donde salen los datos.
 */

export interface ColumnaSeleccion<T> {
  /** Campo de la fila que se muestra (si no hay `formato`). */
  campo?: keyof T & string;
  titulo: string;
  /** Ancho CSS opcional (ej. '140px'). */
  ancho?: string;
  /** Texto de la celda cuando no basta con mostrar un campo (ej. 'Cliente y proveedor'). */
  formato?: (fila: T) => string;
}

/** Boton de filtro de la grilla (ej. Todos / Clientes / Proveedores). `valor` null = sin filtro. */
export interface FiltroSeleccion {
  valor: string | null;
  etiqueta: string;
}

export interface PaginaSeleccion<T> {
  content: T[];
  totalElements: number;
}

/** Busca filas. La busqueda y la paginacion las hace quien la implementa (servidor o memoria). */
export type FuenteSeleccion<T> = (
  texto: string, pagina: number, tamano: number, filtro: string | null) => Observable<PaginaSeleccion<T>>;

export interface ConfigSeleccion<T> {
  /** Titulo del dialogo y texto de ayuda del campo (ej. 'Tercero', 'Centro de costo'). */
  titulo: string;
  placeholder?: string;
  columnas: ColumnaSeleccion<T>[];
  fuente: FuenteSeleccion<T>;
  /** Como se muestra lo elegido dentro del campo. */
  texto: (fila: T) => string;
  /** Identificador de la fila (para marcar la actual en la grilla). */
  id: (fila: T) => number | string;
  filtros?: FiltroSeleccion[];
  filtroInicial?: string | null;
  /** Letras que hay que escribir antes de ofrecer sugerencias al teclear (0 = sugiere al entrar al campo). */
  minimoCaracteres?: number;
}

/**
 * Fuente para catalogos pequenos que ya estan en memoria: filtra por el texto del propio elemento y pagina.
 * `textoBusqueda` devuelve lo que se compara con lo que escribe el usuario (ej. codigo + nombre).
 */
export function fuenteLocal<T>(lista: () => T[], textoBusqueda: (fila: T) => string): FuenteSeleccion<T> {
  return (texto, pagina, tamano) => {
    const buscado = texto.trim().toLowerCase();
    const filtradas = buscado
      ? lista().filter(f => textoBusqueda(f).toLowerCase().includes(buscado))
      : lista();
    return of({
      content: filtradas.slice(pagina * tamano, (pagina + 1) * tamano),
      totalElements: filtradas.length
    });
  };
}
