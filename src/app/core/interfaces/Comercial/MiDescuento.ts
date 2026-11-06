// Maximo % de descuento que puede dar el usuario autenticado segun su rol
// (GET /comercial/confcomercial/mi-descuento). ilimitado = superadmin (sin tope).
export interface MiDescuento {
    ilimitado: boolean;
    maxDescuento: number | null;
}
