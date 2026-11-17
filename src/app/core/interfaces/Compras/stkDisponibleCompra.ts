export class stkDisponibleCompra {
    stock !: number;
    costo !: number;
    impuesto !: number;
    porcentaje !: number;
    // % de utilidad (margen sobre el precio) sugerido para el articulo, resuelto por la
    // jerarquia subcategoria -> categoria -> general. null = nada configurado
    // en ningun nivel (no es lo mismo que 0%).
    porc_utilidad?: number | null;
    // Precio de venta vigente (lista general de la empresa), siempre CON IVA.
    // null = el articulo no tiene precio cargado.
    precio_venta_actual?: number | null;
    // true si el articulo ya tiene costo > 0 en alguna bodega ("ya se compro").
    tiene_costo_previo?: boolean;

}