import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from '../../../dependencias/modules_depencias.module';
import { FormArray, FormBuilder, FormGroup, FormsModule, NgForm, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { AuxiliarContable } from '../../../../core/models/Contabilidad/AuxiliarContable';
import { Auditoria } from '../../../../core/models/core/Auditoria';
import { AuxiliarContableService } from '../../../../core/services/Contabilidad/auxiliarescontables.service';
import { AuditoriaService } from '../../../../core/services/core/auditoria.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';


@Component({
  selector: 'form-cont-auxiliarescontables',
  imports: [modules_depencias, ReactiveFormsModule, FormsModule, RouterModule, MatCheckboxModule],
  templateUrl: './form-auxiliarescontables.component.html',
  styleUrl: './form-auxiliarescontables.component.scss'
})
export class FormAuxiliarContableComponent {

  formulario!: FormGroup;
  titulo_form!: string;

  objeto!: AuxiliarContable;
  idActual?: number;
  isEditMode: boolean = false;
  isReadOnly: boolean = false;

  opciones_tipo = [{ valor: 'DISPONIBLE', texto: 'Disponible' }, { valor: 'DEUDORES', texto: 'Deudores' }, { valor: 'ACREEDORES', texto: 'Acreedores' }, { valor: 'IMPUESTOS', texto: 'Impuestos' }, { valor: 'BIENES', texto: 'Bienes' }, { valor: 'IMPUTACION', texto: 'Imputación directa' }];
  opciones_analizaTitular = [{ valor: null, texto: 'Heredar del auxiliar' }, { valor: true, texto: 'Sí, exigir' }, { valor: false, texto: 'No exigir' }];
  opciones_tipoTitular = [{ valor: 'CLIENTE', texto: 'Cliente' }, { valor: 'PROVEEDOR', texto: 'Proveedor' }, { valor: 'EMPLEADO', texto: 'Empleado' }, { valor: 'CUALQUIERA', texto: 'Cualquiera' }];
  opciones_analizaDocumento = [{ valor: null, texto: 'Heredar del auxiliar' }, { valor: true, texto: 'Sí, exigir' }, { valor: false, texto: 'No exigir' }];
  opciones_analizaVencimiento = [{ valor: null, texto: 'Heredar del auxiliar' }, { valor: true, texto: 'Sí, exigir' }, { valor: false, texto: 'No exigir' }];
  opciones_signo = [{ valor: 1, texto: 'Deudor (+1)' }, { valor: -1, texto: 'Acreedor (-1)' }];
  opciones_esDisponible = [{ valor: null, texto: 'Heredar del auxiliar' }, { valor: true, texto: 'Sí, exigir' }, { valor: false, texto: 'No exigir' }];
  opciones_esConciliable = [{ valor: null, texto: 'Heredar del auxiliar' }, { valor: true, texto: 'Sí, exigir' }, { valor: false, texto: 'No exigir' }];
  opciones_exigeCentroCosto = [{ valor: null, texto: 'Heredar del auxiliar' }, { valor: true, texto: 'Sí, exigir' }, { valor: false, texto: 'No exigir' }];
  opciones_exigeNegocio = [{ valor: null, texto: 'Heredar del auxiliar' }, { valor: true, texto: 'Sí, exigir' }, { valor: false, texto: 'No exigir' }];


  @ViewChild('formDirective') formDirective!: NgForm;

  constructor(
    private fb: FormBuilder,
    private service: AuxiliarContableService,
    private logAuditoria: AuditoriaService,
    private notificacion: NotificacionesService,
    private router: Router,
    private route: ActivatedRoute,
    private dialog: MatDialog
  ) {
    this.objeto = new AuxiliarContable();
  }

  volver(): void {
    this.router.navigate(['/auxiliarescontables']);
  }

  ngOnInit(): void {
    this.formulario = this.fb.group({
      id: [null],
      codigo: ['', [Validators.required, Validators.maxLength(15)]],
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      tipo: ['', [Validators.required]],
      analizaTitular: [null],
      tipoTitular: [null],
      analizaDocumento: [null],
      analizaVencimiento: [null],
      signo: [1],
      esDisponible: [null],
      esConciliable: [null],
      exigeCentroCosto: [null],
      exigeNegocio: [null],
      activo: [true],
      logs: this.fb.array([]),
    });

    this.formulario.get('analizaTitular')!.valueChanges.subscribe(v => {
      if (!v) {
        this.formulario.patchValue({ tipoTitular: null, analizaDocumento: false, analizaVencimiento: false });
      }
    });
    this.formulario.get('analizaDocumento')!.valueChanges.subscribe(v => {
      if (!v) {
        this.formulario.patchValue({ analizaVencimiento: false });
      }
    });



    this.isReadOnly = this.route.snapshot.url.some(segment => segment.path === 'view');
    if (this.isReadOnly) {
      this.formulario.disable();
    }

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');

      if (id) {
        this.isEditMode = true;
        this.idActual = Number(id);
        this.titulo_form = this.isReadOnly ? "DETALLE AUXILIARES CONTABLES" : "ACTUALIZACION AUXILIARES CONTABLES";
        this.modoEdicion(Number(id));
      } else {
        this.isEditMode = false;
        this.titulo_form = "REGISTRO DE AUXILIARES CONTABLES";
        this.objeto = new AuxiliarContable();
        this.formulario.get('activo')?.patchValue(true);
      }
    });
  }

  modoEdicion(id: number): void {
    this.service.getById(id).subscribe({
      next: (data: AuxiliarContable) => {
        this.objeto = data;
        this.formulario.get('id')?.patchValue(data.id);
        this.formulario.get('codigo')?.patchValue(data.codigo ?? '');
        this.formulario.get('nombre')?.patchValue(data.nombre ?? '');
        this.formulario.get('tipo')?.patchValue(data.tipo ?? '');
        this.formulario.get('analizaTitular')?.patchValue(data.analizaTitular ?? null);
        this.formulario.get('tipoTitular')?.patchValue(data.tipoTitular ?? null);
        this.formulario.get('analizaDocumento')?.patchValue(data.analizaDocumento ?? null);
        this.formulario.get('analizaVencimiento')?.patchValue(data.analizaVencimiento ?? null);
        this.formulario.get('signo')?.patchValue(data.signo ?? 1);
        this.formulario.get('esDisponible')?.patchValue(data.esDisponible ?? null);
        this.formulario.get('esConciliable')?.patchValue(data.esConciliable ?? null);
        this.formulario.get('exigeCentroCosto')?.patchValue(data.exigeCentroCosto ?? null);
        this.formulario.get('exigeNegocio')?.patchValue(data.exigeNegocio ?? null);
        this.formulario.get('activo')?.patchValue(data.activo);
        this.cargarLogsExistentes(data.logs);
      },
      error: (error) => {
        console.error('Error al cargar el registro:', error);
        this.router.navigate(['/auxiliarescontables']);
      }
    });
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
        titulo: `Historial de Auditoría - ${this.objeto.codigo}`,
        logs: this.formulario.get('logs')?.value
      }
    });

    dialogRef.afterClosed().subscribe(() => {
      (document.activeElement as HTMLElement)?.blur();
    });
  }

  enviarFormulario() {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.agregarLogAuditoria();

    // La empresa la pone el servidor desde el token: no se envia
    const cuerpo = { ...this.formulario.getRawValue(), fechaMod: new Date().toISOString() };

    if (this.isEditMode) {
      this.service.edit(cuerpo, this.objeto.id!).subscribe({
        next: () => {
          this.notificacion.showSuccess('¡Registro editado con éxito!');
          this.router.navigate(['/auxiliarescontables']);
        },
        error: (err) => {
          console.error('Error al guardar:', err);
          this.notificacion.showError(err.error?.message || 'No se pudo editar el registro.');
        }
      });
    } else {
      const { id, ...bodyJson } = cuerpo;
      this.service.save(bodyJson).subscribe({
        next: () => {
          this.notificacion.showSuccess('¡Registro creado con éxito!');
          this.resetCampos();
        },
        error: (err) => {
          console.error('Error al guardar:', err);
          this.notificacion.showError(err.error?.message || 'No se pudo guardar el registro.');
        }
      });
    }
  }

  resetCampos(): void {
    this.objeto = new AuxiliarContable();
    this.formDirective.resetForm();
    this.formulario.get('activo')?.patchValue(true);
    this.formulario.patchValue({ codigo: '', nombre: '', tipo: '', analizaTitular: null, tipoTitular: null, analizaDocumento: null, analizaVencimiento: null, signo: 1, esDisponible: null, esConciliable: null, exigeCentroCosto: null, exigeNegocio: null });

    const logsArray = this.formulario.get('logs') as FormArray;
    logsArray.clear();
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

}
