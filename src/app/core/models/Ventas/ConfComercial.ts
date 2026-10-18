import { Auditoria } from "../core/Auditoria";
import { DctoRolItem } from "../../interfaces/Comercial/DctoRolItem";

export class ConfComercial {
    idEmp?: number;
    precioCeroEditable!: boolean;
    // Como se guardan los precios de las listas: con IVA incluido (true) o netos
    // (false). precioIncluyeIvaBloqueado lo calcula el backend: true si la
    // empresa ya tiene precios cargados y la marca no se puede cambiar.
    precioIncluyeIva!: boolean;
    precioIncluyeIvaBloqueado!: boolean;
    // Placeholders: sin funcionalidad propia todavia (reimpresion de factura,
    // devolucion de venta) - ver project_data_confcomercial.
    reimpresionFacturaPermitida!: boolean;
    idBodegaDevoluciones!: number | null;
    fechaMod!: Date;
    logs!: Auditoria[];
    rolesDescuento!: DctoRolItem[];
    bodegaDevoluciones!: { nomBodega: string } | null;
}
