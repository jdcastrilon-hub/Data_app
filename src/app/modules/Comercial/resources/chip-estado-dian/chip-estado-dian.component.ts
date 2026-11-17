import { Component, Input } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';

// Chip del estado de una factura electronica ante la DIAN. Lo usan el monitor de ventas y el monitor del administrador:
// verde validada, azul en curso (pendiente, enviando, en validacion, por confirmar), naranja datos incompletos,
// rojo rechazada y gris para una venta sin factura electronica (estado vacio).
@Component({
  selector: 'chip-estado-dian',
  imports: [MatTooltipModule],
  template: `<span [class]="clase" [matTooltip]="mensaje || ''" matTooltipPosition="above">{{ etiqueta }}</span>`,
  styleUrl: './chip-estado-dian.component.scss'
})
export class ChipEstadoDianComponent {
  @Input() estado?: string | null;
  @Input() codigo?: string | null;
  @Input() mensaje?: string | null;

  get etiqueta(): string {
    switch (this.estado) {
      case undefined:
      case null:
      case '': return 'Sin factura electrónica';
      case 'VALIDADA': return 'Validada';
      case 'ENVIANDO': return 'Enviando';
      case 'PENDIENTE':
        return this.codigo === 'EN_DIAN' ? 'En validación DIAN'
          : this.codigo === 'INCIERTO' ? 'Por confirmar'
            : this.codigo === 'REQUIERE_REVISION' ? 'Requiere revisión'
              : 'Pendiente';
      case 'ERROR_DATOS': return 'Datos incompletos';
      case 'RECHAZADA': return 'Rechazada';
      default: return this.estado;
    }
  }

  get clase(): string {
    switch (this.estado) {
      case 'VALIDADA': return 'chip-dian chip-ok';
      case 'PENDIENTE':
      case 'ENVIANDO': return this.codigo === 'REQUIERE_REVISION' ? 'chip-dian chip-aviso' : 'chip-dian chip-curso';
      case 'ERROR_DATOS': return 'chip-dian chip-aviso';
      case 'RECHAZADA': return 'chip-dian chip-error';
      default: return 'chip-dian chip-nada';
    }
  }
}
