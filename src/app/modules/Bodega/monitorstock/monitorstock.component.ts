import { Component, inject } from '@angular/core';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormBuilder, FormsModule } from '@angular/forms';
import { MonitorstockService } from 'src/app/core/services/Bodega/monitorstock.service';
import { PageEvent } from '@angular/material/paginator';
import { FiltrostockComponent } from './vistainventario/filtrostock/filtrostock.component';
import { KpistockComponent } from './vistainventario/kpistock/kpistock.component';
import { MonitorStockDisponibleVista1 } from 'src/app/core/interfaces/Bodega/MonitorStockDisponibleVista1';
import { VistaInventarioComponent } from './vistainventario/vista-inventario/vista-inventario.component';
import { MonitorStockFiltroInventario } from 'src/app/core/interfaces/Bodega/MonitorStockFiltroInventario';
import { FiltrosvaloracionComponent } from './vistavaloracion/filtrosvaloracion/filtrosvaloracion.component';
import { VistaValoracionComponent } from './vistavaloracion/vista-valoracion/vista-valoracion.component';
import { ValoracionDisponible } from 'src/app/core/interfaces/Bodega/ValoracionDisponible';
import { FiltrosstockminimoComponent } from './vistastockminimo/filtrosstockminimo/filtrosstockminimo.component';
import { VistaStockminimoComponent } from './vistastockminimo/vista-stockminimo/vista-stockminimo.component';
import { StockMinimoDisponible } from 'src/app/core/interfaces/Bodega/StockMinimoDisponible';
import { FiltrosvencimientosComponent } from './vistavencimientos/filtrosvencimientos/filtrosvencimientos.component';
import { VistaVencimientosComponent } from './vistavencimientos/vista-vencimientos/vista-vencimientos.component';
import { LoteVencimiento } from 'src/app/core/interfaces/Bodega/LoteVencimiento';
import { PanelPlegableComponent } from 'src/app/modules/resources/panel-plegable/panel-plegable.component';
import { OpcionInforme, PermisosInformesService } from 'src/app/core/services/core/permisos-informes.service';
import { SinInformesComponent } from 'src/app/modules/resources/sin-informes/sin-informes.component';

const INFORMES: OpcionInforme[] = [
  { valor: 'inventario', codigo: 'REP_INVENTARIO', etiqueta: '📦 Inventario' },
  { valor: 'valoracion', codigo: 'REP_VALORACION', etiqueta: '💰 Valoración de Inventario' },
  { valor: 'stockminimo', codigo: 'REP_STOCK_MINIMO', etiqueta: '⚠️ Stock Mínimo' },
  { valor: 'vencimientos', codigo: 'REP_VENCIMIENTOS', etiqueta: '⏳ Vencimientos Próximos' },
];

@Component({
  selector: 'app-monitorstock',
  imports: [SinInformesComponent, modules_depencias, RouterModule, FormsModule, FiltrostockComponent, KpistockComponent, VistaInventarioComponent,
    FiltrosvaloracionComponent, VistaValoracionComponent, FiltrosstockminimoComponent, VistaStockminimoComponent,
    FiltrosvencimientosComponent, VistaVencimientosComponent, PanelPlegableComponent],
  templateUrl: './monitorstock.component.html',
  styleUrl: './monitorstock.component.scss'
})
export class MonitorstockComponent {

  private readonly permisosInformes = inject(PermisosInformesService);
  // Solo los informes que el usuario puede ver
  informes: OpcionInforme[] = [];
  permisosCargados = false;

  //Datos generales de paginacion
  totalRegistros: number = 0;
  paginaActual: number = 0;
  pageSize: number = 50;

  filtrosActuales: any;
  // Evita el parpadeo "sin resultados" -> tabla: mientras la consulta esta en
  // vuelo, lista_* ya se vacio (para no mostrar datos viejos) pero todavia no
  // llego la respuesta real - sin este flag, la vista de resultados no puede
  // distinguir "consulte y no hay nada" de "estoy esperando la respuesta".
  cargando: boolean = false;

  obj_filtros!: MonitorStockFiltroInventario;

  reporteSeleccionado = '';

  // Esto simularía los datos que vendrán de tu API en FastAPI
  kpisData: any = {
    inventario: [],
    valoracion: [],
    stockminimo: [],
    vencimientos: []
  };


  lista_inventario: MonitorStockDisponibleVista1[] = [];
  lista_valoracion: ValoracionDisponible[] = [];
  lista_stockminimo: StockMinimoDisponible[] = [];
  lista_vencimientos: LoteVencimiento[] = [];

  //constructor
  constructor(
    private fb: FormBuilder,
    private service: MonitorstockService,
    private router: Router,
    private route: ActivatedRoute
  ) { }


  ngOnInit(): void {
    this.permisosInformes.opcionesPermitidas(INFORMES).subscribe(opciones => {
      this.informes = opciones;
      this.reporteSeleccionado = opciones[0]?.valor ?? '';
      this.permisosCargados = true;
      if (opciones.length) {
        this.cargarFiltros();
      }
    });
  }

  cargarFiltros() {
    this.service.filtrosvistainventrio().subscribe({
      next: (data) => {
        console.log("respuesta API")
        console.log(data);
        //Cargamos lista de empresas
        this.obj_filtros = data;

      },
      error: (err) => {
        console.error('Error cargando empresas', err);
      }
    });
  }

  // Este método se ejecuta cuando el hijo emite el evento
  ejecutarLogica(filtrosRecibidos: any, event?: PageEvent) {
    this.filtrosActuales = filtrosRecibidos;
    if (event) {
      this.paginaActual = event.pageIndex;
      this.totalRegistros = event.pageSize;
    }
    console.log('Filtros recibidos del hijo:', filtrosRecibidos);
    console.log('Reporte seleccionado actualmente:', this.reporteSeleccionado);

    this.lista_inventario = [];
    this.cargando = true;

    // Aquí es donde llamas a tu servicio de FastAPI
    // Pasando el tipo de reporte y los filtros
    this.service.monitorinventario(this.reporteSeleccionado,
      this.paginaActual,
      this.pageSize,
      filtrosRecibidos)
      .subscribe({
        next: (res) => {
          console.log('Repuesta API:', res);
          this.kpisData[this.reporteSeleccionado] = res.kpis;
          this.lista_inventario = res.detalles;
          this.totalRegistros = res.totalElements;
          this.cargando = false;
        },
        error: (err) => {
          console.error('Error consultando inventario', err);
          this.cargando = false;
        }
      });

  }

  get currentKpis() {
    return this.kpisData[this.reporteSeleccionado] || [];
  }


  manejarPaginacion(event: PageEvent) {
    console.log("manejar paginacion")
    // 1. Actualizamos los valores globales según lo que el usuario eligió en el paginador
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;

    // 2. Disparamos la consulta de nuevo
    // Pasamos los filtros actuales (que deberías tener guardados en una variable)
    this.ejecutarLogica(this.filtrosActuales);
  }

  // Este método se ejecuta cuando el hijo (filtrosvaloracion) emite el evento
  ejecutarLogicaValoracion(filtrosRecibidos: any, event?: PageEvent) {
    this.filtrosActuales = filtrosRecibidos;
    if (event) {
      this.paginaActual = event.pageIndex;
      this.totalRegistros = event.pageSize;
    }

    this.lista_valoracion = [];
    this.cargando = true;

    this.service.monitorvaloracion(this.paginaActual, this.pageSize, filtrosRecibidos)
      .subscribe({
        next: (res) => {
          this.kpisData['valoracion'] = [
            {
              titulo: 'Valor Total de Inventario',
              valor: new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 2 }).format(res.valorTotalInventario),
              icono: 'payments',
              color: '#2e7d32'
            },
            {
              titulo: res.filasSinPrecio > 0 ? `Valor de Venta con IVA (${res.filasSinPrecio} sin precio)` : 'Valor de Venta con IVA',
              valor: new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 2 }).format(res.valorVentaTotal),
              icono: 'sell',
              color: '#6a1b9a'
            },
            {
              titulo: 'Utilidad Total',
              valor: new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 2 }).format(res.utilidadTotal),
              icono: 'trending_up',
              color: res.utilidadTotal < 0 ? '#c62828' : '#ef6c00'
            },
            {
              titulo: 'Numero de Artículos',
              valor: new Intl.NumberFormat('es-CO').format(res.totalElements),
              icono: 'inventory_2',
              color: '#1976d2'
            }
          ];
          this.lista_valoracion = res.detalles;
          this.totalRegistros = res.totalElements;
          this.cargando = false;
        },
        error: (err) => {
          console.error('Error consultando valoración', err);
          this.cargando = false;
        }
      });
  }

  manejarPaginacionValoracion(event: PageEvent) {
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;
    this.ejecutarLogicaValoracion(this.filtrosActuales);
  }

  // Este método se ejecuta cuando el hijo (filtrosstockminimo) emite el evento
  ejecutarLogicaStockMinimo(filtrosRecibidos: any, event?: PageEvent) {
    this.filtrosActuales = filtrosRecibidos;
    if (event) {
      this.paginaActual = event.pageIndex;
      this.totalRegistros = event.pageSize;
    }

    this.lista_stockminimo = [];
    this.cargando = true;

    this.service.monitorstockminimo(this.paginaActual, this.pageSize, filtrosRecibidos)
      .subscribe({
        next: (res) => {
          this.kpisData['stockminimo'] = [
            {
              titulo: 'Artículos en Alerta',
              valor: new Intl.NumberFormat('es-CO').format(res.totalElements),
              icono: 'warning',
              color: '#c62828'
            },
            {
              titulo: 'Unidades Faltantes',
              valor: new Intl.NumberFormat('es-CO').format(res.totalFaltante),
              icono: 'trending_down',
              color: '#ef6c00'
            }
          ];
          this.lista_stockminimo = res.detalles;
          this.totalRegistros = res.totalElements;
          this.cargando = false;
        },
        error: (err) => {
          console.error('Error consultando stock mínimo', err);
          this.cargando = false;
        }
      });
  }

  manejarPaginacionStockMinimo(event: PageEvent) {
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;
    this.ejecutarLogicaStockMinimo(this.filtrosActuales);
  }

  // Este método se ejecuta cuando el hijo (filtrosvencimientos) emite el evento
  ejecutarLogicaVencimientos(filtrosRecibidos: any, event?: PageEvent) {
    this.filtrosActuales = filtrosRecibidos;
    if (event) {
      this.paginaActual = event.pageIndex;
      this.totalRegistros = event.pageSize;
    }

    this.lista_vencimientos = [];
    this.cargando = true;

    this.service.monitorvencimientos(this.paginaActual, this.pageSize, filtrosRecibidos)
      .subscribe({
        next: (res) => {
          this.kpisData['vencimientos'] = [
            {
              titulo: 'Lotes por Vencer',
              valor: new Intl.NumberFormat('es-CO').format(res.totalElements),
              icono: 'event_busy',
              color: '#c62828'
            },
            {
              titulo: 'Unidades en Riesgo',
              valor: new Intl.NumberFormat('es-CO').format(res.totalUnidadesEnRiesgo),
              icono: 'inventory_2',
              color: '#ef6c00'
            }
          ];
          this.lista_vencimientos = res.detalles;
          this.totalRegistros = res.totalElements;
          this.cargando = false;
        },
        error: (err) => {
          console.error('Error consultando vencimientos', err);
          this.cargando = false;
        }
      });
  }

  manejarPaginacionVencimientos(event: PageEvent) {
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;
    this.ejecutarLogicaVencimientos(this.filtrosActuales);
  }

}
