import { Auditoria } from "../core/Auditoria";

export class DocumentoVenta {
    idEmpresa!: number;
    idSucursal!: number;
    documento!: string;
    descripcion!: string;
    serie!: string;
    idResolucion!: number;
    // Resolucion que respalda el documento (solo al leer): la serie es su prefijo
    resolucion?: { prefijo: string; nroResolucion: string | null; siguienteNumero: number };
    clase!: string;
    secuencia!: string;
    aplicaPos!: string;
    activo!: string;
    fechaMod!: Date;
    logs!: Auditoria[];
    sucursal!: { nomSucursal: string };
}
