import { Component, Inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface DialogEliminarComprobanteData {
  /** Ej. "MN 15" */
  comprobante: string;
}

/**
 * Pide el motivo para eliminar un comprobante (queda en la constancia de eliminados). Cierra con el texto
 * del motivo, o sin valor si se cancela. Es especifico de comprobantes: no es un dialogo generico.
 */
@Component({
  selector: 'dialog-eliminar-comprobante',
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  template: `
    <h2 mat-dialog-title>Eliminar comprobante {{ data.comprobante }}</h2>
    <mat-dialog-content>
      <p>Se borrará el comprobante y sus movimientos contables. Su número quedará como un hueco en el
         consecutivo, y esta acción no se puede deshacer. Indica el motivo para dejar constancia.</p>
      <mat-form-field class="form-field-compacto" appearance="outline" style="width: 100%;">
        <mat-label>Motivo</mat-label>
        <input matInput [formControl]="motivo" maxlength="250" cdkFocusInitial>
        <mat-error>El motivo es obligatorio</mat-error>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="cancelar()">Cancelar</button>
      <button mat-raised-button color="warn" type="button" (click)="confirmar()">Eliminar</button>
    </mat-dialog-actions>
  `
})
export class DialogEliminarComprobanteComponent {

  motivo = new FormControl('', [Validators.required, Validators.maxLength(250)]);

  constructor(
    public dialogRef: MatDialogRef<DialogEliminarComprobanteComponent, string>,
    @Inject(MAT_DIALOG_DATA) public data: DialogEliminarComprobanteData
  ) { }

  confirmar(): void {
    if (!this.motivo.value?.trim()) {
      this.motivo.markAsTouched();
      return;
    }
    this.dialogRef.close(this.motivo.value.trim());
  }

  cancelar(): void {
    this.dialogRef.close();
  }
}
