import { Component, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { modules_depencias } from 'src/app/modules/dependencias/modules_depencias.module';
import { UsuariosService } from 'src/app/core/services/core/usuarios.service';
import { RolService } from 'src/app/core/services/core/rol.service';
import { SucursalServiceService } from 'src/app/core/services/General/sucursal-service.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { RolCombo } from 'src/app/core/interfaces/Core/PermisosMatriz';
import { Sucursal } from 'src/app/core/models/General/Sucursal';

// Modal propio de Usuarios: asocia a la empresa activa un usuario que ya existe en
// otra. No pide datos personales ni clave: la cuenta no se toca y su persona se
// resuelve en el servidor. Se cierra con true si se asoció.
@Component({
  selector: 'app-modal-asociar-usuario',
  imports: [modules_depencias, ReactiveFormsModule, MatDialogModule],
  templateUrl: './modal-asociar-usuario.component.html',
  styleUrl: './modal-asociar-usuario.component.scss'
})
export class ModalAsociarUsuarioComponent implements OnInit {

  list_roles: RolCombo[] = [];
  list_sucursales: Sucursal[] = [];
  guardando = false;

  readonly formulario;

  constructor(
    fb: FormBuilder,
    private usuarioService: UsuariosService,
    private rolService: RolService,
    private sucursalService: SucursalServiceService,
    private notificacion: NotificacionesService,
    private dialogRef: MatDialogRef<ModalAsociarUsuarioComponent, boolean>
  ) {
    this.formulario = fb.group({
      usuario: ['', Validators.required],
      documento: ['', Validators.required],
      idRol: [null as number | null, Validators.required],
      sucursales: [[] as number[], Validators.required]
    });
  }

  ngOnInit(): void {
    this.rolService.listCombo().subscribe(data => this.list_roles = data);
    this.sucursalService.listCombo().subscribe(data => this.list_sucursales = data);
  }

  guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const { usuario, documento, idRol, sucursales } = this.formulario.getRawValue();
    this.guardando = true;
    this.usuarioService.asociar({
      usuario: (usuario ?? '').trim(),
      documento: (documento ?? '').trim(),
      idRol,
      sucursales: sucursales ?? []
    }).subscribe({
      next: () => {
        this.notificacion.showSuccess('¡Usuario asociado a la empresa!');
        this.dialogRef.close(true);
      },
      error: (err) => {
        this.guardando = false;
        this.notificacion.showError(err.error?.detail || err.error?.message || 'No se pudo asociar el usuario.');
      }
    });
  }

}
