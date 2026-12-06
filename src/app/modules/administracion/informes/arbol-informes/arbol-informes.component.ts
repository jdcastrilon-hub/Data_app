import { Component, EventEmitter, Input, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AccionInforme, InformeArbol, MonitorArbol } from 'src/app/core/interfaces/Core/Informe';
import {
  ACCION_VER, MarcaPlantilla, accionHabilitada, alternarAccion, informesMarcados, marcaDePlantilla,
  marcarConsultas, verDe
} from 'src/app/core/utils/informes-seleccion';

/**
 * Monitores > informes > acciones con sus casillas. Lo usan las vistas "Por rol"
 * y "Por usuario"; la seleccion la guarda quien lo usa.
 */
@Component({
  selector: 'app-arbol-informes',
  imports: [MatButtonModule, MatCheckboxModule, MatIconModule, MatTooltipModule],
  templateUrl: './arbol-informes.component.html',
  styleUrl: './arbol-informes.component.scss'
})
export class ArbolInformesComponent {

  @Input({ required: true }) monitores: MonitorArbol[] = [];
  @Input({ required: true }) seleccion: ReadonlySet<number> = new Set();
  @Input() soloLectura = false;
  // 'rol': plantilla; 'usuario': ajustes de una persona
  @Input() vista: 'rol' | 'usuario' = 'rol';
  @Input() nombreRol: string | null | undefined = null;
  @Output() seleccionChange = new EventEmitter<Set<number>>();

  private readonly plegados = new Set<string>();

  readonly verDe = verDe;
  readonly informesMarcados = informesMarcados;

  plegado(monitor: MonitorArbol): boolean {
    return this.plegados.has(monitor.codigo);
  }

  plegar(monitor: MonitorArbol): void {
    if (!this.plegados.delete(monitor.codigo)) {
      this.plegados.add(monitor.codigo);
    }
  }

  otrasAcciones(informe: InformeArbol): AccionInforme[] {
    return informe.acciones.filter(accion => accion.codigo !== ACCION_VER);
  }

  marcada(accion: AccionInforme): boolean {
    return this.seleccion.has(accion.idAccion);
  }

  habilitada(informe: InformeArbol, accion: AccionInforme): boolean {
    return !this.soloLectura && accionHabilitada(informe, accion, this.seleccion);
  }

  marca(accion: AccionInforme): MarcaPlantilla {
    // Sin rol no hay plantilla con la que comparar
    return this.vista === 'usuario' && this.nombreRol ? marcaDePlantilla(accion, this.seleccion) : null;
  }

  ayudaMarca(marca: MarcaPlantilla): string {
    if (!marca) {
      return '';
    }
    return marca === 'agregado' ? 'Agregado: no está en la plantilla del rol'
      : 'Quitado: está en la plantilla del rol';
  }

  avisoAcceso(monitor: MonitorArbol): string {
    if (monitor.accesoRol || informesMarcados(monitor, this.seleccion) === 0) {
      return '';
    }
    if (this.vista === 'rol') {
      return `El rol ${this.nombreRol} no tiene acceso a este monitor (pestaña Permisos): no verá estos informes.`;
    }
    return this.nombreRol
      ? `El rol del usuario (${this.nombreRol}) no tiene acceso a este monitor (pestaña Permisos): no verá estos informes.`
      : 'El usuario no tiene rol, así que no puede entrar a este monitor.';
  }

  cambiar(informe: InformeArbol, accion: AccionInforme, marcado: boolean): void {
    this.seleccionChange.emit(alternarAccion(informe, accion, marcado, this.seleccion));
  }

  consultas(monitor: MonitorArbol): void {
    this.seleccionChange.emit(marcarConsultas(monitor, this.seleccion));
  }
}
