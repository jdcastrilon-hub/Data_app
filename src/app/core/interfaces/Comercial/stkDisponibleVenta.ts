export class stkDisponibleVenta {
    stock !: number;
    precio !: number;
    impuesto !: number;
    porcentaje !: number;
    // false = servicio: la venta no le pide ni valida stock
    manejaInventario ?: boolean;

}