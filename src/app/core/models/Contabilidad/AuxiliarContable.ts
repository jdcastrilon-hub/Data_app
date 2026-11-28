import { Auditoria } from "../core/Auditoria";

export class AuxiliarContable {
    id?: number;
    idEmp?: number;
    codigo!: string;
    nombre!: string;
    tipo!: string;
    analizaTitular!: boolean;
    tipoTitular?: string | null;
    analizaDocumento!: boolean;
    analizaVencimiento!: boolean;
    signo!: number;
    esDisponible!: boolean;
    esConciliable!: boolean;
    exigeCentroCosto!: boolean;
    exigeNegocio!: boolean;
    activo!: boolean;
    fechaMod?: Date;
    logs!: Auditoria[];
}
