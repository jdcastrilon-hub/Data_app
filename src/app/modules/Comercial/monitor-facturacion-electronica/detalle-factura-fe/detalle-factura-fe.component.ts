import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { CommonModule } from '@angular/common';
import { DetalleFE, EventoFE } from 'src/app/core/interfaces/Comercial/MonitorFE';
import { MonitorFEService } from 'src/app/core/services/Ventas/monitor-fe.service';
import { ChipEstadoDianComponent } from 'src/app/modules/Comercial/resources/chip-estado-dian/chip-estado-dian.component';

export interface DetalleFacturaFeData {
  idTrans: number;
}

// Detalle de una factura electronica para auditarla: resumen fiscal, linea de tiempo del ciclo de vida, lo que se envio al
// proveedor, lo que respondio y los avisos de la DIAN.
@Component({
  selector: 'app-detalle-factura-fe',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatTabsModule, MatButtonModule, MatIconModule, ChipEstadoDianComponent],
  templateUrl: './detalle-factura-fe.component.html',
  styleUrl: './detalle-factura-fe.component.scss'
})
export class DetalleFacturaFeComponent implements OnInit {

  detalle: DetalleFE | null = null;
  cargando = true;

  constructor(
    private service: MonitorFEService,
    private dialogRef: MatDialogRef<DetalleFacturaFeComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DetalleFacturaFeData
  ) { }

  ngOnInit(): void {
    this.service.detalle(this.data.idTrans).subscribe({
      next: (d) => {
        this.detalle = d;
        this.cargando = false;
      },
      error: () => {
        this.cargando = false;
        this.dialogRef.close();       // el interceptor ya mostro el motivo
      }
    });
  }

  cerrar(): void {
    this.dialogRef.close();
  }

  json(valor: unknown): string {
    return valor == null ? '' : JSON.stringify(valor, null, 2);
  }

  // Avisos de la DIAN como lista legible: clave (regla) y texto
  get avisos(): { regla: string; texto: string }[] {
    const e = this.detalle?.erroresDian;
    if (!e || typeof e !== 'object') {
      return [];
    }
    return Object.entries(e).map(([regla, texto]) => ({ regla, texto: typeof texto === 'string' ? texto : JSON.stringify(texto) }));
  }

  etiquetaTipo(e: EventoFE): string {
    switch (e.tipo) {
      case 'CREADA': return 'Creada';
      case 'INTENTO': return e.intento ? `Intento ${e.intento}` : 'Intento';
      case 'REENVIO': return 'Reenvío manual';
      case 'EDICION': return 'Venta editada';
      case 'RECUPERADA': return 'Recuperada';
      case 'ELIMINACION': return 'Eliminada en el proveedor';
      default: return e.tipo;
    }
  }

  icono(e: EventoFE): string {
    switch (e.tipo) {
      case 'CREADA': return 'add_circle';
      case 'INTENTO': return e.estado === 'VALIDADA' ? 'check_circle' : e.estado === 'RECHAZADA' || e.estado === 'ERROR_DATOS' ? 'cancel' : 'schedule';
      case 'REENVIO': return 'replay';
      case 'EDICION': return 'edit';
      case 'RECUPERADA': return 'build';
      case 'ELIMINACION': return 'delete_sweep';
      default: return 'circle';
    }
  }

  clase(e: EventoFE): string {
    if (e.tipo === 'INTENTO') {
      return e.estado === 'VALIDADA' ? 'ok' : e.estado === 'RECHAZADA' ? 'error' : e.estado === 'ERROR_DATOS' ? 'aviso' : 'curso';
    }
    return 'neutro';
  }

  // Datos secundarios del evento en una linea: origen, duracion, HTTP, usuario
  extra(e: EventoFE): string {
    const partes: string[] = [];
    if (e.origen) { partes.push(`origen ${e.origen.toLowerCase()}`); }
    if (e.duracionMs != null) { partes.push(e.duracionMs >= 1000 ? `${(e.duracionMs / 1000).toFixed(1)} s` : `${e.duracionMs} ms`); }
    if (e.httpEstado != null) { partes.push(`HTTP ${e.httpEstado}`); }
    if (e.usuario) { partes.push(`usuario ${e.usuario}`); }
    const d = e.detalle ?? {};
    if (d['reconciliada']) { partes.push('el proveedor ya la tenía: se registró sin reenviar'); }
    if (d['numero']) { partes.push(`número ${d['numero']}`); }
    if (d['espera_seg'] != null) { partes.push(`reintento en ${d['espera_seg']} s`); }
    if (d['estado_anterior']) { partes.push(`estaba ${String(d['estado_anterior']).toLowerCase()}`); }
    if (d['reconstruido']) { partes.push('registro reconstruido (anterior al historial)'); }
    return partes.join(' · ');
  }
}
