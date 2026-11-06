import { Auditoria } from "../core/Auditoria";

// Resolucion de numeracion de documentos de venta (prefijo, rango, vigencia y consecutivo).
// Las fechas viajan como 'yyyy-MM-dd' (solo fecha, sin zona horaria).
export class Resolucion {
    idResolucion?: number;
    idSucursal: number | null = null;   // null = toda la empresa
    clase: string = 'Factura';
    prefijo: string = '';
    nroResolucion: string | null = null;
    fechaResolucion: string | null = null;
    vigenciaDesde: string | null = null;
    vigenciaHasta: string | null = null;
    rangoDesde: number | null = null;
    rangoHasta: number | null = null;
    siguienteNumero: number | null = null;  // solo se informa al crear; al leer es el proximo a usar
    ultimoNumero: number = 0;
    idExterno: string | null = null;        // id del rango en el proveedor de facturacion electronica
    restantes: number | null = null;
    usada: boolean = false;                 // ya tiene documentos emitidos: solo se puede activar/desactivar
    activo: boolean = true;
    fechaMod!: Date;
    logs: Auditoria[] = [];
    sucursal?: { nomSucursal: string } | null;
}
