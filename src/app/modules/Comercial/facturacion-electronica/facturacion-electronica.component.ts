import { Component } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { MatDialog } from '@angular/material/dialog';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { modules_depencias } from '../../dependencias/modules_depencias.module';
import { AuditoriaDialogComponent } from 'src/app/modules/resources/auditoria-dialog/auditoria-dialog.component';
import { ConfirmDialogComponent } from 'src/app/modules/resources/confirm-dialog/confirm-dialog.component';
import { ConfFacturacionElectronica } from 'src/app/core/models/Ventas/ConfFacturacionElectronica';
import { ProveedorFE } from 'src/app/core/interfaces/Comercial/ProveedorFE';
import { FacturacionElectronicaService } from 'src/app/core/services/Ventas/facturacion-electronica.service';
import { ConfImpresionService } from 'src/app/core/services/Ventas/confimpresion.service';
import { ConfImpresion } from 'src/app/core/interfaces/Comercial/ConfImpresion';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { AuditoriaService } from 'src/app/core/services/core/auditoria.service';
import { PermisosStateService } from 'src/app/core/services/core/permisos-state.service';

// Codigo del formulario en md_menu (matriz de permisos)
const MENU_CODIGO = 'VEN_FE';
const CAMPOS_CREDENCIAL = ['clientId', 'clientSecret', 'usuario', 'password'];

// Las credenciales van completas o no van: si se digita alguna, las cuatro son obligatorias;
// si no se digita ninguna, se conservan las ya guardadas.
function credencialesCompletas(grupo: AbstractControl): ValidationErrors | null {
  const valores = CAMPOS_CREDENCIAL.map(c => (grupo.get(c)?.value ?? '').toString().trim());
  const llenos = valores.filter(v => v !== '').length;
  return llenos === 0 || llenos === CAMPOS_CREDENCIAL.length ? null : { credencialesIncompletas: true };
}

@Component({
  selector: 'app-facturacion-electronica',
  standalone: true,
  imports: [modules_depencias, ReactiveFormsModule, FormsModule, FlexLayoutModule, MatSlideToggleModule],
  templateUrl: './facturacion-electronica.component.html',
  styleUrl: './facturacion-electronica.component.scss'
})
export class FacturacionElectronicaComponent {

  formulario!: FormGroup;
  objeto: ConfFacturacionElectronica = new ConfFacturacionElectronica();
  list_proveedores: ProveedorFE[] = [];
  puedeEditar = false;
  guardando = false;

  // Seccion «Impresion» (tirilla): se guarda aparte porque no depende de las credenciales ni de que la
  // facturacion electronica este activa.
  tieneLogo = false;
  list_anchos = [
    { valor: 80, nombre: '80 mm (estándar)' },
    { valor: 58, nombre: '58 mm (angosto)' },
  ];

  list_ambientes = [
    { valor: 'SANDBOX', nombre: 'Pruebas (sandbox)' },
    { valor: 'PRODUCCION', nombre: 'Producción' },
  ];

  constructor(
    private fb: FormBuilder,
    private service: FacturacionElectronicaService,
    private impresionService: ConfImpresionService,
    private notificacion: NotificacionesService,
    private logAuditoria: AuditoriaService,
    private permisosState: PermisosStateService,
    private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    this.formulario = this.fb.group({
      idProveedor: [null as number | null, Validators.required],
      activo: [false],
      ambiente: ['SANDBOX', Validators.required],
      enviarEmail: [true],
      timeoutPosSeg: [8, [Validators.required, Validators.min(1), Validators.max(60)]],
      credenciales: this.fb.group({
        clientId: [''],
        clientSecret: [''],
        usuario: [''],
        password: ['']
      }, { validators: credencialesCompletas }),
      impresion: this.fb.group({
        usarLogo: [false],
        anchoPapel: [80, Validators.required],
        mostrarRegimen: [true],
        mostrarCiiu: [false],
        textoPie: ['', Validators.maxLength(300)]
      })
    });

    this.permisosState.cargar().subscribe(() => {
      this.puedeEditar = this.permisosState.tienePermiso(MENU_CODIGO, 'EDITAR');
      if (!this.puedeEditar) {
        this.formulario.disable();
      }
    });

    this.service.listProveedores().subscribe({
      next: (data) => this.list_proveedores = data,
      error: (err) => console.error('Error cargando proveedores', err)
    });

    this.cargarConfiguracion();
    this.cargarImpresion();
  }

  get impresionGroup(): FormGroup {
    return this.formulario.get('impresion') as FormGroup;
  }

  get credencialesGroup(): FormGroup {
    return this.formulario.get('credenciales') as FormGroup;
  }

  get proveedorElegido(): ProveedorFE | undefined {
    return this.list_proveedores.find(p => p.idProveedor === this.formulario.get('idProveedor')?.value);
  }

  // URL a la que se conectara segun proveedor y ambiente (solo informativa).
  get urlBase(): string {
    const proveedor = this.proveedorElegido ?? this.objeto.proveedor;
    if (!proveedor) {
      return '';
    }
    return this.formulario.get('ambiente')?.value === 'PRODUCCION' ? proveedor.urlProduccion : proveedor.urlSandbox;
  }

  // Cambiar de proveedor borra las credenciales y el enlace de los rangos con el proveedor anterior.
  get cambiaProveedor(): boolean {
    const guardado = this.objeto.proveedor?.idProveedor;
    return !!this.objeto.credencialesConfiguradas && !!guardado
      && this.formulario.get('idProveedor')?.value !== guardado;
  }

  get credencialesIncompletas(): boolean {
    return this.credencialesGroup.hasError('credencialesIncompletas');
  }

  // Apagar una facturacion electronica que esta activa tiene consecuencias: se explican y se confirman.
  // Si no confirma, el interruptor vuelve a quedar encendido. El cambio se aplica al guardar.
  alCambiarActivo(encendido: boolean): void {
    if (encendido || !this.objeto.activo) {
      return;
    }
    const pendientes = this.objeto.pendientesEnvio ?? 0;
    const lineas = [
      'Al guardar con la facturación electrónica apagada:',
      '',
      '• Las ventas nuevas NO se envían a la DIAN: no tendrán CUFE ni código QR, y el cliente no recibe la factura por correo.',
      '• Se numeran con la resolución que tenga asignada el documento de venta.',
      ...(pendientes > 0
        ? [`• Hay ${pendientes === 1 ? '1 factura electrónica sin enviar, que queda detenida' : `${pendientes} facturas electrónicas sin enviar, que quedan detenidas`} hasta que la actives de nuevo.`]
        : []),
      '',
      'Si tu empresa está obligada a facturar electrónicamente, vender sin factura electrónica incumple la norma tributaria y puede acarrear sanciones, incluido el cierre del establecimiento.'
    ];
    this.dialog.open(ConfirmDialogComponent, {
      width: '520px',
      disableClose: true,
      data: {
        titulo: 'Vas a apagar la facturación electrónica',
        mensaje: lineas.join('\n'),
        textoConfirmar: 'Sí, apagar',
        textoCancelar: 'Dejarla encendida'
      }
    }).afterClosed().subscribe(confirmado => {
      if (!confirmado) {
        this.formulario.get('activo')?.setValue(true);
      }
    });
  }

  cargarConfiguracion(): void {
    this.service.getConfig().subscribe({
      next: (data) => {
        this.objeto = data;
        this.formulario.patchValue({
          idProveedor: data.idProveedor,
          activo: data.activo,
          ambiente: data.ambiente,
          enviarEmail: data.enviarEmail,
          timeoutPosSeg: data.timeoutPosSeg
        });
        this.credencialesGroup.reset({ clientId: '', clientSecret: '', usuario: '', password: '' });
      },
      error: (err) => {
        console.error('Error cargando la configuración', err);
        this.notificacion.showError('No se pudo cargar la configuración de facturación electrónica.');
      }
    });
  }

  cargarImpresion(): void {
    this.impresionService.getConfig().subscribe({
      next: (data: ConfImpresion) => {
        this.tieneLogo = !!data.tieneLogo;
        this.impresionGroup.patchValue({
          usarLogo: data.usarLogo,
          anchoPapel: data.anchoPapel,
          mostrarRegimen: data.mostrarRegimen,
          mostrarCiiu: data.mostrarCiiu,
          textoPie: data.textoPie
        });
        this.impresionGroup.markAsPristine();
      },
      error: (err) => {
        console.error('Error cargando la configuración de impresión', err);
        this.notificacion.showError('No se pudo cargar la configuración de impresión.');
      }
    });
  }

  // Se llama desde guardar(): la impresion se guarda con el mismo boton, despues de la configuracion del proveedor.
  private guardarImpresion(alTerminar: () => void): void {
    const valor = this.impresionGroup.getRawValue();
    const payload: ConfImpresion = {
      usarLogo: !!valor.usarLogo,
      anchoPapel: Number(valor.anchoPapel) as 58 | 80,
      mostrarRegimen: !!valor.mostrarRegimen,
      mostrarCiiu: !!valor.mostrarCiiu,
      textoPie: (valor.textoPie ?? '').trim()
    };
    this.impresionService.saveConfig(payload).subscribe({
      next: () => alTerminar(),
      // El interceptor ya muestra el mensaje del servidor.
      error: (err) => {
        this.guardando = false;
        console.error('Error guardando la configuración de impresión', err);
      }
    });
  }

  verHistorialAuditoria(): void {
    const dialogRef = this.dialog.open(AuditoriaDialogComponent, {
      width: '500px',
      data: {
        titulo: 'Historial de Auditoría - Facturación electrónica',
        logs: this.objeto.logs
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

    const valor = this.formulario.getRawValue();
    const credenciales = valor.credenciales;
    const digitoCredenciales = CAMPOS_CREDENCIAL.every(c => (credenciales[c] ?? '').toString().trim() !== '');

    const logData = this.logAuditoria.generarLog(this.objeto.proveedor ? 'Edicion' : 'Nuevo');
    const payload: any = {
      idProveedor: valor.idProveedor,
      activo: valor.activo,
      ambiente: valor.ambiente,
      enviarEmail: valor.enviarEmail,
      timeoutPosSeg: valor.timeoutPosSeg,
      fechaMod: new Date().toISOString(),
      logs: [...(this.objeto.logs ?? []), logData]
    };
    if (digitoCredenciales) {
      payload.credenciales = {
        clientId: credenciales.clientId.trim(),
        clientSecret: credenciales.clientSecret.trim(),
        usuario: credenciales.usuario.trim(),
        password: credenciales.password
      };
    }

    this.guardando = true;
    this.service.save(payload).subscribe({
      next: () => {
        this.guardarImpresion(() => {
          this.guardando = false;
          this.notificacion.showSuccess('¡Configuración guardada con éxito!');
          this.cargarConfiguracion();
          this.cargarImpresion();
        });
      },
      // El interceptor ya muestra el mensaje del servidor.
      error: (err) => {
        this.guardando = false;
        console.error('Error guardando la configuración', err);
      }
    });
  }
}
