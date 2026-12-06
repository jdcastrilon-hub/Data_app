import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output, SimpleChanges, ViewChild, inject } from '@angular/core';
import { FlexLayoutModule } from '@angular/flex-layout';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTable, MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ValoracionDisponible } from 'src/app/core/interfaces/Bodega/ValoracionDisponible';
import { MonitorstockService } from 'src/app/core/services/Bodega/monitorstock.service';
import { ModalHistorialCostoComponent } from 'src/app/modules/compras/monitorcompras/vistacostos/modal-historial-costo/modal-historial-costo.component';
import { ModalHistorialPrecioComponent } from 'src/app/modules/Comercial/monitoroperaciones/vistaprecios/modal-historial-precio/modal-historial-precio.component';
import { ModalMovimientosComponent } from '../../vistainventario/modal-movimientos/modal-movimientos.component';
import { PermisosInformesService } from 'src/app/core/services/core/permisos-informes.service';

// Se guardan las columnas OCULTAS (no las visibles): asi una columna nueva aparece por defecto
// y no queda escondida por una preferencia guardada antes de que existiera.
const STORAGE_KEY_COLUMNAS_OCULTAS = 'monitorstock_vistavaloracion_columnas_ocultas';
// Preferencia anterior (columnas visibles) y las columnas que existian entonces, para migrarla una vez.
const STORAGE_KEY_COLUMNAS_VISIBLES_ANTERIOR = 'monitorstock_vistavaloracion_columnas';
const COLUMNAS_ANTERIORES = ['negocio', 'bodega', 'categoria', 'subcategoria', 'articulo', 'nombre', 'unidad', 'cantidad', 'costounitario', 'valortotal'];

@Component({
  selector: 'vistavaloracion',
  standalone: true,
  imports: [CommonModule, MatTableModule, FlexLayoutModule, MatPaginatorModule, MatIconModule, MatTooltipModule, MatButtonModule, MatMenuModule, MatCheckboxModule, MatProgressSpinnerModule],
  templateUrl: './vista-valoracion.component.html',
  styleUrl: './vista-valoracion.component.scss'
})
export class VistaValoracionComponent {

  // El servidor valida igual: esto solo oculta lo que el usuario no puede usar
  private readonly permisosInformes = inject(PermisosInformesService);
  readonly puedeExportar = this.permisosInformes.puede('REP_VALORACION', 'EXPORTAR');
  readonly puedeKardex = this.permisosInformes.puede('REP_VALORACION', 'KARDEX');
  readonly puedeHistorialCosto = this.permisosInformes.puede('REP_VALORACION', 'HISTORIAL_COSTO');
  readonly puedeHistorialPrecio = this.permisosInformes.puede('REP_VALORACION', 'HISTORIAL_PRECIO');

  @Input() datos: any[] = [];
  @Input() totalRegistros: number = 0;
  @Input() pageSize: number = 5;
  @Input() filtrosActuales: any;
  @Input() cargando: boolean = false;
  @Output() paginacion = new EventEmitter<PageEvent>();

  exportando = false;

  // Columnas que el usuario puede mostrar/ocultar (position y acciones siempre se ven)
  columnasConfigurables: { clave: string, label: string }[] = [
    { clave: 'negocio', label: 'Negocio' },
    { clave: 'bodega', label: 'Bodega' },
    { clave: 'categoria', label: 'Categoria' },
    { clave: 'subcategoria', label: 'Sub Categoria' },
    { clave: 'articulo', label: 'Articulo' },
    { clave: 'nombre', label: 'Descripcion' },
    { clave: 'unidad', label: 'Unidad' },
    { clave: 'cantidad', label: 'Cantidad' },
    { clave: 'costounitario', label: 'Costo Unitario' },
    { clave: 'preciosiniva', label: 'Precio sin IVA' },
    { clave: 'precioconiva', label: 'Precio con IVA' },
    { clave: 'utilidadunitaria', label: 'Utilidad Unit.' },
    { clave: 'porcutilidad', label: '% Utilidad' },
  ];
  columnasVisibles: Set<string> = new Set(this.columnasConfigurables.map(c => c.clave));

  displayedColumns: string[] = [];
  pageSizeOptions: number[] = [50, 100, 200, 300];
  dataSource!: MatTableDataSource<ValoracionDisponible>;

  @ViewChild(MatTable) table!: MatTable<any>;

  constructor(private dialog: MatDialog, private service: MonitorstockService) { }

  ngOnInit() {
    this.cargarColumnasGuardadas();
    this.ValidarColumnas();
    this.dataSource = new MatTableDataSource<ValoracionDisponible>([]);
  }

  cargarColumnasGuardadas(): void {
    try {
      let ocultas: string[] | null = null;
      const guardadas = localStorage.getItem(STORAGE_KEY_COLUMNAS_OCULTAS);
      if (guardadas) {
        ocultas = JSON.parse(guardadas);
      } else {
        const anteriores = localStorage.getItem(STORAGE_KEY_COLUMNAS_VISIBLES_ANTERIOR);
        if (anteriores) {
          const visibles: string[] = JSON.parse(anteriores);
          ocultas = COLUMNAS_ANTERIORES.filter(clave => !visibles.includes(clave));
        }
      }
      if (ocultas) {
        ocultas.forEach(clave => this.columnasVisibles.delete(clave));
      }
    } catch {
      // Sin acceso a localStorage (o dato corrupto): se muestran todas las columnas.
    }
  }

  private guardarColumnas(): void {
    const ocultas = this.columnasConfigurables.map(c => c.clave).filter(clave => !this.columnasVisibles.has(clave));
    try {
      localStorage.setItem(STORAGE_KEY_COLUMNAS_OCULTAS, JSON.stringify(ocultas));
    } catch {
      // La preferencia es solo una comodidad: si no se puede guardar, la pantalla sigue funcionando.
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
    this.guardarColumnas();
    this.ValidarColumnas();
  }

  ValidarColumnas() {
    const configurablesVisibles = this.columnasConfigurables
      .map(c => c.clave)
      .filter(clave => this.columnasVisibles.has(clave));
    this.displayedColumns = ['position', ...configurablesVisibles, ...(this.puedeKardex || this.puedeHistorialCosto || this.puedeHistorialPrecio ? ['acciones'] : [])];
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['datos'] && this.dataSource) {
      this.dataSource.data = this.datos || [];
      if (this.table) {
        this.table.renderRows();
      }
    }
  }

  cambioPagina(event: PageEvent) {
    this.paginacion.emit(event);
  }

  // Las tres acciones son de solo lectura: el ajuste de costo y de precio sigue en su reporte original.
  abrirMovimientos(fila: ValoracionDisponible): void {
    this.dialog.open(ModalMovimientosComponent, {
      width: '70%',
      data: {
        idArticulo: fila.idarticulo,
        idCodBarra: 0,
        codArticulo: fila.codarticulo,
        nomArticulo: fila.nomarticulo,
        idBodega: fila.idbodega,
        nomBodega: fila.bodega,
        saldo: fila.cantidad
      }
    });
  }

  abrirHistorialCosto(fila: ValoracionDisponible): void {
    this.dialog.open(ModalHistorialCostoComponent, {
      width: '70%',
      data: {
        idArticulo: fila.idarticulo,
        idBodega: fila.idbodega,
        nomBodega: fila.bodega,
        codArticulo: fila.codarticulo,
        nomArticulo: fila.nomarticulo
      }
    });
  }

  abrirHistorialPrecio(fila: ValoracionDisponible): void {
    this.dialog.open(ModalHistorialPrecioComponent, {
      width: '70%',
      data: {
        idArticulo: fila.idarticulo,
        idLista: fila.idlista,
        codArticulo: fila.codarticulo,
        nomArticulo: fila.nomarticulo
      }
    });
  }

  exportarExcel(): void {
    this.exportando = true;
    this.service.exportarValoracion(this.filtrosActuales || {}).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = 'valoracion.xlsx';
        enlace.click();
        window.URL.revokeObjectURL(url);
        this.exportando = false;
      },
      error: (err) => {
        console.error('Error exportando valoracion', err);
        this.exportando = false;
      }
    });
  }

}
