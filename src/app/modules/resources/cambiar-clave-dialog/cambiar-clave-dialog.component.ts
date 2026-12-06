import { Component } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { modules_depencias } from 'src/app/modules/dependencias/modules_depencias.module';
import { UsuariosService } from 'src/app/core/services/core/usuarios.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';

// Mismo minimo que exige el servidor
const LARGO_MINIMO_CLAVE = 8;

function confirmacionIgual(grupo: AbstractControl): ValidationErrors | null {
  const confirmacion = grupo.get('confirmacion');
  const coincide = grupo.get('claveNueva')?.value === confirmacion?.value;
  // El error se marca en el campo para que su mat-error se muestre
  if (confirmacion?.value && !coincide) {
    confirmacion.setErrors({ noCoincide: true });
  } else if (confirmacion?.hasError('noCoincide')) {
    confirmacion.setErrors(confirmacion.value ? null : { required: true });
  }
  return coincide ? null : { noCoincide: true };
}

@Component({
  selector: 'app-cambiar-clave-dialog',
  imports: [modules_depencias, ReactiveFormsModule, MatDialogModule, MatCheckboxModule],
  templateUrl: './cambiar-clave-dialog.component.html',
  styleUrl: './cambiar-clave-dialog.component.scss'
})
export class CambiarClaveDialogComponent {

  readonly largoMinimo = LARGO_MINIMO_CLAVE;
  mostrar = false;
  guardando = false;

  readonly formulario: FormGroup<{
    claveActual: FormControl<string>;
    claveNueva: FormControl<string>;
    confirmacion: FormControl<string>;
  }>;

  constructor(
    private fb: FormBuilder,
    private usuarioService: UsuariosService,
    private notificacion: NotificacionesService,
    private dialogRef: MatDialogRef<CambiarClaveDialogComponent>
  ) {
    this.formulario = this.crearFormulario(fb);
  }

  private crearFormulario(fb: FormBuilder) {
    return fb.nonNullable.group({
      claveActual: ['', Validators.required],
      claveNueva: ['', [Validators.required, Validators.minLength(LARGO_MINIMO_CLAVE)]],
      confirmacion: ['', Validators.required]
    }, { validators: confirmacionIgual });
  }

  guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const { claveActual, claveNueva } = this.formulario.getRawValue();
    this.guardando = true;
    this.usuarioService.cambiarMiClave(claveActual, claveNueva).subscribe({
      next: () => {
        this.notificacion.showSuccess('¡Contraseña actualizada!');
        this.dialogRef.close();
      },
      error: (err) => {
        this.guardando = false;
        this.notificacion.showError(err.error?.detail || err.error?.message || 'No se pudo cambiar la contraseña.');
      }
    });
  }

}
