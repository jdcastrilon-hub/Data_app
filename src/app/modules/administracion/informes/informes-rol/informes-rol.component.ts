import { Component, DestroyRef, Input, OnDestroy, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Subject, catchError, finalize, of, switchMap } from 'rxjs';
import { CambioPermisos, PlantillaRol, RolInformes } from 'src/app/core/interfaces/Core/Informe';
import { CambiosSinGuardarService } from 'src/app/core/services/core/cambios-sin-guardar.service';
import { InformesService } from 'src/app/core/services/core/informes.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { describirCambios, diferencia, hayDiferencia, seleccionInicial } from 'src/app/core/utils/informes-seleccion';
import { modules_depencias } from '../../../dependencias/modules_depencias.module';
import { ArbolInformesComponent } from '../arbol-informes/arbol-informes.component';
import { confirmarDescartar } from '../confirmar-descartar';
import { DialogAplicarCambiosComponent } from '../dialog-aplicar-cambios/dialog-aplicar-cambios.component';

/** Informes > Por rol: la plantilla que toman los usuarios al recibir el rol. */
@Component({
  selector: 'app-informes-rol',
  imports: [modules_depencias, ReactiveFormsModule, MatIconModule, ArbolInformesComponent],
  templateUrl: './informes-rol.component.html',
  styleUrl: './informes-rol.component.scss'
})
export class InformesRolComponent implements OnInit, OnDestroy {

  @Input() puedeEditar = false;

  private service = inject(InformesService);
  private notificacion = inject(NotificacionesService);
  private dialog = inject(MatDialog);
  private cambiosSinGuardar = inject(CambiosSinGuardarService);
  private destroyRef = inject(DestroyRef);

  readonly rolControl = new FormControl<number | null>(null);
  roles: RolInformes[] = [];
  plantilla: PlantillaRol | null = null;
  seleccion = new Set<number>();
  private original = new Set<number>();
  private idRolCargado: number | null = null;
  cargando = false;
  guardando = false;

  // switchMap: si se cambia de rol antes de que responda, la respuesta vieja se descarta
  private readonly cargar$ = new Subject<number>();
  private retirarAviso?: () => void;

  get sucio(): boolean {
    return hayDiferencia(this.original, this.seleccion);
  }

  get rolActual(): RolInformes | undefined {
    return this.roles.find(r => r.idRol === this.idRolCargado);
  }

  ngOnInit(): void {
    this.retirarAviso = this.cambiosSinGuardar.registrar(() => this.sucio);

    this.cargar$.pipe(
      switchMap(idRol => this.service.plantilla(idRol).pipe(catchError(() => of(null)))),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(plantilla => this.mostrar(plantilla));

    this.rolControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(idRol => this.cambiarRol(idRol));

    this.cargarRoles();
  }

  ngOnDestroy(): void {
    this.retirarAviso?.();
  }

  // Al volver a la pestana: los roles y sus usuarios pudieron cambiar
  refrescar(): void {
    this.cargarRoles();
    if (this.idRolCargado !== null && !this.sucio) {
      this.cargar$.next(this.idRolCargado);
    }
  }

  private cargarRoles(): void {
    this.service.roles().subscribe({
      // El rol propio no se puede editar: no se ofrece
      next: roles => this.roles = roles.filter(r => r.puedeEditarPlantilla),
      error: (err) => console.error('Error cargando roles', err)
    });
  }

  private cambiarRol(idRol: number | null): void {
    if (idRol === null || idRol === this.idRolCargado) {
      return;
    }
    if (!this.sucio) {
      this.abrir(idRol);
      return;
    }
    confirmarDescartar(this.dialog).subscribe(descartar => {
      if (descartar) {
        this.abrir(idRol);
      } else {
        this.rolControl.setValue(this.idRolCargado, { emitEvent: false });
      }
    });
  }

  private abrir(idRol: number): void {
    this.idRolCargado = idRol;
    this.mostrar(null);
    this.cargando = true;
    this.cargar$.next(idRol);
  }

  private mostrar(plantilla: PlantillaRol | null): void {
    this.cargando = false;
    this.plantilla = plantilla;
    this.original = plantilla ? seleccionInicial(plantilla.monitores) : new Set();
    this.seleccion = new Set(this.original);
  }

  guardar(): void {
    const plantilla = this.plantilla;
    if (!plantilla || !this.sucio || this.guardando) {
      return;
    }
    const cambio = diferencia(this.original, this.seleccion);
    if (plantilla.usuarios.length === 0) {
      this.enviar(plantilla, cambio, []);
      return;
    }
    this.dialog.open(DialogAplicarCambiosComponent, {
      width: '460px',
      maxWidth: '95vw',
      data: {
        nombreRol: plantilla.nombre,
        agregados: describirCambios(plantilla.monitores, cambio.agregar),
        quitados: describirCambios(plantilla.monitores, cambio.quitar),
        usuarios: plantilla.usuarios
      }
    }).afterClosed().subscribe((aplicarA: number[] | undefined) => {
      if (Array.isArray(aplicarA)) {
        this.enviar(plantilla, cambio, aplicarA);
      }
    });
  }

  private enviar(plantilla: PlantillaRol, cambio: CambioPermisos, aplicarA: number[]): void {
    this.guardando = true;
    this.service.guardarPlantilla(plantilla.idRol, { ...cambio, aplicarA })
      .pipe(finalize(() => this.guardando = false))
      .subscribe({
        next: respuesta => {
          const aplicados = respuesta.data.usuariosActualizados;
          this.notificacion.showSuccess(aplicados
            ? `Plantilla guardada y aplicada a ${aplicados} ${aplicados === 1 ? 'usuario' : 'usuarios'}`
            : 'Plantilla guardada');
          this.original = new Set(this.seleccion);
          if (this.idRolCargado === plantilla.idRol) {
            this.cargar$.next(plantilla.idRol);
          }
        },
        error: (err) => console.error('Error guardando la plantilla', err)
      });
  }
}
