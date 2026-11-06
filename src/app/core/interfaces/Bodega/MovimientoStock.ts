export interface MovimientoStock {
    fec_doc: string;
    documento: string;
    nro_docum: number;
    bodega: string;
    estado: string;
    tipo_movimiento: string;
    cantidad: number;
    vista: string;
    fecha_mod: string | null;
    usuario_mod: string | null;
    // Factura (serie + numero fiscal) del documento; 'Pendiente' si aun no tiene; null si no es factura/nota
    factura: string | null;
}
