import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';
import { ConfirmDialogComponent } from 'src/app/modules/resources/confirm-dialog/confirm-dialog.component';
import { ComboCuentaComponent } from 'src/app/modules/resources/combo-cuenta/combo-cuenta.component';
import { ConfContable } from 'src/app/core/models/Contabilidad/ConfContable';
import { Auditoria } from 'src/app/core/models/core/Auditoria';
import { ConfContableService } from 'src/app/core/services/Contabilidad/confcontable.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaService } from 'src/app/core/services/core/auditoria.service';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';

// Codigos de formulario en md_menu (matriz de permisos)
const MENU_CODIGO = 'CON_CONF';
const MENU_CIERRE = 'CON_CIERRE';

@Component({
  selector: 'app-conf-contable',
  standalone: true,
  imports: [modules_depencias, ReactiveFormsModule, MatSlideToggleModule, ComboCuentaComponent],
  templateUrl: './conf-contable.component.html',
  styleUrl: './conf-contable.component.scss'
})
export class ConfContableComponent {

  formulario!: FormGroup;
  objeto: ConfContable = new ConfContable();
  logs: Auditoria[] = [];

  opcionesNivel = [
    { valor: 'BASICO', texto: 'Básico (cuenta y titular)' },
    { valor: 'INTERMEDIO', texto: 'Intermedio (más centros de costo, negocio, documentos y vencimientos)' },
    { valor: 'COMPLETO', texto: 'Completo (más sucursal, impuestos detallados y conciliación bancaria)' },
  ];
  plantillas = [{ valor: 'COMERCIO', texto: 'Comercio / tienda' }];
  plantillaElegida = 'COMERCIO';

  puedeEditar = false;
  puedeCerrar = false;
  aplicando = false;
  // Se vuelve a crear el bloque de cuentas al aplicar la plantilla (sus selectores cargan las cuentas al iniciar)
  mostrarCuentas = true;

  constructor(
    private fb: FormBuilder,
    private service: ConfContableService,
    private notificacion: NotificacionesService,
    private logAuditoria: AuditoriaService,
    private permisosState: PermisosStateService,
    private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    this.formulario = this.fb.group({
      nivelUso: ['BASICO'],
      usaCentroCosto: [false],
      usaNegocio: [false],
      usaSucursal: [false],
      fechaInicio: [null],
      cerradoHasta: [null],
      idCuentaRedondeo: [null],
      toleranciaRedondeo: [0, [Validators.min(0)]],
      idCuentaResultado: [null],
      idCuentaUtilidades: [null],
    });

    this.permisosState.cargar().subscribe(() => {
      this.puedeEditar = this.permisosState.tienePermiso(MENU_CODIGO, 'EDITAR');
      this.puedeCerrar = this.permisosState.tienePermiso(MENU_CIERRE, 'EDITAR');
      this.aplicarPermisos();
    });

    this.cargar();
  }

  private aplicarPermisos(): void {
    if (!this.puedeEditar) {
      this.formulario.disable({ emitEvent: false });
      return;
    }
    this.formulario.enable({ emitEvent: false });
    // Cerrar o reabrir periodos es un permiso aparte (el del contador)
    if (!this.puedeCerrar) {
      this.formulario.get('cerradoHasta')?.disable({ emitEvent: false });
    }
  }

  cargar(): void {
    this.service.get().subscribe({
      next: (data) => {
        this.objeto = data;
        this.formulario.patchValue({
          nivelUso: data.nivelUso,
          usaCentroCosto: data.usaCentroCosto,
          usaNegocio: data.usaNegocio,
          usaSucursal: data.usaSucursal,
          fechaInicio: data.fechaInicio ?? null,
          cerradoHasta: data.cerradoHasta ?? null,
          idCuentaRedondeo: data.idCuentaRedondeo ?? null,
          toleranciaRedondeo: data.toleranciaRedondeo ?? 0,
          idCuentaResultado: data.idCuentaResultado ?? null,
          idCuentaUtilidades: data.idCuentaUtilidades ?? null,
        });
        this.logs = data.logs || [];
      },
      error: (err) => {
        console.error('Error cargando la configuración contable', err);
        this.notificacion.showError('No se pudo cargar la configuración contable.');
      }
    });
  }

  verHistorialAuditoria(): void {
    const dialogRef = this.dialog.open(AuditoriaDialogComponent, {
      width: '500px',
      data: {
        titulo: 'Historial de Auditoría - Configuración contable',
        logs: this.logs
      }
    });

    dialogRef.afterClosed().subscribe(() => {
      (document.activeElement as HTMLElement)?.blur();
    });
  }

  guardar(): void {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid) {
      this.notificacion.showError('Revisa los campos marcados antes de guardar.');
      return;
    }

    const logData = this.logAuditoria.generarLog(this.objeto.fechaMod ? 'Edicion' : 'Nuevo');
    const valor = this.formulario.getRawValue();
    // Un control deshabilitado (sin permiso de cierre) se envia con el valor ya guardado
    const payload = {
      nivelUso: valor.nivelUso,
      usaCentroCosto: valor.usaCentroCosto,
      usaNegocio: valor.usaNegocio,
      usaSucursal: valor.usaSucursal,
      fechaInicio: valor.fechaInicio || null,
      cerradoHasta: valor.cerradoHasta || null,
      idCuentaRedondeo: valor.idCuentaRedondeo,
      toleranciaRedondeo: valor.toleranciaRedondeo ?? 0,
      idCuentaResultado: valor.idCuentaResultado,
      idCuentaUtilidades: valor.idCuentaUtilidades,
      logs: [...this.logs, logData]
    };

    this.service.save(payload).subscribe({
      next: () => {
        this.notificacion.showSuccess('¡Configuración contable guardada con éxito!');
        this.cargar();
      },
      error: (err) => {
        console.error('Error al guardar:', err);
        this.notificacion.showError(err.error?.message || 'No se pudo guardar la configuración contable.');
      }
    });
  }

  aplicarPlantilla(): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '420px',
      data: {
        titulo: 'Aplicar plantilla contable',
        mensaje: 'Se cargarán el plan de cuentas, los auxiliares, los rubros, los tipos de comprobante y los '
          + 'grupos contables de la plantilla elegida. Solo se puede hacer una vez por empresa. ¿Continuar?'
      }
    });

    dialogRef.afterClosed().subscribe(confirmado => {
      if (!confirmado) {
        return;
      }
      this.aplicando = true;
      this.service.aplicarPlantilla(this.plantillaElegida).subscribe({
        next: (resumen) => {
          this.aplicando = false;
          this.notificacion.showSuccess(
            `Plantilla aplicada: ${resumen?.cuentas ?? 0} cuentas, ${resumen?.auxiliares ?? 0} auxiliares y `
            + `${resumen?.rubros ?? 0} rubros.`);
          this.mostrarCuentas = false;
          this.cargar();
          setTimeout(() => this.mostrarCuentas = true);
        },
        error: (err) => {
          this.aplicando = false;
          console.error('Error al aplicar la plantilla:', err);
          this.notificacion.showError(err.error?.message || 'No se pudo aplicar la plantilla.');
        }
      });
    });
  }
}
