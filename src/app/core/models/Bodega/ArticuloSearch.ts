export class ArticuloSearch {
    idArticulo?: number;
    idCodBarra?: number;
    codArticulo!: string;
    nomArticulo!: string;
    manejaLote?: boolean;
    // false = servicio: las pantallas de venta no le piden ni validan stock
    manejaInventario?: boolean;
}