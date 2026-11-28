import { Routes } from '@angular/router';
import { permisoGuard } from '../../core/guards/permiso.guard';
import { cambiosSinGuardarGuard } from '../../core/guards/cambios-sin-guardar.guard';

export const CONTABILIDAD_ROUTES: Routes = [
    { path: 'confcontable', loadComponent: () => import('./conf-contable/conf-contable.component').then(m => m.ConfContableComponent), title: 'Configuración contable' },
    { path: 'auxiliarescontables', loadComponent: () => import('./auxiliarescontables/auxiliarescontables.component').then(m => m.AuxiliarContableListComponent), title: 'Auxiliares' },
    {
        path: 'auxiliarescontables/new', loadComponent: () => import('./auxiliarescontables/form-auxiliarescontables/form-auxiliarescontables.component').then(m => m.FormAuxiliarContableComponent), title: 'Nuevo auxiliar',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_AUX', accion: 'CREAR' }
    },
    { path: 'auxiliarescontables/view/:id', loadComponent: () => import('./auxiliarescontables/form-auxiliarescontables/form-auxiliarescontables.component').then(m => m.FormAuxiliarContableComponent), title: 'Auxiliar' },
    {
        path: 'auxiliarescontables/edit/:id', loadComponent: () => import('./auxiliarescontables/form-auxiliarescontables/form-auxiliarescontables.component').then(m => m.FormAuxiliarContableComponent), title: 'Editar auxiliar',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_AUX', accion: 'EDITAR' }
    },
    { path: 'rubroscontables', loadComponent: () => import('./rubroscontables/rubroscontables.component').then(m => m.RubroContableListComponent), title: 'Rubros' },
    {
        path: 'rubroscontables/new', loadComponent: () => import('./rubroscontables/form-rubroscontables/form-rubroscontables.component').then(m => m.FormRubroContableComponent), title: 'Nuevo rubro',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_RUB', accion: 'CREAR' }
    },
    { path: 'rubroscontables/view/:id', loadComponent: () => import('./rubroscontables/form-rubroscontables/form-rubroscontables.component').then(m => m.FormRubroContableComponent), title: 'Rubro' },
    {
        path: 'rubroscontables/edit/:id', loadComponent: () => import('./rubroscontables/form-rubroscontables/form-rubroscontables.component').then(m => m.FormRubroContableComponent), title: 'Editar rubro',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_RUB', accion: 'EDITAR' }
    },
    { path: 'cuentascontables', loadComponent: () => import('./cuentascontables/cuentascontables.component').then(m => m.CuentaContableListComponent), title: 'Cuentas' },
    {
        path: 'cuentascontables/new', loadComponent: () => import('./cuentascontables/form-cuentascontables/form-cuentascontables.component').then(m => m.FormCuentaContableComponent), title: 'Nuevo cuenta',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_CTA', accion: 'CREAR' }
    },
    { path: 'cuentascontables/view/:id', loadComponent: () => import('./cuentascontables/form-cuentascontables/form-cuentascontables.component').then(m => m.FormCuentaContableComponent), title: 'Cuenta' },
    {
        path: 'cuentascontables/edit/:id', loadComponent: () => import('./cuentascontables/form-cuentascontables/form-cuentascontables.component').then(m => m.FormCuentaContableComponent), title: 'Editar cuenta',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_CTA', accion: 'EDITAR' }
    },
    { path: 'centroscosto', loadComponent: () => import('./centroscosto/centroscosto.component').then(m => m.CentroCostoListComponent), title: 'Centros de costo' },
    {
        path: 'centroscosto/new', loadComponent: () => import('./centroscosto/form-centroscosto/form-centroscosto.component').then(m => m.FormCentroCostoComponent), title: 'Nuevo centro de costo',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_CC', accion: 'CREAR' }
    },
    { path: 'centroscosto/view/:id', loadComponent: () => import('./centroscosto/form-centroscosto/form-centroscosto.component').then(m => m.FormCentroCostoComponent), title: 'Centro de costo' },
    {
        path: 'centroscosto/edit/:id', loadComponent: () => import('./centroscosto/form-centroscosto/form-centroscosto.component').then(m => m.FormCentroCostoComponent), title: 'Editar centro de costo',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_CC', accion: 'EDITAR' }
    },
    { path: 'tiposcomprobante', loadComponent: () => import('./tiposcomprobante/tiposcomprobante.component').then(m => m.TipoComprobanteListComponent), title: 'Tipos de comprobante' },
    {
        path: 'tiposcomprobante/new', loadComponent: () => import('./tiposcomprobante/form-tiposcomprobante/form-tiposcomprobante.component').then(m => m.FormTipoComprobanteComponent), title: 'Nuevo tipo de comprobante',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_TCOMP', accion: 'CREAR' }
    },
    { path: 'tiposcomprobante/view/:id', loadComponent: () => import('./tiposcomprobante/form-tiposcomprobante/form-tiposcomprobante.component').then(m => m.FormTipoComprobanteComponent), title: 'Tipo de comprobante' },
    {
        path: 'tiposcomprobante/edit/:id', loadComponent: () => import('./tiposcomprobante/form-tiposcomprobante/form-tiposcomprobante.component').then(m => m.FormTipoComprobanteComponent), title: 'Editar tipo de comprobante',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_TCOMP', accion: 'EDITAR' }
    },
    { path: 'comprobantescontables', loadComponent: () => import('./comprobantes/comprobantes.component').then(m => m.ComprobanteListComponent), title: 'Comprobantes contables' },
    {
        path: 'comprobantescontables/new', loadComponent: () => import('./comprobantes/form-comprobante/form-comprobante.component').then(m => m.FormComprobanteComponent), title: 'Nuevo comprobante',
        canActivate: [permisoGuard], canDeactivate: [cambiosSinGuardarGuard], data: { menuCodigo: 'CON_COMP', accion: 'CREAR' }
    },
    { path: 'comprobantescontables/view/:id', loadComponent: () => import('./comprobantes/form-comprobante/form-comprobante.component').then(m => m.FormComprobanteComponent), title: 'Comprobante' },
    {
        path: 'comprobantescontables/edit/:id', loadComponent: () => import('./comprobantes/form-comprobante/form-comprobante.component').then(m => m.FormComprobanteComponent), title: 'Editar comprobante',
        canActivate: [permisoGuard], canDeactivate: [cambiosSinGuardarGuard], data: { menuCodigo: 'CON_COMP', accion: 'EDITAR' }
    },
    { path: 'gruposcontables', loadComponent: () => import('./gruposcontables/gruposcontables.component').then(m => m.GrupoContableListComponent), title: 'Grupos contables' },
    {
        path: 'gruposcontables/new', loadComponent: () => import('./gruposcontables/form-gruposcontables/form-gruposcontables.component').then(m => m.FormGrupoContableComponent), title: 'Nuevo grupo contable',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_GRUPO', accion: 'CREAR' }
    },
    { path: 'gruposcontables/view/:id', loadComponent: () => import('./gruposcontables/form-gruposcontables/form-gruposcontables.component').then(m => m.FormGrupoContableComponent), title: 'Grupo contable' },
    {
        path: 'gruposcontables/edit/:id', loadComponent: () => import('./gruposcontables/form-gruposcontables/form-gruposcontables.component').then(m => m.FormGrupoContableComponent), title: 'Editar grupo contable',
        canActivate: [permisoGuard], data: { menuCodigo: 'CON_GRUPO', accion: 'EDITAR' }
    },
];
