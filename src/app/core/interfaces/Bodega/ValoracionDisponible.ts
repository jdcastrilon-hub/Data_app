export class ValoracionDisponible {
    negocio! : string;
    categoria! : string;
    subcategoria! : string;
    bodega! : string;
    idbodega! : number;
    idarticulo! : number;
    codarticulo! : string;
    nomarticulo! : string;
    unidad! : string;
    cantidad! : number;
    costounitario! : number;
    idlista! : number;
    // null = sin precio en la lista general (o costo 0 para utilidad y % utilidad): se muestra "—"
    preciosiniva! : number | null;
    precioconiva! : number | null;
    utilidadunitaria! : number | null;
    porcutilidad! : number | null;
    valortotal! : number;

}
