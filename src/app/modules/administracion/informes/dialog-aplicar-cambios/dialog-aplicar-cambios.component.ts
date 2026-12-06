import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { UsuarioDeRol } from 'src/app/core/interfaces/Core/Informe';

export interface AplicarCambiosData {
  nombreRol: string;
  agregados: string[];
  quitados: string[];
  usuarios: UsuarioDeRol[];
}

/**
 * Antes de guardar una plantilla: muestra lo que cambia y a que usuarios del rol
 * aplicarlo. Cierra con los ids elegidos (puede ser ninguno) o sin valor si se cancela.
 */
@Component({
  selector: 'dialog-aplicar-cambios',
  imports: [MatButtonModule, MatCheckboxModule, MatDialogModule, MatIconModule],
  templateUrl: './dialog-aplicar-cambios.component.html',
  styleUrl: './dialog-aplicar-cambios.component.scss'
})
export class DialogAplicarCambiosComponent {

  readonly data = inject<AplicarCambiosData>(MAT_DIALOG_DATA);
  private dialogRef = inject<MatDialogRef<DialogAplicarCambiosComponent, number[]>>(MatDialogRef);

  readonly elegidos = new Set<number>(this.data.usuarios.map(u => u.idUsuario));

  get todos(): boolean {
    return this.elegidos.size === this.data.usuarios.length;
  }

  elegir(idUsuario: number, marcado: boolean): void {
    if (marcado) {
      this.elegidos.add(idUsuario);
    } else {
      this.elegidos.delete(idUsuario);
    }
  }

  elegirTodos(marcado: boolean): void {
    this.data.usuarios.forEach(u => this.elegir(u.idUsuario, marcado));
  }

  guardar(): void {
    this.dialogRef.close([...this.elegidos]);
  }
}
