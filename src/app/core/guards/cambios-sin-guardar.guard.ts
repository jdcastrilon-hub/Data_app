import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { map } from 'rxjs';
import { CambiosSinGuardarService } from '../services/core/cambios-sin-guardar.service';
import { ConfirmDialogComponent } from '../../modules/resources/confirm-dialog/confirm-dialog.component';

/**
 * Pregunta antes de salir de una pantalla con cambios sin guardar cuando la
 * navegacion ocurre DENTRO de la app (menu, boton Cancelar, flecha atras de la
 * pantalla). El cierre de la pestana lo cubre beforeunload en AppComponent: ahi
 * el navegador no permite mensaje propio, aqui si.
 * Se agrega a las rutas con `canDeactivate: [cambiosSinGuardarGuard]`; solo
 * pregunta si la pantalla se registro en CambiosSinGuardarService.
 */
export const cambiosSinGuardarGuard: CanDeactivateFn<unknown> = () => {
  const cambios = inject(CambiosSinGuardarService);
  if (!cambios.hayCambios()) {
    return true;
  }

  return inject(MatDialog)
    .open(ConfirmDialogComponent, {
      disableClose: true,
      data: {
        titulo: 'Cambios sin guardar',
        mensaje: 'Tienes cambios sin guardar. Si sales ahora se perderán.',
        textoConfirmar: 'Salir sin guardar',
        textoCancelar: 'Seguir editando'
      }
    })
    .afterClosed()
    .pipe(map(salir => salir === true));
};
