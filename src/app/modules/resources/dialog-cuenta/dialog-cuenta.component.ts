import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { CuentaContableCombo } from 'src/app/core/interfaces/Contabilidad/CuentaContableCombo';
import {
  AlcanceCuenta, coincideTexto, ETIQUETA_TIPO_CUENTA, esElegible, PROPOSITOS, PropositoCuenta
} from 'src/app/core/utils/cuenta-propositos';

export interface DialogCuentaData {
  /** Nombre del campo que se esta llenando (ej. "Cuenta contable de la caja"). */
  titulo: string;
  /** Todas las cuentas activas de la empresa (el selector ya las tiene cargadas). */
  cuentas: CuentaContableCombo[];
  proposito: PropositoCuenta;
  alcance: AlcanceCuenta;
  seleccionId: number | null;
  /** Cuenta que no se puede elegir (ni sus descendientes): la propia, cuando se elige un padre. */
  excluirId?: number;
  /** Arranca mostrando solo lo sugerido para el campo (por defecto si el campo tiene proposito). */
  soloSugeridas: boolean;
  texto?: string;
}

interface Fila {
  cuenta: CuentaContableCombo;
  profundidad: number;
  tieneHijos: boolean;
  abierto: boolean;
  sugerida: boolean;
  elegible: boolean;
}

/**
 * Ventana "Buscar cuenta contable": plan de cuentas en arbol con buscador y detalle de la cuenta.
 * Se abre desde la lupa de `combo-cuenta` y devuelve el id de la cuenta elegida (o undefined si se cancela).
 * Sirve para cualquier campo del sistema que pida una cuenta.
 */
@Component({
  selector: 'dialog-cuenta',
  imports: [ReactiveFormsModule, MatDialogModule, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule],
  templateUrl: './dialog-cuenta.component.html',
  styleUrl: './dialog-cuenta.component.scss'
})
export class DialogCuentaComponent implements OnInit {

  buscador = new FormControl('');
  soloSugeridas = false;
  hayProposito = false;
  etiquetaProposito = '';

  filas: Fila[] = [];
  seleccionada: CuentaContableCombo | null = null;
  ruta: CuentaContableCombo[] = [];

  readonly ETIQUETA_TIPO = ETIQUETA_TIPO_CUENTA;

  private porId = new Map<number, CuentaContableCombo>();
  private hijos = new Map<number | null, CuentaContableCombo[]>();
  private abiertos = new Set<number>();

  constructor(
    private dialogRef: MatDialogRef<DialogCuentaComponent, number | undefined>,
    @Inject(MAT_DIALOG_DATA) public data: DialogCuentaData
  ) { }

  ngOnInit(): void {
    this.hayProposito = this.data.proposito !== 'TODAS';
    this.etiquetaProposito = PROPOSITOS[this.data.proposito].etiqueta;
    this.soloSugeridas = this.hayProposito && this.data.soloSugeridas;

    const excluidas = this.descendientesDe(this.data.excluirId);
    const cuentas = this.data.cuentas.filter(c => !excluidas.has(c.id));
    cuentas.forEach(c => this.porId.set(c.id, c));
    cuentas.forEach(c => {
      const clave = c.idPadre != null && this.porId.has(c.idPadre) ? c.idPadre : null;
      const lista = this.hijos.get(clave) ?? [];
      lista.push(c);
      this.hijos.set(clave, lista);
    });
    this.hijos.forEach(lista => lista.sort((a, b) => a.codigo.localeCompare(b.codigo)));

    if (this.data.seleccionId != null) {
      this.seleccionada = this.porId.get(this.data.seleccionId) ?? null;
      this.abrirAncestros(this.seleccionada);
      this.actualizarRuta();
    }
    this.buscador.setValue(this.data.texto ?? '', { emitEvent: false });
    this.buscador.valueChanges.subscribe(() => this.recalcular());
    this.recalcular();
  }

  // ---------------------------------------------------------------- arbol
  private descendientesDe(id?: number): Set<number> {
    const resultado = new Set<number>();
    if (id == null) {
      return resultado;
    }
    resultado.add(id);
    let crecio = true;
    while (crecio) {
      crecio = false;
      for (const c of this.data.cuentas) {
        if (c.idPadre != null && resultado.has(c.idPadre) && !resultado.has(c.id)) {
          resultado.add(c.id);
          crecio = true;
        }
      }
    }
    return resultado;
  }

  private abrirAncestros(cuenta: CuentaContableCombo | null): void {
    let actual = cuenta?.idPadre != null ? this.porId.get(cuenta.idPadre) : undefined;
    while (actual) {
      this.abiertos.add(actual.id);
      actual = actual.idPadre != null ? this.porId.get(actual.idPadre) : undefined;
    }
  }

  private esSugerida(c: CuentaContableCombo): boolean {
    return esElegible(c, this.data.alcance) && PROPOSITOS[this.data.proposito].coincide(c);
  }

  recalcular(): void {
    const texto = this.buscador.value ?? '';
    const filtrando = !!texto.trim() || this.soloSugeridas;

    // Con filtro: se muestran las cuentas que coinciden y sus ancestros (para ubicarlas en el plan)
    const mantener = new Set<number>();
    if (filtrando) {
      for (const c of this.porId.values()) {
        if (esElegible(c, this.data.alcance) && coincideTexto(c, texto) && (!this.soloSugeridas || this.esSugerida(c))) {
          let actual: CuentaContableCombo | undefined = c;
          while (actual) {
            mantener.add(actual.id);
            actual = actual.idPadre != null ? this.porId.get(actual.idPadre) : undefined;
          }
        }
      }
    }

    const filas: Fila[] = [];
    const recorrer = (padreId: number | null, profundidad: number) => {
      for (const c of this.hijos.get(padreId) ?? []) {
        if (filtrando && !mantener.has(c.id)) {
          continue;
        }
        const visibles = (this.hijos.get(c.id) ?? []).filter(h => !filtrando || mantener.has(h.id));
        const abierto = visibles.length > 0 && (filtrando || this.abiertos.has(c.id));
        filas.push({
          cuenta: c, profundidad, tieneHijos: visibles.length > 0, abierto,
          sugerida: this.hayProposito && this.esSugerida(c), elegible: esElegible(c, this.data.alcance)
        });
        if (abierto) {
          recorrer(c.id, profundidad + 1);
        }
      }
    };
    recorrer(null, 0);
    this.filas = filas;
  }

  cambiarModo(soloSugeridas: boolean): void {
    this.soloSugeridas = soloSugeridas;
    this.recalcular();
  }

  // ---------------------------------------------------------------- seleccion
  alClic(fila: Fila): void {
    if (fila.tieneHijos && !this.soloFiltrando()) {
      if (this.abiertos.has(fila.cuenta.id)) {
        this.abiertos.delete(fila.cuenta.id);
      } else {
        this.abiertos.add(fila.cuenta.id);
      }
    }
    this.seleccionada = fila.cuenta;
    this.actualizarRuta();
    this.recalcular();
  }

  alDobleClic(fila: Fila): void {
    if (fila.elegible) {
      this.dialogRef.close(fila.cuenta.id);
    }
  }

  private soloFiltrando(): boolean {
    return !!(this.buscador.value ?? '').trim() || this.soloSugeridas;
  }

  private actualizarRuta(): void {
    const ruta: CuentaContableCombo[] = [];
    let actual: CuentaContableCombo | undefined = this.seleccionada ?? undefined;
    while (actual) {
      ruta.unshift(actual);
      actual = actual.idPadre != null ? this.porId.get(actual.idPadre) : undefined;
    }
    this.ruta = ruta;
  }

  get seleccionable(): boolean {
    return !!this.seleccionada && esElegible(this.seleccionada, this.data.alcance);
  }

  elegir(): void {
    if (this.seleccionable) {
      this.dialogRef.close(this.seleccionada!.id);
    }
  }

  cancelar(): void {
    this.dialogRef.close(undefined);
  }

  get textoAyudaAlcance(): string {
    return this.data.alcance === 'agrupadoras'
      ? 'Se eligen cuentas de título (las que agrupan).'
      : 'Se eligen cuentas de detalle (las que reciben movimiento); las de título solo ayudan a ubicarse.';
  }
}
