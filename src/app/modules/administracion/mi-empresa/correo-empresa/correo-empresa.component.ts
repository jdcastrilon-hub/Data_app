import { Component, Input, OnChanges, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FlexLayoutModule } from '@angular/flex-layout';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { modules_depencias } from 'src/app/modules/dependencias/modules_depencias.module';
import { CorreoEmpresa, CorreoEmpresaGuardar, ResultadoPruebaCorreo, SeguridadCorreo } from 'src/app/core/interfaces/Core/CorreoEmpresa';
import { CorreoEmpresaService } from 'src/app/core/services/core/correo-empresa.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';

// Puertos de correo que el servidor acepta (el 25 no) y su seguridad habitual
const PUERTOS = [465, 587, 2525];
const SEGURIDAD_POR_PUERTO: Record<number, SeguridadCorreo> = { 465: 'SSL', 587: 'STARTTLS' };

// Bloque «Correo de la empresa» de Mi empresa. Por defecto la empresa envia por el correo estandar de Nekoor
// (con su nombre y sus respuestas); si enciende «Usar mi propio servidor», solo cambia la cuenta de origen.
// Tiene su propio Guardar: la clave es de solo escritura y no viaja con el resto de los datos de la empresa.
@Component({
  selector: 'app-correo-empresa',
  imports: [modules_depencias, ReactiveFormsModule, FlexLayoutModule, MatSlideToggleModule, DatePipe],
  templateUrl: './correo-empresa.component.html',
  styleUrl: './correo-empresa.component.scss'
})
export class CorreoEmpresaComponent implements OnInit, OnChanges {

  // Quien puede editar la empresa (ADM_EMP / EDITAR) puede cambiar el correo y probarlo.
  @Input() puedeEditar = false;

  readonly puertos = PUERTOS;

  datos: CorreoEmpresa | null = null;       // lo guardado en el servidor
  cargando = true;
  guardando = false;
  probando = false;
  resultado: ResultadoPruebaCorreo | null = null;
  verClave = false;

  formulario = new FormGroup({
    usarPropio: new FormControl(false, { nonNullable: true }),
    nombreVisible: new FormControl<string>('', { nonNullable: true, validators: [Validators.maxLength(60)] }),
    correoRespuesta: new FormControl<string>('', { nonNullable: true, validators: [Validators.email, Validators.maxLength(120)] }),
    host: new FormControl<string>('', { nonNullable: true, validators: [Validators.maxLength(120)] }),
    puerto: new FormControl<number>(465, { nonNullable: true }),
    seguridad: new FormControl<SeguridadCorreo>('SSL', { nonNullable: true }),
    usuario: new FormControl<string>('', { nonNullable: true, validators: [Validators.maxLength(120)] }),
    clave: new FormControl<string>('', { nonNullable: true, validators: [Validators.maxLength(200)] }),
    remitente: new FormControl<string>('', { nonNullable: true, validators: [Validators.email, Validators.maxLength(120)] }),
  });

  destinoPrueba = new FormControl<string>('', { nonNullable: true, validators: [Validators.required, Validators.email] });

  constructor(
    private service: CorreoEmpresaService,
    private notificacion: NotificacionesService
  ) { }

  ngOnInit(): void {
    this.formulario.controls.usarPropio.valueChanges.subscribe(() => this.ajustarObligatorios());
    // Al elegir el puerto habitual, la seguridad se acomoda sola (465 = SSL, 587 = STARTTLS)
    this.formulario.controls.puerto.valueChanges.subscribe(p => {
      const sugerida = SEGURIDAD_POR_PUERTO[p];
      if (sugerida) {
        this.formulario.controls.seguridad.setValue(sugerida, { emitEvent: false });
      }
    });
    this.cargar();
  }

  get propio(): boolean {
    return this.formulario.controls.usarPropio.value;
  }

  // «Sin guardar»: la prueba usa lo guardado, asi que se pide guardar antes de probar
  get sinGuardar(): boolean {
    return this.formulario.dirty;
  }

  get remitenteMostrado(): string | null {
    return this.propio ? (this.formulario.controls.remitente.value || null) : (this.datos?.remitenteEstandar ?? null);
  }

  get nombreMostrado(): string {
    const nombre = this.formulario.controls.nombreVisible.value.trim() || this.datos?.nombreEmpresa || '';
    return this.propio ? nombre : `${nombre} vía Nekoor`;
  }

  get respuestasA(): string {
    return this.formulario.controls.correoRespuesta.value.trim() || this.datos?.correoEmpresa || '';
  }

  // La prueba se hace con lo guardado: sin servidor propio guardado ni estandar disponible no hay con que probar
  get sinOrigenParaProbar(): boolean {
    return !!this.datos && !this.datos.usarPropio && !this.datos.estandarConfigurado;
  }

  get puedeProbar(): boolean {
    return this.puedeEditar && !this.sinGuardar && !this.probando && !this.guardando
      && this.destinoPrueba.valid && !this.sinOrigenParaProbar;
  }

  cargar(): void {
    this.cargando = true;
    this.service.get().subscribe({
      next: (d) => {
        this.datos = d;
        this.formulario.reset({
          usarPropio: d.usarPropio,
          nombreVisible: d.nombreVisible ?? '',
          correoRespuesta: d.correoRespuesta ?? '',
          host: d.host ?? '',
          puerto: d.puerto ?? 465,
          seguridad: d.seguridad ?? 'SSL',
          usuario: d.usuario ?? '',
          clave: '',
          remitente: d.remitente ?? '',
        });
        this.ajustarObligatorios();
        this.aplicarPermiso();
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error cargando el correo de la empresa', err);
        this.cargando = false;
      }
    });
  }

  // Con el servidor propio encendido son obligatorios sus datos; la clave solo si todavia no hay una guardada
  private ajustarObligatorios(): void {
    const c = this.formulario.controls;
    const requerido = this.propio ? [Validators.required] : [];
    c.host.setValidators([...requerido, Validators.maxLength(120)]);
    c.usuario.setValidators([...requerido, Validators.maxLength(120)]);
    c.remitente.setValidators([...requerido, Validators.email, Validators.maxLength(120)]);
    c.clave.setValidators([...(this.propio && !this.datos?.tieneClave ? [Validators.required] : []), Validators.maxLength(200)]);
    [c.host, c.usuario, c.remitente, c.clave].forEach(ctl => ctl.updateValueAndValidity({ emitEvent: false }));
  }

  // El permiso de edicion llega despues de que la pantalla carga: se aplica cuando cambia
  ngOnChanges(): void {
    this.aplicarPermiso();
  }

  private aplicarPermiso(): void {
    if (this.puedeEditar) {
      this.formulario.enable({ emitEvent: false });
    } else {
      this.formulario.disable({ emitEvent: false });
    }
  }

  guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const v = this.formulario.getRawValue();
    const vacioNulo = (t: string) => t.trim() || null;
    const datos: CorreoEmpresaGuardar = {
      usarPropio: v.usarPropio,
      nombreVisible: vacioNulo(v.nombreVisible),
      correoRespuesta: vacioNulo(v.correoRespuesta),
      copiaOculta: null,                       // la copia oculta se decide con los envios reales (fase 1B): todavia no se ofrece
      host: vacioNulo(v.host),
      puerto: v.puerto,
      seguridad: v.seguridad,
      usuario: vacioNulo(v.usuario),
      clave: v.clave === '' ? null : v.clave,        // sin tocar = conservar la guardada
      remitente: vacioNulo(v.remitente),
    };
    this.guardando = true;
    this.service.save(datos).subscribe({
      next: () => {
        this.guardando = false;
        this.resultado = null;
        this.notificacion.showSuccess('Correo de la empresa guardado.');
        this.cargar();
      },
      error: (err) => {
        this.guardando = false;
        this.notificacion.showError(err.error?.message || err.error?.detail || 'No se pudo guardar el correo de la empresa.');
      }
    });
  }

  cancelar(): void {
    this.resultado = null;
    this.cargar();
  }

  probar(): void {
    if (!this.puedeProbar) {
      return;
    }
    this.probando = true;
    this.resultado = null;
    this.service.probar(this.destinoPrueba.value.trim()).subscribe({
      next: (r) => {
        this.probando = false;
        this.resultado = r;
        this.refrescarEstado();
      },
      error: (err) => {
        this.probando = false;
        this.notificacion.showError(err.error?.message || err.error?.detail || 'No se pudo hacer la prueba.');
      }
    });
  }

  // Tras una prueba cambia el estado «verificado»; se actualiza solo ese dato sin tocar lo que el usuario escribe
  private refrescarEstado(): void {
    this.service.get().subscribe({
      next: (d) => {
        if (this.datos) {
          this.datos = { ...this.datos, verificadoEn: d.verificadoEn, ultimoError: d.ultimoError };
        }
      }
    });
  }

  // En este bloque Enter no debe guardar el formulario de la empresa que lo contiene
  evitarEnvioDelFormulario(evento: Event): void {
    if ((evento.target as HTMLElement).tagName === 'INPUT') {
      evento.preventDefault();
    }
  }
}
