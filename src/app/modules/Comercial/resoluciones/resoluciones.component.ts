import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from 'src/app/modules/dependencias/modules_depencias.module';
import { Router, RouterModule } from '@angular/router';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { ResolucionesService } from 'src/app/core/services/Ventas/resoluciones.service';
import { ResolucionesListStateService } from 'src/app/core/services/Ventas/resoluciones-list-state.service';
import { ResolucionListView } from 'src/app/core/interfaces/Comercial/ResolucionListView';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { ConfirmDialogComponent } from 'src/app/modules/resources/confirm-dialog/confirm-dialog.component';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';

// Codigo del formulario en md_menu (matriz de permisos)
const MENU_CODIGO = 'VEN_RESOL';

@Component({
  selector: 'app-resoluciones',
  imports: [modules_depencias, RouterModule, ReactiveFormsModule],
  templateUrl: './resoluciones.component.html',
  styleUrl: './resoluciones.component.scss'
})
export class ResolucionesComponent {

  lista_resoluciones: ResolucionListView[] = [];
  dataSource!: MatTableDataSource<ResolucionListView>;
  displayedColumns: string[] = ['clase', 'prefijo', 'resolucion', 'sucursal', 'rango', 'vigencia', 'siguiente', 'restantes', 'enlace', 'estado', 'actions'];
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  //Buscador (filtra por prefijo o numero de resolucion en el backend)
  buscadorControl = new FormControl('');

  totalRegistros: number = 0;
  paginaActual: number = 0;
  pageSize: number = 15;
  pageSizeOptions: number[] = [5, 10, 25, 50];

  puedeCrear = false;
  puedeEditar = false;
  puedeEliminar = false;

  constructor(
    private service: ResolucionesService,
    private notificacion: NotificacionesService,
    private router: Router,
    private listState: ResolucionesListStateService,
    private permisosState: PermisosStateService,
    private dialog: MatDialog
  ) { }

  ngOnInit() {
    this.permisosState.cargar().subscribe(() => {
      this.puedeCrear = this.permisosState.tienePermiso(MENU_CODIGO, 'CREAR');
      this.puedeEditar = this.permisosState.tienePermiso(MENU_CODIGO, 'EDITAR');
      this.puedeEliminar = this.permisosState.tienePermiso(MENU_CODIGO, 'ELIMINAR');
    });

    // Restaura el filtro/pagina donde haya quedado la ultima vez.
    this.buscadorControl.setValue(this.listState.texto, { emitEvent: false });
    this.paginaActual = this.listState.page;
    this.pageSize = this.listState.size;

    this.cargarResolucionesPaginadas();

    // Espera a que el usuario deje de escribir antes de consultar el backend.
    this.buscadorControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(() => {
      this.paginaActual = 0; // toda busqueda nueva vuelve a la primera pagina
      this.cargarResolucionesPaginadas();
    });
  }

  cargarResolucionesPaginadas() {
    const texto = this.buscadorControl.value?.trim() || undefined;

    this.listState.texto = texto || '';
    this.listState.page = this.paginaActual;
    this.listState.size = this.pageSize;

    this.service.listPaginacion(this.paginaActual, this.pageSize, texto).subscribe(data => {
      this.lista_resoluciones = data.content;
      this.totalRegistros = data.totalElements;
      this.dataSource = new MatTableDataSource<ResolucionListView>(this.lista_resoluciones);
    });
  }

  cambiarPagina(event: PageEvent) {
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;
    this.cargarResolucionesPaginadas();
  }

  editarResolucion(id: number): void {
    this.router.navigate(['/resoluciones/edit', id]);
  }

  visualizarResolucion(id: number): void {
    this.router.navigate(['/resoluciones/view', id]);
  }

  eliminarResolucion(id: number): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '350px',
      data: {
        titulo: 'Eliminar resolución',
        mensaje: '¿Seguro que deseas eliminar esta resolución? Solo es posible si no tiene documentos emitidos.'
      }
    });

    dialogRef.afterClosed().subscribe(confirmado => {
      if (!confirmado) {
        return;
      }
      this.service.delete(id).subscribe(() => {
        this.notificacion.showSuccess('Resolución eliminada con exito!');
        this.cargarResolucionesPaginadas();
      });
    });
  }
}
