import { Component } from '@angular/core';
import { modules_depencias } from 'src/app/modules/dependencias/modules_depencias.module';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { catchError, forkJoin, of } from 'rxjs';
import { InformeEmpresa } from 'src/app/core/interfaces/Core/Informe';
import { ModuloEmpresa } from 'src/app/core/interfaces/Core/PermisosMatriz';
import { InformesService } from 'src/app/core/services/core/informes.service';
import { PermisosService } from 'src/app/core/services/core/permisos.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';

// Es el unico que no se puede apagar: sin el no habria como volver a encender nada
const MODULO_FIJO = 'ADM';

interface FilaModulo extends ModuloEmpresa {
  informes: InformeEmpresa[];
  abierto: boolean;
}

@Component({
  selector: 'app-modulos',
  imports: [modules_depencias, MatSlideToggleModule, MatTooltipModule],
  templateUrl: './modulos.component.html',
  styleUrl: './modulos.component.scss'
})
export class ModulosComponent {

  readonly moduloFijo = MODULO_FIJO;
  modulos: FilaModulo[] = [];
  cargando = true;

  constructor(
    private service: PermisosService,
    private informesService: InformesService,
    private notificacion: NotificacionesService
  ) { }

  ngOnInit() {
    this.cargarModulos();
  }

  cargarModulos() {
    this.cargando = true;
    forkJoin({
      modulos: this.service.modulosEmpresa(),
      // Si fallan los informes, los modulos se siguen pudiendo manejar
      informes: this.informesService.informesEmpresa().pipe(catchError(() => of<InformeEmpresa[]>([])))
    }).subscribe({
      next: ({ modulos, informes }) => {
        this.modulos = this.armarFilas(modulos, informes);
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al cargar los módulos:', err);
        this.cargando = false;
      }
    });
  }

  // De entrada quedan abiertos los que tienen algo apagado y el primero con informes
  private armarFilas(modulos: ModuloEmpresa[], informes: InformeEmpresa[]): FilaModulo[] {
    const filas = modulos.map(modulo => {
      const propios = informes.filter(i => i.idModulo === modulo.idModulo);
      return { ...modulo, informes: propios, abierto: propios.some(i => !i.activo) };
    });
    const primero = filas.find(f => f.informes.length > 0);
    if (primero) {
      primero.abierto = true;
    }
    return filas;
  }

  resumen(modulo: FilaModulo): string {
    if (modulo.codigo === MODULO_FIJO) {
      return 'siempre activo';
    }
    const total = modulo.informes.length;
    if (total === 0) {
      return 'sin informes';
    }
    const apagados = modulo.informes.filter(i => !i.activo).length;
    const texto = `${total} ${total === 1 ? 'informe' : 'informes'}`;
    return apagados ? `${texto}, ${apagados} ${apagados === 1 ? 'apagado' : 'apagados'}` : texto;
  }

  // Optimista: refleja el cambio de una vez, y lo revierte si el backend lo
  // rechaza (ej. intentar apagar Administracion) - el mensaje del error lo
  // pone el interceptor global.
  onToggle(modulo: ModuloEmpresa, activo: boolean) {
    const valorAnterior = modulo.activo;
    modulo.activo = activo;

    this.service.actualizarModuloEmpresa(modulo.idModulo, activo).subscribe({
      error: (err) => {
        modulo.activo = valorAnterior;
        this.notificacion.showError(err.error?.message || 'No se pudo actualizar el módulo.');
      }
    });
  }

  // Igual que los modulos: guarda de inmediato y revierte si el backend lo rechaza
  onToggleInforme(informe: InformeEmpresa, activo: boolean) {
    const valorAnterior = informe.activo;
    informe.activo = activo;

    this.informesService.cambiarInformeEmpresa(informe.idReporte, activo).subscribe({
      next: respuesta => this.notificacion.showSuccess(respuesta.message),
      error: (err) => {
        informe.activo = valorAnterior;
        console.error('Error al cambiar el informe:', err);
      }
    });
  }

}
