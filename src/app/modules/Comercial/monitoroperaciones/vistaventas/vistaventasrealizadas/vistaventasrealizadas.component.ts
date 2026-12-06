import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild, inject } from '@angular/core';
import { FlexLayoutModule } from '@angular/flex-layout';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatButtonModule } from '@angular/material/button';
import { MatTable, MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MonitoroperacionesService } from 'src/app/core/services/Ventas/monitoroperaciones.service';
import { MatDialog } from '@angular/material/dialog';
import { MonitorDetalleVentasRealizadas } from 'src/app/core/interfaces/Comercial/MonitorDetalleVentasRealizadas';
import { FacturacionElectronicaService } from 'src/app/core/services/Ventas/facturacion-electronica.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';
import { ChipEstadoDianComponent } from 'src/app/modules/Comercial/resources/chip-estado-dian/chip-estado-dian.component';
import { FormVentaDialogData } from 'src/app/core/interfaces/Comercial/FormVentaDialogData';
import { FormVentaDirectaComponent } from 'src/app/modules/Comercial/venta-directa/form-venta-directa/form-venta-directa.component';
import { FormVentaposComponent } from 'src/app/modules/Comercial/venta-pos/venta-pos/form-ventapos/form-ventapos.component';
import { PermisosInformesService } from 'src/app/core/services/core/permisos-informes.service';

const STORAGE_KEY_COLUMNAS = 'monitoroperaciones_vistaventas_columnas';
const STORAGE_KEY_DIAN_INCLUIDA = 'monitoroperaciones_vistaventas_dian_incluida';

@Component({
  selector: 'vistaventasrealizadas',
  standalone: true,
  imports: [CommonModule, MatTableModule, FlexLayoutModule, MatPaginatorModule, MatIconModule, MatTooltipModule, MatProgressSpinnerModule, MatButtonModule, MatMenuModule, MatCheckboxModule, ChipEstadoDianComponent],
  templateUrl: './vistaventasrealizadas.component.html',
  styleUrl: './vistaventasrealizadas.component.scss'
})
export class VistaventasrealizadasComponent implements OnChanges {

  // El servidor valida igual: esto solo oculta lo que el usuario no puede usar
  private readonly permisosInformes = inject(PermisosInformesService);
  // Dentro del reporte de turnos lo decide el permiso de ese reporte, por eso se puede indicar desde fuera
  @Input() puedeVerFactura = this.permisosInformes.puede('REP_VENTAS', 'VER_FACTURA');

  @Input() datos: any[] = [];
  @Input() totalRegistros: number = 0;
  @Input() pageSize: number = 5;
  @Input() filtrosActuales: any;
  @Output() paginacion = new EventEmitter<PageEvent>();
  // Se pidio reenviar una factura: el monitor vuelve a consultar para mostrar el estado nuevo
  @Output() reenviado = new EventEmitter<void>();

  // Columnas que el usuario puede mostrar/ocultar (position siempre se ve)
  columnasConfigurables: { clave: string, label: string }[] = [
    { clave: 'sucursal', label: 'Sucursal' },
    { clave: 'documento', label: 'Documento' },
    { clave: 'factura', label: 'Factura' },
    { clave: 'dian', label: 'Estado DIAN' },
    { clave: 'fecha', label: 'Fecha' },
    { clave: 'cliente', label: 'Cliente' },
    { clave: 'caja', label: 'Caja' },
    { clave: 'importe', label: 'Importe' },
  ];
  columnasVisibles: Set<string> = new Set(this.columnasConfigurables.map(c => c.clave));

  displayedColumns: string[] = [];
  pageSizeOptions: number[] = [50, 100, 200, 300];
  dataSource!: MatTableDataSource<MonitorDetalleVentasRealizadas>;

  @ViewChild(MatTable) table!: MatTable<any>;

  // Quien puede editar la venta (POS o directa) puede pedir que se reenvie su factura electronica
  private permisoEditar: { pos: boolean; directa: boolean } = { pos: false, directa: false };
  reenviando = new Set<number>();
  exportando = false;

  constructor(
    private dialog: MatDialog,
    private feService: FacturacionElectronicaService,
    private notificacion: NotificacionesService,
    private permisosState: PermisosStateService,
    private monitorService: MonitoroperacionesService
  ) { }

  ngOnInit() {
    this.permisosState.cargar().subscribe(() => {
      this.permisoEditar = {
        pos: this.permisosState.tienePermiso('VEN_POS', 'EDITAR'),
        directa: this.permisosState.tienePermiso('VEN_DIRECT', 'EDITAR')
      };
    });
    this.cargarColumnasGuardadas();
    this.ValidarColumnas();
    this.dataSource = new MatTableDataSource<MonitorDetalleVentasRealizadas>([]);
  }

  cargarColumnasGuardadas(): void {
    const guardadas = localStorage.getItem(STORAGE_KEY_COLUMNAS);
    if (guardadas) {
      this.columnasVisibles = new Set(JSON.parse(guardadas));
      // Columna «Estado DIAN» nueva: a quien ya tenia columnas guardadas se le muestra una sola vez (despues respeta lo que elija)
      if (!localStorage.getItem(STORAGE_KEY_DIAN_INCLUIDA)) {
        this.columnasVisibles.add('dian');
        localStorage.setItem(STORAGE_KEY_COLUMNAS, JSON.stringify([...this.columnasVisibles]));
        localStorage.setItem(STORAGE_KEY_DIAN_INCLUIDA, '1');
      }
    }
  }

  esVisible(clave: string): boolean {
    return this.columnasVisibles.has(clave);
  }

  toggleColumna(clave: string): void {
    if (this.columnasVisibles.has(clave)) {
      this.columnasVisibles.delete(clave);
    } else {
      this.columnasVisibles.add(clave);
    }
    localStorage.setItem(STORAGE_KEY_COLUMNAS, JSON.stringify([...this.columnasVisibles]));
    this.ValidarColumnas();
  }

  ValidarColumnas() {
    const configurablesVisibles = this.columnasConfigurables
      .map(c => c.clave)
      .filter(clave => this.columnasVisibles.has(clave));
    this.displayedColumns = ['position', ...configurablesVisibles, 'acciones'];
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['datos'] && this.dataSource) {
      this.dataSource.data = this.datos || [];
      if (this.table) {
        this.table.renderRows();
      }
    }
  }

  // ---- Estado DIAN (el chip es compartido: ver ChipEstadoDianComponent)
  puedeReenviar(venta: MonitorDetalleVentasRealizadas): boolean {
    if (!venta.dian?.reenviable || this.reenviando.has(venta.id_trans)) {
      return false;
    }
    return venta.vista === 'VentaPOS' ? this.permisoEditar.pos : this.permisoEditar.directa;
  }

  reenviar(venta: MonitorDetalleVentasRealizadas): void {
    this.reenviando.add(venta.id_trans);
    this.feService.reenviar(venta.id_trans).subscribe({
      next: () => {
        this.notificacion.showSuccess('La factura se está reenviando.');
        this.reenviado.emit();
        // El envio ocurre en segundo plano: se vuelve a consultar unos segundos despues para ver el resultado
        setTimeout(() => { this.reenviando.delete(venta.id_trans); this.reenviado.emit(); }, 5000);
      },
      // El interceptor ya muestra el mensaje del servidor.
      error: () => this.reenviando.delete(venta.id_trans)
    });
  }

  // El Excel lleva todas las ventas de los filtros consultados (no solo la pagina visible).
  // Solo aplica cuando el listado viene del informe con filtros (no en el detalle de un turno).
  get puedeExportar(): boolean {
    return this.permisosInformes.puede('REP_VENTAS', 'EXPORTAR')
      && !!this.filtrosActuales && this.totalRegistros > 0;
  }

  exportarExcel(): void {
    this.exportando = true;
    this.monitorService.exportarVentasRealizadas(this.filtrosActuales).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = 'ventas_realizadas.xlsx';
        enlace.click();
        window.URL.revokeObjectURL(url);
        this.exportando = false;
      },
      // El interceptor ya muestra el mensaje del servidor.
      error: () => { this.exportando = false; }
    });
  }

  cambioPagina(event: PageEvent) {
    this.paginacion.emit(event);
  }

  // Abre el mismo formulario donde se hizo la venta (POS o venta directa, segun su vista), en
  // modo consulta, como modal encima del monitor: el monitor no se destruye, asi que conserva
  // filtros, pagina y resultados al cerrar.
  abrirDetalle(venta: MonitorDetalleVentasRealizadas): void {
    const data: FormVentaDialogData = { idTrans: venta.id_trans };
    const config = { width: '1300px', maxWidth: '95vw', height: '85vh', autoFocus: false, data };
    if (venta.vista === 'VentaPOS') {
      this.dialog.open(FormVentaposComponent, config);
    } else {
      this.dialog.open(FormVentaDirectaComponent, config);
    }
  }
}
