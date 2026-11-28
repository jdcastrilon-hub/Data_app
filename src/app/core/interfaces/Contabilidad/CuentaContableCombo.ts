export class CuentaContableCombo {
    id!: number;
    codigo!: string;
    nombre!: string;
    tipo!: string;
    naturaleza!: string;
    imputable!: boolean;
    nivel!: number;
    idPadre?: number | null;
    // Contexto que usa el selector para filtrar por proposito y mostrar el detalle
    codAuxiliar?: string | null;
    nomAuxiliar?: string | null;
    tipoAuxiliar?: string | null;
    esDisponible?: boolean;
    esConciliable?: boolean;
    nomRubro?: string | null;
    // Lo que la cuenta EXIGE en un asiento (ya resuelto por el servidor): lo usa la grilla del comprobante
    exigeTercero?: boolean;
    tipoTitular?: string | null;
    exigeDocumento?: boolean;
    exigeVencimiento?: boolean;
    exigeCentroCosto?: boolean;
    exigeNegocio?: boolean;
}
