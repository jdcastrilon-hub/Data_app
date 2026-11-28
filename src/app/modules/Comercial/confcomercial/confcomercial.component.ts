import { MatTooltipModule } from '@angular/material/tooltip';
import { Component } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTableDataSource } from '@angular/material/table';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';
import { ConfComercial } from 'src/app/core/models/Ventas/ConfComercial';
import { ConfcomercialService } from 'src/app/core/services/Ventas/confcomercial.service';
import { RolService } from 'src/app/core/services/core/rol.service';
import { RolCombo } from 'src/app/core/interfaces/Core/PermisosMatriz';
import { BodegaService } from 'src/app/core/services/Bodega/bodega.service';
import { BodegaCombo } from 'src/app/core/interfaces/Bodega/BodegaCombo';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaService } from 'src/app/core/services/core/auditoria.service';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';

// Codigo del formulario en md_menu (matriz de permisos)
const MENU_CODIGO = 'VEN_CONF';

@Component({
  selector: 'app-confcomercial',
  standalone: true,
  imports: [modules_depencias, MatTooltipModule, ReactiveFormsModule, FormsModule, MatSlideToggleModule],
  templateUrl: './confcomercial.component.html',
  styleUrl: './confcomercial.component.scss'
})
export class ConfcomercialComponent {

  formulario!: FormGroup;
  objeto!: ConfComercial;
  logs: any[] = [];

  list_roles: RolCombo[] = [];
  list_bodegas: BodegaCombo[] = [];

  // La grilla de descuento por rol se alimenta de un MatTableDataSource y no del array
  // de controles del FormArray: push()/removeAt() mutan ese array en el mismo lugar y
  // mat-table no detecta el cambio (la fila se agregaba al formulario pero no se pintaba).
  dataSourceRoles = new MatTableDataSource<AbstractControl>([]);

  // Picker para agregar una fila nueva a la grilla de descuento por rol.
  SelecRolControl = new FormControl<RolCombo | null>(null);
  nuevoMaxDescuento: number = 0;

  guardando: boolean = false;
  // Sin permiso de edicion se puede consultar, pero no aparece "Guardar" (el backend tambien lo valida)
  puedeEditar: boolean = false;

  constructor(
    private fb: FormBuilder,
    private confcomercialService: ConfcomercialService,
    private rolService: RolService,
    private bodegaService: BodegaService,
    private notificacion: NotificacionesService,
    private logAuditoria: AuditoriaService,
    private dialog: MatDialog,
    private permisosState: PermisosStateService
  ) {
    this.objeto = new ConfComercial();
  }

  ngOnInit(): void {
    this.permisosState.cargar().subscribe(() => {
      this.puedeEditar = this.permisosState.tienePermiso(MENU_CODIGO, 'EDITAR');
    });

    this.formulario = this.fb.group({
      precioCeroEditable: [false],
      precioIncluyeIva: [false],
      reimpresionFacturaPermitida: [false],
      idBodegaDevoluciones: [null],
      // Codigo de los servicios (numerador SERVICIO): ej. SRV-0001. Prefijo vacio = sin prefijo.
      prefijoServicio: ['SRV-', [Validators.maxLength(10), Validators.pattern(/^[A-Za-z0-9\-_/.]*$/)]],
      longitudServicio: [4, [Validators.required, Validators.min(1), Validators.max(15)]],
      // Pestana "Lotes" (tabla m_conflotes): modo de seleccion y semaforo de vencimiento.
      lotes: this.fb.group({
        loteModo: ['manual'],
        diasAmarillo: [30, [Validators.required, Validators.min(1)]],
        diasRojo: [3, [Validators.required, Validators.min(0)]],
        colorVerde: ['#2E7D32'],
        colorAmarillo: ['#F9A825'],
        colorRojo: ['#C62828'],
        colorVencido: ['#6A1B9A']
      }, { validators: this.validarDiasSemaforo }),
      rolesDescuento: this.fb.array([])
    });

    this.rolService.listCombo().subscribe({
      next: (data) => this.list_roles = data,
      error: (err) => console.error('Error cargando roles', err)
    });
    this.bodegaService.listSelection().subscribe({
      next: (data) => this.list_bodegas = data,
      error: (err) => console.error('Error cargando bodegas', err)
    });

    this.cargarConfiguracion();
  }

  get lotesForm(): FormGroup {
    return this.formulario.get('lotes') as FormGroup;
  }

  // Rojo debe ser menos dias que amarillo (si no, el amarillo nunca se veria).
  private validarDiasSemaforo(grupo: AbstractControl): ValidationErrors | null {
    const amarillo = Number(grupo.get('diasAmarillo')?.value);
    const rojo = Number(grupo.get('diasRojo')?.value);
    return amarillo > rojo ? null : { diasIncoherentes: true };
  }

  get rolesDescuentoArray(): FormArray {
    return this.formulario.get('rolesDescuento') as FormArray;
  }

  // Roles que todavia no estan en la grilla - para no dejar agregar el mismo
  // rol dos veces (deny by default: un rol ausente ya queda sin permiso, no
  // tiene sentido tener dos filas para el mismo rol).
  get rolesDisponiblesParaAgregar(): RolCombo[] {
    const yaAgregados = new Set(this.rolesDescuentoArray.controls.map(c => c.value.idRol));
    return this.list_roles.filter(r => !yaAgregados.has(r.idRol));
  }

  // Ejemplo del codigo de un servicio con el prefijo y la longitud digitados (primer consecutivo)
  get ejemploCodigoServicio(): string {
    const prefijo = (this.formulario.get('prefijoServicio')?.value ?? '').trim();
    const longitud = Number(this.formulario.get('longitudServicio')?.value) || 4;
    return prefijo + '1'.padStart(longitud, '0');
  }

  cargarConfiguracion(): void {
    this.confcomercialService.getConfComercial().subscribe({
      next: (data) => {
        this.objeto = data;
        this.formulario.patchValue({
          precioCeroEditable: data.precioCeroEditable,
          precioIncluyeIva: data.precioIncluyeIva,
          reimpresionFacturaPermitida: data.reimpresionFacturaPermitida,
          idBodegaDevoluciones: data.idBodegaDevoluciones,
          prefijoServicio: data.prefijoServicio,
          longitudServicio: data.longitudServicio,
          lotes: data.lotes
        });
        // Con precios ya cargados la marca no se puede cambiar (el backend
        // tambien lo rechaza) - se deshabilita para que se vea por que.
        if (data.precioIncluyeIvaBloqueado) {
          this.formulario.get('precioIncluyeIva')?.disable();
        } else {
          this.formulario.get('precioIncluyeIva')?.enable();
        }
        this.logs = data.logs || [];

        this.rolesDescuentoArray.clear();
        (data.rolesDescuento || []).forEach(item => this.agregarFilaRol(item.idRol, item.rol?.nombre || '', item.maxDescuento, item.activo));
        this.refrescarTablaRoles();
      },
      error: (err) => {
        console.error('Error cargando la configuración comercial', err);
        this.notificacion.showError('No se pudo cargar la configuración comercial.');
      }
    });
  }

  private refrescarTablaRoles(): void {
    this.dataSourceRoles.data = [...this.rolesDescuentoArray.controls];
  }

  private agregarFilaRol(idRol: number, nombreRol: string, maxDescuento: number, activo: boolean = true): void {
    this.rolesDescuentoArray.push(this.fb.group({
      idRol: [idRol, Validators.required],
      nombreRol: [nombreRol],
      maxDescuento: [maxDescuento, [Validators.required, Validators.min(0), Validators.max(100)]],
      activo: [activo]
    }));
  }

  // Agrega el rol elegido en el picker de arriba de la grilla.
  agregarRolElegido(): void {
    const rol = this.SelecRolControl.value;
    if (!rol) {
      this.notificacion.showError('Selecciona un rol antes de agregarlo.');
      return;
    }
    this.agregarFilaRol(rol.idRol, rol.nombre, this.nuevoMaxDescuento || 0);
    this.refrescarTablaRoles();
    this.SelecRolControl.setValue(null);
    this.nuevoMaxDescuento = 0;
  }

  eliminarFilaRol(index: number): void {
    this.rolesDescuentoArray.removeAt(index);
    this.refrescarTablaRoles();
  }

  verHistorialAuditoria(): void {
    const dialogRef = this.dialog.open(AuditoriaDialogComponent, {
      width: '500px',
      data: {
        titulo: 'Historial de Auditoría - Configuración Comercial',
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

    const valor = this.formulario.value;
    const payload = {
      precioCeroEditable: valor.precioCeroEditable,
      // .value del control (no de formulario.value): si esta deshabilitado
      // (bloqueado) formulario.value lo omite y se mandaria false por defecto.
      precioIncluyeIva: this.formulario.get('precioIncluyeIva')?.value ?? false,
      reimpresionFacturaPermitida: valor.reimpresionFacturaPermitida,
      idBodegaDevoluciones: valor.idBodegaDevoluciones,
      prefijoServicio: (valor.prefijoServicio ?? '').trim(),
      longitudServicio: valor.longitudServicio,
      lotes: valor.lotes,
      fechaMod: new Date(),
      logs: nuevosLogs,
      rolesDescuento: (valor.rolesDescuento as any[]).map(r => ({
        idRol: r.idRol,
        maxDescuento: r.maxDescuento,
        activo: r.activo
      }))
    };

    this.guardando = true;
    this.confcomercialService.save(payload).subscribe({
      next: () => {
        this.guardando = false;
        this.logs = nuevosLogs;
        this.notificacion.showSuccess('¡Configuración comercial guardada con éxito!');
      },
      error: (err) => {
        this.guardando = false;
        console.error('Error guardando la configuración comercial', err);
        this.notificacion.showError(err.error?.message || err.message || 'No se pudo guardar la configuración.');
        // Si el backend rechazo el cambio de la marca, se recarga para que el
        // toggle vuelva a mostrar el valor real guardado.
        this.cargarConfiguracion();
      }
    });
  }
}
