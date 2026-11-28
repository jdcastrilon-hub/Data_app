/** Persona que puede ser tercero de un asiento, con las marcas de que tipo es (puede ser cliente y proveedor). */
export class Titular {
    idPersona!: number;
    codTit?: string | null;
    nombreCompleto?: string | null;
    esCliente?: boolean;
    esProveedor?: boolean;
}
