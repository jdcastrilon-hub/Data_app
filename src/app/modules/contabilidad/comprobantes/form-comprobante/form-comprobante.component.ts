import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { modules_depencias } from '../../../dependencias/modules_depencias.module';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatTooltipModule } from '@angular/material/tooltip';
import { forkJoin } from 'rxjs';
import { Comprobante, LineaComprobante } from '../../../../core/models/Contabilidad/Comprobante';
import { ConfContable } from '../../../../core/models/Contabilidad/ConfContable';
import { Auditoria } from '../../../../core/models/core/Auditoria';
import { CuentaContableCombo } from '../../../../core/interfaces/Contabilidad/CuentaContableCombo';
import { CentroCostoCombo } from '../../../../core/interfaces/Contabilidad/CentroCostoCombo';
import { TipoManualCombo } from '../../../../core/interfaces/Contabilidad/TipoManualCombo';
import { NegocioView } from '../../../../core/interfaces/Core/NegocioView';
import { ComprobantesService } from '../../../../core/services/Contabilidad/comprobantes.service';
import { ConfContableService } from '../../../../core/services/Contabilidad/confcontable.service';
import { CuentaContableService } from '../../../../core/services/Contabilidad/cuentascontables.service';
import { CentroCostoService } from '../../../../core/services/Contabilidad/centroscosto.service';
import { NegocioServiceService } from '../../../../core/services/General/negocio-service.service';
import { AuditoriaService } from '../../../../core/services/core/auditoria.service';
import { CambiosSinGuardarService } from '../../../../core/services/core/cambios-sin-guardar.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';
import { ComboCuentaComponent } from 'src/app/modules/resources/combo-cuenta/combo-cuenta.component';
import { CampoSeleccionComponent } from 'src/app/modules/resources/campo-seleccion/campo-seleccion.component';
import { ConfigSeleccion, fuenteLocal } from 'src/app/modules/resources/dialog-seleccion-grilla/seleccion-grilla';
import { Titular } from '../../../../core/interfaces/Contabilidad/Titular';
import { TitularesService } from '../../../../core/services/Contabilidad/titulares.service';
import { fechaDesdeApi, formatoFechaApi } from '../fecha-api';
import { BotonImprimirComponent } from 'src/app/modules/resources/boton-imprimir/boton-imprimir.component';
import { ComprobanteReporteService } from 'src/app/core/reports/Contabilidad/comprobante-reporte.service';
import { ImporteInputDirective } from 'src/app/core/utils/importe-input.directive';
import { formatearImporte, redondear2 } from 'src/app/core/utils/importe';

/** Maximo de lineas por comprobante (igual que el servidor). */
const MAX_LINEAS = 200;

@Component({
  selector: 'form-cont-comprobante',
  imports: [modules_depencias, ReactiveFormsModule, RouterModule, MatDatepickerModule, MatTooltipModule,
    ComboCuentaComponent, CampoSeleccionComponent, ImporteInputDirective, BotonImprimirComponent],
  templateUrl: './form-comprobante.component.html',
  styleUrl: './form-comprobante.component.scss'
})
export class FormComprobanteComponent implements OnInit, OnDestroy {

  formulario!: FormGroup;
  titulo_form!: string;

  objeto: Comprobante = new Comprobante();
  isEditMode = false;
  isReadOnly = false;
  /** Motivo por el que un comprobante existente solo se puede ver (periodo cerrado o ya anulado). */
  avisoSoloLectura: string | null = null;
  guardando = false;

  // Catalogos que necesita la grilla
  tipos: TipoManualCombo[] = [];
  cuentas: CuentaContableCombo[] = [];
  private cuentasPorId = new Map<number, CuentaContableCombo>();
  /** Tipo de tercero que exigia la cuenta de cada fila la ultima vez (para limpiar el tercero si cambia). */
  private tipoTerceroPrevio = new WeakMap<FormGroup, string | null>();
  centrosCosto: CentroCostoCombo[] = [];
  negocios: NegocioView[] = [];
  conf: ConfContable = new ConfContable();
  catalogosListos = false;
  /** Primer dia que admite el selector de fecha (el siguiente al ultimo cerrado). */
  minFecha: Date | null = null;

  private retirarAvisoCambios: (() => void) | null = null;
  private cambiosSinGuardar = inject(CambiosSinGuardarService);

  constructor(
    private fb: FormBuilder,
    private service: ComprobantesService,
    private confService: ConfContableService,
    private cuentaService: CuentaContableService,
    private centroService: CentroCostoService,
    private negocioService: NegocioServiceService,
    private titularesService: TitularesService,
    private reporte: ComprobanteReporteService,
    private logAuditoria: AuditoriaService,
    private notificacion: NotificacionesService,
    private router: Router,
    private route: ActivatedRoute,
    private dialog: MatDialog
  ) { }

  // ---------------------------------------------------------------- selectores con grilla

  private configsTercero = new Map<string, ConfigSeleccion<Titular>>();

  /** Texto de un tercero: documento y nombre (el documento es lo que el usuario necesita para reconocerlo). */
  private textoTitular(t: Titular): string {
    return `${t.codTit ?? ''} - ${t.nombreCompleto ?? ''}`;
  }

  private tipoTitularTexto(t: Titular): string {
    if (t.esCliente && t.esProveedor) {
      return 'Cliente y proveedor';
    }
    return t.esCliente ? 'Cliente' : t.esProveedor ? 'Proveedor' : '';
  }

  /**
   * Selector de terceros segun el tipo que exige la cuenta: CLIENTE o PROVEEDOR muestran solo ese tipo; para
   * cualquier otro la grilla trae todas las personas con botones para filtrar. Se crea una vez por tipo
   * (la referencia debe ser estable).
   */
  configTercero(tipo: string | null): ConfigSeleccion<Titular> {
    const clave = tipo ?? 'CUALQUIERA';
    let config = this.configsTercero.get(clave);
    if (!config) {
      const fijo = clave === 'CLIENTE' || clave === 'PROVEEDOR';
      const nombre = clave === 'CLIENTE' ? 'Cliente' : clave === 'PROVEEDOR' ? 'Proveedor' : 'Tercero';
      config = {
        titulo: nombre,
        placeholder: `${nombre}: documento o nombre`,
        columnas: [
          { titulo: 'Documento', campo: 'codTit', ancho: '170px' },
          { titulo: 'Nombre', campo: 'nombreCompleto' },
          ...(fijo ? [] : [{ titulo: 'Tipo', ancho: '170px', formato: (t: Titular) => this.tipoTitularTexto(t) }])
        ],
        fuente: (texto, pagina, tamano, filtro) =>
          this.titularesService.listPaginacion(pagina, tamano, texto, fijo ? clave : filtro),
        texto: t => this.textoTitular(t),
        id: t => t.idPersona,
        filtros: fijo ? undefined : [
          { valor: null, etiqueta: 'Todos' }, { valor: 'CLIENTE', etiqueta: 'Clientes' },
          { valor: 'PROVEEDOR', etiqueta: 'Proveedores' }],
        minimoCaracteres: 2
      };
      this.configsTercero.set(clave, config);
    }
    return config;
  }

  configCentroCosto: ConfigSeleccion<CentroCostoCombo> = {
    titulo: 'Centro de costo',
    columnas: [{ titulo: 'Código', campo: 'codigo', ancho: '140px' }, { titulo: 'Nombre', campo: 'nombre' }],
    fuente: fuenteLocal(() => this.centrosCosto, c => `${c.codigo} ${c.nombre}`),
    texto: c => `${c.codigo} - ${c.nombre}`,
    id: c => c.id,
    minimoCaracteres: 0
  };

  configNegocio: ConfigSeleccion<NegocioView> = {
    titulo: 'Negocio',
    columnas: [{ titulo: 'Código', campo: 'codNegocio', ancho: '140px' }, { titulo: 'Nombre', campo: 'nomNegocio' }],
    fuente: fuenteLocal(() => this.negocios, n => `${n.codNegocio} ${n.nomNegocio}`),
    texto: n => `${n.codNegocio} - ${n.nomNegocio}`,
    id: n => n.id,
    minimoCaracteres: 0
  };

  get detalles(): FormArray<FormGroup> {
    return this.formulario.get('detalles') as FormArray<FormGroup>;
  }

  /** Referencia estable para el boton Imprimir. Imprime el comprobante GUARDADO (no los cambios sin guardar). */
  generarReporte = (idTrans: number): Promise<string> => this.reporte.generarUrl(idTrans);

  volver(): void {
    this.router.navigate(['/comprobantescontables']);
  }

  ngOnInit(): void {
    this.formulario = this.fb.group({
      idTipocomprobante: [null as number | null, Validators.required],
      fecDoc: [new Date() as Date | null, Validators.required],
      referencia: ['', [Validators.required, Validators.maxLength(250)]],
      detalles: this.fb.array([] as FormGroup[]),
      logs: this.fb.array([]),
    });

    this.isReadOnly = this.route.snapshot.url.some(segment => segment.path === 'view');
    // Con cambios sin guardar el usuario recibe el aviso del proyecto (guard y beforeunload)
    this.retirarAvisoCambios = this.cambiosSinGuardar.registrar(() => !this.isReadOnly && this.formulario.dirty);

    forkJoin({
      tipos: this.service.listTipos(),
      // El plan completo (no solo las imputables): la ventana de arbol del selector necesita las agrupadoras
      cuentas: this.cuentaService.listCombo(false),
      conf: this.confService.get(),
      centros: this.centroService.listCombo(),
      negocios: this.negocioService.listPaginacion(0, 500)
    }).subscribe({
      next: ({ tipos, cuentas, conf, centros, negocios }) => {
        this.tipos = tipos;
        this.cuentas = cuentas;
        this.cuentasPorId = new Map(cuentas.map(c => [c.id, c]));
        this.conf = conf;
        this.centrosCosto = centros;
        this.negocios = negocios.content.filter(n => n.activo);
        this.minFecha = this.calcularMinFecha(conf.cerradoHasta);
        this.catalogosListos = true;
        this.iniciarSegunRuta();
      },
      error: () => {
        this.notificacion.showError('No se pudieron cargar los catálogos del comprobante.');
        this.volver();
      }
    });
  }

  ngOnDestroy(): void {
    this.retirarAvisoCambios?.();
  }

  /** El dia siguiente al ultimo dia cerrado: antes de ese dia el servidor rechaza la fecha. */
  private calcularMinFecha(cerradoHasta?: string | null): Date | null {
    const cierre = fechaDesdeApi(cerradoHasta);
    if (!cierre) {
      return null;
    }
    cierre.setDate(cierre.getDate() + 1);
    return cierre;
  }

  private iniciarSegunRuta(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.titulo_form = this.isReadOnly ? 'DETALLE DE COMPROBANTE CONTABLE' : 'ACTUALIZACION DE COMPROBANTE CONTABLE';
      this.modoEdicion(Number(id));
      return;
    }

    this.isEditMode = false;
    this.titulo_form = 'REGISTRO DE COMPROBANTE CONTABLE';
    // Si solo hay un tipo manual, queda elegido
    if (this.tipos.length === 1) {
      this.formulario.get('idTipocomprobante')?.setValue(this.tipos[0].id);
    }
    this.ajustarFechaPorDefecto();
    this.agregarLineaVacia();
  }

  /** Hoy, salvo que hoy caiga en un periodo cerrado (entonces el primer dia abierto). */
  private ajustarFechaPorDefecto(): void {
    const hoy = new Date();
    const fecha = this.minFecha && hoy < this.minFecha ? this.minFecha : hoy;
    this.formulario.get('fecDoc')?.setValue(fecha);
  }

  private modoEdicion(id: number): void {
    this.service.getById(id).subscribe({
      next: (data: Comprobante) => {
        this.objeto = data;
        this.formulario.patchValue({
          idTipocomprobante: data.idTipocomprobante,
          fecDoc: fechaDesdeApi(data.fecDoc),
          referencia: data.referencia
        });
        this.detalles.clear();
        data.detalles.forEach(linea => this.detalles.push(this.crearLinea(linea)));
        if (!this.isReadOnly) {
          this.agregarLineaVacia();
        }
        this.cargarLogsExistentes(data.logs);

        if (!this.isReadOnly && (data.periodoCerrado || data.reversadoPor)) {
          this.avisoSoloLectura = data.reversadoPor
            ? `Este comprobante ya fue anulado por ${data.reversadoPor.tipoComprobante} ${data.reversadoPor.nroComprobante}: solo se puede ver.`
            : 'El período de este comprobante está cerrado: solo se puede ver. Para deshacerlo usa «Anulación de comprobante».';
          this.isReadOnly = true;
        }
        this.aplicarModoLectura();
        // Lo cargado no es un cambio del usuario
        this.formulario.markAsPristine();
      },
      error: (error) => {
        console.error('Error al cargar el comprobante:', error);
        this.volver();
      }
    });
  }

  /** En modo ver todo queda bloqueado (cada fila vuelve a aplicar sus exigencias, que respetan este modo). */
  private aplicarModoLectura(): void {
    if (this.isReadOnly) {
      this.formulario.disable({ emitEvent: false });
    } else if (this.isEditMode) {
      // El tipo de un comprobante existente no se cambia (el numero pertenece a su tipo)
      this.formulario.get('idTipocomprobante')?.disable({ emitEvent: false });
    }
  }

  // ---------------------------------------------------------------- lineas

  /** Cuenta elegida en una fila (con lo que exige), o undefined si todavia no hay. */
  cuentaDe(g: AbstractControl): CuentaContableCombo | undefined {
    const id = g.get('idCuenta')?.value as number | null;
    return id != null ? this.cuentasPorId.get(id) : undefined;
  }

  private crearLinea(valores?: LineaComprobante): FormGroup {
    const persona: Titular | null = valores?.idPersona
      ? { idPersona: valores.idPersona, codTit: valores.codPersona ?? '', nombreCompleto: valores.nomPersona ?? '' }
      : null;
    const centro = this.centrosCosto.find(c => c.id === valores?.idCentroCosto) ?? null;
    const negocio = this.negocios.find(n => n.id === valores?.idNegocio) ?? null;
    const g = this.fb.group({
      idCuenta: [valores?.idCuenta ?? null as number | null],
      persona: [persona as Titular | null],
      centroCosto: [centro as CentroCostoCombo | null],
      negocio: [negocio as NegocioView | null],
      documento: [valores?.documento ?? null as string | null, Validators.maxLength(16)],
      nroDocum: [valores?.nroDocum ?? null as number | null],
      fecVenc: [fechaDesdeApi(valores?.fecVenc) as Date | null],
      detalle: [valores?.detalle ?? null as string | null, Validators.maxLength(250)],
      debito: [valores && valores.debito > 0 ? valores.debito : null as number | null],
      credito: [valores && valores.credito > 0 ? valores.credito : null as number | null],
    });
    this.enlazarLinea(g);
    this.aplicarExigencias(g);
    this.aplicarExclusion(g);
    return g;
  }

  private enlazarLinea(g: FormGroup): void {
    g.get('idCuenta')!.valueChanges.subscribe(() => {
      this.aplicarExigencias(g);
      // Al elegir la cuenta de la ultima fila se abre una nueva para seguir digitando
      if (g === this.detalles.at(this.detalles.length - 1) && g.get('idCuenta')!.value != null
        && this.detalles.length < MAX_LINEAS) {
        this.agregarLineaVacia();
      }
    });
    g.get('debito')!.valueChanges.subscribe(() => this.aplicarExclusion(g));
    g.get('credito')!.valueChanges.subscribe(() => this.aplicarExclusion(g));
  }

  /** Un valor en debito bloquea el credito de esa fila (y al reves): una linea tiene uno solo. */
  private aplicarExclusion(g: FormGroup): void {
    if (this.isReadOnly) {
      return;
    }
    const debito = g.get('debito')!;
    const credito = g.get('credito')!;
    const tieneDebito = this.numero(debito.value) > 0;
    const tieneCredito = this.numero(credito.value) > 0;
    if (tieneDebito && credito.enabled) {
      credito.setValue(null, { emitEvent: false });
      credito.disable({ emitEvent: false });
    } else if (tieneCredito && debito.enabled) {
      debito.setValue(null, { emitEvent: false });
      debito.disable({ emitEvent: false });
    } else if (!tieneDebito && !tieneCredito) {
      debito.enable({ emitEvent: false });
      credito.enable({ emitEvent: false });
    }
  }

  /**
   * Habilita en la fila solo lo que la cuenta elegida admite o exige (tercero, documento, vencimiento) y marca
   * como obligatorio lo que exige. Centro de costo y negocio dependen ademas del interruptor de la empresa.
   * El servidor vuelve a validar todo; esto solo guia al usuario.
   */
  private aplicarExigencias(g: FormGroup): void {
    const cuenta = this.cuentaDe(g);
    const persona = g.get('persona')!;
    const documento = g.get('documento')!;
    const nroDocum = g.get('nroDocum')!;
    const fecVenc = g.get('fecVenc')!;
    const centro = g.get('centroCosto')!;
    const negocio = g.get('negocio')!;

    // Si la cuenta pasa a exigir otro tipo de tercero (cliente -> proveedor), el elegido ya no sirve
    const tipoTercero = cuenta?.exigeTercero ? (cuenta.tipoTitular ?? 'CUALQUIERA') : null;
    if (this.tipoTerceroPrevio.has(g) && this.tipoTerceroPrevio.get(g) !== tipoTercero) {
      persona.setValue(null, { emitEvent: false });
    }
    this.tipoTerceroPrevio.set(g, tipoTercero);
    this.activar(persona, !!cuenta?.exigeTercero, !!cuenta?.exigeTercero);
    this.activar(documento, !!cuenta?.exigeDocumento, false);
    this.activar(nroDocum, !!cuenta?.exigeDocumento, false);
    this.activar(fecVenc, !!cuenta?.exigeVencimiento, !!cuenta?.exigeVencimiento);
    this.activar(centro, this.conf.usaCentroCosto && !!cuenta, !!cuenta?.exigeCentroCosto);
    this.activar(negocio, this.conf.usaNegocio && !!cuenta, !!cuenta?.exigeNegocio);
  }

  private activar(control: AbstractControl, habilitado: boolean, obligatorio: boolean): void {
    if (this.isReadOnly) {
      control.disable({ emitEvent: false });
      return;
    }
    if (!habilitado) {
      control.setValue(null, { emitEvent: false });
      control.clearValidators();
      control.disable({ emitEvent: false });
    } else {
      control.enable({ emitEvent: false });
      if (obligatorio) {
        control.setValidators(Validators.required);
      } else {
        control.clearValidators();
      }
    }
    control.updateValueAndValidity({ emitEvent: false });
  }

  agregarLineaVacia(): void {
    if (this.detalles.length >= MAX_LINEAS) {
      return;
    }
    this.detalles.push(this.crearLinea());
  }

  quitarLinea(indice: number): void {
    this.detalles.removeAt(indice);
    this.formulario.markAsDirty();
    // Siempre queda una fila vacia al final para seguir digitando
    if (this.detalles.length === 0 || this.cuentaDe(this.detalles.at(this.detalles.length - 1))) {
      this.agregarLineaVacia();
    }
  }

  duplicarLinea(indice: number): void {
    if (this.detalles.length >= MAX_LINEAS) {
      return;
    }
    const origen = this.detalles.at(indice).getRawValue();
    const copia = this.crearLinea({
      idCuenta: origen.idCuenta, idCentroCosto: origen.centroCosto?.id ?? null, idNegocio: origen.negocio?.id ?? null,
      documento: origen.documento, nroDocum: origen.nroDocum, detalle: origen.detalle,
      debito: this.numero(origen.debito), credito: this.numero(origen.credito),
      idPersona: origen.persona?.idPersona ?? null, codPersona: origen.persona?.codTit ?? null,
      nomPersona: origen.persona?.nombreCompleto ?? null, fecVenc: formatoFechaApi(origen.fecVenc)
    });
    this.detalles.insert(indice + 1, copia);
    this.formulario.markAsDirty();
  }

  private lineaVacia(g: AbstractControl): boolean {
    const v = g.getRawValue();
    return v.idCuenta == null && !this.numero(v.debito) && !this.numero(v.credito) && !v.detalle && !v.persona;
  }

  // ---------------------------------------------------------------- totales

  numero(valor: unknown): number {
    const n = Number(valor);
    return Number.isFinite(n) ? n : 0;
  }

  get totalDebito(): number {
    return this.detalles.controls.reduce((suma, g) => suma + this.numero(g.get('debito')!.value), 0);
  }

  get totalCredito(): number {
    return this.detalles.controls.reduce((suma, g) => suma + this.numero(g.get('credito')!.value), 0);
  }

  /** Diferencia con dos decimales exactos (evita 0.30000000000000004). */
  get diferencia(): number {
    return redondear2(this.totalDebito - this.totalCredito);
  }

  /** 1234567.5 -> "1.234.567,50" (en cero muestra 0,00). */
  formatear(valor: number): string {
    return formatearImporte(valor);
  }

  get cuadrado(): boolean {
    return this.diferencia === 0 && this.totalDebito > 0;
  }

  /** Ancho minimo de la tabla: suma de las columnas visibles (los anchos fijos estan en el scss). */
  get anchoGrilla(): number {
    // # + cuenta + tercero + centro de costo + negocio + detalle + debito + credito
    let ancho = 40 + 360 + 300 + 190 + 190 + 240 + 150 + 150;
    if (this.mostrarDocumento) {
      ancho += 170 + 160;
    }
    if (!this.isReadOnly) {
      ancho += 92;
    }
    return ancho;
  }

  /** Columnas opcionales: solo se muestran si la empresa o alguna fila las usa. */
  get mostrarDocumento(): boolean {
    return this.detalles.controls.some(g => {
      const c = this.cuentaDe(g);
      return !!(c?.exigeDocumento || c?.exigeVencimiento);
    });
  }

  /** Agrega una linea con la diferencia en la columna contraria; la cuenta la elige el usuario. */
  cuadrar(): void {
    const diferencia = this.diferencia;
    if (diferencia === 0 || this.isReadOnly) {
      return;
    }
    // Si la ultima fila esta vacia se usa; si no, se agrega una
    let ultima = this.detalles.at(this.detalles.length - 1);
    if (!ultima || !this.lineaVacia(ultima)) {
      this.agregarLineaVacia();
      ultima = this.detalles.at(this.detalles.length - 1);
    }
    const campo = diferencia > 0 ? 'credito' : 'debito';
    ultima.get(campo)!.setValue(Math.abs(diferencia));
    this.formulario.markAsDirty();
  }

  // ---------------------------------------------------------------- guardar

  enviarFormulario(): void {
    if (this.isReadOnly || this.guardando) {
      return;
    }
    // Las filas totalmente vacias no cuentan (asi el numero de linea que ve el usuario es el del servidor)
    for (let i = this.detalles.length - 1; i >= 0; i--) {
      if (this.lineaVacia(this.detalles.at(i))) {
        this.detalles.removeAt(i);
      }
    }
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.notificacion.showError('Revisa los campos marcados: hay datos obligatorios sin completar.');
      this.agregarLineaVacia();
      return;
    }
    const error = this.validarLineas();
    if (error) {
      this.notificacion.showError(error);
      this.agregarLineaVacia();
      return;
    }

    this.agregarLogAuditoria();
    const cuerpo = this.armarCuerpo();
    this.guardando = true;

    if (this.isEditMode) {
      this.service.edit(cuerpo, this.objeto.idTrans!).subscribe({
        next: () => {
          this.guardando = false;
          this.formulario.markAsPristine();
          this.notificacion.showSuccess('¡Comprobante editado con éxito!');
          this.volver();
        },
        error: (err) => this.alFallar(err, 'No se pudo editar el comprobante.')
      });
    } else {
      this.service.save(cuerpo).subscribe({
        next: (creado) => {
          this.guardando = false;
          this.notificacion.showSuccess(creado
            ? `¡Comprobante ${creado.tipoComprobante} ${creado.nroComprobante} creado con éxito!`
            : '¡Comprobante creado con éxito!');
          this.resetCampos();
        },
        error: (err) => this.alFallar(err, 'No se pudo guardar el comprobante.')
      });
    }
  }

  private alFallar(err: any, mensajePorDefecto: string): void {
    this.guardando = false;
    console.error('Error al guardar:', err);
    this.notificacion.showError(err.error?.message || mensajePorDefecto);
    // Se repone la fila vacia final que se quito al validar
    this.agregarLineaVacia();
    // El ultimo log agregado no se guardo: se retira para no duplicarlo en el siguiente intento
    const logs = this.formulario.get('logs') as FormArray;
    logs.removeAt(logs.length - 1);
  }

  /** Reglas locales de la grilla (el servidor repite todas y agrega las de cada cuenta). */
  private validarLineas(): string | null {
    if (this.detalles.length === 0) {
      return 'El comprobante no tiene líneas.';
    }
    for (let i = 0; i < this.detalles.length; i++) {
      const g = this.detalles.at(i);
      const n = i + 1;
      if (g.get('idCuenta')!.value == null) {
        return `La línea ${n} no tiene cuenta.`;
      }
      if (this.numero(g.get('debito')!.value) <= 0 && this.numero(g.get('credito')!.value) <= 0) {
        return `La línea ${n} no tiene valor.`;
      }
    }
    if (this.diferencia !== 0) {
      return `El asiento no cuadra: diferencia de ${formatearImporte(Math.abs(this.diferencia))}.`;
    }
    return null;
  }

  private armarCuerpo(): any {
    const valores = this.formulario.getRawValue();
    const detalles = this.detalles.controls.map(g => {
      const v = g.getRawValue();
      return {
        idCuenta: v.idCuenta,
        idPersona: v.persona?.idPersona ?? null,
        idCentroCosto: v.centroCosto?.id ?? null,
        idNegocio: v.negocio?.id ?? null,
        documento: v.documento || null,
        nroDocum: v.documento ? this.numero(v.nroDocum) || null : null,
        fecVenc: formatoFechaApi(v.fecVenc),
        detalle: v.detalle || null,
        debito: this.numero(v.debito),
        credito: this.numero(v.credito)
      };
    });
    return {
      idTipocomprobante: valores.idTipocomprobante,
      fecDoc: formatoFechaApi(valores.fecDoc),
      referencia: valores.referencia,
      detalles,
      logs: valores.logs
    };
  }

  /** Tras crear: queda lista una pantalla limpia para el siguiente comprobante (conserva tipo y fecha). */
  private resetCampos(): void {
    this.formulario.get('referencia')?.reset('');
    this.detalles.clear();
    (this.formulario.get('logs') as FormArray).clear();
    this.agregarLineaVacia();
    this.formulario.markAsPristine();
    this.formulario.markAsUntouched();
  }

  // ---------------------------------------------------------------- auditoria

  private cargarLogsExistentes(logs: Auditoria[]): void {
    const logsArray = this.formulario.get('logs') as FormArray;
    logsArray.clear();
    (logs ?? []).forEach(log => {
      logsArray.push(this.fb.group({
        operacion: [log.operacion],
        usuario_mod: [log.usuario_mod],
        fecha_mod: [log.fecha_mod]
      }));
    });
  }

  private agregarLogAuditoria(): void {
    const logData = this.logAuditoria.generarLog(!this.isEditMode ? 'Nuevo' : 'Edicion');
    (this.formulario.get('logs') as FormArray).push(this.fb.group({
      operacion: [logData.operacion],
      usuario_mod: [logData.usuario_mod],
      fecha_mod: [logData.fecha_mod]
    }));
  }

  verHistorialAuditoria(): void {
    const dialogRef = this.dialog.open(AuditoriaDialogComponent, {
      width: '500px',
      data: {
        titulo: `Historial de Auditoría - ${this.objeto.tipoComprobante} ${this.objeto.nroComprobante}`,
        logs: this.formulario.get('logs')?.value
      }
    });
    dialogRef.afterClosed().subscribe(() => {
      (document.activeElement as HTMLElement)?.blur();
    });
  }

}
