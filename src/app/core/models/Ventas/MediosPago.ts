import { Auditoria } from "../core/Auditoria";

export class MediosPago {
    id?: number;
    idEmp!: number;
    tipo!: string;
    orden!: number;
    idBanco?: number;
    codDian?: string | null;
    idCuenta?: number | null;
    banco?: { nomBanco: string };
    fechaMod!: Date;
    logs!: Auditoria[];
}
