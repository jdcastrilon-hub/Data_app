import { Component, DestroyRef, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { ToolbarComponent } from '../toolbar/toolbar.component';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MenutreeComponent } from '../menutree/menutree.component';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter, merge } from 'rxjs';
import { CONSULTA_PANTALLA_PEQUENA, LayoutService } from 'src/app/core/services/core/layout.service';
import { BotonFavoritoComponent } from '../boton-favorito/boton-favorito.component';

@Component({
  selector: 'app-main-layout',
  imports: [MatSidenavModule, ToolbarComponent, MenutreeComponent, RouterModule, BotonFavoritoComponent],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent {
  @ViewChild('sidenav')
  sidenav!: MatSidenav;

  private breakpoints = inject(BreakpointObserver);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  pantallaPequena = this.breakpoints.isMatched(CONSULTA_PANTALLA_PEQUENA);

  constructor(
    private layoutService: LayoutService
  ) { }

  ngOnInit(){

    this.layoutService.toggleMenu$.subscribe(() => {

        this.sidenav.toggle();

    });

    this.breakpoints.observe(CONSULTA_PANTALLA_PEQUENA)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(estado => this.pantallaPequena = estado.matches);

    // En pantalla pequena el menu tapa el contenido: se cierra al elegir una pantalla
    // o al navegar por otro lado (logo, accesos rapidos).
    merge(
      this.layoutService.opcionElegida$,
      this.router.events.pipe(filter(evento => evento instanceof NavigationEnd))
    ).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.pantallaPequena) {
          this.sidenav?.close();
        }
      });

}

}
