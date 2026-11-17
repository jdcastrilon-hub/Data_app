import { Auditoria } from "../core/Auditoria";

export class ConfStock {
    idEmp?: number;

    // --- General ---
    // Interruptor del sistema para la empresa: apagado, la UI de lotes no se muestra.
    manejaLotes!: boolean;
    // Lo calcula el backend: true si la empresa tiene articulos que manejan lote y
    // por lo tanto manejaLotes no se puede apagar.
    manejaLotesBloqueado!: boolean;
    idEstadoDefault!: number | null;

    // --- Inventario fisico ---
    invConteoCiego!: boolean;
    invToleranciaPct!: number | null;
    invToleranciaValor!: number | null;
    invIdMotivoSobrante!: number | null;
    invIdMotivoFaltante!: number | null;

    fechaMod!: Date;
    logs!: Auditoria[];
}
