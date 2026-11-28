import { ConfirmDialogComponent } from 'src/app/modules/resources/confirm-dialog/confirm-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { Component } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { MatTableDataSource } from '@angular/material/table';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatTooltipModule } from '@angular/material/tooltip';
import { modules_depencias } from 'src/app/modules/dependencias/modules_depencias.module';
import { CierreTurnoService } from 'src/app/core/services/Ventas/cierreturno.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaService } from 'src/app/core/services/core/auditoria.service';
import { LoginService } from 'src/app/core/services/core/login.service';
import { AbrirturnoService } from 'src/app/core/services/Ventas/abrirturno.service';
import { ResumenCierreLinea } from 'src/app/core/interfaces/Comercial/ResumenCierreLinea';
import { DetalleConceptoLinea } from 'src/app/core/interfaces/Comercial/DetalleConceptoLinea';
import { DetalleConceptoComponent } from '../detalle-concepto/detalle-concepto.component';
import { CierreReporteService } from 'src/app/core/reports/Comercial/cierre-reporte.service';
import { BotonImprimirComponent } from 'src/app/modules/resources/boton-imprimir/boton-imprimir.component';
import { ModalConfirmacionReporteComponent } from 'src/app/modules/Comercial/resources/modal-confirmacion-reporte/modal-confirmacion-reporte.component';

@Component({
  selector: 'app-form-cierreturno',
  imports: [modules_depencias, ReactiveFormsModule, FlexLayoutModule, RouterModule, MatDatepickerModule, MatTooltipModule, DetalleConceptoComponent, BotonImprimirComponent],
  templateUrl: './form-cierreturno.component.html',
  styleUrl: './form-cierreturno.component.scss'
})
export class FormCierreturnoComponent {

  formulario!: FormGroup;
  titulo_form: string = 'CIERRE DE TURNO';
  // Evita un segundo envio mientras se guarda o con el turno ya cerrado
  guardando = false;
  isReadOnly: boolean = false;
  idTurno: number = 0;
  nomCaja: string = '';
  usuarioTurno: string = '';

  dataSource = new MatTableDataSource<FormGroup>();
  // Grilla solo de consulta: el descuadre no se reparte por linea, sale del arqueo.
  displayedColumns: string[] = ['concepto', 'medioPago', 'importeSistema', 'acciones'];

  // Nivel 2 (drill-down): facturas detras de la fila de concepto seleccionada.
  conceptoSeleccionado: number | null = null;
  lineasDetalle: DetalleConceptoLinea[] = [];
  cargandoDetalle: boolean = false;

  // "Arqueo ciego": antes de mostrar la grilla (que trae el valor del sistema
  // por medio de pago), se le pide al cajero un unico total contado a ciegas -
  // asi no puede copiar el numero esperado en vez de contar de verdad. Un
  // cierre ya realizado (isReadOnly) no tiene sentido que pase por esto, se
  // muestra directo revelado (ver ngOnInit).
  faseCierre: 'blindTotal' | 'revelado' = 'blindTotal';
  totalContadoCiegoControl = new FormControl<number | null>(null, [Validators.required, Validators.min(0)]);
  diferenciaGeneralCiega: number = 0;
  // Solo al visualizar un cierre: lo que se conto en el arqueo (null en cierres sin arqueo)
  efectivoContadoCierre: number | null = null;
  // Base + efectivo del sistema; lo calcula el backend y solo llega con arqueo registrado.
  totalEfectivoSistema: number = 0;

  // Ya no hace falta bloquear la salida una vez revelado: el arqueo queda
  // guardado en el backend (t_abrirturno.imp_arqueo, sin reconteo), asi que
  // salir y volver no permite repetir el conteo ciego. Se mantiene el getter
  // porque lo usan el boton "Cancelar" y el icono de volver-a-la-lista.
  get puedeSalir(): boolean {
    return true;
  }

  // Formatea "Total Contado" con separador de miles mientras se escribe (mismo
  // patron ya usado en "Base" de form-turnos) - el FormControl siempre guarda
  // el numero real sin puntos, el punto solo se aplica al valor mostrado.
  onTotalContadoInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const soloDigitos = input.value.replace(/\D/g, '');
    const valorNumerico = soloDigitos ? Number(soloDigitos) : null;
    this.totalContadoCiegoControl.setValue(valorNumerico);
    input.value = soloDigitos ? Number(soloDigitos).toLocaleString('es-CO') : '';
  }

  constructor(
    private fb: FormBuilder,
    private cierreService: CierreTurnoService,
    private route: ActivatedRoute,
    private router: Router,
    private notificacion: NotificacionesService,
    private logAuditoria: AuditoriaService,
    private loginService: LoginService,
    private turnoService: AbrirturnoService,
    private dialog: MatDialog,
    private cierreReporte: CierreReporteService
  ) { }

  // Reimpresion desde la consulta del cierre: la tirilla sale marcada como copia
  generarCopiaTirilla = (idTrans: number): Promise<string> =>
    this.cierreReporte.generarUrl(idTrans, { copia: true });

  // Recien cerrado el turno: se ofrece la tirilla para firmar y al cerrar la ventana se vuelve a la lista
  private ofrecerTirilla(idTrans: number): void {
    this.dialog.open(ModalConfirmacionReporteComponent, {
      width: '420px',
      disableClose: true,
      data: {
        titulo: 'Turno cerrado',
        subtitulo: `Cierre No. ${idTrans}. Imprime la tirilla para firmarla.`,
        acciones: [{ label: 'Imprimir tirilla', generarUrl: () => this.cierreReporte.generarUrl(idTrans) }]
      }
    }).afterClosed().subscribe(() => this.router.navigate(['/cierreturno']));
  }

  ngOnInit() {
    this.formulario = this.fb.group({
      idTrans: [null],
      idEmp: [this.loginService.getIdEmpresaActual()],
      idTurno: [0, Validators.required],
      fechaCierre: [new Date(), Validators.required],
      observacion: [''],
      impBase: [{ value: 0, disabled: true }],
      impTotal: [{ value: 0, disabled: true }],
      descuadre: [false],
      impDescuadre: [{ value: 0, disabled: true }],
      logs: this.fb.array([]),
      detalles: this.fb.array([])
    });

    const idParam = this.route.snapshot.paramMap.get('id');

    if (idParam) {
      // Visualizar un cierre ya realizado (solo lectura, no hay flujo de edicion) -
      // no aplica el arqueo ciego, se muestra todo revelado directamente.
      this.isReadOnly = true;
      this.faseCierre = 'revelado';
      this.cargarCierre(Number(idParam));
    } else {
      // Nuevo cierre: siempre es del turno PENDIENTE DEL USUARIO LOGUEADO (no se
      // elige de una lista) - mismo mecanismo que venta-directa/venta-pos ya usan
      // para resolver "mi turno activo" (AbrirturnoService.ValidacionTurno).
      this.resolverTurnoPendiente();
    }
  }

  resolverTurnoPendiente() {
    const usuario = this.loginService.getUsuarioActual();
    if (!usuario) {
      this.notificacion.showError('No se pudo identificar el usuario logueado.');
      this.router.navigate(['/cierreturno']);
      return;
    }

    this.turnoService.ValidacionTurno(usuario.usuario).subscribe({
      next: (data) => {
        if (!data.tieneturno) {
          this.notificacion.showError('No tienes un turno abierto pendiente por cerrar.');
          this.router.navigate(['/cierreturno']);
          return;
        }
        this.idTurno = data.idTurno;
        this.cargarResumen(this.idTurno);
      },
      error: () => {
        this.notificacion.showError('No se pudo validar tu turno activo.');
        this.router.navigate(['/cierreturno']);
      }
    });
  }

  get detalles(): FormArray {
    return this.formulario.get('detalles') as FormArray;
  }

  // Formato numerico local (###.###.###,00) sin depender de un LOCALE_ID global
  // de Angular (la app no tiene ninguno registrado, por defecto cae en formato
  // en-US) - usa el Intl nativo del navegador, sin tocar configuracion global.
  formatearMoneda(valor: number | null | undefined): string {
    const num = Number(valor) || 0;
    return num.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  // Trae el agrupado de td_abrirturno para el turno (solo lectura, no persiste
  // nada) y arma la grilla de consulta con el valor del sistema por concepto y medio de pago.
  cargarResumen(idTurno: number) {
    this.cierreService.resumen(idTurno).subscribe({
      next: (data) => {
        this.nomCaja = data.nomCaja;
        this.formulario.patchValue({
          idTurno: data.idTurno,
          impBase: data.impBase
        });

        // Sin arqueo registrado el backend no manda lineas ni valores del
        // sistema: se queda en la fase ciega pidiendo el conteo de efectivo.
        if (!data.arqueoRegistrado) {
          this.faseCierre = 'blindTotal';
          return;
        }

        const detallesArray = this.detalles;
        detallesArray.clear();
        (data.lineas || []).forEach((linea: ResumenCierreLinea) => {
          detallesArray.push(this.crearFilaResumen(linea));
        });
        this.dataSource.data = detallesArray.controls as FormGroup[];

        this.totalContadoCiegoControl.setValue(data.impArqueo);
        this.totalEfectivoSistema = Number(data.efectivoSistema) || 0;
        this.diferenciaGeneralCiega = Number(data.diferenciaArqueo) || 0;
        this.faseCierre = 'revelado';
        this.aplicarResultadoArqueo();
      },
      error: (err) => {
        this.notificacion.showError(err.error?.detail || 'No se pudo cargar el resumen del turno.');
        this.router.navigate(['/cierreturno']);
      }
    });
  }

  // valorUsuario/diferencia ya no se capturan: se envian iguales al sistema (el backend
  // calcula las lineas y el descuadre por su cuenta al guardar).
  crearFilaResumen(linea: ResumenCierreLinea): FormGroup {
    return this.fb.group({
      concepto: [linea.concepto],
      idMediopago: [linea.idMediopago],
      nombreMediopago: [linea.nombreMediopago],
      signo: [linea.signo],
      importeSistema: [{ value: linea.importeSistema, disabled: true }],
      valorUsuario: [linea.importeSistema],
      diferencia: [0]
    });
  }

  // El descuadre del cierre es la diferencia del arqueo (contado - sistema). Si no cuadro,
  // la observacion pasa a ser obligatoria.
  private aplicarResultadoArqueo(): void {
    const impTotal = this.detalles.controls.reduce(
      (total, fila) => total + (Number(fila.get('importeSistema')?.value) || 0), 0);
    this.formulario.patchValue({
      impTotal,
      impDescuadre: this.diferenciaGeneralCiega,
      descuadre: this.diferenciaGeneralCiega !== 0
    });

    const observacion = this.formulario.get('observacion');
    observacion?.setValidators(this.diferenciaGeneralCiega !== 0
      ? [Validators.required, Validators.pattern(/\S/), Validators.maxLength(250)]
      : [Validators.maxLength(250)]);
    observacion?.updateValueAndValidity();
  }

  get requiereObservacion(): boolean {
    return !this.isReadOnly && this.faseCierre === 'revelado' && this.diferenciaGeneralCiega !== 0;
  }

  tipoDescuadre(valor: number | null | undefined): string {
    const num = Number(valor) || 0;
    return num > 0 ? 'Sobrante' : num < 0 ? 'Faltante' : 'Cuadrado';
  }

  // Arqueo ciego persistido: el conteo de efectivo se guarda en el backend ANTES
  // de que el cajero vea el valor del sistema (sin reconteo). Salir del
  // formulario y volver ya no vuelve a pedirlo: cargarResumen() detecta que el
  // turno ya tiene arqueo y entra directo a la fase revelada.
  compararTotal() {
    if (this.totalContadoCiegoControl.invalid) {
      this.totalContadoCiegoControl.markAsTouched();
      return;
    }

    // El arqueo no se puede deshacer y desde ese momento el turno queda bloqueado: se confirma antes.
    this.dialog.open(ConfirmDialogComponent, {
      width: '440px',
      data: {
        titulo: 'Iniciar el cierre del turno',
        mensaje: 'Al comparar se registra el arqueo (no se puede repetir) y ya no se podrán registrar facturas POS, '
          + 'notas crédito ni movimientos de caja en este turno. ¿Continuar?',
        textoConfirmar: 'Comparar',
        textoCancelar: 'Cancelar'
      }
    }).afterClosed().subscribe(confirmado => {
      if (confirmado) {
        this.registrarArqueo();
      }
    });
  }

  private registrarArqueo(): void {
    this.cierreService.registrarArqueo(this.idTurno, Number(this.totalContadoCiegoControl.value) || 0).subscribe({
      next: () => this.cargarResumen(this.idTurno),
      error: (err) => {
        // El mensaje ya lo muestra errorInterceptor. Si ya tenia arqueo (otra
        // pestaña/sesion) se recarga para mostrar el real.
        if (err.status === 400) {
          this.cargarResumen(this.idTurno);
        }
      }
    });
  }

  // Muestra/oculta el detalle de facturas de una fila de concepto (nivel 2).
  // Solo un concepto activo a la vez - clic de nuevo sobre el mismo lo cierra.
  toggleDetalleConcepto(index: number) {
    if (this.conceptoSeleccionado === index) {
      this.conceptoSeleccionado = null;
      this.lineasDetalle = [];
      return;
    }

    const fila = this.detalles.at(index);
    const idTurno = this.formulario.get('idTurno')?.value;
    this.conceptoSeleccionado = index;
    this.cargandoDetalle = true;
    this.lineasDetalle = [];

    this.cierreService.detalleConcepto(
      idTurno,
      fila.get('concepto')?.value,
      fila.get('idMediopago')?.value,
      fila.get('signo')?.value
    ).subscribe({
      next: (data) => {
        this.lineasDetalle = data;
        this.cargandoDetalle = false;
      },
      error: () => {
        this.notificacion.showError('No se pudo cargar el detalle de este concepto.');
        this.cargandoDetalle = false;
      }
    });
  }

  cargarCierre(id: number) {
    this.cierreService.getCierreById(id).subscribe({
      next: (data: any) => {
        this.titulo_form = 'DETALLE CIERRE DE TURNO';
        this.nomCaja = data.turno?.caja?.nomCaja || '';
        this.usuarioTurno = data.turno?.usuario || '';

        this.formulario.patchValue({
          idTrans: data.idTrans,
          idEmp: data.idEmp,
          idTurno: data.idTurno,
          fechaCierre: data.fechaCierre,
          observacion: data.observacion,
          impBase: data.impBase,
          impTotal: data.impTotal,
          descuadre: data.descuadre,
          impDescuadre: data.impDescuadre
        });
        this.efectivoContadoCierre = data.impArqueoCiego ?? null;

        const detallesArray = this.detalles;
        detallesArray.clear();
        (data.detalles || []).forEach((det: any) => {
          detallesArray.push(this.fb.group({
            concepto: [det.concepto],
            idMediopago: [det.idMediopago],
            nombreMediopago: [det.mediopago?.tipo || ''],
            signo: [det.signo],
            importeSistema: [{ value: det.importeSistema, disabled: true }],
            valorUsuario: [{ value: det.valorUsuario, disabled: true }],
            diferencia: [{ value: det.diferencia, disabled: true }]
          }));
        });
        this.dataSource.data = detallesArray.controls as FormGroup[];
        this.formulario.disable();
      },
      error: () => {
        this.notificacion.showError('No se pudo cargar el cierre de turno.');
        this.router.navigate(['/cierreturno']);
      }
    });
  }

  enviarFormulario() {
    // Defensa extra ademas del *ngIf del boton: un Enter dentro del campo de
    // "Total Contado" (arqueo ciego) tambien dispara (ngSubmit) del <form>,
    // asi que sin este guard se podria cerrar el turno saltandose la revelacion.
    if (this.faseCierre !== 'revelado' || this.guardando) {
      return;
    }

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      if (this.formulario.get('observacion')?.invalid) {
        this.notificacion.showError('El arqueo no cuadró: escribe una observación que explique la diferencia.');
      }
      return;
    }

    const log = this.logAuditoria.generarLog('Nuevo');
    const logsArray = this.formulario.get('logs') as FormArray;
    logsArray.push(this.fb.group({
      operacion: [log.operacion],
      usuario_mod: [log.usuario_mod],
      fecha_mod: [log.fecha_mod]
    }));

    const dataCompleta = this.formulario.getRawValue();

    const jsonParaAPI = {
      ...dataCompleta,
      fechaMod: new Date().toISOString(),
      detalles: dataCompleta.detalles.map((linea: any) => ({
        concepto: linea.concepto,
        idMediopago: linea.idMediopago,
        signo: linea.signo,
        importeSistema: linea.importeSistema,
        valorUsuario: linea.valorUsuario,
        diferencia: linea.diferencia
      }))
    };

    this.guardando = true;
    this.cierreService.save(jsonParaAPI).subscribe({
      next: (data: { idTrans: number }) => {
        this.notificacion.showSuccess('Turno cerrado exitosamente.');
        this.ofrecerTirilla(data.idTrans);
      },
      error: (err) => {
        this.guardando = false;
        this.notificacion.showError(err.error?.detail || err.error?.message || 'No se pudo cerrar el turno.');
      }
    });
  }
}
