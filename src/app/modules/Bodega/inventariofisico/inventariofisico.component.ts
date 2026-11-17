import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { Router, RouterModule } from '@angular/router';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialog } from '@angular/material/dialog';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { InventariofisicoService } from 'src/app/core/services/Bodega/inventariofisico.service';
import { InventariofisicoListStateService } from 'src/app/core/services/Bodega/inventariofisico-list-state.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { InventarioFisicoListView } from 'src/app/core/interfaces/Bodega/InventarioFisico';
import { ConfirmDialogComponent } from 'src/app/modules/resources/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-inventariofisico',
  imports: [modules_depencias, RouterModule, ReactiveFormsModule, MatTooltipModule],
  templateUrl: './inventariofisico.component.html',
  styleUrl: './inventariofisico.component.scss'
})
export class InventariofisicoComponent {

  //Paginador
  lista_inventarios: InventarioFisicoListView[] = [];
  dataSource!: MatTableDataSource<InventarioFisicoListView>;
  Columnas: string[] = ['nrodocum', 'fecha', 'bodega', 'alcance', 'equipos', 'lineas', 'estado', 'obs', 'actions'];

  //Buscador (filtra por numero, bodega u observacion en el backend)
  buscadorControl = new FormControl('');

  //Datos generales de paginacion
  totalRegistros: number = 0;
  paginaActual: number = 0;
  pageSize: number = 10;
  pageSizeOptions: number[] = [5, 10, 25, 50];

  private readonly textoAlcance: Record<string, string> = {
    BODEGA: 'Toda la bodega',
    CATEGORIA: 'Por categorías',
    SUBCATEGORIA: 'Por subcategorías'
  };

  @ViewChild(MatPaginator) paginator!: MatPaginator;

  constructor(
    private service: InventariofisicoService,
    private router: Router,
    private listState: InventariofisicoListStateService,
    private notificacion: NotificacionesService,
    private dialog: MatDialog
  ) { }

  ngOnInit() {
    // Restaura el filtro/pagina donde haya quedado la ultima vez.
    this.buscadorControl.setValue(this.listState.texto, { emitEvent: false });
    this.paginaActual = this.listState.page;
    this.pageSize = this.listState.size;

    this.cargarLista();

    // Espera a que el usuario deje de escribir antes de consultar el backend.
    this.buscadorControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(() => {
      this.paginaActual = 0; // toda busqueda nueva vuelve a la primera pagina
      this.cargarLista();
    });
  }

  cargarLista() {
    const texto = this.buscadorControl.value?.trim() || undefined;

    // Recuerda el estado actual para cuando se vuelva a esta lista mas adelante.
    this.listState.texto = texto || '';
    this.listState.page = this.paginaActual;
    this.listState.size = this.pageSize;

    this.service.listPaginacion(this.paginaActual, this.pageSize, texto).subscribe(data => {
      this.lista_inventarios = data.content;
      this.totalRegistros = data.totalElements;
      this.dataSource = new MatTableDataSource<InventarioFisicoListView>(this.lista_inventarios);
    });
  }

  cambiarPagina(event: PageEvent) {
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;
    this.cargarLista();
  }

  alcanceTexto(tipo: string): string {
    return this.textoAlcance[tipo] ?? tipo;
  }

  visualizarInventario(id: number): void {
    this.router.navigate(['/inventariofisico/view', id]);
  }

  irCargaResultado(id: number): void {
    this.router.navigate(['/cargaresultado'], { queryParams: { inventario: id } });
  }

  //Eliminar (ABIERTO o CONTADO, no CERRADO; previa confirmacion del usuario)
  eliminarInventario(inventario: InventarioFisicoListView): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '350px',
      data: {
        titulo: 'Eliminar inventario',
        mensaje: `¿Seguro que deseas eliminar el inventario N° ${inventario.nroDocum}? Se pierde la foto de stock, la asignación de equipos y los conteos cargados.`
      }
    });

    dialogRef.afterClosed().subscribe(confirmado => {
      if (!confirmado) {
        return;
      }
      this.service.delete(inventario.idTrans).subscribe(() => {
        this.notificacion.showSuccess('Inventario eliminado con éxito!');
        this.cargarLista();
      });
    });
  }

}
