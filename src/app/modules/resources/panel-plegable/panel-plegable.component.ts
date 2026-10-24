import { Component, Input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

// Envoltorio generico para un panel que el usuario puede ocultar (ej. KPIs +
// filtros de un monitor) y asi dejarle mas espacio a la grilla de abajo. El
// boton de plegar lo pone cada pantalla donde le convenga (normalmente en su
// encabezado) usando una referencia al componente:
//
//   <button (click)="panel.toggle()"><mat-icon>{{ panel.visible ? 'expand_less' : 'expand_more' }}</mat-icon></button>
//   <panel-plegable #panel> ...contenido... </panel-plegable>
//
// El contenido sigue en el DOM mientras esta plegado (solo se oculta), asi que
// los componentes proyectados (filtros) conservan su estado y sus valores.
// Siempre arranca desplegado; el estado vive solo mientras vive la pantalla.
@Component({
  selector: 'panel-plegable',
  standalone: true,
  imports: [MatIconModule],
  templateUrl: './panel-plegable.component.html',
  styleUrl: './panel-plegable.component.scss'
})
export class PanelPlegableComponent {

  // Texto de la barra resumen cuando el panel esta plegado.
  @Input() textoOculto: string = 'Filtros e indicadores ocultos';
  // Dato extra opcional para la barra (ej. "1.234 registros").
  @Input() detalle: string = '';

  visible: boolean = true;

  toggle(): void {
    this.visible = !this.visible;
  }
}
