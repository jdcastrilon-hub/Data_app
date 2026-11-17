import { Auditoria } from "../core/Auditoria";

export class CuentaContable {
    id?: number;
    idEmp?: number;
    codigo!: string;
    nombre!: string;
    idPadre?: number | null;
    tipo!: string;
    naturaleza!: string;
    imputable?: boolean | null;
    idAuxiliar?: number | null;
    exigeCentroCosto?: boolean | null;
    exigeNegocio?: boolean | null;
    idRubro?: number | null;
    codNiif?: string | null;
    activo!: boolean;
    fechaMod?: Date;
    logs!: Auditoria[];
}
