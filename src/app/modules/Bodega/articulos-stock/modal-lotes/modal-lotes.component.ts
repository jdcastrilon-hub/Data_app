import { CommonModule } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LoteDisponible } from 'src/app/core/interfaces/Bodega/LoteDisponible';
import { ArticuloService } from 'src/app/core/services/Bodega/articulo.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';

export interface ModalLotesData {
  idArticulo: number;
  codArticulo: string;
  nomArticulo: string;
  // Permiso EDITAR de Artículos: habilita el lápiz para corregir la fecha de vencimiento.
  puedeEditar?: boolean;
}

@Component({
  selector: 'modal-lotes',
  imports: [CommonModule, FormsModule, MatDialogModule, MatButtonModule, MatIconModule, MatTableModule,
    MatProgressSpinnerModule, MatTooltipModule],
  templateUrl: './modal-lotes.component.html',
  styleUrl: './modal-lotes.component.scss'
})
export class ModalLotesComponent {

  lotes: LoteDisponible[] = [];
  cargando = false;

  // Edición en la fila: solo una a la vez. La fecha se maneja como 'yyyy-MM-dd' (input type=date).
  idLoteEditando: number | null = null;
  fechaEditada = '';
  guardando = false;

  constructor(
    private service: ArticuloService,
    private notificacion: NotificacionesService,
    @Inject(MAT_DIALOG_DATA) public data: ModalLotesData
  ) { }

  get columnasLotes(): string[] {
    return this.data.puedeEditar
      ? ['codigoLote', 'fecVencimiento', 'cantidad', 'acciones']
      : ['codigoLote', 'fecVencimiento', 'cantidad'];
  }

  ngOnInit(): void {
    this.cargando = true;
    this.service.lotesArticulo(this.data.idArticulo).subscribe({
      next: (data) => {
        this.lotes = data;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error cargando lotes', err);
        this.cargando = false;
      }
    });
  }

  editar(lote: LoteDisponible): void {
    this.idLoteEditando = lote.idLote;
    this.fechaEditada = (lote.fecVencimiento ?? '').substring(0, 10);
  }

  cancelar(): void {
    this.idLoteEditando = null;
    this.fechaEditada = '';
  }

  guardar(lote: LoteDisponible): void {
    if (!this.fechaEditada) {
      this.notificacion.showWarning('Ingresa la nueva fecha de vencimiento.');
      return;
    }
    if (this.fechaEditada === (lote.fecVencimiento ?? '').substring(0, 10)) {
      this.cancelar();
      return;
    }
    this.guardando = true;
    this.service.actualizarVencimientoLote(lote.idLote, this.fechaEditada).subscribe({
      next: (resp) => {
        // Se actualiza la fila en el lugar (nueva referencia para que la tabla se repinte).
        this.lotes = this.lotes.map(l => l.idLote === lote.idLote ? { ...l, fecVencimiento: resp.fecVencimiento } : l);
        this.guardando = false;
        this.cancelar();
        this.notificacion.showSuccess('Fecha de vencimiento actualizada.');
      },
      error: () => {
        // El mensaje lo muestra el interceptor/handler global.
        this.guardando = false;
      }
    });
  }

}
