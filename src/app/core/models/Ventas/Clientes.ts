import { Persona } from "../Compras/Personas";
import { Auditoria } from "../core/Auditoria";


export class Clientes {
    idEmp! : number;
    idCliente?: number;
    idPersona!: number;
    persona!: Persona;
    codigoTitular!: string;
    nomCliente!: string;
    activo!: boolean;
    observacion!: string;
    // Codigos DIAN (tipo RESP_FISCAL); vacio = sin definir (Factus asume No responsable).
    responsabilidades?: string[];
    fechaMod!: Date;
    logs!: Auditoria[];
}

