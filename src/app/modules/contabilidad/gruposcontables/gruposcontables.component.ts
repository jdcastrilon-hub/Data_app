import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { Router, RouterModule } from '@angular/router';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { GrupoContableView } from '../../../core/models/Contabilidad/GrupoContableView';
import { GrupoContableService } from '../../../core/services/Contabilidad/gruposcontables.service';
import { GrupoContableListStateService } from '../../../core/services/Contabilidad/gruposcontables-list-state.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { ConfirmDialogComponent } from 'src/app/modules/resources/confirm-dialog/confirm-dialog.component';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';

// Codigo del formulario en md_menu (matriz de permisos)
const MENU_CODIGO = 'CON_GRUPO';

@Component({
  selector: 'cont-gruposcontables',
  imports: [modules_depencias, RouterModule, ReactiveFormsModule],
  templateUrl: './gruposcontables.component.html',
  styleUrl: './gruposcontables.component.scss'
})
export class GrupoContableListComponent {

  lista: GrupoContableView[] = [];
  dataSource!: MatTableDataSource<GrupoContableView>;
  Columnas: string[] = ['codigo', 'nombre', 'estado', 'fecha', 'actions'];
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  buscadorControl = new FormControl('');

  totalRegistros: number = 0;
  paginaActual: number = 0;
  pageSize: number = 10;
  pageSizeOptions: number[] = [5, 10, 25, 50];

  puedeCrear = false;
  puedeEditar = false;
  puedeEliminar = false;

  constructor(
    private service: GrupoContableService,
    private notificacion: NotificacionesService,
    private router: Router,
    private listState: GrupoContableListStateService,
    private permisosState: PermisosStateService,
    private dialog: MatDialog
  ) { }

  ngOnInit() {
    this.permisosState.cargar().subscribe(() => {
      this.puedeCrear = this.permisosState.tienePermiso(MENU_CODIGO, 'CREAR');
      this.puedeEditar = this.permisosState.tienePermiso(MENU_CODIGO, 'EDITAR');
      this.puedeEliminar = this.permisosState.tienePermiso(MENU_CODIGO, 'ELIMINAR');
    });

    this.buscadorControl.setValue(this.listState.texto, { emitEvent: false });
    this.paginaActual = this.listState.page;
    this.pageSize = this.listState.size;

    this.cargar();

    this.buscadorControl.valueChanges.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(() => {
      this.paginaActual = 0;
      this.cargar();
    });
  }

  cargar() {
    const texto = this.buscadorControl.value?.trim() || undefined;

    this.listState.texto = texto || '';
    this.listState.page = this.paginaActual;
    this.listState.size = this.pageSize;

    this.service.listPaginacion(this.paginaActual, this.pageSize, texto).subscribe(data => {
      this.lista = data.content;
      this.totalRegistros = data.totalElements;
      this.dataSource = new MatTableDataSource<GrupoContableView>(this.lista);
    });
  }

  cambiarPagina(event: PageEvent) {
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;
    this.cargar();
  }

  editar(id: number): void {
    this.router.navigate(['/gruposcontables/edit', id]);
  }

  visualizar(id: number): void {
    this.router.navigate(['/gruposcontables/view', id]);
  }

  eliminar(id: number): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '350px',
      data: {
        titulo: 'Eliminar grupo contable',
        mensaje: '¿Seguro que deseas eliminar este registro? Esta acción no se puede deshacer.'
      }
    });

    dialogRef.afterClosed().subscribe(confirmado => {
      if (!confirmado) {
        return;
      }
      this.service.delete(id).subscribe(() => {
        this.notificacion.showSuccess('Registro eliminado con éxito!');
        this.cargar();
      });
    });
  }

}
