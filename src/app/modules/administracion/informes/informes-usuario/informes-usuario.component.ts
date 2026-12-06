import { Component, DestroyRef, Input, OnDestroy, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import {
  Subject, catchError, combineLatest, debounceTime, distinctUntilChanged, finalize, of, startWith, switchMap
} from 'rxjs';
import {
  EstadoInformesUsuario, PermisosInformesUsuario, RolInformes, UsuarioInformes
} from 'src/app/core/interfaces/Core/Informe';
import { CambiosSinGuardarService } from 'src/app/core/services/core/cambios-sin-guardar.service';
import { InformesService } from 'src/app/core/services/core/informes.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { diferencia, hayDiferencia, seleccionInicial } from 'src/app/core/utils/informes-seleccion';
import { modules_depencias } from '../../../dependencias/modules_depencias.module';
import { ConfirmDialogComponent } from '../../../resources/confirm-dialog/confirm-dialog.component';
import { ArbolInformesComponent } from '../arbol-informes/arbol-informes.component';
import { confirmarDescartar } from '../confirmar-descartar';

const TODOS_LOS_ROLES = 0;

const TEXTO_ESTADO: Record<EstadoInformesUsuario, string> = {
  SIN_INFORMES: 'sin informes',
  IGUAL_AL_ROL: 'igual al rol',
  CON_AJUSTES: 'con ajustes'
};

/** Informes > Por usuario: ajustes particulares sobre lo que trajo la plantilla. */
@Component({
  selector: 'app-informes-usuario',
  imports: [modules_depencias, ReactiveFormsModule, MatIconModule, ArbolInformesComponent],
  templateUrl: './informes-usuario.component.html',
  styleUrl: './informes-usuario.component.scss'
})
export class InformesUsuarioComponent implements OnInit, OnDestroy {

  @Input() puedeEditar = false;

  private service = inject(InformesService);
  private notificacion = inject(NotificacionesService);
  private dialog = inject(MatDialog);
  private cambiosSinGuardar = inject(CambiosSinGuardarService);
  private destroyRef = inject(DestroyRef);

  // 0 = todos (mat-select no muestra una opcion con valor null)
  readonly filtroRol = new FormControl(TODOS_LOS_ROLES, { nonNullable: true });
  readonly buscador = new FormControl('', { nonNullable: true });
  readonly textoEstado = TEXTO_ESTADO;

  roles: RolInformes[] = [];
  usuarios: UsuarioInformes[] = [];
  listaCargada = false;
  idActivo: number | null = null;
  permisos: PermisosInformesUsuario | null = null;
  seleccion = new Set<number>();
  private original = new Set<number>();
  cargando = false;
  guardando = false;

  private readonly recargarLista$ = new Subject<void>();
  private readonly cargar$ = new Subject<number>();
  private retirarAviso?: () => void;

  get sucio(): boolean {
    return hayDiferencia(this.original, this.seleccion);
  }

  ngOnInit(): void {
    this.retirarAviso = this.cambiosSinGuardar.registrar(() => this.sucio);

    combineLatest([
      this.filtroRol.valueChanges.pipe(startWith(this.filtroRol.value)),
      this.buscador.valueChanges.pipe(debounceTime(300), startWith(''), distinctUntilChanged()),
      this.recargarLista$.pipe(startWith(undefined))
    ]).pipe(
      switchMap(([idRol, texto]) => this.service.usuarios(idRol === TODOS_LOS_ROLES ? null : idRol, texto.trim())
        .pipe(catchError(() => of([])))),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(usuarios => {
      this.usuarios = usuarios;
      this.listaCargada = true;
    });

    // switchMap: si se elige otro usuario antes de que responda, la respuesta vieja se descarta
    this.cargar$.pipe(
      switchMap(id => this.service.permisosUsuario(id).pipe(catchError(() => of(null)))),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(permisos => this.mostrar(permisos));

    this.cargarRoles();
  }

  ngOnDestroy(): void {
    this.retirarAviso?.();
  }

  // Al volver a la pestana: usuarios, roles o interruptores pudieron cambiar
  refrescar(): void {
    this.cargarRoles();
    this.recargarLista$.next();
    if (this.idActivo !== null && !this.sucio) {
      this.cargar$.next(this.idActivo);
    }
  }

  private cargarRoles(): void {
    this.service.roles().subscribe({
      next: roles => this.roles = roles,
      error: (err) => console.error('Error cargando roles', err)
    });
  }

  elegir(usuario: UsuarioInformes): void {
    if (usuario.idUsuario === this.idActivo) {
      return;
    }
    if (!this.sucio) {
      this.abrir(usuario.idUsuario);
      return;
    }
    confirmarDescartar(this.dialog).subscribe(descartar => {
      if (descartar) {
        this.abrir(usuario.idUsuario);
      }
    });
  }

  private abrir(idUsuario: number): void {
    this.idActivo = idUsuario;
    this.mostrar(null);
    this.cargando = true;
    this.cargar$.next(idUsuario);
  }

  private mostrar(permisos: PermisosInformesUsuario | null): void {
    this.cargando = false;
    this.permisos = permisos;
    this.original = permisos ? seleccionInicial(permisos.monitores) : new Set();
    this.seleccion = new Set(this.original);
  }

  guardar(): void {
    const permisos = this.permisos;
    if (!permisos || !this.sucio || this.guardando) {
      return;
    }
    this.guardando = true;
    this.service.guardarUsuario(permisos.idUsuario, diferencia(this.original, this.seleccion))
      .pipe(finalize(() => this.guardando = false))
      .subscribe({
        next: () => {
          this.notificacion.showSuccess('Permisos guardados');
          this.original = new Set(this.seleccion);
          this.recargar(permisos.idUsuario);
        },
        error: (err) => console.error('Error guardando los informes del usuario', err)
      });
  }

  restablecer(): void {
    const permisos = this.permisos;
    if (!permisos?.nomRol || this.guardando) {
      return;
    }
    this.dialog.open(ConfirmDialogComponent, {
      data: {
        titulo: 'Restablecer a la plantilla',
        mensaje: `Los informes de ${permisos.nombre} quedarán como la plantilla del rol ${permisos.nomRol}. `
          + 'Se pierden sus ajustes particulares.',
        textoConfirmar: 'Restablecer'
      }
    }).afterClosed().subscribe(confirmado => {
      if (confirmado !== true) {
        return;
      }
      this.guardando = true;
      this.service.restablecer(permisos.idUsuario)
        .pipe(finalize(() => this.guardando = false))
        .subscribe({
          next: respuesta => {
            this.notificacion.showSuccess(respuesta.message);
            this.original = new Set(this.seleccion);
            this.recargar(permisos.idUsuario);
          },
          error: (err) => console.error('Error restableciendo los informes', err)
        });
    });
  }

  private recargar(idUsuario: number): void {
    this.recargarLista$.next();
    if (this.idActivo === idUsuario) {
      this.cargar$.next(idUsuario);
    }
  }
}
