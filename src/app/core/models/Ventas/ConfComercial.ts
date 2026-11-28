import { Auditoria } from "../core/Auditoria";
import { DctoRolItem } from "../../interfaces/Comercial/DctoRolItem";
import { ConfLotes } from "../../utils/semaforo-lote";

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
    // Pestana "Lotes" (m_conflotes).
    lotes!: ConfLotes;
    // Solo lectura: viene de la Configuracion de Stock. Si esta apagado no se muestra la pestana "Lotes".
    manejaLotes!: boolean;
    // Codigo de los articulos de servicio (ej. SRV-0001): prefijo (vacio = sin prefijo) y digitos del consecutivo.
    prefijoServicio!: string;
    longitudServicio!: number;
}
