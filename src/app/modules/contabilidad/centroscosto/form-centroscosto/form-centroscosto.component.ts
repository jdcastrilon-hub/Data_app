import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from '../../../dependencias/modules_depencias.module';
import { FormArray, FormBuilder, FormGroup, FormsModule, NgForm, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { CentroCosto } from '../../../../core/models/Contabilidad/CentroCosto';
import { Auditoria } from '../../../../core/models/core/Auditoria';
import { CentroCostoService } from '../../../../core/services/Contabilidad/centroscosto.service';
import { AuditoriaService } from '../../../../core/services/core/auditoria.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';
import { CentroCostoCombo } from '../../../../core/interfaces/Contabilidad/CentroCostoCombo';
import { SucursalServiceService } from '../../../../core/services/General/sucursal-service.service';

@Component({
  selector: 'form-cont-centroscosto',
  imports: [modules_depencias, ReactiveFormsModule, FormsModule, RouterModule, MatCheckboxModule],
  templateUrl: './form-centroscosto.component.html',
  styleUrl: './form-centroscosto.component.scss'
})
export class FormCentroCostoComponent {

  formulario!: FormGroup;
  titulo_form!: string;

  objeto!: CentroCosto;
  idActual?: number;
  isEditMode: boolean = false;
  isReadOnly: boolean = false;

  opciones_imputable = [{ valor: null, texto: 'Heredar del auxiliar' }, { valor: true, texto: 'Sí, exigir' }, { valor: false, texto: 'No exigir' }];
  lista_idPadre: CentroCostoCombo[] = [];
  lista_idSucursal: any[] = [];

  @ViewChild('formDirective') formDirective!: NgForm;

  constructor(
    private fb: FormBuilder,
    private service: CentroCostoService,
    private logAuditoria: AuditoriaService,
    private notificacion: NotificacionesService,
    private router: Router,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private sucursalService: SucursalServiceService
  ) {
    this.objeto = new CentroCosto();
  }

  volver(): void {
    this.router.navigate(['/centroscosto']);
  }

  ngOnInit(): void {
    this.formulario = this.fb.group({
      id: [null],
      codigo: ['', [Validators.required, Validators.maxLength(15)]],
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      idPadre: [null],
      imputable: [null],
      idSucursal: [null],
      activo: [true],
      logs: this.fb.array([]),
    });

    this.service.listCombo().subscribe(d => this.lista_idPadre = d);
    this.sucursalService.listCombo().subscribe(d => this.lista_idSucursal = d);

    this.isReadOnly = this.route.snapshot.url.some(segment => segment.path === 'view');
    if (this.isReadOnly) {
      this.formulario.disable();
    }

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');

      if (id) {
        this.isEditMode = true;
        this.idActual = Number(id);
        this.titulo_form = this.isReadOnly ? "DETALLE CENTROS DE COSTO" : "ACTUALIZACION CENTROS DE COSTO";
        this.modoEdicion(Number(id));
      } else {
        this.isEditMode = false;
        this.titulo_form = "REGISTRO DE CENTROS DE COSTO";
        this.objeto = new CentroCosto();
        this.formulario.get('activo')?.patchValue(true);
      }
    });
  }

  modoEdicion(id: number): void {
    this.service.getById(id).subscribe({
      next: (data: CentroCosto) => {
        this.objeto = data;
        this.formulario.get('id')?.patchValue(data.id);
        this.formulario.get('codigo')?.patchValue(data.codigo ?? '');
        this.formulario.get('nombre')?.patchValue(data.nombre ?? '');
        this.formulario.get('idPadre')?.patchValue(data.idPadre ?? null);
        this.formulario.get('imputable')?.patchValue(data.imputable ?? null);
        this.formulario.get('idSucursal')?.patchValue(data.idSucursal ?? null);
        this.formulario.get('activo')?.patchValue(data.activo);
        this.cargarLogsExistentes(data.logs);
      },
      error: (error) => {
        console.error('Error al cargar el registro:', error);
        this.router.navigate(['/centroscosto']);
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
          this.router.navigate(['/centroscosto']);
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
    this.objeto = new CentroCosto();
    this.formDirective.resetForm();
    this.formulario.get('activo')?.patchValue(true);
    this.formulario.patchValue({ codigo: '', nombre: '', idPadre: null, imputable: null, idSucursal: null });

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
