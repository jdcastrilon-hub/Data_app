// Un mismo formulario y una misma lista de articulos se abren desde dos "puertas de entrada" (rutas y menus):
// Inventario (productos, mueven inventario) y Servicios, en Comercial (no mueven inventario ni llevan codigos
// de barra). La puerta fija el tipo de producto, el permiso, las rutas y los titulos; la define el `data` de la ruta.
export type PuertaArticulo = 'inventario' | 'servicio';

export interface ConfigPuertaArticulo {
  menuCodigo: string;       // formulario de md_menu (matriz de permisos)
  rutaBase: string;         // '/articulos' | '/servicios'
  manejaInventario: boolean;
  tituloLista: string;
  tituloNuevo: string;
  tituloEdicion: string;
  tituloDetalle: string;
}

export const PUERTAS_ARTICULO: Record<PuertaArticulo, ConfigPuertaArticulo> = {
  inventario: {
    menuCodigo: 'INV_ART',
    rutaBase: '/articulos',
    manejaInventario: true,
    tituloLista: 'GESTION DE ARTICULOS',
    tituloNuevo: 'REGISTRO DE ARTICULOS',
    tituloEdicion: 'ACTUALIZACION DE ARTICULO',
    tituloDetalle: 'DETALLE ARTICULO'
  },
  servicio: {
    menuCodigo: 'VEN_SERV',
    rutaBase: '/servicios',
    manejaInventario: false,
    tituloLista: 'GESTION DE SERVICIOS',
    tituloNuevo: 'REGISTRO DE SERVICIOS',
    tituloEdicion: 'ACTUALIZACION DE SERVICIO',
    tituloDetalle: 'DETALLE SERVICIO'
  }
};
