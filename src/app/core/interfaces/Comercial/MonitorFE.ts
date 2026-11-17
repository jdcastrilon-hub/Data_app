// Monitor de facturacion electronica del administrador (GET /comercial/facturacionelectronica/monitor...).

export interface FilaMonitorFE {
    idTrans: number;
    referencia: string;
    estado: string;                  // VALIDADA | PENDIENTE | ENVIANDO | ERROR_DATOS | RECHAZADA
    codigoError?: string | null;
    intentos: number;
    mensaje?: string | null;
    numero?: string | null;          // numero fiscal si ya se valido
    proximoEnSeg?: number | null;    // solo PENDIENTE
    edadMin: number;                 // minutos desde que se creo
    creadaEn: string;
    validadaEn?: string | null;
    total?: string | number | null;
    vista?: string | null;           // VentaPOS | VentaDirect
}

export interface PaginaMonitorFE {
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
    detalles: FilaMonitorFE[];
}

export interface SaludFE {
    worker: { vivo: boolean; ultimoCicloSeg?: number | null; host?: string | null; pid?: number | null; procesadas?: number | null };
    conteos: Record<string, number>;
    porAtender: number;
    atrasadas: number;               // sin validar con mas de 24 h
    masAntiguaMin?: number | null;
    requiereRevision: number;
    proveedor?: string | null;
    ambiente?: string | null;
    activa: boolean;
    credencialesConfiguradas: boolean;
}

export interface EventoFE {
    id: number;
    fecha: string;
    tipo: string;                    // CREADA | INTENTO | REENVIO | EDICION | RECUPERADA | ELIMINACION
    estado?: string | null;
    codigoError?: string | null;
    mensaje?: string | null;
    origen?: string | null;          // VENTA | POS | DIRECTA | WORKER | MONITOR
    intento?: number | null;
    duracionMs?: number | null;
    httpEstado?: number | null;
    usuario?: string | null;
    detalle?: Record<string, unknown> | null;
}

export interface DetalleFE {
    idTrans: number;
    referencia: string;
    estado: string;
    codigoError?: string | null;
    mensaje?: string | null;
    intentos: number;
    proveedor?: string | null;
    numero?: string | null;
    cufe?: string | null;
    qrUrl?: string | null;
    publicUrl?: string | null;
    totalNekoor?: string | number | null;
    totalProveedor?: string | number | null;
    diferenciaTotal?: string | number | null;
    resolucion?: string | null;
    creadaEn: string;
    validadaEn?: string | null;
    payload?: unknown;               // lo que se envio
    respuesta?: unknown;             // lo que respondio el proveedor
    erroresDian?: Record<string, unknown> | null;
    eventos: EventoFE[];
}

export interface RangoConexion {
    idExterno: string;
    prefijo?: string | null;
    desde?: number | null;
    hasta?: number | null;
    actual?: number | null;
    resolucion?: string | null;
    vigenteHasta?: string | null;
    vencido: boolean;
}

export interface ResultadoConexionFE {
    autenticado: boolean;
    detalle?: string | null;
    rangos: RangoConexion[];
    suscripciones?: any;             // tal como las entrega el proveedor (documentos disponibles, consumidos...)
}
