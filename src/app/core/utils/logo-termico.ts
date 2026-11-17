// Conversion de un logo a blanco y negro para impresora termica. Es una funcion pura (solo recibe y modifica
// los pixeles RGBA) para poder probarla sin navegador; el componente del logo se encarga del canvas.

// Medidas maximas del logo: el papel de 80 mm imprime 576 puntos de ancho (el de 58 mm, 384, y pdfMake escala).
// Deben coincidir con las que valida el servidor (repository_empresa: LOGO_MAX_ANCHO / LOGO_MAX_ALTO).
export const LOGO_MAX_ANCHO = 576;
export const LOGO_MAX_ALTO = 300;
export const LOGO_MAX_BYTES = 100 * 1024;

/** Medidas finales: nunca se agranda; se reduce manteniendo la proporcion hasta que quepa. */
export function medidasLogo(ancho: number, alto: number): { ancho: number; alto: number } {
  const escala = Math.min(1, LOGO_MAX_ANCHO / ancho, LOGO_MAX_ALTO / alto);
  return { ancho: Math.max(1, Math.round(ancho * escala)), alto: Math.max(1, Math.round(alto * escala)) };
}

/**
 * Pasa los pixeles a blanco y negro puros, in situ.
 * - Los pixeles transparentes se tratan como blanco (el papel).
 * - Sin tramado: cada pixel es negro si su luminosidad es menor al umbral (ideal para logos de lineas y texto).
 * - Con tramado (Floyd-Steinberg): simula tonos de gris con puntos (ideal para fotos o logos con degradados),
 *   pero el archivo pesa mas.
 */
export function aBlancoYNegro(datos: Uint8ClampedArray, ancho: number, alto: number, umbral: number, tramado: boolean): void {
  const luz = new Float32Array(ancho * alto);
  for (let i = 0; i < luz.length; i++) {
    const p = i * 4;
    const alfa = datos[p + 3] / 255;
    const gris = 0.299 * datos[p] + 0.587 * datos[p + 1] + 0.114 * datos[p + 2];
    luz[i] = gris * alfa + 255 * (1 - alfa);          // sobre fondo blanco
  }

  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const i = y * ancho + x;
      const viejo = luz[i];
      const nuevo = viejo < umbral ? 0 : 255;
      if (tramado) {
        const error = viejo - nuevo;
        if (x + 1 < ancho) luz[i + 1] += error * 7 / 16;
        if (y + 1 < alto) {
          if (x > 0) luz[i + ancho - 1] += error * 3 / 16;
          luz[i + ancho] += error * 5 / 16;
          if (x + 1 < ancho) luz[i + ancho + 1] += error * 1 / 16;
        }
      }
      const p = i * 4;
      datos[p] = datos[p + 1] = datos[p + 2] = nuevo;
      datos[p + 3] = 255;
    }
  }
}
