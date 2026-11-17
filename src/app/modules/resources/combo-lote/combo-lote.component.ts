import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatDialog } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { debounceTime, startWith } from 'rxjs';
import { LoteDisponible } from 'src/app/core/interfaces/Bodega/LoteDisponible';
import { ArticuloService } from 'src/app/core/services/Bodega/articulo.service';
import { ConfLotes, SemaforoLote, calcularSemaforoLote } from 'src/app/core/utils/semaforo-lote';
import { ModalCrearLoteComponent } from 'src/app/modules/resources/modal-crear-lote/modal-crear-lote.component';

@Component({
  selector: 'combo-lote',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatAutocompleteModule, MatInputModule],
  templateUrl: './combo-lote.component.html',
  styleUrl: './combo-lote.component.scss'
})
export class ComboLoteComponent implements OnChanges {

  @Input() idArticulo!: number;
  @Input() idLoteActual: number = 0;
  // false en pantallas donde no tiene sentido inventar un lote (ej. ventas: no
  // se puede vender de un lote que no existe todavia) - true por defecto para
  // no cambiar el comportamiento ya usado en ajuste de stock.
  @Input() permitirCrear: boolean = true;

  // ---- Modo venta (venta directa / POS) ----
  // Solo lista los lotes con existencias en la bodega/estado de la venta (no todos los del
  // articulo), los marca con el semaforo de vencimiento y puede preseleccionar el que vence
  // primero. Sin modoVenta el combo se comporta como siempre (ajuste de stock, compras).
  @Input() modoVenta: boolean = false;
  @Input() idBodega: number | null = null;
  @Input() idEstado: number | null = null;
  // Venta que se esta editando: sus propias unidades cuentan como disponibles.
  @Input() idTrans: number | null = null;
  @Input() conf: ConfLotes | null = null;
  // Empresa en modo 'sugerido': preselecciona el lote con vencimiento mas proximo.
  @Input() autoSugerir: boolean = false;
  // Pantalla en solo lectura: no se sugiere nada.
  @Input() soloLectura: boolean = false;
  // Unidades de un lote que ya piden OTRAS filas de la misma venta (para no sugerir un lote
  // que otra fila ya agoto ni mostrar mas disponibles de las reales).
  @Input() indiceFila: number = -1;
  @Input() reservadoFn: ((idLote: number, indiceFila: number) => number) | null = null;

  @Output() loteSeleccionado = new EventEmitter<LoteDisponible>();
  // Semaforo del lote que muestra el combo (null = sin lote): el formulario padre pinta la celda.
  @Output() semaforoCambio = new EventEmitter<SemaforoLote | null>();
  // Aviso (no error): el usuario eligio un lote que no es el que vence primero.
  @Output() avisoLote = new EventEmitter<string>();

  searchControl = new FormControl();
  listaLotes: LoteDisponible[] = [];
  opcionesFiltradas: LoteDisponible[] = [];
  textoActual = '';
  semaforoActual: SemaforoLote | null = null;
  private loteElegido: LoteDisponible | null = null;

  constructor(private articuloService: ArticuloService, private dialog: MatDialog) {
    this.searchControl.valueChanges.pipe(
      debounceTime(200),
      startWith('')
    ).subscribe(valor => {
      const texto = typeof valor === 'string' ? valor : (valor?.codigoLote || '');
      this.textoActual = texto;
      this.opcionesFiltradas = this.listaLotes.filter(l =>
        l.codigoLote.toLowerCase().includes(texto.toLowerCase())
      );
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    const cambioOrigen = changes['idArticulo'] || changes['idBodega'] || changes['idEstado'] || changes['modoVenta'];
    if (cambioOrigen && this.idArticulo && this.listoParaCargar()) {
      this.cargarLotes();
      return;
    }
    // La configuracion llega (o cambia) despues de cargar los lotes: se recalcula el semaforo.
    if (changes['conf'] && this.loteElegido) {
      this.emitirSemaforo(this.loteElegido);
    }
  }

  // En modo venta hace falta saber bodega y estado antes de pedir los lotes.
  private listoParaCargar(): boolean {
    return !this.modoVenta || (!!this.idBodega && !!this.idEstado);
  }

  cargarLotes(): void {
    // Cambio de articulo/bodega/estado: se descarta cualquier seleccion/bloqueo previo, ya no
    // corresponde. En venta el formulario padre tambien debe enterarse (su idLote quedaria viejo).
    const habiaLote = this.loteElegido !== null;
    this.loteElegido = null;
    this.searchControl.enable({ emitEvent: false });
    this.searchControl.setValue('', { emitEvent: false });
    // Se difiere (microtask): esto corre dentro de ngOnChanges, o sea en plena deteccion de cambios
    // del formulario padre, que reacciona a estos eventos (idLote/semaforo de la fila).
    queueMicrotask(() => {
      if (this.modoVenta && habiaLote) {
        this.loteSeleccionado.emit({ idLote: 0, codigoLote: '', fecVencimiento: null, cantidad: 0 });
      }
      this.emitirSemaforo(null);
    });

    const origen = this.modoVenta
      ? this.articuloService.lotesVenta(this.idArticulo, this.idBodega!, this.idEstado!, this.idTrans)
      : this.articuloService.lotesArticulo(this.idArticulo);

    origen.subscribe({
      next: (data) => {
        this.listaLotes = data;
        this.opcionesFiltradas = data;

        // Si ya viene un lote seleccionado (ej. modo edicion), mostramos su texto
        // y lo dejamos bloqueado igual que una seleccion manual.
        if (this.idLoteActual) {
          const actual = this.listaLotes.find(l => l.idLote === this.idLoteActual);
          if (actual) {
            this.bloquearSeleccion(actual);
          }
          return;
        }

        if (this.modoVenta && this.autoSugerir && !this.soloLectura) {
          this.sugerirLote();
        }
      },
      error: (err) => console.error('Error cargando lotes', err)
    });
  }

  // Unidades realmente disponibles del lote para ESTA fila (descuenta lo que piden las demas).
  disponible(lote: LoteDisponible): number {
    const reservado = this.reservadoFn ? this.reservadoFn(lote.idLote, this.indiceFila) : 0;
    return Math.max(lote.cantidad - reservado, 0);
  }

  esVencido(lote: LoteDisponible): boolean {
    return this.modoVenta && (lote.diasParaVencer ?? 0) < 0;
  }

  semaforoDe(lote: LoteDisponible): SemaforoLote | null {
    return this.modoVenta ? calcularSemaforoLote(lote.diasParaVencer, this.conf) : null;
  }

  // El lote que primero vence entre los vendibles (la lista ya viene ordenada por vencimiento).
  private lotePrioritario(): LoteDisponible | undefined {
    return this.listaLotes.find(l => !this.esVencido(l) && this.disponible(l) > 0);
  }

  private sugerirLote(): void {
    const sugerido = this.lotePrioritario();
    if (sugerido) {
      this.bloquearSeleccion(sugerido);
      this.loteSeleccionado.emit(sugerido);
    }
  }

  mascaraSalida = (lote: LoteDisponible): string => {
    return lote && lote.codigoLote ? lote.codigoLote : '';
  };

  // Deja el input en modo "solo lectura" tras una seleccion valida, para que no
  // se pueda escribir encima y desincronizar el texto visible del idLote real
  // que se emitio al formulario padre.
  private bloquearSeleccion(lote: LoteDisponible): void {
    this.loteElegido = lote;
    this.searchControl.setValue(lote, { emitEvent: false });
    this.textoActual = lote.codigoLote;
    this.searchControl.disable({ emitEvent: false });
    this.emitirSemaforo(lote);
  }

  private emitirSemaforo(lote: LoteDisponible | null): void {
    this.semaforoActual = lote && this.modoVenta ? calcularSemaforoLote(lote.diasParaVencer, this.conf) : null;
    this.semaforoCambio.emit(this.semaforoActual);
  }

  onSelected(event: MatAutocompleteSelectedEvent): void {
    const seleccion = event.option.value as LoteDisponible | undefined;
    // La opcion "+ Crear lote" no lleva [value] y tambien dispara optionSelected (con undefined):
    // ella abre su modal por (click) - aqui no hay ningun lote que bloquear ni emitir.
    if (!seleccion) {
      return;
    }
    this.bloquearSeleccion(seleccion);
    this.loteSeleccionado.emit(seleccion);

    // Modo sugerido: si elige uno que no es el de vencimiento mas proximo, se le avisa (puede seguir).
    if (this.modoVenta && this.autoSugerir) {
      const prioritario = this.lotePrioritario();
      if (prioritario && prioritario.idLote !== seleccion.idLote
        && (prioritario.diasParaVencer ?? 0) < (seleccion.diasParaVencer ?? 0)) {
        const etiqueta = calcularSemaforoLote(prioritario.diasParaVencer, this.conf)?.etiqueta ?? '';
        this.avisoLote.emit(`Hay un lote que vence antes: ${prioritario.codigoLote} (${etiqueta.toLowerCase()}).`);
      }
    }
  }

  // Boton "x": libera el input para elegir otro lote y avisa al padre que ya
  // no hay lote valido (idLote 0), para que vuelva a exigirse la seleccion.
  limpiarSeleccion(event?: Event): void {
    event?.stopPropagation();
    this.loteElegido = null;
    this.searchControl.enable({ emitEvent: false });
    this.searchControl.setValue('', { emitEvent: false });
    this.textoActual = '';
    this.opcionesFiltradas = this.listaLotes;
    this.emitirSemaforo(null);
    this.loteSeleccionado.emit({ idLote: 0, codigoLote: '', fecVencimiento: null, cantidad: 0 });
  }

  // Red de seguridad: si el usuario escribio texto libre y nunca eligio una
  // opcion del listado, se descarta al salir del campo (nunca llego a existir
  // un idLote real detras de ese texto).
  // Se difiere un tick: el mousedown sobre una opcion (incluida "+ Crear lote")
  // le quita el foco al input y dispara este blur ANTES de que el click termine
  // de seleccionar la opcion - si esta logica corre en sincrono, borra
  // textoActual/opcionesFiltradas en pleno clic y el @if de la opcion la saca
  // del DOM antes de que optionSelected llegue a emitirse (sin ningun error
  // visible, que era justo el sintoma reportado).
  onBlurInput(): void {
    setTimeout(() => {
      const valor = this.searchControl.value;
      if (typeof valor === 'string' && valor.length > 0) {
        this.searchControl.setValue('', { emitEvent: false });
        this.textoActual = '';
        this.opcionesFiltradas = this.listaLotes;
      }
    });
  }

  abrirCrearLote(): void {
    // Se difiere al siguiente tick: abrir el dialog en el mismo evento
    // "optionSelected" compite con el cierre del propio panel del autocompletar
    // (los dos manipulan el overlay de Angular Material a la vez) - sin esto,
    // el dialog se crea y se destruye casi de inmediato, sin error visible
    // (mismo ajuste ya usado en form-compra-directa.component.ts::enfocarCosto).
    setTimeout(() => {
      const dialogRef = this.dialog.open(ModalCrearLoteComponent, {
        width: '450px',
        data: {
          idArticulo: this.idArticulo,
          codigoLotePrefill: this.textoActual
        }
      });

      dialogRef.afterClosed().subscribe((nuevoLote: LoteDisponible) => {
        if (nuevoLote) {
          this.listaLotes = [...this.listaLotes, nuevoLote];
          this.bloquearSeleccion(nuevoLote);
          this.loteSeleccionado.emit(nuevoLote);
        } else {
          // El usuario cancelo la creacion: limpiamos el texto para no dejar un valor invalido.
          this.searchControl.setValue('', { emitEvent: false });
        }
      });
    });
  }

}
