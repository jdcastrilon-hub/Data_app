import { AsyncPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ConexionService, EstadoConexion, NivelConexion } from 'src/app/core/services/core/conexion.service';

interface VistaNivel {
  icono: string;
  etiqueta: string;
  mensaje: string;
}

// Icono distinto por estado (no solo color). La etiqueta solo se muestra en
// escritorio y cuando hay algo que avisar.
const VISTAS: Record<NivelConexion, VistaNivel> = {
  'buena': { icono: 'wifi', etiqueta: '', mensaje: 'Conexión buena' },
  'lenta': { icono: 'wifi_2_bar', etiqueta: 'Lenta', mensaje: 'Tu conexión está lenta, algunas pantallas pueden tardar' },
  'inestable': { icono: 'warning', etiqueta: 'Inestable', mensaje: 'Tu conexión está inestable. Revisa el wifi antes de facturar' },
  'sin-conexion': { icono: 'wifi_off', etiqueta: 'Sin conexión', mensaje: 'Sin conexión. No cierres la pantalla hasta que vuelva' },
};

@Component({
  selector: 'indicador-conexion',
  imports: [AsyncPipe, MatIconModule, MatTooltipModule],
  templateUrl: './indicador-conexion.component.html',
  styleUrl: './indicador-conexion.component.scss'
})
export class IndicadorConexionComponent {

  readonly vistas = VISTAS;
  readonly estado$ = inject(ConexionService).estado$;

  detalle(estado: EstadoConexion): string {
    const mensaje = VISTAS[estado.nivel].mensaje;
    if (!estado.intentos) {
      return mensaje;
    }
    const promedio = estado.promedioMs === null ? 'Sin respuesta' : `Promedio ${estado.promedioMs} ms`;
    return `${mensaje}\n${promedio} · ${estado.fallos} fallos de ${estado.intentos}`;
  }
}
