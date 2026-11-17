import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { PageEvent } from '@angular/material/paginator';
import { MonitorDetalleVentasRealizadas } from 'src/app/core/interfaces/Comercial/MonitorDetalleVentasRealizadas';
import { TurnoTablero } from 'src/app/core/interfaces/Comercial/MonitorTurnos';
import { MonitoroperacionesService } from 'src/app/core/services/Ventas/monitoroperaciones.service';
import { VistaventasrealizadasComponent } from '../../vistaventas/vistaventasrealizadas/vistaventasrealizadas.component';

export interface ModalFacturasTurnoData {
  turno: TurnoTablero;
  titulo: string;
}

// Detalle de un turno: sus facturas en el mismo listado del informe de Ventas Realizadas
// (ver factura, estado DIAN, reenviar), en una ventana encima del tablero.
@Component({
  selector: 'modal-facturas-turno',
  standalone: true,
  imports: [CommonModule, MatDialogModule, MatButtonModule, MatIconModule, VistaventasrealizadasComponent],
  templateUrl: './modal-facturas-turno.component.html',
  styleUrl: './modal-facturas-turno.component.scss'
})
export class ModalFacturasTurnoComponent implements OnInit {

  facturas: MonitorDetalleVentasRealizadas[] = [];
  totalRegistros = 0;
  pageSize = 50;
  paginaActual = 0;

  constructor(
    private service: MonitoroperacionesService,
    @Inject(MAT_DIALOG_DATA) public data: ModalFacturasTurnoData
  ) { }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.service.facturasTurno(this.data.turno.idTurno, this.paginaActual, this.pageSize).subscribe({
      next: (res) => {
        this.facturas = res.detalles;
        this.totalRegistros = res.totalElements;
      },
      error: (err) => console.error('Error cargando las facturas del turno', err)
    });
  }

  cambioPagina(event: PageEvent): void {
    this.paginaActual = event.pageIndex;
    this.pageSize = event.pageSize;
    this.cargar();
  }
}
