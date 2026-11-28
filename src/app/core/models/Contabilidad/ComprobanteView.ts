/** Una fila de la lista de comprobantes. */
export class ComprobanteView {
    idTrans!: number;
    tipoComprobante!: string;
    nroComprobante!: number;
    fecDoc!: string;
    referencia!: string;
    total!: number;
    usuarioMod?: string | null;
    fechaMod?: Date;
    periodoCerrado!: boolean;
    // "MN 30": el comprobante que lo reverso / el que este reversa
    reversadoPor?: string | null;
    reversaDe?: string | null;
}
