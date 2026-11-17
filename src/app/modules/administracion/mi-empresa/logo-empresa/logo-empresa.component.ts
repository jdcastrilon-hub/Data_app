import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { modules_depencias } from 'src/app/modules/dependencias/modules_depencias.module';
import { LogoEmpresa } from 'src/app/core/interfaces/Comercial/ConfImpresion';
import { EmpresaServiceService } from 'src/app/core/services/core/empresa-service.service';
import { NotificacionesService } from 'src/app/core/services/core/notificaciones.service';
import { aBlancoYNegro, LOGO_MAX_ANCHO, LOGO_MAX_ALTO, LOGO_MAX_BYTES, medidasLogo } from 'src/app/core/utils/logo-termico';
import { ConfirmDialogComponent } from 'src/app/modules/resources/confirm-dialog/confirm-dialog.component';

// Logo de la empresa para la tirilla. El navegador lo deja listo (blanco y negro, maximo 576 x 300 px) y
// muestra como saldra impreso ANTES de guardarlo; el servidor lo guarda como binario.
@Component({
  selector: 'app-logo-empresa',
  imports: [modules_depencias, FormsModule, MatSlideToggleModule],
  templateUrl: './logo-empresa.component.html',
  styleUrl: './logo-empresa.component.scss'
})
export class LogoEmpresaComponent implements OnInit, OnDestroy {

  // Quien puede editar la empresa (ADM_EMP / EDITAR) puede cambiar el logo.
  @Input() puedeEditar = false;

  readonly maxAncho = LOGO_MAX_ANCHO;
  readonly maxAlto = LOGO_MAX_ALTO;

  actual: LogoEmpresa | null = null;       // el que ya esta guardado
  cargando = true;
  guardando = false;

  // Edicion de un logo nuevo
  private imagen: HTMLImageElement | null = null;
  private urlOriginal: string | null = null;
  umbral = 160;
  tramado = false;
  previa: { url: string; ancho: number; alto: number; kb: number } | null = null;
  private png: Blob | null = null;
  error: string | null = null;

  constructor(
    private service: EmpresaServiceService,
    private notificacion: NotificacionesService,
    private dialog: MatDialog
  ) { }

  ngOnInit(): void {
    this.cargarActual();
  }

  ngOnDestroy(): void {
    this.liberar();
  }

  private liberar(): void {
    if (this.previa) {
      URL.revokeObjectURL(this.previa.url);
    }
    if (this.urlOriginal) {
      URL.revokeObjectURL(this.urlOriginal);
    }
    this.previa = null;
    this.urlOriginal = null;
  }

  cargarActual(): void {
    this.cargando = true;
    this.service.getLogo().subscribe({
      next: (logo) => {
        this.actual = logo;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error cargando el logo', err);
        this.cargando = false;
      }
    });
  }

  onArchivo(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';                      // permite elegir el mismo archivo otra vez
    if (!archivo) {
      return;
    }
    if (!archivo.type.startsWith('image/')) {
      this.error = 'El archivo debe ser una imagen (PNG, JPG, etc.).';
      return;
    }
    this.liberar();
    this.error = null;
    this.urlOriginal = URL.createObjectURL(archivo);
    const img = new Image();
    img.onload = () => {
      this.imagen = img;
      this.procesar();
    };
    img.onerror = () => {
      this.error = 'No se pudo leer la imagen.';
      this.imagen = null;
    };
    img.src = this.urlOriginal;
  }

  // Redibuja la vista previa con el umbral / tramado actuales.
  procesar(): void {
    if (!this.imagen) {
      return;
    }
    const { ancho, alto } = medidasLogo(this.imagen.naturalWidth, this.imagen.naturalHeight);
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = alto;
    const ctx = lienzo.getContext('2d');
    if (!ctx) {
      this.error = 'Tu navegador no permite procesar la imagen.';
      return;
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, ancho, alto);
    ctx.drawImage(this.imagen, 0, 0, ancho, alto);

    const pixeles = ctx.getImageData(0, 0, ancho, alto);
    aBlancoYNegro(pixeles.data, ancho, alto, this.umbral, this.tramado);
    ctx.putImageData(pixeles, 0, 0);

    lienzo.toBlob((blob) => {
      if (!blob) {
        this.error = 'No se pudo preparar el logo.';
        return;
      }
      if (this.previa) {
        URL.revokeObjectURL(this.previa.url);
      }
      this.png = blob;
      this.previa = { url: URL.createObjectURL(blob), ancho, alto, kb: Math.round(blob.size / 1024) };
      this.error = blob.size > LOGO_MAX_BYTES
        ? `Con estos ajustes el logo pesa ${this.previa.kb} KB y el máximo es ${LOGO_MAX_BYTES / 1024} KB. Prueba sin tramado o con una imagen más simple.`
        : null;
    }, 'image/png');
  }

  get puedeGuardar(): boolean {
    return !!this.png && !!this.previa && !this.error && !this.guardando;
  }

  cancelarNuevo(): void {
    this.liberar();
    this.imagen = null;
    this.png = null;
    this.error = null;
  }

  guardar(): void {
    if (!this.png || !this.puedeGuardar) {
      return;
    }
    this.guardando = true;
    this.service.uploadLogo(this.png).subscribe({
      next: () => {
        this.guardando = false;
        this.notificacion.showSuccess('¡Logo guardado con éxito!');
        this.cancelarNuevo();
        this.cargarActual();
      },
      // El interceptor ya muestra el mensaje del servidor.
      error: (err) => {
        this.guardando = false;
        console.error('Error guardando el logo', err);
      }
    });
  }

  quitar(): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '350px',
      data: {
        titulo: 'Quitar logo',
        mensaje: '¿Seguro que deseas quitar el logo de la empresa? La tirilla dejará de imprimirlo.'
      }
    });
    dialogRef.afterClosed().subscribe(confirmado => {
      if (!confirmado) {
        return;
      }
      this.service.deleteLogo().subscribe(() => {
        this.notificacion.showSuccess('Logo eliminado');
        this.cargarActual();
      });
    });
  }
}
