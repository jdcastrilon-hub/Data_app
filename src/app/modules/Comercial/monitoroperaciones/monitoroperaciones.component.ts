import { Component } from '@angular/core';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { FormsModule } from '@angular/forms';
import { MonitoroperacionesService } from 'src/app/core/services/Ventas/monitoroperaciones.service';
import { MonitorOperacionesFiltros } from 'src/app/core/interfaces/Comercial/MonitorOperacionesFiltros';
import { SucursalXCajas } from 'src/app/core/interfaces/Comercial/SucursalXCajas';
import { MonitorDetalleVentasRealizadas } from 'src/app/core/interfaces/Comercial/MonitorDetalleVentasRealizadas';
import { MonitorVentaReportePreciosDetalle } from 'src/app/core/interfaces/Comercial/MonitorVentaReportePreciosDetalle';
import { FiltrosventasComponent } from './vistaventas/filtrosventas/filtrosventas.component';
import { KpiventasComponent } from './vistaventas/kpiventas/kpiventas.component';
import { VistaventasrealizadasComponent } from './vistaventas/vistaventasrealizadas/vistaventasrealizadas.component';
import { FiltrosPreciosComponent } from './vistaprecios/filtros/filtros-precios.component';
import { ReporteprecioComponent } from './vistaprecios/reporteprecios/reporteprecios.component';
import { PageEvent } from '@angular/material/paginator';
import { PanelPlegableComponent } from 'src/app/modules/resources/panel-plegable/panel-plegable.component';
import { VistaturnosComponent } from './vistaturnos/vistaturnos.component';

@Component({
  selector: 'app-monitoroperaciones',
  imports: [modules_depencias, FormsModule, FiltrosventasComponent, KpiventasComponent, VistaventasrealizadasComponent,
    FiltrosPreciosComponent, ReporteprecioComponent, PanelPlegableComponent, VistaturnosComponent],
  templateUrl: './monitoroperaciones.component.html',
  styleUrl: './monitoroperaciones.component.scss'
})
export class MonitoroperacionesComponent {

  totalRegistros: number = 0;
  paginaActual: number = 0;
  pageSize: number = 50;

  obj_filtros!: MonitorOperacionesFiltros;

  filtrosActuales: any;

  lista_ventasrealizadas: MonitorDetalleVentasRealizadas[] = [];
  lista_precios: MonitorVentaReportePreciosDetalle[] = [];

  reporteSeleccionado = 'ventas';

  kpisData: any = {
    ventas: [],
    precios: []
  };

  constructor(private service: MonitoroperacionesService) { }

  ngOnInit(): void {
    this.cargarFiltros();
  }

  cargarFiltros() {
    this.service.filtrosgenerales().subscribe({
      next: (data) => {
        this.obj_filtros = data;
      },
      error: (err) => {
        console.error('Error cargando filtros', err);
      }
    });
  }

  // Sucursales de la empresa para el reporte de turnos (vacio mientras llegan los filtros generales)
  get sucursalesFiltro(): SucursalXCajas[] {
    return this.obj_filtros?.listsucursales ?? [];
  }

  get currentKpis() {
    return this.kpisData[this.reporteSeleccionado] || [];
  }

  ReporteVentas(filtrosRecibidos: any, event?: PageEvent) {
    this.filtrosActuales = filtrosRecibidos;
    if (event) {
      this.paginaActual = event.pageIndex;
      this.pageSize = event.pageSize;
    } else {
      this.paginaActual = 0;
    }

    this.lista_ventasrealizadas = [];

    this.service.ventasrealizadas(this.paginaActual, this.pageSize, filtrosRecibidos)
      .subscribe(res => {
        this.kpisData['ventas'] = res.kpis;
        this.lista_ventasrealizadas = res.detalles;
        this.totalRegistros = res.totalElements;
      });
  }

  // Vuelve a consultar la pagina actual (despues de reenviar una factura), sin perder filtros ni pagina
  RefrescarVentas() {
    if (!this.filtrosActuales) {
      return;
    }
    this.service.ventasrealizadas(this.paginaActual, this.pageSize, this.filtrosActuales)
      .subscribe(res => {
        this.kpisData['ventas'] = res.kpis;
        this.lista_ventasrealizadas = res.detalles;
        this.totalRegistros = res.totalElements;
      });
  }

  PaginacionReporteVentas(event: PageEvent) {
    this.ReporteVentas(this.filtrosActuales, event);
  }

  ReportePrecios(filtrosRecibidos: any, event?: PageEvent) {
    this.filtrosActuales = filtrosRecibidos;
    if (event) {
      this.paginaActual = event.pageIndex;
      this.pageSize = event.pageSize;
    } else {
      this.paginaActual = 0;
    }

    this.lista_precios = [];

    this.service.reporteprecios(this.paginaActual, this.pageSize, filtrosRecibidos)
      .subscribe(res => {
        this.kpisData['precios'] = res.kpis;
        this.lista_precios = res.detalles;
        this.totalRegistros = res.totalElements;
      });
  }

  PaginacionReportePrecios(event: PageEvent) {
    this.ReportePrecios(this.filtrosActuales, event);
  }
}
