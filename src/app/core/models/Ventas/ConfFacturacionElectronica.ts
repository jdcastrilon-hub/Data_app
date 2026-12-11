import { Auditoria } from "../core/Auditoria";
import { ProveedorFE } from "../../interfaces/Comercial/ProveedorFE";

// Configuracion de facturacion electronica de la empresa. Las credenciales nunca
// vuelven del servidor: solo se sabe si ya estan guardadas y con que usuario.
export class ConfFacturacionElectronica {
    idEmp!: number;
    idProveedor: number | null = null;
    activo: boolean = false;
    ambiente: string = 'SANDBOX';
    enviarEmail: boolean = true;
    timeoutPosSeg: number = 8;
    credencialesConfiguradas: boolean = false;
    usuarioCredencial: string | null = null;
    proveedor: ProveedorFE | null = null;
    // Facturas electronicas que aun no acepta la DIAN (solo lectura)
    pendientesEnvio: number = 0;
    logs: Auditoria[] = [];
}
