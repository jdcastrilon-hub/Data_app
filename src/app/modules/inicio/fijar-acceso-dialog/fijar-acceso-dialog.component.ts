import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Route, Router } from '@angular/router';
import { catchError, combineLatest, filter, finalize, map, of, startWith } from 'rxjs';
import { FavoritosUsuario, TipoFavorito } from 'src/app/core/interfaces/Core/Favorito';
import { FavoritosService } from 'src/app/core/services/core/favoritos.service';
import { MenuService } from 'src/app/core/services/core/menu.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';
import { Pantalla, SUFIJO_NUEVO, aplanarMenu } from 'src/app/core/utils/menu-pantallas';
import { sinAcentos } from 'src/app/core/utils/texto';

interface PantallaFijable extends Pantalla {
  puedeNuevo: boolean;
}

interface OpcionPantalla {
  pantalla: PantallaFijable;
  listaFijada: boolean;
  nuevoFijado: boolean;
}

interface VistaDialogo {
  opciones: OpcionPantalla[];
  usados: number;
  maximo: number;
  lleno: boolean;
}

function rutasDeLaApp(rutas: Route[], prefijo = ''): string[] {
  return rutas.flatMap(ruta => {
    const completa = [prefijo, ruta.path].filter(Boolean).join('/');
    return [`/${completa}`, ...rutasDeLaApp(ruta.children ?? [], completa)];
  });
}

/** Selector "Fijar acceso" de la pantalla de inicio. */
@Component({
  selector: 'fijar-acceso-dialog',
  imports: [AsyncPipe, ReactiveFormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule,
    MatIconModule, MatInputModule],
  templateUrl: './fijar-acceso-dialog.component.html',
  styleUrl: './fijar-acceso-dialog.component.scss'
})
export class FijarAccesoDialogComponent {

  private router = inject(Router);
  private menuService = inject(MenuService);
  private permisosState = inject(PermisosStateService);
  private favoritosService = inject(FavoritosService);
  private notificacion = inject(NotificacionesService);

  readonly buscador = new FormControl('', { nonNullable: true });
  guardando = false;

  private readonly rutas = new Set(rutasDeLaApp(this.router.config));

  private readonly pantallas$ = combineLatest([
    this.menuService.obtenerMenuCompartido().pipe(catchError(() => of([]))),
    this.permisosState.cargar().pipe(catchError(() => of(null)))
  ]).pipe(
    map(([menu]) => aplanarMenu(menu)
      .filter(pantalla => pantalla.permiteFavorito)
      .map((pantalla): PantallaFijable => ({
        ...pantalla,
        puedeNuevo: this.rutas.has(pantalla.base + SUFIJO_NUEVO)
          && this.permisosState.tienePermiso(pantalla.codigo, 'CREAR')
      })))
  );

  readonly vista$ = combineLatest([
    this.pantallas$,
    this.buscador.valueChanges.pipe(startWith('')),
    this.favoritosService.favoritos$.pipe(filter((f): f is FavoritosUsuario => f !== null))
  ]).pipe(
    map(([pantallas, texto, favoritos]): VistaDialogo => {
      const palabras = sinAcentos(texto).split(' ').filter(Boolean);
      const fijado = (idMenu: number, tipo: TipoFavorito) =>
        favoritos.items.some(f => f.idMenu === idMenu && f.tipo === tipo);

      const opciones = pantallas
        .filter(p => {
          const contenido = sinAcentos(`${p.nombre} ${p.ubicacion}`);
          return palabras.every(palabra => contenido.includes(palabra));
        })
        .map(pantalla => ({
          pantalla,
          listaFijada: fijado(pantalla.idMenu, 'LISTA'),
          nuevoFijado: fijado(pantalla.idMenu, 'NUEVO')
        }));

      return {
        opciones,
        usados: favoritos.items.length,
        maximo: favoritos.maximo,
        lleno: favoritos.items.length >= favoritos.maximo
      };
    })
  );

  fijar(pantalla: Pantalla, tipo: TipoFavorito): void {
    if (this.guardando) {
      return;
    }
    this.guardando = true;
    this.favoritosService.agregar(pantalla.idMenu, tipo)
      .pipe(finalize(() => this.guardando = false))
      .subscribe({
        next: () => this.notificacion.showSuccess('Agregado a tus accesos rápidos'),
        error: (err) => console.error('Error fijando acceso rapido', err)
      });
  }
}
