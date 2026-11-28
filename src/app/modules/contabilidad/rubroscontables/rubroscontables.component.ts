import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { Router, RouterModule } from '@angular/router';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { RubroContableView } from '../../../core/models/Contabilidad/RubroContableView';
import { RubroContableService } from '../../../core/services/Contabilidad/rubroscontables.service';
import { RubroContableListStateService } from '../../../core/services/Contabilidad/rubroscontables-list-state.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { ConfirmDialogComponent } from 'src/app/modules/resources/confirm-dialog/confirm-dialog.component';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';

// Codigo del formulario en md_menu (matriz de permisos)
const MENU_CODIGO = 'CON_RUB';

@Component({
  selector: 'cont-rubroscontables',
  imports: [modules_depencias, RouterModule, ReactiveFormsModule],
  templateUrl: './rubroscontables.component.html',
  styleUrl: './rubroscontables.component.scss'
})
export class RubroContableListComponent {

  lista: RubroContableView[] = [];
  dataSource!: MatTableDataSource<RubroContableView>;
  Columnas: string[] = ['codigo', 'nombre', 'estadoFinanciero', 'orden', 'estado', 'fecha', 'actions'];
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  buscadorControl = new FormControl('');

  totalRegistros: number = 0;
  paginaActual: number = 0;
  pageSize: number = 10;
  pageSizeOptions: number[] = [5, 10, 25, 50];

  puedeCrear = false;
  puedeEditar = false;
  puedeEliminar = false;

  private etiquetas: Record<string, string> = {'CLIENTE': 'Cliente', 'PROVEEDOR': 'Proveedor', 'EMPLEADO': 'Empleado', 'CUALQUIERA': 'Cualquiera', 'DISPONIBLE': 'Disponible', 'DEUDORES': 'Deudores', 'ACREEDORES': 'Acreedores', 'IMPUESTOS': 'Impuestos', 'BIENES': 'Bienes', 'IMPUTACION': 'Imputación directa', 'ACTIVO': 'Activo', 'INVENTARIO': 'Inventario', 'ACTIVO_FIJO': 'Activo fijo', 'PASIVO': 'Pasivo', 'PATRIMONIO': 'Patrimonio', 'INGRESO': 'Ingreso', 'GASTO': 'Gasto', 'COSTO': 'Costo', 'ORDEN': 'Cuentas de orden', 'NOCONTABLE': 'No contable', 'D': 'Débito (D)', 'C': 'Crédito (C)', 'BALANCE': 'Balance', 'RESULTADOS': 'Resultados', 'SISTEMA': 'Sistema', 'MANUAL': 'Manual'};

  etiqueta(valor?: string | null): string {
    return valor ? (this.etiquetas[valor] ?? valor) : '-';
  }

  constructor(
    private service: RubroContableService,
    private notificacion: NotificacionesService,
    private router: Router,
    private listState: RubroContableListStateService,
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
      this.dataSource = new MatTableDataSource<RubroContableView>(this.lista);
    });
  }

  cambiarPagina(event: PageEvent) {
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;
    this.cargar();
  }

  editar(id: number): void {
    this.router.navigate(['/rubroscontables/edit', id]);
  }

  visualizar(id: number): void {
    this.router.navigate(['/rubroscontables/view', id]);
  }

  eliminar(id: number): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '350px',
      data: {
        titulo: 'Eliminar rubro',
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
