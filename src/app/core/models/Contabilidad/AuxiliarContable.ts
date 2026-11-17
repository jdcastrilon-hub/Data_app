import { Auditoria } from "../core/Auditoria";

export class AuxiliarContable {
    id?: number;
    idEmp?: number;
    codigo!: string;
    nombre!: string;
    tipo!: string;
    analizaTitular?: boolean | null;
    tipoTitular?: string | null;
    analizaDocumento?: boolean | null;
    analizaVencimiento?: boolean | null;
    signo!: number;
    esDisponible?: boolean | null;
    esConciliable?: boolean | null;
    exigeCentroCosto?: boolean | null;
    exigeNegocio?: boolean | null;
    activo!: boolean;
    fechaMod?: Date;
    logs!: Auditoria[];
}
