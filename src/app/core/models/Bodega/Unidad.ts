import { Auditoria } from "../core/Auditoria";

export class Unidad{
    id?: number;
    idEmp!: number;
    codUnidad!: string;
    nomUnidad!: string;
    esPaquete! :string;
    convertUnidad! : number;
    codDian?: string | null;
    fechaMod! : Date;
    logs!: Auditoria[];

}