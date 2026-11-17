export class MonitorDetalleVentasRealizadas {
    id_trans!: number;
    sucursal!: string;
    documento!: string;
    factura!: string;
    fecha!: string;
    cliente!: string;
    caja?: string;
    importe!: number;
    // 'VentaPOS' o 'VentaDirect' - decide que formulario se abre al ver el detalle.
    vista?: string;
    // Factura electronica de la venta; ausente = la venta no tiene factura electronica.
    dian?: EstadoDian | null;
}

export interface EstadoDian {
    estado: string;                 // VALIDADA | PENDIENTE | ENVIANDO | ERROR_DATOS | RECHAZADA
    codigo?: string | null;         // DATOS_INCOMPLETOS, TRANSITORIO, INCIERTO, EN_DIAN...
    mensaje?: string | null;        // ultimo error en lenguaje del usuario
    reenviable: boolean;            // se puede pedir un reintento
}
