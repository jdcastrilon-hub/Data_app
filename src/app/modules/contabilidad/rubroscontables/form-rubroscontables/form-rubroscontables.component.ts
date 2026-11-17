import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from '../../../dependencias/modules_depencias.module';
import { FormArray, FormBuilder, FormGroup, FormsModule, NgForm, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { RubroContable } from '../../../../core/models/Contabilidad/RubroContable';
import { Auditoria } from '../../../../core/models/core/Auditoria';
import { RubroContableService } from '../../../../core/services/Contabilidad/rubroscontables.service';
import { AuditoriaService } from '../../../../core/services/core/auditoria.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';
import { RubroContableCombo } from '../../../../core/interfaces/Contabilidad/RubroContableCombo';

@Component({
  selector: 'form-cont-rubroscontables',
  imports: [modules_depencias, ReactiveFormsModule, FormsModule, RouterModule, MatCheckboxModule],
  templateUrl: './form-rubroscontables.component.html',
  styleUrl: './form-rubroscontables.component.scss'
})
export class FormRubroContableComponent {

  formulario!: FormGroup;
  titulo_form!: string;

  objeto!: RubroContable;
  idActual?: number;
  isEditMode: boolean = false;
  isReadOnly: boolean = false;

  opciones_estado = [{ valor: 'BALANCE', texto: 'Balance' }, { valor: 'RESULTADOS', texto: 'Resultados' }];
  opciones_signoPresentacion = [{ valor: 1, texto: 'Normal (+1)' }, { valor: -1, texto: 'Invertido (-1)' }];
  lista_idPadre: RubroContableCombo[] = [];

  @ViewChild('formDirective') formDirective!: NgForm;

  constructor(
    private fb: FormBuilder,
    private service: RubroContableService,
    private logAuditoria: AuditoriaService,
    private notificacion: NotificacionesService,
    private router: Router,
    private route: ActivatedRoute,
    private dialog: MatDialog
  ) {
    this.objeto = new RubroContable();
  }

  volver(): void {
    this.router.navigate(['/rubroscontables']);
  }

  ngOnInit(): void {
    this.formulario = this.fb.group({
      id: [null],
      codigo: ['', [Validators.required, Validators.maxLength(15)]],
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      idPadre: [null],
      estado: ['', [Validators.required]],
      orden: [0, [Validators.required]],
      signoPresentacion: [1],
      activo: [true],
      logs: this.fb.array([]),
    });

    this.service.listCombo().subscribe(d => this.lista_idPadre = d);

    this.isReadOnly = this.route.snapshot.url.some(segment => segment.path === 'view');
    if (this.isReadOnly) {
      this.formulario.disable();
    }

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');

      if (id) {
        this.isEditMode = true;
        this.idActual = Number(id);
        this.titulo_form = this.isReadOnly ? "DETALLE RUBROS CONTABLES" : "ACTUALIZACION RUBROS CONTABLES";
        this.modoEdicion(Number(id));
      } else {
        this.isEditMode = false;
        this.titulo_form = "REGISTRO DE RUBROS CONTABLES";
        this.objeto = new RubroContable();
        this.formulario.get('activo')?.patchValue(true);
      }
    });
  }

  modoEdicion(id: number): void {
    this.service.getById(id).subscribe({
      next: (data: RubroContable) => {
        this.objeto = data;
        this.formulario.get('id')?.patchValue(data.id);
        this.formulario.get('codigo')?.patchValue(data.codigo ?? '');
        this.formulario.get('nombre')?.patchValue(data.nombre ?? '');
        this.formulario.get('idPadre')?.patchValue(data.idPadre ?? null);
        this.formulario.get('estado')?.patchValue(data.estado ?? '');
        this.formulario.get('orden')?.patchValue(data.orden ?? 0);
        this.formulario.get('signoPresentacion')?.patchValue(data.signoPresentacion ?? 1);
        this.formulario.get('activo')?.patchValue(data.activo);
        this.cargarLogsExistentes(data.logs);
      },
      error: (error) => {
        console.error('Error al cargar el registro:', error);
        this.router.navigate(['/rubroscontables']);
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
          this.router.navigate(['/rubroscontables']);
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
    this.objeto = new RubroContable();
    this.formDirective.resetForm();
    this.formulario.get('activo')?.patchValue(true);
    this.formulario.patchValue({ codigo: '', nombre: '', idPadre: null, estado: '', orden: 0, signoPresentacion: 1 });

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
