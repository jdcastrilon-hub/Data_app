import { Auditoria } from "../core/Auditoria";

export class RubroContable {
    id?: number;
    idEmp?: number;
    codigo!: string;
    nombre!: string;
    idPadre?: number | null;
    estado!: string;
    orden!: number;
    signoPresentacion!: number;
    activo!: boolean;
    fechaMod?: Date;
    logs!: Auditoria[];
}
