// Un rango de numeracion de FACTURA que la empresa tiene en su proveedor de facturacion electronica
// (GET /comercial/facturacionelectronica/rangos). Al enlazarlo con una resolucion se llenan sus datos legales.
export interface RangoProveedor {
    idExterno: string;
    documento: string;
    prefijo?: string | null;
    desde?: number | null;
    hasta?: number | null;
    actual?: number | null;          // siguiente numero que asignara el proveedor
    resolucion?: string | null;
    vigenteDesde?: string | null;    // 'yyyy-MM-dd' (fecha de la resolucion)
    vigenteHasta?: string | null;
    vencido: boolean;
}

export interface RangosProveedor {
    configurado: boolean;            // la empresa ya tiene proveedor y credenciales
    rangos: RangoProveedor[];
    mensaje?: string | null;         // por que no se pudo consultar (la pantalla sigue con digitacion manual)
}
