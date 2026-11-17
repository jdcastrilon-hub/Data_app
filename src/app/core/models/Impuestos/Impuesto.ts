import { Auditoria } from "../core/Auditoria";

export class Impuesto {
    id?: number;
    // No se selecciona: siempre es la empresa de la sesion actual.
    idEmp!: number;
    idTipo!: number;
    tasaImpuesto!: string;
    nombreTasa!: string;
    exenta!: string;
    excluido?: boolean;
    porcentaje!: number;
    impMinimo!: number;
    idCuentaVenta?: number | null;
    idCuentaCompra?: number | null;
    idCuentaDevVenta?: number | null;
    idCuentaDevCompra?: number | null;
    conceptoRetencion?: string | null;
    fechaMod!: Date;
    logs!: Auditoria[];
}
