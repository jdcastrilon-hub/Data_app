// Configuracion de PRODUCCION (la que usa `ng build`). La direccion de la API no se escribe aqui:
// el contenedor la pone en /config.js desde la variable de entorno API_URL (ver docker-entrypoint.sh),
// asi la misma imagen sirve para produccion y para un entorno de pruebas.
// Si config.js no la define (por ejemplo, abrir el build en un PC), se usa el mismo servidor por el puerto 8000.
const configuracion = (window as unknown as { __NEKOOR__?: { apiUrl?: string } }).__NEKOOR__ ?? {};

export const environment = {
  production: true,
  baseUrl: configuracion.apiUrl || `http://${window.location.hostname}:8000`,
  // Pie de la pantalla de login. Vacios = no se muestran (no se inventan datos).
  soporte: '',   // ej. 'soporte@tuempresa.com'
  version: ''    // ej. '1.0.0'
};
