import { Component, inject } from '@angular/core';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { KpitesoreriaComponent } from './vistamovimientos/kpitesoreria/kpitesoreria.component';
import { FiltrosmovimientosComponent } from './vistamovimientos/filtrosmovimientos/filtrosmovimientos.component';
import { VistaMovimientosComponent } from './vistamovimientos/vista-movimientos/vista-movimientos.component';
import { MonitortesoreriaService } from 'src/app/core/services/Tesoreria/monitortesoreria.service';
import { FiltrosTesoreria } from 'src/app/core/interfaces/Tesoreria/FiltrosTesoreria';
import { MovimientoTesoreria } from 'src/app/core/interfaces/Tesoreria/MovimientoTesoreria';
import { PanelPlegableComponent } from 'src/app/modules/resources/panel-plegable/panel-plegable.component';
import { OpcionInforme, PermisosInformesService } from 'src/app/core/services/core/permisos-informes.service';
import { SinInformesComponent } from 'src/app/modules/resources/sin-informes/sin-informes.component';

const INFORMES: OpcionInforme[] = [
  { valor: 'movimientos', codigo: 'REP_MOV_TESORERIA', etiqueta: '💰 Movimientos y Saldo' },
];

@Component({
  selector: 'app-monitortesoreria',
  imports: [SinInformesComponent, modules_depencias, RouterModule, FormsModule, KpitesoreriaComponent, FiltrosmovimientosComponent, VistaMovimientosComponent, PanelPlegableComponent],
  templateUrl: './monitortesoreria.component.html',
  styleUrl: './monitortesoreria.component.scss'
})
export class MonitortesoreriaComponent {

  private readonly permisosInformes = inject(PermisosInformesService);
  // Solo los informes que el usuario puede ver
  informes: OpcionInforme[] = [];
  permisosCargados = false;

  // Un solo "Tipo de Informe" por ahora (Movimientos y Saldo) - el selector
  // queda listo para sumar reportes despues, mismo patron que monitorcompras.
  reporteSeleccionado = '';

  totalRegistros: number = 0;
  paginaActual: number = 0;
  pageSize: number = 10;

  obj_filtros!: FiltrosTesoreria;
  filtrosActuales: any;

  lista_movimientos: MovimientoTesoreria[] = [];
  kpisData: any[] = [];

  constructor(private service: MonitortesoreriaService) { }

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
    this.service.filtrosgenerales().subscribe({
      next: (data) => {
        this.obj_filtros = data;
      },
      error: (err) => {
        console.error('Error cargando filtros de tesoreria', err);
      }
    });
  }

  // Nueva consulta (el usuario cambio filtros y le dio "Consultar"): vuelve a la primera pagina.
  consultarMovimientos(filtrosRecibidos: any) {
    this.paginaActual = 0;
    this.buscarMovimientos(filtrosRecibidos);
  }

  private buscarMovimientos(filtrosRecibidos: any) {
    this.filtrosActuales = filtrosRecibidos;
    this.lista_movimientos = [];

    this.service.movimientos(this.paginaActual, this.pageSize, filtrosRecibidos).subscribe(res => {
      this.kpisData = res.kpis;
      this.lista_movimientos = res.detalles;
      this.totalRegistros = res.totalElements;
    });
  }

  paginacionMovimientos(event: PageEvent) {
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;
    this.buscarMovimientos(this.filtrosActuales);
  }
}
