export class CuentaContableView {
    id!: number;
    codigo?: string | null;
    nombre?: string | null;
    tipo?: string | null;
    naturaleza?: string | null;
    imputable?: boolean | null;
    codAuxiliar?: string | null;
    nivel?: number;
    activo!: boolean;
    fechaMod?: Date;
}
