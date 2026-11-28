import { Auditoria } from "../core/Auditoria";

/** Una linea del asiento: una cuenta y su debito O credito. */
export interface LineaComprobante {
    linea?: number;
    idCuenta: number;
    idPersona?: number | null;
    idCentroCosto?: number | null;
    idNegocio?: number | null;
    documento?: string | null;
    nroDocum?: number | null;
    serieDocum?: string | null;
    documentoRef?: string | null;
    nroRef?: number | null;
    serieRef?: string | null;
    // YYYY-MM-DD
    fecVenc?: string | null;
    detalle?: string | null;
    debito: number;
    credito: number;
    // Solo respuesta: lo elegido en la linea, para mostrarlo sin otra consulta
    nomPersona?: string | null;
    codPersona?: string | null;
}

/** Referencia a otro comprobante (el que reverso a este, o el que este reversa). */
export interface ReversaRef {
    idTrans: number;
    tipoComprobante: string;
    nroComprobante: number;
    fecDoc: string;
}

export class Comprobante {
    idTrans?: number;
    idEmp?: number;
    idTipocomprobante!: number;
    tipoComprobante?: string;
    nroComprobante?: number;
    // YYYY-MM-DD
    fecDoc!: string;
    referencia: string = '';
    total: number = 0;
    fechaRegistro?: string;
    usuarioRegistro?: string | null;
    usuarioMod?: string | null;
    fechaMod?: string;
    periodoCerrado: boolean = false;
    reversadoPor?: ReversaRef | null;
    reversaDe?: ReversaRef | null;
    detalles: LineaComprobante[] = [];
    logs: Auditoria[] = [];
}
