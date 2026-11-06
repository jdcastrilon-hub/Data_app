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
}
