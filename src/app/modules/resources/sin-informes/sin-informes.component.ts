import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/** Mensaje de un monitor al que el usuario puede entrar pero sin ningun informe asignado. */
@Component({
  selector: 'app-sin-informes',
  imports: [MatIconModule],
  template: `
    <mat-icon>lock</mat-icon>
    <p>No tienes informes asignados en este monitor.</p>
    <p class="ayuda">Pídele a tu administrador que te los asigne en Administración › Informes.</p>
  `,
  styles: [`
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 40px 16px;
      text-align: center;
      color: var(--nk-text-secondary);
    }

    mat-icon {
      color: var(--nk-text-muted);
    }

    p {
      margin: 0;
    }

    .ayuda {
      font-size: 0.82rem;
    }
  `]
})
export class SinInformesComponent { }
