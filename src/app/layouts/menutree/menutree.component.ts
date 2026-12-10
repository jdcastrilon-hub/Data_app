import { CommonModule } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTreeModule } from '@angular/material/tree';
import { Router, RouterModule } from '@angular/router';
import { NestedTreeControl } from '@angular/cdk/tree';
import { MatTreeNestedDataSource } from '@angular/material/tree';
import { Menu } from 'src/app/core/interfaces/Core/Menu';
import { MenuService } from 'src/app/core/services/core/menu.service';
import { LayoutService } from 'src/app/core/services/core/layout.service';

@Component({
  selector: 'menutree',
  imports: [
    CommonModule,
    RouterModule,
    MatSidenavModule,
    MatTreeModule,
    MatIconModule],
  templateUrl: './menutree.component.html',
  styleUrl: './menutree.component.scss'
})
export class MenutreeComponent {
  menus: Menu[] = [];
  treeControl = new NestedTreeControl<Menu>(node => node.children);
  dataSource = new MatTreeNestedDataSource<Menu>();

  private layoutService = inject(LayoutService);
  private elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private destroyRef = inject(DestroyRef);
  // Opciones que pintan icono aqui (ver muestraIcono)
  private conIcono = new Set<number>();
  // Modulo pedido antes de que llegara el menu
  private moduloPendiente: number | null = null;

  constructor(
    private menuService: MenuService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.cargarMenu();

    this.layoutService.abrirModulo$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(idMenu => this.abrirModulo(idMenu));
  }

  // Despliega ese modulo, cierra los otros y lo trae a la vista
  private abrirModulo(idMenu: number): void {
    const modulo = this.menus.find(m => m.id_menu === idMenu);
    this.moduloPendiente = modulo ? null : idMenu;
    if (!modulo) {
      return;
    }
    setTimeout(() => {
      this.menus.filter(m => m !== modulo).forEach(m => this.treeControl.collapse(m));
      this.treeControl.expand(modulo);
      this.elemento.nativeElement
        .querySelector(`[data-menu="${idMenu}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  cargarMenu(): void {
    this.menuService.obtenerMenuCompartido().subscribe({
      next: (data) => {
        this.menus = data;
        this.conIcono = new Set(data.flatMap(modulo => [modulo.id_menu,
          ...modulo.children.filter(hijo => !hijo.children.length).map(hijo => hijo.id_menu)]));

        this.dataSource.data = data;

        if (this.moduloPendiente !== null) {
          this.abrirModulo(this.moduloPendiente);
        }
      },
      error: (err) => {
        console.error('Error cargando empresas', err);
      }
    });
  }

  seleccionar(node: Menu) {
    if (node.children?.length) {
      this.treeControl.toggle(node);
      return;
    }
    this.router.navigate([node.ruta]);
    this.layoutService.opcionElegida();

  }

  // md_menu tiene icono en cada pantalla (para la vista de modulo y los accesos
  // rapidos); en este arbol solo se pintan en los modulos y en sus accesos
  // directos (reportes), para no recargarlo
  muestraIcono(node: Menu): boolean {
    return !!node.icono && this.conIcono.has(node.id_menu);
  }

  hasChild = (_: number, node: Menu) =>
    !!node.children && node.children.length > 0;

  abrirNuevaPestana(node: Menu, event: MouseEvent) {

    event.stopPropagation();

    const url = this.router.serializeUrl(
      this.router.createUrlTree([node.ruta])
    );

    window.open(url, '_blank');

  }

}
