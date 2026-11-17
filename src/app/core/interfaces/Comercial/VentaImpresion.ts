// La venta ya resuelta para imprimir (GET /comercial/ventas/impresion/{idTrans}): codigos de articulo, unidades,
// % de IVA, cajero, caja, tipo de documento del cliente y el estado de la factura electronica. Los decimales
// llegan como texto ("12138.00"): el generador de la tirilla/carta los pasa a numero.

export interface ImpresionLinea {
    codigo: string;
    descripcion: string;
    unidad: string;
    cantidad: string | number;
    precio: string | number;
    porcDcto: string | number;
    importeDcto: string | number;
    neto: string | number;          // base de la linea (con el descuento aplicado, sin IVA)
    tarifaIva: string | number;     // % de IVA (0 si no tiene)
    excluido: boolean;
    exento: boolean;
}

export interface ImpresionImpuesto {
    tarifa: string | number;
    base: string | number;
    impuesto: string | number;
}

export interface ImpresionPago {
    medio: string;
    importe: string | number;
}

// Resumen de la factura electronica (lo mismo que ya devuelven /save, /savepos y /search).
export interface FacturaElectronicaResumen {
    estado: string;                 // VALIDADA | PENDIENTE | ENVIANDO | ERROR_DATOS | RECHAZADA
    codigoError?: string | null;
    mensaje?: string | null;
    numeroTexto?: string | null;
    cufe?: string | null;
    qrUrl?: string | null;
    publicUrl?: string | null;
    editable?: boolean;
    motivoNoEditable?: string | null;
    validadaEn?: string | null;     // fecha-hora local (ISO sin zona)
    resolucion?: {
        numero: string;
        fecha?: string | null;
        vigenciaHasta?: string | null;
        prefijo?: string | null;
        desde?: number | null;
        hasta?: number | null;
    } | null;
}

export interface VentaImpresion {
    idTrans: number;
    idSucursal: number;
    clase?: string | null;
    documento: string;              // Contado | Credito ...
    esCredito: boolean;
    numero?: string | null;         // serie + numero de la cabecera (null si el numero fiscal esta pendiente)
    fechaHora: string;              // cuando se registro la venta
    fechaVenc?: string | null;
    observacion?: string | null;
    clienteNombre: string;
    clienteIdentificacion: string;
    clienteTipoDocumento?: string | null;
    caja?: string | null;
    cajero?: string | null;
    lineas: ImpresionLinea[];
    subtotal: string | number;
    descuento: string | number;
    impuestos: ImpresionImpuesto[]; // IVA discriminado por tarifa (> 0)
    total: string | number;
    pagos: ImpresionPago[];
    recibido: string | number;
    vuelto: string | number;
    facturaElectronica?: FacturaElectronicaResumen | null;
}
