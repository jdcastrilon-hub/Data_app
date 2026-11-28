import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, catchError, combineLatest, map } from 'rxjs';
import { Menu } from 'src/app/core/interfaces/Core/Menu';
import { LayoutService } from 'src/app/core/services/core/layout.service';
import { MenuService } from 'src/app/core/services/core/menu.service';
import { SeccionModulo, armarSecciones, slugDeModulo } from 'src/app/core/utils/menu-modulos';

/** Detalle de un modulo (/inicio/:modulo): sus pantallas en tarjetas, por seccion. */
@Component({
  selector: 'app-modulo-detalle',
  imports: [RouterLink, MatIconModule, MatTooltipModule],
  templateUrl: './modulo-detalle.component.html',
  styleUrl: './modulo-detalle.component.scss'
})
export class ModuloDetalleComponent implements OnInit {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private menuService = inject(MenuService);
  private layoutService = inject(LayoutService);
  private destroyRef = inject(DestroyRef);

  cargando = true;
  modulo: Menu | null = null;
  secciones: SeccionModulo[] = [];

  ngOnInit(): void {
    // El menu ya viene filtrado por permisos: un modulo sin acceso no aparece
    combineLatest([this.route.paramMap, this.menuService.obtenerMenuCompartido()]).pipe(
      map(([params, menu]) => menu.find(m => slugDeModulo(m.nombre) === params.get('modulo')) ?? null),
      catchError(() => {
        this.cargando = false;
        return EMPTY;
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(modulo => this.mostrar(modulo));
  }

  private mostrar(modulo: Menu | null): void {
    // Un modulo de una sola pantalla no tiene vista de detalle
    if (modulo && !modulo.children.length && modulo.ruta) {
      this.router.navigateByUrl(modulo.ruta, { replaceUrl: true });
      return;
    }
    this.cargando = false;
    this.modulo = modulo;
    this.secciones = modulo ? armarSecciones(modulo) : [];
    if (modulo) {
      // El menu lateral muestra desplegado el modulo en el que se esta
      this.layoutService.abrirModulo(modulo.id_menu);
    }
  }
}
