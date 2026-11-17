import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from '../../../dependencias/modules_depencias.module';
import { FormArray, FormBuilder, FormGroup, FormsModule, NgForm, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { GrupoContable } from '../../../../core/models/Contabilidad/GrupoContable';
import { Auditoria } from '../../../../core/models/core/Auditoria';
import { GrupoContableService } from '../../../../core/services/Contabilidad/gruposcontables.service';
import { AuditoriaService } from '../../../../core/services/core/auditoria.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';
import { ComboCuentaComponent } from 'src/app/modules/resources/combo-cuenta/combo-cuenta.component';


@Component({
  selector: 'form-cont-gruposcontables',
  imports: [modules_depencias, ReactiveFormsModule, FormsModule, RouterModule, MatCheckboxModule, ComboCuentaComponent],
  templateUrl: './form-gruposcontables.component.html',
  styleUrl: './form-gruposcontables.component.scss'
})
export class FormGrupoContableComponent {

  formulario!: FormGroup;
  titulo_form!: string;

  objeto!: GrupoContable;
  idActual?: number;
  isEditMode: boolean = false;
  isReadOnly: boolean = false;




  @ViewChild('formDirective') formDirective!: NgForm;

  constructor(
    private fb: FormBuilder,
    private service: GrupoContableService,
    private logAuditoria: AuditoriaService,
    private notificacion: NotificacionesService,
    private router: Router,
    private route: ActivatedRoute,
    private dialog: MatDialog
  ) {
    this.objeto = new GrupoContable();
  }

  volver(): void {
    this.router.navigate(['/gruposcontables']);
  }

  ngOnInit(): void {
    this.formulario = this.fb.group({
      id: [null],
      codigo: ['', [Validators.required, Validators.maxLength(15)]],
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      idCuentaInventario: [null],
      idCuentaIngreso: [null],
      idCuentaCosto: [null],
      idCuentaDevolucionVenta: [null],
      idCuentaGasto: [null],
      activo: [true],
      logs: this.fb.array([]),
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
        this.titulo_form = this.isReadOnly ? "DETALLE GRUPOS CONTABLES" : "ACTUALIZACION GRUPOS CONTABLES";
        this.modoEdicion(Number(id));
      } else {
        this.isEditMode = false;
        this.titulo_form = "REGISTRO DE GRUPOS CONTABLES";
        this.objeto = new GrupoContable();
        this.formulario.get('activo')?.patchValue(true);
      }
    });
  }

  modoEdicion(id: number): void {
    this.service.getById(id).subscribe({
      next: (data: GrupoContable) => {
        this.objeto = data;
        this.formulario.get('id')?.patchValue(data.id);
        this.formulario.get('codigo')?.patchValue(data.codigo ?? '');
        this.formulario.get('nombre')?.patchValue(data.nombre ?? '');
        this.formulario.get('idCuentaInventario')?.patchValue(data.idCuentaInventario ?? null);
        this.formulario.get('idCuentaIngreso')?.patchValue(data.idCuentaIngreso ?? null);
        this.formulario.get('idCuentaCosto')?.patchValue(data.idCuentaCosto ?? null);
        this.formulario.get('idCuentaDevolucionVenta')?.patchValue(data.idCuentaDevolucionVenta ?? null);
        this.formulario.get('idCuentaGasto')?.patchValue(data.idCuentaGasto ?? null);
        this.formulario.get('activo')?.patchValue(data.activo);
        this.cargarLogsExistentes(data.logs);
      },
      error: (error) => {
        console.error('Error al cargar el registro:', error);
        this.router.navigate(['/gruposcontables']);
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
          this.router.navigate(['/gruposcontables']);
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
    this.objeto = new GrupoContable();
    this.formDirective.resetForm();
    this.formulario.get('activo')?.patchValue(true);
    this.formulario.patchValue({ codigo: '', nombre: '', idCuentaInventario: null, idCuentaIngreso: null, idCuentaCosto: null, idCuentaDevolucionVenta: null, idCuentaGasto: null });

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
