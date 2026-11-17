// Interfaces del modulo Inventario Fisico (sincronizadas con los alias camelCase de schema_inventariofisico.py)

export type TipoAlcanceInventario = 'BODEGA' | 'CATEGORIA' | 'SUBCATEGORIA';

export interface SubcategoriaResumen {
    idSubcategoria: number;
    nomSubcategoria: string | null;
    idCategoria: number;
    nomCategoria: string | null;
    articulos: number;
    lineas: number;
    // Solo viene en un inventario ya iniciado
    nroEquipo?: number | null;
}

export interface ResumenAlcance {
    totalSubcategorias: number;
    totalArticulos: number;
    totalLineas: number;
    subcategorias: SubcategoriaResumen[];
}

export interface ContadorInventario {
    nombre: string;
    nroEquipo: number;
    esResponsable: boolean;
}

export interface AsignacionInventario {
    idSubcategoria: number;
    nroEquipo: number;
}

export interface InventarioFisicoCreate {
    idBodega: number;
    tipoAlcance: TipoAlcanceInventario;
    idsCategorias: number[];
    idsSubcategorias: number[];
    idNegocio: number | null;
    incluirSinExistencias: boolean;
    observacion: string | null;
    contadores: ContadorInventario[];
    asignaciones: AsignacionInventario[];
}

export interface InventarioIniciado {
    idTrans: number;
    nroDocum: number;
    totalLineas: number;
}

export interface InventarioFisicoListView {
    idTrans: number;
    nroDocum: number;
    fechaFoto: string;
    nomBodega: string | null;
    codEstado: string | null;
    tipoAlcance: TipoAlcanceInventario;
    estadoInventario: 'ABIERTO' | 'CONTADO' | 'CERRADO';
    observacion: string | null;
    totalLineas: number;
    totalEquipos: number;
}

export interface InventarioFisicoDetalle {
    idTrans: number;
    nroDocum: number;
    idBodega: number;
    nomBodega: string | null;
    idEstado: number;
    nomEstado: string | null;
    fechaFoto: string;
    tipoAlcance: TipoAlcanceInventario;
    idNegocio: number | null;
    incluirSinExistencias: boolean;
    estadoInventario: 'ABIERTO' | 'CONTADO' | 'CERRADO';
    conteoCiego: boolean;
    toleranciaPct: number | null;
    toleranciaValor: number | null;
    observacion: string | null;
    totalLineas: number;
    contadores: ContadorInventario[];
    subcategorias: SubcategoriaResumen[];
}
