export class ResolucionCombo {
    idResolucion!: number;
    idSucursal!: number | null;
    prefijo!: string;
    nroResolucion!: string | null;
    siguienteNumero!: number;
    restantes!: number | null;
    rangoHasta!: number | null;
    vigenciaHasta!: string | null;
}

// Siguiente numero tentativo (no consume) y si hoy se podria emitir con la resolucion.
export class ResolucionPreview {
    idResolucion!: number;
    prefijo!: string;
    siguienteNumero!: number;
    restantes!: number | null;
    disponible!: boolean;
    motivo!: string | null;
}
