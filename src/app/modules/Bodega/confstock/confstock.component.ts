import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';
import { ConfStock } from 'src/app/core/models/Bodega/ConfStock';
import { Auditoria } from 'src/app/core/models/core/Auditoria';
import { ConfstockService } from 'src/app/core/services/Bodega/confstock.service';
import { EstadosService } from 'src/app/core/services/Bodega/estados.service';
import { MotivosAjusteService } from 'src/app/core/services/Bodega/motivos-ajuste.service';
import { EstadoCombo } from 'src/app/core/interfaces/Bodega/EstadoCombo';
import { MotivosCombo } from 'src/app/core/interfaces/Bodega/MotivoCombo';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaService } from 'src/app/core/services/core/auditoria.service';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';

// Codigo del formulario en md_menu (matriz de permisos)
const MENU_CODIGO = 'INV_CONF';

@Component({
  selector: 'app-confstock',
  standalone: true,
  imports: [modules_depencias, ReactiveFormsModule, MatSlideToggleModule],
  templateUrl: './confstock.component.html',
  styleUrl: './confstock.component.scss'
})
export class ConfstockComponent {

  formulario!: FormGroup;
  objeto!: ConfStock;
  logs: Auditoria[] = [];

  list_estados: EstadoCombo[] = [];
  motivosSobrante: MotivosCombo[] = [];
  motivosFaltante: MotivosCombo[] = [];

  puedeEditar = false;
  guardando = false;

  constructor(
    private fb: FormBuilder,
    private confstockService: ConfstockService,
    private estadosService: EstadosService,
    private motivosService: MotivosAjusteService,
    private notificacion: NotificacionesService,
    private logAuditoria: AuditoriaService,
    private permisosState: PermisosStateService,
    private dialog: MatDialog
  ) {
    this.objeto = new ConfStock();
  }

  ngOnInit(): void {
    this.formulario = this.fb.group({
      // General
      manejaLotes: [false],
      idEstadoDefault: [null],
      // Inventario fisico
      invConteoCiego: [true],
      invToleranciaPct: [null, [Validators.min(0), Validators.max(100)]],
      invToleranciaValor: [null, [Validators.min(0)]],
      invIdMotivoSobrante: [null],
      invIdMotivoFaltante: [null]
    });

    this.permisosState.cargar().subscribe(() => {
      this.puedeEditar = this.permisosState.tienePermiso(MENU_CODIGO, 'EDITAR');
      if (!this.puedeEditar) {
        this.formulario.disable();
      }
    });

    this.estadosService.listSelection().subscribe({
      next: (data) => this.list_estados = data,
      error: (err) => console.error('Error cargando estados', err)
    });
    // El signo del motivo define si suma o resta: el de sobrante debe sumar (+1) y el de faltante restar (-1).
    this.motivosService.listSelection().subscribe({
      next: (data) => {
        this.motivosSobrante = data.filter(m => m.signo > 0);
        this.motivosFaltante = data.filter(m => m.signo < 0);
      },
      error: (err) => console.error('Error cargando motivos', err)
    });

    this.cargarConfiguracion();
  }

  cargarConfiguracion(): void {
    this.confstockService.getConfStock().subscribe({
      next: (data) => {
        this.objeto = data;
        this.formulario.patchValue({
          manejaLotes: data.manejaLotes,
          idEstadoDefault: data.idEstadoDefault,
          invConteoCiego: data.invConteoCiego,
          invToleranciaPct: data.invToleranciaPct,
          invToleranciaValor: data.invToleranciaValor,
          invIdMotivoSobrante: data.invIdMotivoSobrante,
          invIdMotivoFaltante: data.invIdMotivoFaltante
        });
        // Con articulos que manejan lote el interruptor no se puede apagar (el backend
        // tambien lo rechaza): se deshabilita encendido para que se vea por que.
        const manejaLotes = this.formulario.get('manejaLotes');
        if (data.manejaLotesBloqueado && data.manejaLotes) {
          manejaLotes?.disable();
        } else if (this.puedeEditar) {
          manejaLotes?.enable();
        }
        this.logs = data.logs || [];
      },
      error: (err) => {
        console.error('Error cargando la configuración de stock', err);
        this.notificacion.showError('No se pudo cargar la configuración de stock.');
      }
    });
  }

  verHistorialAuditoria(): void {
    const dialogRef = this.dialog.open(AuditoriaDialogComponent, {
      width: '500px',
      data: {
        titulo: 'Historial de Auditoría - Configuración de Stock',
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

    const logData = this.logAuditoria.generarLog(this.objeto.idEmp ? 'Edicion' : 'Nuevo');
    const nuevosLogs = [...this.logs, logData];

    // getRawValue: incluye los controles deshabilitados (manejaLotes bloqueado) que
    // formulario.value omitiria, y se mandaria false por defecto.
    const valor = this.formulario.getRawValue();
    const payload = {
      manejaLotes: valor.manejaLotes,
      idEstadoDefault: valor.idEstadoDefault,
      invConteoCiego: valor.invConteoCiego,
      invToleranciaPct: valor.invToleranciaPct,
      invToleranciaValor: valor.invToleranciaValor,
      invIdMotivoSobrante: valor.invIdMotivoSobrante,
      invIdMotivoFaltante: valor.invIdMotivoFaltante,
      fechaMod: new Date(),
      logs: nuevosLogs
    };

    this.guardando = true;
    this.confstockService.save(payload).subscribe({
      next: () => {
        this.guardando = false;
        this.logs = nuevosLogs;
        this.notificacion.showSuccess('¡Configuración de stock guardada con éxito!');
        this.cargarConfiguracion();
      },
      error: (err) => {
        this.guardando = false;
        console.error('Error guardando la configuración de stock', err);
        this.notificacion.showError(err.error?.message || err.message || 'No se pudo guardar la configuración.');
        this.cargarConfiguracion();
      }
    });
  }
}
