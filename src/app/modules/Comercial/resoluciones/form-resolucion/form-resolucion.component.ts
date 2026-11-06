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

  @ViewChild('formDirective') formDirective!: NgForm;

  constructor(private fb: FormBuilder,
    private resolucionesService: ResolucionesService,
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
      nroResolucion: datos.nroResolucion?.trim() || null,
      fechaResolucion: this.aTexto(datos.fechaResolucion),
      vigenciaDesde: this.aTexto(datos.vigenciaDesde),
      vigenciaHasta: this.aTexto(datos.vigenciaHasta),
      rangoDesde: this.aNumero(datos.rangoDesde),
      rangoHasta: this.aNumero(datos.rangoHasta),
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
