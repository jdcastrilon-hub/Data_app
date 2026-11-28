import { NegocioCombo } from "../../interfaces/Core/NegocioCombo";
import { Auditoria } from "../core/Auditoria";
import { CodigosBarra } from "./CodigosBarra";

export class Articulo {
    id_articulo?: number;
    codArticulo!: string;
    nomArticulo!: string;
    idNegocio!: number;
    idsubCategoria!: number;
    idCategoria!: number;
    activoStock!: boolean;
    // "Se vende": false = solo uso interno (insumo, materia prima); la busqueda de venta no lo ofrece
    activoComercial?: boolean;
    // Solo servicios: precio de venta en la lista general activa (vacio = precio por acuerdo)
    precio?: number | null;
    manejaLote!: boolean;
    stockMin!: number;
    stockMax!: number;
    idRef!: number;
    idunidad!: number;
    idGrupoContable?: number | null;
    idTipoService!: number;
    idImpuesto!: number;
    fechaMod!: Date;
    logs!: Auditoria[];
    objnegocio!: NegocioCombo;
    codigosBarra! : CodigosBarra[];


}