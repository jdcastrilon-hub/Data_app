import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root'
})
export class NotificacionesService {

  private snackBar = inject(MatSnackBar);

  constructor() { }

  showSuccess(message: string): void {
    this.snackBar.open(message, 'Cerrar', {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: ['success-snackbar'] // Clase CSS personalizada
    });
  }

  showWarning(message: string, duracionMs: number = 6000): void {
    this.snackBar.open(message, 'Entendido', {
      duration: duracionMs,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: ['warning-snackbar']
    });
  }

  showError(message: string): void {
    this.snackBar.open(message, 'Entendido', {
      duration: 6000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: ['error-snackbar']
    });
  }
}
