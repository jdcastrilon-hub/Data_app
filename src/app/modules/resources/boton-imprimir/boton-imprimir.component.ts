import { Component, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';

/**
 * Boton Imprimir estandar de los documentos imprimibles (docs/tecnica/specs/core/reportes-impresion.md).
 * Recibe el id del documento y una funcion que genera el PDF y devuelve su URL; el PDF se genera al hacer clic
 * (no al cargar la pantalla) y se abre en una pestana nueva, donde el visor del navegador imprime o descarga.
 *
 *   <boton-imprimir [idDocumento]="fila.idTrans" [generador]="generarComprobante" [soloIcono]="true"></boton-imprimir>
 *
 * `generador` debe ser una referencia estable (una propiedad flecha del componente), no una funcion nueva en cada
 * ciclo de deteccion de cambios.
 */
@Component({
  selector: 'boton-imprimir',
  imports: [MatButtonModule, MatIconModule, MatTooltipModule],
  template: `
    @if (soloIcono()) {
    <button mat-icon-button type="button" (click)="imprimir($event)" [disabled]="generando()"
        [matTooltip]="etiqueta()" matTooltipPosition="above">
        <mat-icon>print</mat-icon>
    </button>
    } @else {
    <button mat-stroked-button type="button" (click)="imprimir($event)" [disabled]="generando()">
        <mat-icon>print</mat-icon> {{ generando() ? 'Generando…' : etiqueta() }}
    </button>
    }
  `
})
export class BotonImprimirComponent {

  idDocumento = input.required<number>();
  generador = input.required<(id: number) => Promise<string>>();
  etiqueta = input<string>('Imprimir');
  /** Solo el icono (para las filas de una lista). */
  soloIcono = input<boolean>(false);

  generando = signal(false);

  constructor(private notificacion: NotificacionesService) { }

  async imprimir(evento: Event): Promise<void> {
    evento.stopPropagation();
    if (this.generando()) {
      return;
    }
    // La pestana se abre en el mismo clic (el navegador bloquea las ventanas que se abren despues de esperar) y
    // se le asigna el PDF cuando esta listo
    const ventana = window.open('', '_blank');
    this.generando.set(true);
    try {
      const url = await this.generador()(this.idDocumento());
      if (ventana) {
        ventana.location.href = url;
      } else {
        window.open(url, '_blank');
      }
      // La URL temporal se libera pasado un rato (la pestana ya cargo el PDF)
      setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
    } catch (error) {
      ventana?.close();
      console.error('Error al generar el reporte:', error);
      this.notificacion.showError('No se pudo generar el reporte.');
    } finally {
      this.generando.set(false);
    }
  }
}
