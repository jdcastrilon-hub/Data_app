// Tipos del catalogo DIAN/Factus (m_dian_catalogo) que el backend sirve por /core/dian/catalogo/listCombo.
export type TipoCatalogoDian = 'UNIDAD_MEDIDA' | 'MEDIO_PAGO' | 'TIPO_DOCUMENTO' | 'IMPUESTO' | 'PAIS' | 'RESP_FISCAL';

export interface DianCatalogoCombo {
    tipo: TipoCatalogoDian;
    codigo: string;
    nombre: string;
}
