import { Auditoria } from "./Auditoria";

export class Empresas{
    id_emp!: number;
    nomEmp! : string;
    razonSocial! : string;
    codDoc! : string;
    nit! : string;
    direccion! : string;
    codCiudad! : number;
    telefono! : string;
    correo! : string;
    // Datos fiscales opcionales (se imprimen en la tirilla segun la configuracion de impresion)
    regimenFiscal?: string | null;
    codigoCiiu?: string | null;
    fecha_mod! : Date;
    logs?: Auditoria[];
}