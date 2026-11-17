// Interfaces de "Carga de resultado" del Inventario Fisico (sincronizadas con los alias camelCase de schema_conteo.py)

export type EstadoInventario = 'ABIERTO' | 'CONTADO' | 'CERRADO';
export type EstadoEquipo = 'PENDIENTE' | 'PARCIAL' | 'COMPLETO';

export interface InventarioAbiertoCombo {
    idTrans: number;
    nroDocum: number;
    nomBodega: string | null;
    fechaFoto: string;
    estadoInventario: EstadoInventario;
}

export interface EquipoAvance {
    nroEquipo: number;
    responsable: string | null;
    integrantes: string[];
    lineas: number;
    contadas: number;
    estado: EstadoEquipo;
    fechaCarga: string | null;
    usuarioCarga: string | null;
    nombreArchivo: string | null;
}

export interface AvanceConteo {
    idTrans: number;
    nroDocum: number;
    idBodega: number;
    nomBodega: string | null;
    nomEstado: string | null;
    fechaFoto: string;
    estadoInventario: EstadoInventario;
    conteoCiego: boolean;
    toleranciaPct: number | null;
    toleranciaValor: number | null;
    fechaCierre: string | null;
    usuarioCierre: string | null;
    totalLineas: number;
    totalContadas: number;
    equipos: EquipoAvance[];
}

export interface ResultadoAprobacion {
    estadoInventario: EstadoInventario;
    lineasAjustadas: number;
    sobrantesUnid: number;
    sobrantesValor: number;
    faltantesUnid: number;
    faltantesValor: number;
}

// --- Revision de diferencias ---
export type EstadoLinea = 'SIN_CONTAR' | 'CORRECTA' | 'RECONTEADA' | 'FUERA_TOLERANCIA' | 'DENTRO_TOLERANCIA';
export type FiltroDiferencias = 'TODAS' | 'CON_DIFERENCIA' | 'FUERA_TOLERANCIA' | 'SIN_CONTAR';

export interface LineaDiferencia {
    linea: number;
    codArticulo: string | null;
    nomArticulo: string | null;
    codBarra: string | null;
    codigoLote: string | null;
    nomCategoria: string | null;
    nomSubcategoria: string | null;
    cantTeorica: number;
    movPosteriores: number;
    esperada: number;
    cantContada: number | null;
    cantReconteo: number | null;
    diferencia: number | null;
    costoUnitario: number;
    valorDiferencia: number | null;
    estado: EstadoLinea;
    obsConteo: string | null;
    editableReconteo: boolean;
}

export interface ResumenDiferencias {
    totalLineas: number;
    contadas: number;
    sinContar: number;
    conDiferencia: number;
    fueraTolerancia: number;
    sobrantesUnid: number;
    sobrantesValor: number;
    faltantesUnid: number;
    faltantesValor: number;
}

export interface PageDiferencias {
    content: LineaDiferencia[];
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
    resumen: ResumenDiferencias;
}

export interface ErrorFilaConteo {
    fila: number;
    mensaje: string;
}

export interface ResultadoCargaConteo {
    status: 'success' | 'error';
    message: string;
    errores: ErrorFilaConteo[];
    nroEquipo: number | null;
    lineasContadas: number;
    lineasVacias: number;
    estadoInventario: EstadoInventario | null;
}
