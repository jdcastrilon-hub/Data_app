export class AuxiliarContableView {
    id!: number;
    codigo?: string | null;
    nombre?: string | null;
    tipo?: string | null;
    tipoTitular?: string | null;
    signo?: number | null;
    analizaDocumento?: boolean | null;
    activo!: boolean;
    fechaMod?: Date;
}
