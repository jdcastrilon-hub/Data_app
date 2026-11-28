import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { ConfigSeleccion, ColumnaSeleccion } from './seleccion-grilla';

export interface DialogSeleccionGrillaData<T> {
  config: ConfigSeleccion<T>;
  /** Texto con el que se abre el buscador (lo que el usuario ya habia escrito en el campo). */
  texto?: string;
  /** Fila actualmente elegida, para resaltarla. */
  seleccionada?: T | null;
}

/**
 * Selector con grilla, generico: muestra las filas de un catalogo en una tabla con buscador, filtros opcionales y
 * paginacion, y cierra devolviendo la fila elegida (o sin valor si se cancela). Es la version "ver todo" de los
 * campos de seleccion: sirve para terceros, centros de costo, negocios, sucursales, etc.
 */
@Component({
  selector: 'dialog-seleccion-grilla',
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule,
    MatTableModule, MatPaginatorModule, ReactiveFormsModule],
  templateUrl: './dialog-seleccion-grilla.component.html',
  styleUrl: './dialog-seleccion-grilla.component.scss'
})
export class DialogSeleccionGrillaComponent<T> implements OnInit {

  buscador = new FormControl('');
  filas: T[] = [];
  total = 0;
  pagina = 0;
  tamano = 15;
  tamanos = [15, 30, 50];
  filtro: string | null = null;
  cargando = false;

  constructor(
    public dialogRef: MatDialogRef<DialogSeleccionGrillaComponent<T>, T>,
    @Inject(MAT_DIALOG_DATA) public data: DialogSeleccionGrillaData<T>
  ) { }

  get config(): ConfigSeleccion<T> {
    return this.data.config;
  }

  get columnasTabla(): string[] {
    return this.config.columnas.map((_, i) => `c${i}`);
  }

  ngOnInit(): void {
    this.filtro = this.config.filtroInicial ?? null;
    this.buscador.setValue(this.data.texto ?? '', { emitEvent: false });
    this.cargar();
    this.buscador.valueChanges.pipe(debounceTime(300), distinctUntilChanged()).subscribe(() => {
      this.pagina = 0;
      this.cargar();
    });
  }

  cargar(): void {
    this.cargando = true;
    this.config.fuente(this.buscador.value?.trim() ?? '', this.pagina, this.tamano, this.filtro)
      .pipe(finalize(() => this.cargando = false))
      .subscribe(p => {
        this.filas = p.content;
        this.total = p.totalElements;
      });
  }

  cambiarFiltro(valor: string | null): void {
    this.filtro = valor;
    this.pagina = 0;
    this.cargar();
  }

  cambiarPagina(evento: PageEvent): void {
    this.pagina = evento.pageIndex;
    this.tamano = evento.pageSize;
    this.cargar();
  }

  celda(fila: T, columna: ColumnaSeleccion<T>): string {
    if (columna.formato) {
      return columna.formato(fila);
    }
    const valor = columna.campo ? fila[columna.campo] : '';
    return valor == null ? '' : String(valor);
  }

  esActual(fila: T): boolean {
    const actual = this.data.seleccionada;
    return !!actual && this.config.id(actual) === this.config.id(fila);
  }

  elegir(fila: T): void {
    this.dialogRef.close(fila);
  }

  /** Enter en el buscador elige la primera fila (el caso comun cuando el texto ya la identifica). */
  alPresionarEnter(evento: Event): void {
    evento.preventDefault();
    if (this.filas.length > 0) {
      this.elegir(this.filas[0]);
    }
  }

  cancelar(): void {
    this.dialogRef.close();
  }
}
