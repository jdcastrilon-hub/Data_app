import { Auditoria } from "../core/Auditoria";

export class CentroCosto {
    id?: number;
    idEmp?: number;
    codigo!: string;
    nombre!: string;
    idPadre?: number | null;
    imputable?: boolean | null;
    idSucursal?: number | null;
    activo!: boolean;
    fechaMod?: Date;
    logs!: Auditoria[];
}
