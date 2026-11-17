import { Auditoria } from "../core/Auditoria";

export class TipoComprobante {
    id?: number;
    idEmp?: number;
    codigo!: string;
    nombre!: string;
    origen!: string;
    documentoSistema?: string | null;
    permiteManual?: boolean | null;
    activo!: boolean;
    fechaMod?: Date;
    logs!: Auditoria[];
}
