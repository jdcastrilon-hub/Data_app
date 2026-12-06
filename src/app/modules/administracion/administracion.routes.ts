import { Routes } from '@angular/router';
import { cambiosSinGuardarGuard } from '../../core/guards/cambios-sin-guardar.guard';
import { permisoGuard } from '../../core/guards/permiso.guard';

export const ADMINISTRACION_ROUTES: Routes = [
    {
        path: 'administracion', loadComponent: () => import('./administracion.component').then(m => m.AdministracionComponent),
        title: 'Administración', canDeactivate: [cambiosSinGuardarGuard]
    },
    { path: 'usuarios/new', loadComponent: () => import('./usuarios/form-usuario/form-usuario.component').then(m => m.FormUsuarioComponent), title: 'Nuevo usuario',
        canActivate: [permisoGuard], data: { menuCodigo: 'ADM_USR', accion: 'CREAR' } },
    { path: 'usuarios/view/:id', loadComponent: () => import('./usuarios/form-usuario/form-usuario.component').then(m => m.FormUsuarioComponent), title: 'Usuario' },
    { path: 'usuarios/edit/:id', loadComponent: () => import('./usuarios/form-usuario/form-usuario.component').then(m => m.FormUsuarioComponent), title: 'Editar usuario',
        canActivate: [permisoGuard], data: { menuCodigo: 'ADM_USR', accion: 'EDITAR' } },
    { path: 'roles/new', loadComponent: () => import('./roles/form-rol/form-rol.component').then(m => m.FormRolComponent), title: 'Nuevo rol',
        canActivate: [permisoGuard], data: { menuCodigo: 'ADM_ROL', accion: 'CREAR' } },
    { path: 'roles/view/:id', loadComponent: () => import('./roles/form-rol/form-rol.component').then(m => m.FormRolComponent), title: 'Rol' },
    { path: 'roles/edit/:id', loadComponent: () => import('./roles/form-rol/form-rol.component').then(m => m.FormRolComponent), title: 'Editar rol',
        canActivate: [permisoGuard], data: { menuCodigo: 'ADM_ROL', accion: 'EDITAR' } },
    { path: 'sucursales/new', loadComponent: () => import('./sucursales/form-sucursal/form-sucursal.component').then(m => m.FormSucursalComponent), title: 'Nueva sucursal',
        canActivate: [permisoGuard], data: { menuCodigo: 'ADM_SUC', accion: 'CREAR' } },
    { path: 'sucursales/view/:id', loadComponent: () => import('./sucursales/form-sucursal/form-sucursal.component').then(m => m.FormSucursalComponent), title: 'Sucursal' },
    { path: 'sucursales/edit/:id', loadComponent: () => import('./sucursales/form-sucursal/form-sucursal.component').then(m => m.FormSucursalComponent), title: 'Editar sucursal',
        canActivate: [permisoGuard], data: { menuCodigo: 'ADM_SUC', accion: 'EDITAR' } },
    { path: 'negocios/new', loadComponent: () => import('./negocios/form-negocio/form-negocio.component').then(m => m.FormNegocioComponent), title: 'Nuevo negocio',
        canActivate: [permisoGuard], data: { menuCodigo: 'ADM_NEG', accion: 'CREAR' } },
    { path: 'negocios/view/:id', loadComponent: () => import('./negocios/form-negocio/form-negocio.component').then(m => m.FormNegocioComponent), title: 'Negocio' },
    { path: 'negocios/edit/:id', loadComponent: () => import('./negocios/form-negocio/form-negocio.component').then(m => m.FormNegocioComponent), title: 'Editar negocio',
        canActivate: [permisoGuard], data: { menuCodigo: 'ADM_NEG', accion: 'EDITAR' } },
];
