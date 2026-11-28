import { MedioPago } from "../../models/Ventas/medioPago";
import { ClienteSearch } from "./ClienteSearch";

export class ValidacionAbrirTurno {
    tieneturno!: string;
    idTurno!: number;
    Fecha!: string;
    idSucursal!: number;
    idBodega! : number;
    idEstado! : number;
    documento!: string;
    nomCaja! : string;
    cliente!: ClienteSearch;
    mediopago?: MedioPago[];
    turnoVencido!: boolean;
    // Arqueo ya registrado ("Comparar"): no admite facturas POS, notas credito ni movimientos de caja
    enCierre?: boolean;
    horasTranscurridas?: number;
    horasLimite?: number;

}