import { Auditoria } from "../core/Auditoria";

export class ConfContable {
    idEmp?: number;
    nivelUso: string = 'BASICO';
    usaCentroCosto: boolean = false;
    usaNegocio: boolean = false;
    usaSucursal: boolean = false;
    fechaInicio?: string | null;
    // Bloquea todo documento/asiento con fecha igual o anterior (YYYY-MM-DD, fin de mes)
    cerradoHasta?: string | null;
    idCuentaRedondeo?: number | null;
    toleranciaRedondeo: number = 0;
    idCuentaResultado?: number | null;
    idCuentaUtilidades?: number | null;
    plantillaAplicada?: string | null;
    tieneCatalogos: boolean = false;
    fechaMod?: Date;
    logs: Auditoria[] = [];
}
