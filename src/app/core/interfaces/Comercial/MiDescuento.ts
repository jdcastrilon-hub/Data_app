// Maximo % de descuento que puede dar el usuario autenticado segun su rol
// (GET /comercial/confcomercial/mi-descuento). ilimitado = superadmin (sin tope).
export interface MiDescuento {
    ilimitado: boolean;
    // Tope configurado del rol (activo o no): lo usa el precio negociado de los servicios
    maxDescuento: number | null;
    // Tope para el descuento de la factura (solo roles activos): 0 = campo "Descuento" bloqueado
    maxDescuentoVenta: number | null;
}
