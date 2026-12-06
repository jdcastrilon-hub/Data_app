import { Routes } from '@angular/router';
import { permisoGuard } from '../../core/guards/permiso.guard';
import { cambiosSinGuardarGuard } from '../../core/guards/cambios-sin-guardar.guard';

export const COMERCIAL_ROUTES: Routes = [
    // Servicios: la misma lista y el mismo formulario de articulos, abiertos por la puerta de Comercial
    // (tipo fijo Servicio, permiso VEN_SERV, sin codigos de barra ni datos de stock).
    { path: 'servicios', loadComponent: () => import('../Bodega/articulos-stock/articulos-stock.component').then(m => m.ArticulosStockComponent), title: 'Servicios', data: { puerta: 'servicio' } },
    {
        path: 'servicios/new', loadComponent: () => import('../Bodega/articulos-stock/form-articulo/form-articulo.component').then(m => m.FormArticuloComponent), title: 'Nuevo servicio',
        canActivate: [permisoGuard], data: { puerta: 'servicio', menuCodigo: 'VEN_SERV', accion: 'CREAR' }
    },
    { path: 'servicios/view/:id', loadComponent: () => import('../Bodega/articulos-stock/form-articulo/form-articulo.component').then(m => m.FormArticuloComponent), title: 'Servicio', data: { puerta: 'servicio' } },
    {
        path: 'servicios/edit/:id', loadComponent: () => import('../Bodega/articulos-stock/form-articulo/form-articulo.component').then(m => m.FormArticuloComponent), title: 'Editar servicio',
        canActivate: [permisoGuard], data: { puerta: 'servicio', menuCodigo: 'VEN_SERV', accion: 'EDITAR' }
    },
    { path: 'clientes', loadComponent: () => import('./clientes/clientes.component').then(m => m.ClientesComponent), title: 'Clientes' },
    {
        path: 'clientes/new', loadComponent: () => import('./clientes/form-cliente/form-cliente.component').then(m => m.FormClienteComponent), title: 'Nuevo cliente',
        canActivate: [permisoGuard], data: { menuCodigo: 'VEN_CLI', accion: 'CREAR' }
    },
    { path: 'clientes/view/:id', loadComponent: () => import('./clientes/form-cliente/form-cliente.component').then(m => m.FormClienteComponent), title: 'Cliente' },
    {
        path: 'clientes/edit/:id', loadComponent: () => import('./clientes/form-cliente/form-cliente.component').then(m => m.FormClienteComponent), title: 'Editar cliente',
        canActivate: [permisoGuard], data: { menuCodigo: 'VEN_CLI', accion: 'EDITAR' }
    },
    { path: 'ventas', loadComponent: () => import('./venta-directa/venta-directa.component').then(m => m.VentaDirectaComponent), title: 'Venta Directa' },
    { path: 'ventas/new', loadComponent: () => import('./venta-directa/form-venta-directa/form-venta-directa.component').then(m => m.FormVentaDirectaComponent), title: 'Nueva venta', canDeactivate: [cambiosSinGuardarGuard] },
    { path: 'ventas/view/:id', loadComponent: () => import('./venta-directa/form-venta-directa/form-venta-directa.component').then(m => m.FormVentaDirectaComponent), title: 'Venta' },
    { path: 'ventas/edit/:id', loadComponent: () => import('./venta-directa/form-venta-directa/form-venta-directa.component').then(m => m.FormVentaDirectaComponent), title: 'Editar venta', canDeactivate: [cambiosSinGuardarGuard] },
    { path: 'ventapos', loadComponent: () => import('./venta-pos/venta-pos/venta-pos.component').then(m => m.VentaPosComponent), title: 'Venta POS' },
    { path: 'ventapos/new', loadComponent: () => import('./venta-pos/venta-pos/form-ventapos/form-ventapos.component').then(m => m.FormVentaposComponent), title: 'Nueva venta POS', canDeactivate: [cambiosSinGuardarGuard] },
    { path: 'ventapos/view/:id', loadComponent: () => import('./venta-pos/venta-pos/form-ventapos/form-ventapos.component').then(m => m.FormVentaposComponent), title: 'Venta POS' },
    { path: 'ventapos/edit/:id', loadComponent: () => import('./venta-pos/venta-pos/form-ventapos/form-ventapos.component').then(m => m.FormVentaposComponent), title: 'Editar venta POS', canDeactivate: [cambiosSinGuardarGuard] },
    { path: 'turno', loadComponent: () => import('./turnos/turnos.component').then(m => m.TurnosComponent), title: 'Turnos' },
    { path: 'turno/new', loadComponent: () => import('./turnos/form-turnos/form-turnos.component').then(m => m.FormTurnosComponent), title: 'Abrir turno' },
    { path: 'turno/view/:id', loadComponent: () => import('./turnos/form-turnos/form-turnos.component').then(m => m.FormTurnosComponent), title: 'Turno' },
    { path: 'turno/edit/:id', loadComponent: () => import('./turnos/form-turnos/form-turnos.component').then(m => m.FormTurnosComponent), title: 'Editar turno' },
    { path: 'cierreturno', loadComponent: () => import('./cierreturno/cierreturno.component').then(m => m.CierreturnoComponent), title: 'Cierre de Turno' },
    { path: 'cierreturno/new', loadComponent: () => import('./cierreturno/form-cierreturno/form-cierreturno.component').then(m => m.FormCierreturnoComponent), title: 'Nuevo cierre de turno' },
    { path: 'cierreturno/view/:id', loadComponent: () => import('./cierreturno/form-cierreturno/form-cierreturno.component').then(m => m.FormCierreturnoComponent), title: 'Cierre de turno' },
    { path: 'movimientocaja', loadComponent: () => import('./movimientocaja/movimientocaja.component').then(m => m.MovimientocajaComponent), title: 'Movimiento de Caja' },
    { path: 'movimientocaja/new', loadComponent: () => import('./movimientocaja/form-movimientocaja/form-movimientocaja.component').then(m => m.FormMovimientocajaComponent), title: 'Nuevo movimiento de caja' },
    { path: 'movimientocaja/view/:id', loadComponent: () => import('./movimientocaja/form-movimientocaja/form-movimientocaja.component').then(m => m.FormMovimientocajaComponent), title: 'Movimiento de caja' },
    { path: 'cajas', loadComponent: () => import('./cajas/cajas.component').then(m => m.CajasComponent), title: 'Cajas' },
    { path: 'cajas/new', loadComponent: () => import('./cajas/form-caja/form-caja.component').then(m => m.FormCajaComponent), title: 'Nueva caja' },
    { path: 'cajas/view/:id', loadComponent: () => import('./cajas/form-caja/form-caja.component').then(m => m.FormCajaComponent), title: 'Caja' },
    { path: 'cajas/edit/:id', loadComponent: () => import('./cajas/form-caja/form-caja.component').then(m => m.FormCajaComponent), title: 'Editar caja' },
    { path: 'mediospago', loadComponent: () => import('./mediospago/mediospago.component').then(m => m.MediospagoComponent), title: 'Medios de Pago' },
    { path: 'mediospago/new', loadComponent: () => import('./mediospago/form-mediospago/form-mediospago.component').then(m => m.FormMediospagoComponent), title: 'Nuevo medio de pago' },
    { path: 'mediospago/view/:id', loadComponent: () => import('./mediospago/form-mediospago/form-mediospago.component').then(m => m.FormMediospagoComponent), title: 'Medio de pago' },
    { path: 'mediospago/edit/:id', loadComponent: () => import('./mediospago/form-mediospago/form-mediospago.component').then(m => m.FormMediospagoComponent), title: 'Editar medio de pago' },
    { path: 'documentos-venta', loadComponent: () => import('./documentos-venta/documentos-venta.component').then(m => m.DocumentosVentaComponent), title: 'Documentos de Venta' },
    { path: 'documentos-venta/new', loadComponent: () => import('./documentos-venta/form-documento-venta/form-documento-venta.component').then(m => m.FormDocumentoVentaComponent), title: 'Nuevo documento de venta' },
    { path: 'documentos-venta/view/:idSucursal/:documento', loadComponent: () => import('./documentos-venta/form-documento-venta/form-documento-venta.component').then(m => m.FormDocumentoVentaComponent), title: 'Documento de venta' },
    { path: 'documentos-venta/edit/:idSucursal/:documento', loadComponent: () => import('./documentos-venta/form-documento-venta/form-documento-venta.component').then(m => m.FormDocumentoVentaComponent), title: 'Editar documento de venta' },
    { path: 'resoluciones', loadComponent: () => import('./resoluciones/resoluciones.component').then(m => m.ResolucionesComponent), title: 'Resoluciones' },
    {
        path: 'resoluciones/new', loadComponent: () => import('./resoluciones/form-resolucion/form-resolucion.component').then(m => m.FormResolucionComponent), title: 'Nueva resolución',
        canActivate: [permisoGuard], data: { menuCodigo: 'VEN_RESOL', accion: 'CREAR' }
    },
    { path: 'resoluciones/view/:id', loadComponent: () => import('./resoluciones/form-resolucion/form-resolucion.component').then(m => m.FormResolucionComponent), title: 'Resolución' },
    {
        path: 'resoluciones/edit/:id', loadComponent: () => import('./resoluciones/form-resolucion/form-resolucion.component').then(m => m.FormResolucionComponent), title: 'Editar resolución',
        canActivate: [permisoGuard], data: { menuCodigo: 'VEN_RESOL', accion: 'EDITAR' }
    },
    { path: 'facturacionelectronica', loadComponent: () => import('./facturacion-electronica/facturacion-electronica.component').then(m => m.FacturacionElectronicaComponent), title: 'Facturación electrónica' },
    { path: 'monitorfacturacionelectronica', loadComponent: () => import('./monitor-facturacion-electronica/monitor-facturacion-electronica.component').then(m => m.MonitorFacturacionElectronicaComponent), title: 'Monitor de facturación electrónica' },
    {
        path: 'monitoroperaciones', loadComponent: () => import('./monitoroperaciones/monitoroperaciones.component').then(m => m.MonitoroperacionesComponent), title: 'Reportes de Ventas',
        canActivate: [permisoGuard], data: { menuCodigo: 'VEN_MON', accion: 'VER' }
    },
    { path: 'listaprecios', loadComponent: () => import('./lista-precios/lista-precios.component').then(m => m.ListaPreciosComponent), title: 'Lista de Precios' },
    { path: 'listaprecios/new', loadComponent: () => import('./lista-precios/form-lista-precio/form-lista-precio.component').then(m => m.FormListaPrecioComponent), title: 'Nueva lista de precios' },
    { path: 'listaprecios/view/:id', loadComponent: () => import('./lista-precios/form-lista-precio/form-lista-precio.component').then(m => m.FormListaPrecioComponent), title: 'Lista de precios' },
    { path: 'listaprecios/edit/:id', loadComponent: () => import('./lista-precios/form-lista-precio/form-lista-precio.component').then(m => m.FormListaPrecioComponent), title: 'Editar lista de precios' },
    { path: 'cargaprecios', loadComponent: () => import('./carga-precios/carga-precios.component').then(m => m.CargaPreciosComponent), title: 'Carga Masiva de Precios', canActivate: [permisoGuard], data: { menuCodigo: 'VEN_CARGA', accion: 'VER' } },
    { path: 'cargaprecios/new', loadComponent: () => import('./carga-precios/form-carga-precios/form-carga-precios.component').then(m => m.FormCargaPreciosComponent), title: 'Nueva carga de precios', canActivate: [permisoGuard], data: { menuCodigo: 'VEN_CARGA', accion: 'CREAR' } },
    { path: 'cargaprecios/view/:id', loadComponent: () => import('./carga-precios/form-carga-precios/form-carga-precios.component').then(m => m.FormCargaPreciosComponent), title: 'Carga de precios', canActivate: [permisoGuard], data: { menuCodigo: 'VEN_CARGA', accion: 'VER' } },
    { path: 'confcomercial', loadComponent: () => import('./confcomercial/confcomercial.component').then(m => m.ConfcomercialComponent), title: 'Configuración Comercial', canActivate: [permisoGuard], data: { menuCodigo: 'VEN_CONF', accion: 'VER' } },
    { path: 'devolucionventas', loadComponent: () => import('./devolucion-ventas/devolucion-ventas.component').then(m => m.DevolucionVentasComponent), title: 'Nota Crédito' },
    {
        path: 'devolucionventas/new', loadComponent: () => import('./devolucion-ventas/form-devolucion-venta/form-devolucion-venta.component').then(m => m.FormDevolucionVentaComponent), title: 'Nueva nota crédito',
        canActivate: [permisoGuard], data: { menuCodigo: 'VEN_NOTACR', accion: 'CREAR' }
    },
    { path: 'devolucionventas/view/:id', loadComponent: () => import('./devolucion-ventas/form-devolucion-venta/form-devolucion-venta.component').then(m => m.FormDevolucionVentaComponent), title: 'Nota crédito' },
    {
        path: 'devolucionventas/edit/:id', loadComponent: () => import('./devolucion-ventas/form-devolucion-venta/form-devolucion-venta.component').then(m => m.FormDevolucionVentaComponent), title: 'Editar nota crédito',
        canActivate: [permisoGuard], data: { menuCodigo: 'VEN_NOTACR', accion: 'EDITAR' }
    },
    { path: 'motivosdevolucionventa', loadComponent: () => import('./motivos-devolucionventa/motivos-devolucionventa.component').then(m => m.MotivosDevolucionVentaComponent), title: 'Motivos Devolución Venta' },
    {
        path: 'motivosdevolucionventa/new', loadComponent: () => import('./motivos-devolucionventa/form-motivo/form-motivo.component').then(m => m.FormMotivoDevolucionVentaComponent), title: 'Nuevo motivo',
        canActivate: [permisoGuard], data: { menuCodigo: 'VEN_MOTIVO', accion: 'CREAR' }
    },
    { path: 'motivosdevolucionventa/view/:id', loadComponent: () => import('./motivos-devolucionventa/form-motivo/form-motivo.component').then(m => m.FormMotivoDevolucionVentaComponent), title: 'Motivo' },
    {
        path: 'motivosdevolucionventa/edit/:id', loadComponent: () => import('./motivos-devolucionventa/form-motivo/form-motivo.component').then(m => m.FormMotivoDevolucionVentaComponent), title: 'Editar motivo',
        canActivate: [permisoGuard], data: { menuCodigo: 'VEN_MOTIVO', accion: 'EDITAR' }
    },
];
