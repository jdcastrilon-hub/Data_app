import { Component, ViewChild } from '@angular/core';
import { modules_depencias } from '../../../dependencias/modules_depencias.module';
import { FormArray, FormBuilder, FormGroup, FormsModule, NgForm, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { CuentaContable } from '../../../../core/models/Contabilidad/CuentaContable';
import { Auditoria } from '../../../../core/models/core/Auditoria';
import { CuentaContableService } from '../../../../core/services/Contabilidad/cuentascontables.service';
import { AuditoriaService } from '../../../../core/services/core/auditoria.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';
import { ComboCuentaComponent } from 'src/app/modules/resources/combo-cuenta/combo-cuenta.component';
import { AuxiliarContableCombo } from '../../../../core/interfaces/Contabilidad/AuxiliarContableCombo';
import { AuxiliarContableService } from '../../../../core/services/Contabilidad/auxiliarescontables.service';
import { RubroContableCombo } from '../../../../core/interfaces/Contabilidad/RubroContableCombo';
import { RubroContableService } from '../../../../core/services/Contabilidad/rubroscontables.service';

@Component({
  selector: 'form-cont-cuentascontables',
  imports: [modules_depencias, ReactiveFormsModule, FormsModule, RouterModule, MatCheckboxModule, ComboCuentaComponent],
  templateUrl: './form-cuentascontables.component.html',
  styleUrl: './form-cuentascontables.component.scss'
})
export class FormCuentaContableComponent {

  formulario!: FormGroup;
  titulo_form!: string;

  objeto!: CuentaContable;
  idActual?: number;
  isEditMode: boolean = false;
  isReadOnly: boolean = false;

  opciones_tipo = [{ valor: 'ACTIVO', texto: 'Activo' }, { valor: 'INVENTARIO', texto: 'Inventario' }, { valor: 'ACTIVO_FIJO', texto: 'Activo fijo' }, { valor: 'PASIVO', texto: 'Pasivo' }, { valor: 'PATRIMONIO', texto: 'Patrimonio' }, { valor: 'INGRESO', texto: 'Ingreso' }, { valor: 'GASTO', texto: 'Gasto' }, { valor: 'COSTO', texto: 'Costo' }, { valor: 'ORDEN', texto: 'Cuentas de orden' }, { valor: 'NOCONTABLE', texto: 'No contable' }];
  opciones_naturaleza = [{ valor: 'D', texto: 'Débito (D)' }, { valor: 'C', texto: 'Crédito (C)' }];
  opciones_imputable = [{ valor: null, texto: 'Heredar del auxiliar' }, { valor: true, texto: 'Sí, exigir' }, { valor: false, texto: 'No exigir' }];
  opciones_exigeCentroCosto = [{ valor: null, texto: 'Heredar del auxiliar' }, { valor: true, texto: 'Sí, exigir' }, { valor: false, texto: 'No exigir' }];
  opciones_exigeNegocio = [{ valor: null, texto: 'Heredar del auxiliar' }, { valor: true, texto: 'Sí, exigir' }, { valor: false, texto: 'No exigir' }];
  lista_idAuxiliar: AuxiliarContableCombo[] = [];
  lista_idRubro: RubroContableCombo[] = [];

  @ViewChild('formDirective') formDirective!: NgForm;

  constructor(
    private fb: FormBuilder,
    private service: CuentaContableService,
    private logAuditoria: AuditoriaService,
    private notificacion: NotificacionesService,
    private router: Router,
    private route: ActivatedRoute,
    private dialog: MatDialog,
    private auxiliarContableService: AuxiliarContableService,
    private rubroContableService: RubroContableService
  ) {
    this.objeto = new CuentaContable();
  }

  volver(): void {
    this.router.navigate(['/cuentascontables']);
  }

  ngOnInit(): void {
    this.formulario = this.fb.group({
      id: [null],
      codigo: ['', [Validators.required, Validators.maxLength(20)]],
      nombre: ['', [Validators.required, Validators.maxLength(150)]],
      idPadre: [null],
      tipo: ['', [Validators.required]],
      naturaleza: ['', [Validators.required]],
      imputable: [null],
      idAuxiliar: [null],
      exigeCentroCosto: [null],
      exigeNegocio: [null],
      idRubro: [null],
      codNiif: [null, [Validators.maxLength(20)]],
      activo: [true],
      logs: this.fb.array([]),
    });

    // Una cuenta agrupadora no lleva auxiliar ni exigencias propias; una imputable exige auxiliar.
    this.formulario.get('imputable')!.valueChanges.subscribe(v => {
      const aux = this.formulario.get('idAuxiliar')!;
      if (v) {
        aux.setValidators([Validators.required]);
      } else {
        aux.clearValidators();
        this.formulario.patchValue({ idAuxiliar: null, exigeCentroCosto: null, exigeNegocio: null });
      }
      aux.updateValueAndValidity({ emitEvent: false });
    });
    // Al crear, la naturaleza se sugiere segun el tipo (se puede cambiar: ej. depreciacion acumulada)
    this.formulario.get('tipo')!.valueChanges.subscribe(v => {
      if (!this.isEditMode && v) {
        this.formulario.patchValue({ naturaleza: ['ACTIVO', 'INVENTARIO', 'ACTIVO_FIJO', 'GASTO', 'COSTO', 'ORDEN'].includes(v) ? 'D' : 'C' });
      }
    });

    this.auxiliarContableService.listCombo().subscribe(d => this.lista_idAuxiliar = d);
    this.rubroContableService.listCombo().subscribe(d => this.lista_idRubro = d);

    this.isReadOnly = this.route.snapshot.url.some(segment => segment.path === 'view');
    if (this.isReadOnly) {
      this.formulario.disable();
    }

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');

      if (id) {
        this.isEditMode = true;
        this.idActual = Number(id);
        this.titulo_form = this.isReadOnly ? "DETALLE PLAN DE CUENTAS" : "ACTUALIZACION PLAN DE CUENTAS";
        this.modoEdicion(Number(id));
      } else {
        this.isEditMode = false;
        this.titulo_form = "REGISTRO DE PLAN DE CUENTAS";
        this.objeto = new CuentaContable();
        this.formulario.get('activo')?.patchValue(true);
      }
    });
  }

  modoEdicion(id: number): void {
    this.service.getById(id).subscribe({
      next: (data: CuentaContable) => {
        this.objeto = data;
        this.formulario.get('id')?.patchValue(data.id);
        this.formulario.get('codigo')?.patchValue(data.codigo ?? '');
        this.formulario.get('nombre')?.patchValue(data.nombre ?? '');
        this.formulario.get('idPadre')?.patchValue(data.idPadre ?? null);
        this.formulario.get('tipo')?.patchValue(data.tipo ?? '');
        this.formulario.get('naturaleza')?.patchValue(data.naturaleza ?? '');
        this.formulario.get('imputable')?.patchValue(data.imputable ?? null);
        this.formulario.get('idAuxiliar')?.patchValue(data.idAuxiliar ?? null);
        this.formulario.get('exigeCentroCosto')?.patchValue(data.exigeCentroCosto ?? null);
        this.formulario.get('exigeNegocio')?.patchValue(data.exigeNegocio ?? null);
        this.formulario.get('idRubro')?.patchValue(data.idRubro ?? null);
        this.formulario.get('codNiif')?.patchValue(data.codNiif ?? null);
        this.formulario.get('activo')?.patchValue(data.activo);
        this.cargarLogsExistentes(data.logs);
      },
      error: (error) => {
        console.error('Error al cargar el registro:', error);
        this.router.navigate(['/cuentascontables']);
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
          this.router.navigate(['/cuentascontables']);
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
    this.objeto = new CuentaContable();
    this.formDirective.resetForm();
    this.formulario.get('activo')?.patchValue(true);
    this.formulario.patchValue({ codigo: '', nombre: '', idPadre: null, tipo: '', naturaleza: '', imputable: null, idAuxiliar: null, exigeCentroCosto: null, exigeNegocio: null, idRubro: null, codNiif: null });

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
