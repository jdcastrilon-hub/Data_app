import { AsyncPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavigationEnd, Router } from '@angular/router';
import { Observable, catchError, combineLatest, filter, finalize, map, of, startWith } from 'rxjs';
import { TipoFavorito } from 'src/app/core/interfaces/Core/Favorito';
import { FavoritosService } from 'src/app/core/services/core/favoritos.service';
import { MenuService } from 'src/app/core/services/core/menu.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';
import { Pantalla, SUFIJO_NUEVO, aplanarMenu, rutaSinParametros } from 'src/app/core/utils/menu-pantallas';

interface VistaBoton {
  pantalla: Pantalla;
  tipo: TipoFavorito;
  marcado: boolean;
  ayuda: string;
}

/**
 * Estrella de accesos rapidos, en la esquina superior derecha de la pantalla.
 * Vive en el layout (no en cada formulario) y solo aparece en el listado o en
 * "Nuevo" de una pantalla del menu que admita favoritos.
 */
@Component({
  selector: 'boton-favorito',
  imports: [AsyncPipe, MatIconModule, MatTooltipModule],
  templateUrl: './boton-favorito.component.html',
  styleUrl: './boton-favorito.component.scss'
})
export class BotonFavoritoComponent implements OnInit {

  private router = inject(Router);
  private menuService = inject(MenuService);
  private permisosState = inject(PermisosStateService);
  private favoritosService = inject(FavoritosService);
  private notificacion = inject(NotificacionesService);

  vista$!: Observable<VistaBoton | null>;
  guardando = false;

  ngOnInit(): void {
    this.favoritosService.cargar();

    const url$ = this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
      map(evento => evento.urlAfterRedirects),
      startWith(this.router.url),
      map(rutaSinParametros)
    );
    const pantallas$ = this.menuService.obtenerMenuCompartido().pipe(
      map(menu => aplanarMenu(menu)),
      catchError(() => of<Pantalla[]>([]))
    );
    const permisos$ = this.permisosState.cargar().pipe(catchError(() => of(null)));

    this.vista$ = combineLatest([url$, pantallas$, permisos$, this.favoritosService.favoritos$]).pipe(
      map(([url, pantallas, , favoritos]) => {
        if (!favoritos) {
          return null;
        }
        const actual = this.pantallaDe(url, pantallas);
        if (!actual) {
          return null;
        }
        const { pantalla, tipo } = actual;
        const marcado = favoritos.items.some(f => f.idMenu === pantalla.idMenu && f.tipo === tipo);
        const nombre = tipo === 'NUEVO' ? `Nuevo · ${pantalla.nombre}` : pantalla.nombre;
        const ayuda = marcado
          ? 'En tus accesos rápidos · clic para quitar'
          : `Agregar «${nombre}» a accesos rápidos`;
        return { pantalla, tipo, marcado, ayuda };
      })
    );
  }

  alternar(vista: VistaBoton): void {
    if (this.guardando) {
      return;
    }
    const favoritos = this.favoritosService.actual;
    // Se cuenta lo visible: si el cupo lo ocupa uno oculto, el servidor lo libera
    if (!vista.marcado && favoritos && favoritos.items.length >= favoritos.maximo) {
      this.notificacion.showWarning(
        `Ya tienes ${favoritos.maximo} accesos rápidos. Quita uno para agregar otro.`);
      return;
    }

    this.guardando = true;
    const accion$ = vista.marcado
      ? this.favoritosService.quitar(vista.pantalla.idMenu, vista.tipo)
      : this.favoritosService.agregar(vista.pantalla.idMenu, vista.tipo);

    accion$.pipe(finalize(() => this.guardando = false)).subscribe({
      next: () => this.notificacion.showSuccess(
        vista.marcado ? 'Quitado de tus accesos rápidos' : 'Agregado a tus accesos rápidos'),
      error: (err) => console.error('Error actualizando accesos rapidos', err)
    });
  }

  // Solo coincide el listado o el alta: editar, ver y sub-rutas no llevan estrella
  private pantallaDe(url: string, pantallas: Pantalla[]): { pantalla: Pantalla; tipo: TipoFavorito } | null {
    for (const pantalla of pantallas) {
      if (!pantalla.permiteFavorito) {
        continue;
      }
      if (url === pantalla.base) {
        return { pantalla, tipo: 'LISTA' };
      }
      if (url === pantalla.base + SUFIJO_NUEVO && this.permisosState.tienePermiso(pantalla.codigo, 'CREAR')) {
        return { pantalla, tipo: 'NUEVO' };
      }
    }
    return null;
  }
}
