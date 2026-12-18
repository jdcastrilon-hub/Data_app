// Gatos que puede escoger el usuario. Los codigos son los mismos que acepta la API (AvatarGato en
// esquema_usuario.py); en la base se guarda solo el codigo, los dibujos viven en public/.
export type AvatarGato =
  'clasico' | 'naranja' | 'negro' | 'gris' | 'siames' | 'calico' | 'esmoquin' | 'persa';

export interface OpcionAvatar {
  codigo: AvatarGato;
  nombre: string;
}

export const AVATARES: readonly OpcionAvatar[] = [
  { codigo: 'clasico', nombre: 'Clásico' },
  { codigo: 'naranja', nombre: 'Naranja' },
  { codigo: 'negro', nombre: 'Negro' },
  { codigo: 'gris', nombre: 'Gris' },
  { codigo: 'siames', nombre: 'Siamés' },
  { codigo: 'calico', nombre: 'Calicó' },
  { codigo: 'esmoquin', nombre: 'Esmoquin' },
  { codigo: 'persa', nombre: 'Persa' }
];

// El servidor web guarda los svg en cache un año (nginx.conf): subir este numero al cambiar un dibujo
const VERSION_DIBUJOS = 1;

/** Ruta del dibujo. Sin eleccion (o con un codigo que esta version no conoce) sale el clasico. */
export function urlAvatar(codigo: string | null | undefined): string {
  const conocido = AVATARES.some(a => a.codigo === codigo && a.codigo !== 'clasico');
  const archivo = conocido ? `avatares/${codigo}.svg` : 'gato-nekoor.svg';
  return `${archivo}?v=${VERSION_DIBUJOS}`;
}
