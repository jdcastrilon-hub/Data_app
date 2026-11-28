import type { DatosImpresion } from '../../interfaces/Comercial/ConfImpresion';
import { fechaHora } from './formatos';

// Bloques comunes de los reportes imprimibles: encabezado de empresa y pie de pagina. Funciones PURAS.
export type Contenido = Record<string, unknown>;

/**
 * Encabezado estandar: la empresa a la izquierda (logo si la empresa lo activo, razon social y NIT) y el titulo del
 * documento a la derecha, seguido de una linea.
 */
export function encabezadoEmpresa(d: DatosImpresion, titulo: string, subtitulo?: string): Contenido[] {
  const empresa: Contenido[] = [];
  if (d.logo) {
    empresa.push({ image: d.logo.dataUrl, width: Math.min(d.logo.ancho * 0.3, 150), margin: [0, 0, 0, 4] });
  }
  empresa.push({ text: d.razonSocial, bold: true, fontSize: 12 });
  empresa.push({ text: `NIT ${d.nit}`, fontSize: 9 });

  const documento: Contenido[] = [{ text: titulo, bold: true, fontSize: 13, alignment: 'right' }];
  if (subtitulo) {
    documento.push({ text: subtitulo, fontSize: 10, color: '#555555', alignment: 'right' });
  }

  return [
    { columns: [{ width: '*', stack: empresa }, { width: 'auto', stack: documento }], columnGap: 16 },
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 532, y2: 0, lineWidth: 1.5 }], margin: [0, 8, 0, 8] }
  ];
}

/**
 * Pie estandar: "Impreso el dd/mm/aaaa HH:mm · Usuario: <quien imprime> · Nekoor" a la izquierda y
 * "Pagina x de y" a la derecha. Es la funcion `footer` de pdfMake.
 */
export function pieDePagina(usuario: string, impresoEn: Date): (pagina: number, total: number) => Contenido {
  const texto = `Impreso el ${fechaHora(impresoEn)}${usuario ? ` · Usuario: ${usuario}` : ''} · Nekoor`;
  return (pagina, total) => ({
    margin: [40, 10, 40, 0],
    columns: [
      { text: texto, fontSize: 8, color: '#777777' },
      { text: `Página ${pagina} de ${total}`, fontSize: 8, color: '#777777', alignment: 'right' }
    ]
  });
}
