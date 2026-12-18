// Respuesta de GET /core/services/ini/ventaPorCodigoBarra (lectura con pistola en el POS).
export interface ArticuloVentaPorCodigo {
    idArticulo: number;
    idCodBarra: number;
    codArticulo: string;
    nomArticulo: string;
    manejaLote?: boolean;
    manejaInventario?: boolean;
    // null cuando el codigo esta repetido: primero hay que escoger el articulo
    disponible: {
        stock: number;
        precio: string;
        impuesto: number;
        porcentaje: string;
        manejaInventario: boolean;
    } | null;
}
