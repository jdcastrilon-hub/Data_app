import { Auditoria } from "../core/Auditoria";

export class GrupoContable {
    id?: number;
    idEmp?: number;
    codigo!: string;
    nombre!: string;
    idCuentaInventario?: number | null;
    idCuentaIngreso?: number | null;
    idCuentaCosto?: number | null;
    idCuentaDevolucionVenta?: number | null;
    idCuentaGasto?: number | null;
    activo!: boolean;
    fechaMod?: Date;
    logs!: Auditoria[];
}
