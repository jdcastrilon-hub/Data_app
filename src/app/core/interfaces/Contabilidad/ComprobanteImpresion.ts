import { ReversaRef } from '../../models/Contabilidad/Comprobante';

/** Una linea del asiento con todo resuelto para imprimir (nombres en vez de ids). */
export interface LineaImpresion {
    linea: number;
    codCuenta: string;
    nomCuenta: string;
    codTercero?: string | null;
    nomTercero?: string | null;
    centroCosto?: string | null;
    negocio?: string | null;
    documento?: string | null;
    nroDocum?: number | null;
    serieDocum?: string | null;
    // YYYY-MM-DD
    fecVenc?: string | null;
    detalle?: string | null;
    debito: number;
    credito: number;
}

/** Lo que entrega GET /contabilidad/comprobantes/impresion. Los datos de la empresa no van aqui. */
export interface ComprobanteImpresion {
    idTrans: number;
    tipoComprobante: string;
    nomTipo: string;
    nroComprobante: number;
    // YYYY-MM-DD
    fecDoc: string;
    // aaaamm
    idPeriodo: number;
    referencia: string;
    reversadoPor?: ReversaRef | null;
    reversaDe?: ReversaRef | null;
    usuarioRegistro?: string | null;
    fechaRegistro?: string | null;
    totalDebito: number;
    totalCredito: number;
    lineas: LineaImpresion[];
}
