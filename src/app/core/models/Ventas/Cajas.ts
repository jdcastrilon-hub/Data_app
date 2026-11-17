import { Auditoria } from "../core/Auditoria";
import { ClienteSearch } from "../../interfaces/Comercial/ClienteSearch";

export class CajaUsuario {
    idUsuario!: number;
    usuario!: { usuario: string; nombreCompleto: string };
}

export class Cajas {
    id?: number;
    idEmp!: number;
    idSucursal!: number;
    codCaja!: string;
    nomCaja!: string;
    cajaPos!: boolean;
    horasTurno?: number;
    impBaseSugerida?: number;
    status!: boolean;
    idCliente!: number;
    idBodega!: number;
    idEstado!: number;
    documento!: string;
    idCuenta?: number | null;
    fechaMod!: Date;
    logs!: Auditoria[];
    usuarios!: CajaUsuario[];
    sucursal!: { nomSucursal: string };
    cliente!: ClienteSearch;
}
