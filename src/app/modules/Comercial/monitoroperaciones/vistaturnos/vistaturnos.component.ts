import { CommonModule } from '@angular/common';
import { Component, Input, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subscription, timer } from 'rxjs';
import { GrupoSucursalTurnos, MonitorTurnos, TurnoOpcion, TurnoTablero } from 'src/app/core/interfaces/Comercial/MonitorTurnos';
import { SucursalXCajas } from 'src/app/core/interfaces/Comercial/SucursalXCajas';
import { MonitoroperacionesService } from 'src/app/core/services/Ventas/monitoroperaciones.service';
import { KpiventasComponent } from '../vistaventas/kpiventas/kpiventas.component';
import { ModalFacturasTurnoComponent } from './modal-facturas-turno/modal-facturas-turno.component';
import { PermisosInformesService } from 'src/app/core/services/core/permisos-informes.service';

// El tablero se vuelve a consultar solo: es una foto del dia en curso.
const REFRESCO_MS = 60_000;

interface KpiTarjeta { titulo: string; valor: string; icono: string; color: string; }

@Component({
  selector: 'vistaturnos',
  standalone: true,
  imports: [CommonModule, FormsModule, MatFormFieldModule, MatSelectModule, MatIconModule, MatButtonModule,
    MatTooltipModule, KpiventasComponent],
  templateUrl: './vistaturnos.component.html',
  styleUrl: './vistaturnos.component.scss'
})
export class VistaturnosComponent implements OnInit, OnDestroy {

  readonly puedeVerFacturas = inject(PermisosInformesService).puede('REP_TURNOS', 'VER_FACTURAS');

  // Sucursales de la empresa (las trae el monitor con los filtros generales)
  @Input() sucursales: SucursalXCajas[] = [];

  idSucursal: number | null = null;
  turnosSeleccionados: number[] = [];

  data: MonitorTurnos | null = null;
  grupos: GrupoSucursalTurnos[] = [];
  anteriores: TurnoTablero[] = [];
  kpis: KpiTarjeta[] = [];
  cargando = false;
  errorCarga = false;

  private refresco?: Subscription;

  constructor(private service: MonitoroperacionesService, private dialog: MatDialog) { }

  ngOnInit(): void {
    this.refresco = timer(0, REFRESCO_MS).subscribe(() => this.consultar());
  }

  ngOnDestroy(): void {
    this.refresco?.unsubscribe();
  }

  // Con una sola sucursal el encabezado por sucursal no aporta nada
  get mostrarSucursal(): boolean {
    return this.sucursales.length > 1;
  }

  // Opciones del filtro "Turno": las de la sucursal elegida (si hay una)
  get opcionesTurno(): TurnoOpcion[] {
    const todas = this.data?.opciones ?? [];
    return this.idSucursal ? todas.filter(o => o.idSucursal === this.idSucursal) : todas;
  }

  cambioSucursal(): void {
    // Un turno elegido de otra sucursal ya no aplica
    const validos = new Set(this.opcionesTurno.map(o => o.idTurno));
    this.turnosSeleccionados = this.turnosSeleccionados.filter(id => validos.has(id));
    this.consultar();
  }

  consultar(): void {
    this.cargando = true;
    this.service.turnos(this.idSucursal, this.turnosSeleccionados).subscribe({
      next: (res) => {
        this.data = res;
        this.armarTablero(res);
        this.errorCarga = false;
        this.cargando = false;
      },
      error: () => {
        // El mensaje lo muestra el interceptor; se conserva lo ultimo que se vio
        this.errorCarga = true;
        this.cargando = false;
      }
    });
  }

  private armarTablero(res: MonitorTurnos): void {
    this.anteriores = res.turnos.filter(t => t.diaAnterior);

    const porSucursal = new Map<number, GrupoSucursalTurnos>();
    for (const t of res.turnos.filter(x => !x.diaAnterior)) {
      let grupo = porSucursal.get(t.idSucursal);
      if (!grupo) {
        grupo = { idSucursal: t.idSucursal, nomSucursal: t.nomSucursal, facturas: 0, vendido: 0, turnos: [] };
        porSucursal.set(t.idSucursal, grupo);
      }
      grupo.facturas += t.facturas;
      grupo.vendido += t.vendido;
      grupo.turnos.push(t);
    }
    this.grupos = [...porSucursal.values()];

    const k = res.kpis;
    const pesos = (v: number) => '$' + Math.round(v).toLocaleString('es-CO');
    this.kpis = [
      { titulo: 'Vendido hoy', valor: pesos(k.vendidoHoy), icono: 'payments', color: '#43a047' },
      { titulo: 'Facturas', valor: String(k.facturas), icono: 'receipt_long', color: '#2196f3' },
      { titulo: 'Turnos de hoy', valor: `${k.turnosAbiertos} abiertos · ${k.turnosCerrados} cerrados`, icono: 'schedule', color: '#7b1fa2' },
    ];
    if (k.anterioresSinCerrar > 0) {
      this.kpis.push({
        titulo: 'Sin cerrar de días anteriores',
        valor: `${k.anterioresSinCerrar} ${k.anterioresSinCerrar === 1 ? 'turno' : 'turnos'}`,
        icono: 'warning', color: '#f57c00'
      });
    }
  }

  // ---- Textos de la tarjeta
  tituloTurno(t: TurnoTablero | TurnoOpcion): string {
    const base = `${t.nomCaja} · Turno ${t.numeroTurno}`;
    return t.diaAnterior ? `${base} del ${this.diaMes(t.fecDoc)}` : base;
  }

  etiquetaOpcion(o: TurnoOpcion): string {
    return `${this.tituloTurno(o)} · ${o.cajero}`;
  }

  private diaMes(fecha: string): string {
    const [, mes, dia] = fecha.substring(0, 10).split('-');
    return `${dia}/${mes}`;
  }

  porcentajeMedio(t: TurnoTablero, importe: number): number {
    const total = t.medios.reduce((acc, m) => acc + m.importe, 0);
    return total > 0 ? Math.max(Math.round((importe / total) * 100), 2) : 0;
  }

  signo(valor: number): string {
    return valor > 0 ? '+' : '';
  }

  abrirDetalle(turno: TurnoTablero): void {
    if (!this.puedeVerFacturas) {
      return;
    }
    this.dialog.open(ModalFacturasTurnoComponent, {
      width: '1300px', maxWidth: '95vw', maxHeight: '90vh', autoFocus: false,
      data: { turno, titulo: this.tituloTurno(turno) }
    });
  }

  trackTurno(_: number, t: TurnoTablero): number {
    return t.idTurno;
  }
}
