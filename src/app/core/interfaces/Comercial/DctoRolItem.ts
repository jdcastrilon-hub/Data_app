export interface DctoRolItem {
    idRol: number;
    maxDescuento: number;
    // Inactivo: conserva el porcentaje pero el rol ve bloqueado el "Descuento" de la venta
    activo: boolean;
    rol?: { idRol: number; nombre: string } | null;
}
