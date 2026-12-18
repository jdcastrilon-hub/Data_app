import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { finalize, map } from 'rxjs';
import { AvatarService } from 'src/app/core/services/core/avatar.service';
import { AVATARES, AvatarGato, urlAvatar } from 'src/app/core/utils/avatares';

/** Rejilla de gatos: al tocar uno se guarda y se cierra. */
@Component({
  selector: 'app-avatar-dialog',
  imports: [AsyncPipe, MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Elige tu gato</h2>
    <mat-dialog-content>
      <div class="rejilla">
        @for (opcion of avatares; track opcion.codigo) {
          <button type="button" class="gato" [class.elegido]="opcion.codigo === (elegido$ | async)"
            [attr.aria-pressed]="opcion.codigo === (elegido$ | async)" [disabled]="guardando"
            (click)="escoger(opcion.codigo)">
            <img [src]="url(opcion.codigo)" alt="" width="72" height="72">
            <span>{{ opcion.nombre }}</span>
          </button>
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Cerrar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .rejilla {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
      gap: 10px;
    }

    .gato {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 10px 4px;
      border: 2px solid transparent;
      border-radius: 12px;
      background: var(--nk-bg-subtle);
      color: var(--nk-text);
      font: inherit;
      font-size: 0.85rem;
      cursor: pointer;
    }

    .gato:hover:not(:disabled) {
      border-color: var(--nk-border);
    }

    .gato.elegido {
      border-color: var(--nk-primary-accent);
      background: var(--nk-primary-tint);
    }

    .gato:disabled {
      cursor: progress;
    }
  `
})
export class AvatarDialogComponent {

  private avatarService = inject(AvatarService);
  private ref = inject(MatDialogRef<AvatarDialogComponent>);

  readonly avatares = AVATARES;
  readonly url = urlAvatar;
  // Sin eleccion se marca el clasico, que es el que se esta viendo
  readonly elegido$ = this.avatarService.avatar$.pipe(map(avatar => avatar ?? 'clasico'));
  guardando = false;

  escoger(codigo: AvatarGato): void {
    if (this.guardando) {
      return;
    }
    this.guardando = true;
    this.avatarService.guardar(codigo)
      .pipe(finalize(() => this.guardando = false))
      .subscribe({
        next: () => this.ref.close(),
        // El interceptor ya avisa; el dialogo queda abierto para reintentar
        error: (err) => console.error('Error guardando el avatar', err)
      });
  }
}
