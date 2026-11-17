import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { debounceTime, distinctUntilChanged, interval, Subscription } from 'rxjs';
import { modules_depencias } from 'src/app/modules/dependencias/modules_depencias.module';
import { FilaMonitorFE, PaginaMonitorFE, ResultadoConexionFE, SaludFE } from 'src/app/core/interfaces/Comercial/MonitorFE';
import { MonitorFEService } from 'src/app/core/services/Ventas/monitor-fe.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';
import { ConfirmDialogComponent } from 'src/app/modules/resources/confirm-dialog/confirm-dialog.component';
import { ChipEstadoDianComponent } from 'src/app/modules/Comercial/resources/chip-estado-dian/chip-estado-dian.component';
import { DetalleFacturaFeComponent } from './detalle-factura-fe/detalle-factura-fe.component';

// Codigo del formulario en md_menu (matriz de permisos): VER consulta, EDITAR habilita las acciones
const MENU_CODIGO = 'VEN_FEMON';
const AUTO_ACTUALIZAR_MS = 15000;

@Component({
  selector: 'app-monitor-facturacion-electronica',
  standalone: true,
  imports: [modules_depencias, ReactiveFormsModule, FormsModule, FlexLayoutModule, MatCheckboxModule, MatDatepickerModule, MatTooltipModule,
    ChipEstadoDianComponent],
  templateUrl: './monitor-facturacion-electronica.component.html',
  styleUrl: './monitor-facturacion-electronica.component.scss'
})
export class MonitorFacturacionElectronicaComponent implements OnInit, OnDestroy {

  salud: SaludFE | null = null;
  pagina: PaginaMonitorFE | null = null;
  cargando = false;
  puedeEditar = false;
  reenviando = new Set<number>();

  // Prueba de conexion con el proveedor (hace una llamada: solo al pulsar el boton)
  probando = false;
  conexion: ResultadoConexionFE | null = null;

  columnas = ['venta', 'numero', 'referencia', 'estado', 'intentos', 'proximo', 'edad', 'total', 'mensaje', 'acciones'];
  pageSize = 20;
  paginaActual = 0;
  pageSizeOptions = [20, 50, 100];

  estados = [
    { valor: '', nombre: 'TODAS' },
    { valor: 'POR_ATENDER', nombre: 'Por atender' },
    { valor: 'VALIDADA', nombre: 'Validadas' },
    { valor: 'PENDIENTE', nombre: 'Pendientes' },
    { valor: 'ERROR_DATOS', nombre: 'Con datos incompletos' },
    { valor: 'RECHAZADA', nombre: 'Rechazadas' },
    { valor: 'REVISION', nombre: 'Requieren revisión' },
    { valor: 'ATRASADAS', nombre: 'Atrasadas (más de 24 h)' },
  ];
  estadoControl = new FormControl<string>('');
  textoControl = new FormControl<string>('');
  desdeControl = new FormControl<Date | null>(null);
  hastaControl = new FormControl<Date | null>(null);
  autoActualizar = false;
  private temporizador?: Subscription;
  private subs = new Subscription();

  constructor(
    private service: MonitorFEService,
    private notificacion: NotificacionesService,
    private permisosState: PermisosStateService,
    private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    this.permisosState.cargar().subscribe(() => {
      this.puedeEditar = this.permisosState.tienePermiso(MENU_CODIGO, 'EDITAR');
    });
    // Buscar mientras se escribe, sin disparar una consulta por tecla
    this.subs.add(this.textoControl.valueChanges.pipe(debounceTime(400), distinctUntilChanged()).subscribe(() => this.consultar()));
    this.subs.add(this.estadoControl.valueChanges.subscribe(() => this.consultar()));
    this.cargarSalud();
    this.consultar();
  }

  ngOnDestroy(): void {
    this.temporizador?.unsubscribe();
    this.subs.unsubscribe();
  }

  // ---- datos
  cargarSalud(): void {
    this.service.salud().subscribe({
      next: (s) => this.salud = s,
      error: (err) => console.error('Error cargando la salud de la facturación electrónica', err)
    });
  }

  consultar(pagina = 0): void {
    this.paginaActual = pagina;
    this.cargar();
  }

  private cargar(): void {
    this.cargando = true;
    this.service.listar(this.paginaActual, this.pageSize, {
      estado: this.estadoControl.value ?? '',
      texto: this.textoControl.value ?? '',
      desde: this.aTexto(this.desdeControl.value),
      hasta: this.aTexto(this.hastaControl.value)
    }).subscribe({
      next: (p) => {
        this.pagina = p;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error cargando las facturas electrónicas', err);
        this.cargando = false;
      }
    });
  }

  actualizar(): void {
    this.cargarSalud();
    this.cargar();
  }

  cambioPagina(e: PageEvent): void {
    this.pageSize = e.pageSize;
    this.paginaActual = e.pageIndex;
    this.cargar();
  }

  alternarAutoActualizar(): void {
    this.temporizador?.unsubscribe();
    if (this.autoActualizar) {
      this.temporizador = interval(AUTO_ACTUALIZAR_MS).subscribe(() => this.actualizar());
    }
  }

  private aTexto(fecha: Date | null): string | undefined {
    if (!fecha) {
      return undefined;
    }
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }

  // ---- presentacion
  edad(min: number): string {
    if (min < 1) { return 'ahora'; }
    if (min < 60) { return `${min} min`; }
    if (min < 60 * 24) { return `${Math.floor(min / 60)} h ${min % 60} min`; }
    return `${Math.floor(min / (60 * 24))} d`;
  }

  proximo(f: FilaMonitorFE): string {
    if (f.estado !== 'PENDIENTE' || f.proximoEnSeg == null) {
      return '—';
    }
    if (f.proximoEnSeg <= 0) { return 'ya'; }
    return f.proximoEnSeg < 90 ? `en ${f.proximoEnSeg} s` : `en ${Math.round(f.proximoEnSeg / 60)} min`;
  }

  get textoWorker(): string {
    const w = this.salud?.worker;
    if (!w || w.ultimoCicloSeg == null) {
      return 'Nunca se ha ejecutado';
    }
    return w.vivo ? `Activo · último ciclo hace ${w.ultimoCicloSeg} s` : `Detenido · último ciclo hace ${this.edad(Math.floor(w.ultimoCicloSeg / 60))}`;
  }

  // Cuota del paquete de documentos tal como la entrega el proveedor (los nombres pueden variar entre cuentas)
  get cuota(): { nombre: string; cuota?: number; consumidos?: number; disponibles?: number } | null {
    const lista = this.conexion?.suscripciones?.data;
    const s = Array.isArray(lista) ? lista[0] : null;
    if (!s) {
      return null;
    }
    return {
      nombre: s.name ?? '',
      cuota: s.documents_quota ?? s.quota,
      consumidos: s.documents_consumed ?? s.consumed,
      disponibles: s.documents_available ?? s.available
    };
  }

  puedeReenviar(f: FilaMonitorFE): boolean {
    return this.puedeEditar && f.estado !== 'VALIDADA' && f.estado !== 'ENVIANDO' && !this.reenviando.has(f.idTrans);
  }

  // ---- acciones
  abrirDetalle(f: FilaMonitorFE): void {
    this.dialog.open(DetalleFacturaFeComponent, {
      width: '980px', maxWidth: '95vw', height: '85vh', autoFocus: false, data: { idTrans: f.idTrans }
    });
  }

  reenviar(f: FilaMonitorFE): void {
    this.reenviando.add(f.idTrans);
    this.service.reenviar(f.idTrans).subscribe({
      next: () => {
        this.notificacion.showSuccess('La factura se está reenviando.');
        this.actualizar();
        // El envio ocurre en segundo plano: se consulta de nuevo unos segundos despues
        setTimeout(() => { this.reenviando.delete(f.idTrans); this.actualizar(); }, 5000);
      },
      // El interceptor ya muestra el mensaje del servidor.
      error: () => this.reenviando.delete(f.idTrans)
    });
  }

  eliminarEnProveedor(f: FilaMonitorFE): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '460px',
      data: {
        titulo: 'Eliminar en el proveedor y reenviar',
        mensaje: `Esto elimina en el proveedor la factura sin validar de la venta ${f.idTrans} (referencia ${f.referencia}) y la reenvía. ` +
          'Úsalo solo cuando el proveedor responde que ya tiene una factura pendiente de enviar a la DIAN con esa referencia. ' +
          'No se sabe si el proveedor reutiliza el consecutivo de una factura eliminada sin validar.',
        textoConfirmar: 'Eliminar y reenviar'
      }
    });
    dialogRef.afterClosed().subscribe(confirmado => {
      if (!confirmado) {
        return;
      }
      this.reenviando.add(f.idTrans);
      this.service.eliminarEnProveedor(f.idTrans).subscribe({
        next: (mensaje) => {
          this.notificacion.showSuccess(mensaje);
          this.actualizar();
          setTimeout(() => { this.reenviando.delete(f.idTrans); this.actualizar(); }, 5000);
        },
        error: () => this.reenviando.delete(f.idTrans)
      });
    });
  }

  probarConexion(): void {
    this.probando = true;
    this.service.probarConexion().subscribe({
      next: (r) => {
        this.conexion = r;
        this.probando = false;
      },
      error: () => this.probando = false
    });
  }
}
