import { MatDialog } from '@angular/material/dialog';
import { Observable, map } from 'rxjs';
import { ConfirmDialogComponent } from '../../resources/confirm-dialog/confirm-dialog.component';

/** Pregunta antes de cambiar de rol, usuario o vista con cambios sin guardar. */
export function confirmarDescartar(dialog: MatDialog): Observable<boolean> {
  return dialog.open(ConfirmDialogComponent, {
    disableClose: true,
    data: {
      titulo: 'Cambios sin guardar',
      mensaje: 'Tienes cambios sin guardar. Si continúas se perderán.',
      textoConfirmar: 'Descartar cambios',
      textoCancelar: 'Seguir editando'
    }
  }).afterClosed().pipe(map(respuesta => respuesta === true));
}
