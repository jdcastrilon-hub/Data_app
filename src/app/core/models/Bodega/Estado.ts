import { Auditoria } from "../core/Auditoria";

export class Estado {
    id?: number;
    idEmpresa!: number;
    codEstado!: string;
    nomEstado!: string;
    activo!: boolean;
    observacion!: string;
    // Suma en el tipo de disponibilidad VENTAS (se vende desde este estado)
    disponible!: boolean;
    fechaMod!: Date;
    logs!: Auditoria[];
}
