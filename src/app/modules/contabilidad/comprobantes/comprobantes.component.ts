import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { Router, RouterModule } from '@angular/router';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatDialog } from '@angular/material/dialog';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, merge } from 'rxjs';
import { ComprobanteView } from '../../../core/models/Contabilidad/ComprobanteView';
import { TipoManualCombo } from '../../../core/interfaces/Contabilidad/TipoManualCombo';
import { ComprobantesService } from '../../../core/services/Contabilidad/comprobantes.service';
import { ComprobantesListStateService } from '../../../core/services/Contabilidad/comprobantes-list-state.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';
import { DialogEliminarComprobanteComponent } from './dialog-eliminar-comprobante/dialog-eliminar-comprobante.component';
import { formatoFechaApi } from './fecha-api';
import { formatearImporte } from 'src/app/core/utils/importe';
import { BotonImprimirComponent } from 'src/app/modules/resources/boton-imprimir/boton-imprimir.component';
import { ComprobanteReporteService } from 'src/app/core/reports/Contabilidad/comprobante-reporte.service';

// Codigo del formulario en md_menu (matriz de permisos)
const MENU_CODIGO = 'CON_COMP';

@Component({
  selector: 'cont-comprobantes',
  imports: [modules_depencias, RouterModule, ReactiveFormsModule, MatDatepickerModule, MatTooltipModule, BotonImprimirComponent],
  templateUrl: './comprobantes.component.html',
  styleUrl: './comprobantes.component.scss'
})
export class ComprobanteListComponent {

  lista: ComprobanteView[] = [];
  dataSource!: MatTableDataSource<ComprobanteView>;
  Columnas: string[] = ['comprobante', 'fecha', 'referencia', 'total', 'usuario', 'ultima', 'actions'];
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  buscadorControl = new FormControl('');
  tipoControl = new FormControl<number | null>(null);
  desdeControl = new FormControl<Date | null>(null);
  hastaControl = new FormControl<Date | null>(null);
  tipos: TipoManualCombo[] = [];

  totalRegistros: number = 0;
  paginaActual: number = 0;
  pageSize: number = 10;
  pageSizeOptions: number[] = [5, 10, 25, 50];

  puedeCrear = false;
  puedeEditar = false;
  puedeEliminar = false;

  constructor(
    private service: ComprobantesService,
    private notificacion: NotificacionesService,
    private router: Router,
    private listState: ComprobantesListStateService,
    private permisosState: PermisosStateService,
    private dialog: MatDialog,
    private reporte: ComprobanteReporteService
  ) { }

  /** Referencia estable para el boton Imprimir (no debe ser una funcion nueva en cada ciclo). */
  generarReporte = (idTrans: number): Promise<string> => this.reporte.generarUrl(idTrans);

  ngOnInit() {
    this.permisosState.cargar().subscribe(() => {
      this.puedeCrear = this.permisosState.tienePermiso(MENU_CODIGO, 'CREAR');
      this.puedeEditar = this.permisosState.tienePermiso(MENU_CODIGO, 'EDITAR');
      this.puedeEliminar = this.permisosState.tienePermiso(MENU_CODIGO, 'ELIMINAR');
    });

    this.service.listTipos().subscribe(data => this.tipos = data);

    // Se restaura lo que el usuario dejo al salir de la lista
    this.buscadorControl.setValue(this.listState.texto, { emitEvent: false });
    this.tipoControl.setValue(this.listState.idTipo, { emitEvent: false });
    this.desdeControl.setValue(this.listState.desde, { emitEvent: false });
    this.hastaControl.setValue(this.listState.hasta, { emitEvent: false });
    this.paginaActual = this.listState.page;
    this.pageSize = this.listState.size;

    this.cargar();

    this.buscadorControl.valueChanges.pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(() => this.nuevaBusqueda());
    merge(this.tipoControl.valueChanges, this.desdeControl.valueChanges, this.hastaControl.valueChanges)
      .subscribe(() => this.nuevaBusqueda());
  }

  /** 1234567.5 -> "1.234.567,50" */
  formatear(valor: number): string {
    return formatearImporte(valor);
  }

  private nuevaBusqueda(): void {
    this.paginaActual = 0;
    this.cargar();
  }

  cargar() {
    const texto = this.buscadorControl.value?.trim() || undefined;

    this.listState.texto = texto || '';
    this.listState.idTipo = this.tipoControl.value;
    this.listState.desde = this.desdeControl.value;
    this.listState.hasta = this.hastaControl.value;
    this.listState.page = this.paginaActual;
    this.listState.size = this.pageSize;

    this.service.listPaginacion(
      this.paginaActual, this.pageSize, texto, this.tipoControl.value,
      formatoFechaApi(this.desdeControl.value), formatoFechaApi(this.hastaControl.value)
    ).subscribe(data => {
      this.lista = data.content;
      this.totalRegistros = data.totalElements;
      this.dataSource = new MatTableDataSource<ComprobanteView>(this.lista);
    });
  }

  cambiarPagina(event: PageEvent) {
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;
    this.cargar();
  }

  editar(id: number): void {
    this.router.navigate(['/comprobantescontables/edit', id]);
  }

  visualizar(id: number): void {
    this.router.navigate(['/comprobantescontables/view', id]);
  }

  eliminar(fila: ComprobanteView): void {
    const dialogRef = this.dialog.open(DialogEliminarComprobanteComponent, {
      width: '460px',
      data: { comprobante: `${fila.tipoComprobante} ${fila.nroComprobante}` }
    });

    dialogRef.afterClosed().subscribe(motivo => {
      if (!motivo) {
        return;
      }
      this.service.eliminar(fila.idTrans, motivo).subscribe({
        next: () => {
          this.notificacion.showSuccess('Comprobante eliminado con éxito!');
          this.cargar();
        },
        error: (err) => this.notificacion.showError(err.error?.message || 'No se pudo eliminar el comprobante.')
      });
    });
  }

}
