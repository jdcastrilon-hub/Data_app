export class TipoServicios{
    id ? : number;
    codServicio !: string;
    nomServicio !: string;
    // false = servicio (solo se cobra): el articulo no mueve inventario ni lleva codigos de barra
    manejaInventario ?: boolean;
}