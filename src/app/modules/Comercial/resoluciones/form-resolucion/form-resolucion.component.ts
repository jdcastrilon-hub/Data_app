import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from 'src/app/modules/dependencias/modules_depencias.module';
import { FormArray, FormBuilder, FormGroup, FormsModule, NgForm, ReactiveFormsModule, Validators } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { SucursalCombo } from 'src/app/core/interfaces/Core/SucursalCombo';
import { Resolucion } from 'src/app/core/models/Ventas/Resolucion';
import { Auditoria } from 'src/app/core/models/core/Auditoria';
import { ResolucionesService } from 'src/app/core/services/Ventas/resoluciones.service';
import { FacturacionElectronicaService } from 'src/app/core/services/Ventas/facturacion-electronica.service';
import { RangoProveedor } from 'src/app/core/interfaces/Comercial/RangoProveedor';
import { SucursalServiceService } from 'src/app/core/services/General/sucursal-service.service';
import { AuditoriaService } from 'src/app/core/services/core/auditoria.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';

// Campos que definen la autorizacion: se bloquean cuando la resolucion ya emitio documentos.
const CAMPOS_AUTORIZACION = [
  'idSucursal', 'clase', 'prefijo', 'nroResolucion', 'fechaResolucion',
  'vigenciaDesde', 'vigenciaHasta', 'rangoDesde', 'rangoHasta'
];
const CAMPOS_LEGALES = [
  'nroResolucion', 'fechaResolucion', 'vigenciaDesde', 'vigenciaHasta', 'rangoDesde', 'rangoHasta'
];

@Component({
  selector: 'app-form-resolucion',
  imports: [modules_depencias, ReactiveFormsModule, FlexLayoutModule, FormsModule, RouterModule,
    MatCheckboxModule, MatDatepickerModule],
  templateUrl: './form-resolucion.component.html',
  styleUrl: './form-resolucion.component.scss'
})
export class FormResolucionComponent {

  formulario!: FormGroup;
  objeto!: Resolucion;
  titulo_form: string = 'REGISTRO DE RESOLUCION';
  isEditMode: boolean = false;
  isReadOnly: boolean = false;
  idResolucion!: number;

  list_sucursal: SucursalCombo[] = [];

  // Las clases fijas de documento (la nota no lleva datos legales de resolucion DIAN).
  list_clases = [
    { valor: 'Factura', nombre: 'Factura' },
    { valor: 'NotaCredito', nombre: 'Nota crédito' },
    { valor: 'NotaDebito', nombre: 'Nota débito' },
  ];

  // Rangos de factura de la empresa en su proveedor de facturacion electronica. Si no hay (sin configurar, no responde o
  // la clase es nota) el campo sigue siendo de digitacion manual.
  rangos: RangoProveedor[] = [];
  mensajeRangos: string | null = null;
  private rangosCargados = false;
  private resolucionCargada = false;
  // Los datos legales se tomaron del rango del proveedor para mostrarlos (aun no estan guardados en la resolucion)
  datosTomadosDelProveedor = false;

  @ViewChild('formDirective') formDirective!: NgForm;

  constructor(private fb: FormBuilder,
    private resolucionesService: ResolucionesService,
    private feService: FacturacionElectronicaService,
    private sucursalService: SucursalServiceService,
    private logAuditoria: AuditoriaService,
    private notificacion: NotificacionesService,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private router: Router) {
    this.objeto = new Resolucion();
  }

  get esFactura(): boolean {
    return this.formulario.get('clase')?.value === 'Factura';
  }

  // Ya tiene documentos emitidos: solo se puede activar/desactivar.
  get bloqueada(): boolean {
    return this.isEditMode && this.objeto.usada;
  }

  volver(): void {
    this.router.navigate(['/resoluciones']);
  }

  ngOnInit() {
    this.formulario = this.fb.group({
      idResolucion: [this.objeto.idResolucion],
      idSucursal: [this.objeto.idSucursal],
      clase: [this.objeto.clase, Validators.required],
      prefijo: [this.objeto.prefijo, [Validators.required, Validators.maxLength(8)]],
      nroResolucion: [this.objeto.nroResolucion],
      fechaResolucion: [null as Date | null],
      vigenciaDesde: [null as Date | null],
      vigenciaHasta: [null as Date | null],
      rangoDesde: [this.objeto.rangoDesde, Validators.min(1)],
      rangoHasta: [this.objeto.rangoHasta, Validators.min(1)],
      // Solo se define al crear: despues el consecutivo avanza unicamente por uso.
      siguienteNumero: [this.objeto.siguienteNumero, Validators.min(1)],
      // Enlace con el rango del proveedor de facturacion electronica; se puede editar aunque la resolucion ya se haya usado.
      idExterno: [this.objeto.idExterno],
      activo: [true],
      fechaMod: [this.objeto.fechaMod],
      logs: this.fb.array([])
    });

    // Las notas no llevan datos legales: se limpian al cambiar de clase.
    this.formulario.get('clase')?.valueChanges.subscribe(clase => {
      if (clase !== 'Factura') {
        CAMPOS_LEGALES.forEach(c => this.formulario.get(c)?.setValue(null));
      }
    });

    this.isReadOnly = this.route.snapshot.url.some(segment => segment.path === 'view');
    if (this.isReadOnly) {
      this.formulario.disable();
    }

    this.cargarSucursales();
    this.cargarRangos();

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.isEditMode = true;
        this.idResolucion = Number(id);
        this.titulo_form = this.isReadOnly ? 'DETALLE RESOLUCION' : 'ACTUALIZACION RESOLUCION';
        this.ModoEdicion(this.idResolucion);
      } else {
        this.isEditMode = false;
        this.titulo_form = 'REGISTRO DE RESOLUCION';
        this.objeto = new Resolucion();
      }
    });
  }

  cargarRangos(): void {
    this.feService.listRangos().subscribe({
      next: (r) => {
        this.rangos = r.configurado ? r.rangos : [];
        this.mensajeRangos = r.mensaje ?? null;
        this.rangosCargados = true;
        this.completarDatosDelRango();
      },
      error: (err) => console.error('Error consultando los rangos del proveedor', err)
    });
  }

  // El combo de rangos solo aplica a facturas y cuando el proveedor devolvio rangos.
  get mostrarComboRangos(): boolean {
    return this.esFactura && this.rangos.length > 0;
  }

  // Los rangos del proveedor; si la resolucion ya esta enlazada a uno que no aparece (otro proveedor, rango borrado)
  // se agrega para no perder el valor guardado.
  get opcionesRango(): RangoProveedor[] {
    const actual = this.formulario.get('idExterno')?.value;
    if (actual && !this.rangos.some(r => r.idExterno === actual)) {
      return [...this.rangos, { idExterno: actual, documento: '', vencido: false }];
    }
    return this.rangos;
  }

  etiquetaRango(r: RangoProveedor): string {
    if (!r.prefijo && r.desde == null) {
      return `Rango ${r.idExterno} (no aparece en el proveedor)`;
    }
    const partes = [r.prefijo ?? '', r.desde != null && r.hasta != null ? `${r.desde} al ${r.hasta}` : '',
      r.resolucion ? `Res. ${r.resolucion}` : '', r.vigenteHasta ? `vence ${this.aTextoCorto(r.vigenteHasta)}` : ''];
    return partes.filter(Boolean).join(' · ') + (r.vencido ? ' (vencido)' : '');
  }

  private aTextoCorto(iso: string): string {
    const [anio, mes, dia] = iso.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  private legalesVacios(): boolean {
    return CAMPOS_LEGALES.every(c => {
      const v = this.formulario.get(c)?.value;
      return v === null || v === undefined || v === '';
    });
  }

  // La base exige que el consecutivo de Nekoor (ultimo numero) quede dentro del rango de la resolucion. Los datos del
  // rango del proveedor solo se pueden GUARDAR en la resolucion al crearla (el consecutivo arranca en el del proveedor) o
  // si la resolucion aun no se uso y su consecutivo cabe en ese rango. Si no, se muestran solo como informacion.
  private puedeGuardarDatosDelRango(rango: RangoProveedor): boolean {
    if (!this.isEditMode) {
      return true;
    }
    const ultimo = this.objeto.ultimoNumero ?? 0;
    return !this.bloqueada && rango.desde != null && rango.hasta != null && ultimo >= rango.desde - 1 && ultimo <= rango.hasta;
  }

  // Resolucion ya enlazada a un rango del proveedor pero con sus datos legales vacios: se muestran los del proveedor
  // (informativos), sin tocar el prefijo ni el consecutivo. No se guardan (ver puedeGuardarDatosDelRango).
  private completarDatosDelRango(): void {
    if (!this.rangosCargados || !this.resolucionCargada || !this.esFactura) {
      return;
    }
    const rango = this.rangos.find(r => r.idExterno === this.formulario.get('idExterno')?.value);
    if (!rango || !this.legalesVacios()) {
      return;
    }
    this.aplicarDatosLegales(rango);
    this.datosTomadosDelProveedor = !this.puedeGuardarDatosDelRango(rango);
  }

  private aplicarDatosLegales(rango: RangoProveedor): void {
    this.formulario.patchValue({
      nroResolucion: rango.resolucion ?? null,
      fechaResolucion: this.aFecha(rango.vigenteDesde ?? null),
      vigenciaDesde: this.aFecha(rango.vigenteDesde ?? null),
      vigenciaHasta: this.aFecha(rango.vigenteHasta ?? null),
      rangoDesde: rango.desde ?? null,
      rangoHasta: rango.hasta ?? null
    });
  }

  // Al elegir un rango del proveedor se llenan solos el prefijo y los datos de la resolucion (y, al crear, el consecutivo
  // inicial). Si no se pueden guardar en esta resolucion (ya se uso, o su consecutivo queda fuera de ese rango) solo se
  // cambia el enlace y los datos del proveedor se muestran como informacion.
  alElegirRango(idExterno: string): void {
    this.formulario.patchValue({ idExterno: idExterno || null });
    this.datosTomadosDelProveedor = false;
    const rango = this.rangos.find(r => r.idExterno === idExterno);
    if (!rango) {
      return;
    }
    if (!this.puedeGuardarDatosDelRango(rango)) {
      if (this.legalesVacios()) {
        this.aplicarDatosLegales(rango);
        this.datosTomadosDelProveedor = true;
      }
      return;
    }
    const siguiente = rango.actual != null && rango.desde != null && rango.hasta != null
      && rango.actual >= rango.desde && rango.actual <= rango.hasta ? rango.actual : rango.desde;
    this.aplicarDatosLegales(rango);
    this.formulario.patchValue({
      prefijo: rango.prefijo ?? this.formulario.get('prefijo')?.value,
      // Solo al crear: con el proveedor el numero lo asigna el, esto es lo que Nekoor numeraria por su cuenta
      ...(this.isEditMode ? {} : { siguienteNumero: siguiente ?? null })
    });
    this.formulario.markAsDirty();
  }

  cargarSucursales(): void {
    this.sucursalService.sucursalesxBodegas().subscribe({
      next: (data) => this.list_sucursal = data,
      error: (err) => console.error('Error cargando sucursales', err)
    });
  }

  ModoEdicion(id: number): void {
    this.resolucionesService.getById(id).subscribe({
      next: (data: Resolucion) => {
        this.objeto = data;
        this.cargarLogsExistentes(data.logs);

        this.formulario.patchValue({
          idResolucion: data.idResolucion,
          idSucursal: data.idSucursal,
          clase: data.clase,
          prefijo: data.prefijo,
          nroResolucion: data.nroResolucion,
          fechaResolucion: this.aFecha(data.fechaResolucion),
          vigenciaDesde: this.aFecha(data.vigenciaDesde),
          vigenciaHasta: this.aFecha(data.vigenciaHasta),
          rangoDesde: data.rangoDesde,
          rangoHasta: data.rangoHasta,
          // En edicion se muestra el siguiente numero a emitir, no se puede cambiar.
          siguienteNumero: data.siguienteNumero ?? data.ultimoNumero + 1,
          idExterno: data.idExterno,
          activo: data.activo
        });

        this.formulario.get('siguienteNumero')?.disable();
        if (data.usada && !this.isReadOnly) {
          CAMPOS_AUTORIZACION.forEach(c => this.formulario.get(c)?.disable());
        }
        this.resolucionCargada = true;
        this.completarDatosDelRango();
      },
      error: (err) => {
        console.error('Error al cargar la resolución:', err);
        this.router.navigate(['/resoluciones']);
      }
    });
  }

  // 'yyyy-MM-dd' (solo fecha) -> Date local, sin el corrimiento de zona horaria de new Date('yyyy-MM-dd').
  private aFecha(valor: string | null): Date | null {
    if (!valor) {
      return null;
    }
    const [anio, mes, dia] = valor.split('-').map(Number);
    return new Date(anio, mes - 1, dia);
  }

  // Date -> 'yyyy-MM-dd' con los componentes locales (el input es una fecha de calendario).
  private aTexto(valor: Date | null): string | null {
    if (!valor) {
      return null;
    }
    const mes = String(valor.getMonth() + 1).padStart(2, '0');
    const dia = String(valor.getDate()).padStart(2, '0');
    return `${valor.getFullYear()}-${mes}-${dia}`;
  }

  private aNumero(valor: any): number | null {
    return valor === null || valor === undefined || valor === '' ? null : Number(valor);
  }

  cargarLogsExistentes(logs: Auditoria[]): void {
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

  verHistorialAuditoria(): void {
    const dialogRef = this.dialog.open(AuditoriaDialogComponent, {
      width: '500px',
      data: {
        titulo: `Historial de Auditoría - ${this.objeto.prefijo}`,
        logs: this.formulario.get('logs')?.value
      }
    });

    dialogRef.afterClosed().subscribe(() => {
      (document.activeElement as HTMLElement)?.blur();
    });
  }

  agregarLogAuditoria() {
    const logData = this.logAuditoria.generarLog(!this.isEditMode ? 'Nuevo' : 'Edicion');

    const auditoriaGroup = this.fb.group({
      operacion: [logData.operacion],
      usuario_mod: [logData.usuario_mod],
      fecha_mod: [logData.fecha_mod]
    });

    const logsArray = this.formulario.get('logs') as FormArray;
    logsArray.push(auditoriaGroup);
  }

  enviarFormulario() {
    this.formulario.patchValue({ fechaMod: new Date().toISOString() });

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.agregarLogAuditoria();

    // getRawValue incluye los campos deshabilitados (resolucion usada): el backend
    // los compara contra lo guardado y solo deja pasar el cambio de "activo".
    const datos = this.formulario.getRawValue();
    const jsonParaAPI = {
      idSucursal: datos.idSucursal,
      clase: datos.clase,
      prefijo: datos.prefijo,
      // Los datos que solo se mostraron como informacion del proveedor no se envian (la resolucion los conserva vacios)
      nroResolucion: this.datosTomadosDelProveedor ? null : (datos.nroResolucion?.trim() || null),
      fechaResolucion: this.datosTomadosDelProveedor ? null : this.aTexto(datos.fechaResolucion),
      vigenciaDesde: this.datosTomadosDelProveedor ? null : this.aTexto(datos.vigenciaDesde),
      vigenciaHasta: this.datosTomadosDelProveedor ? null : this.aTexto(datos.vigenciaHasta),
      rangoDesde: this.datosTomadosDelProveedor ? null : this.aNumero(datos.rangoDesde),
      rangoHasta: this.datosTomadosDelProveedor ? null : this.aNumero(datos.rangoHasta),
      siguienteNumero: this.isEditMode ? null : this.aNumero(datos.siguienteNumero),
      idExterno: datos.idExterno?.toString().trim() || null,
      activo: datos.activo,
      fechaMod: datos.fechaMod,
      logs: datos.logs
    };

    if (this.isEditMode) {
      this.resolucionesService.edit(this.idResolucion, jsonParaAPI).subscribe({
        next: () => {
          this.notificacion.showSuccess('¡Resolución actualizada con éxito!');
          this.router.navigate(['/resoluciones']);
        },
        error: (err) => console.error('Error al guardar:', err)
      });
    } else {
      this.resolucionesService.save(jsonParaAPI).subscribe({
        next: () => {
          this.notificacion.showSuccess('¡Resolución guardada con éxito!');
          this.resetCampos();
        },
        error: (err) => console.error('Error al guardar:', err)
      });
    }
  }

  resetCampos() {
    this.objeto = new Resolucion();
    this.formDirective.resetForm();
    const logsArray = this.formulario.get('logs') as FormArray;
    logsArray.clear();
    this.formulario.patchValue({ clase: 'Factura', activo: true });
  }

}
