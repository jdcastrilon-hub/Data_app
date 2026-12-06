#!/bin/sh
# Al arrancar el contenedor escribe /config.js con la direccion de la API (variable de entorno API_URL,
# p. ej. https://api.nekoor.com). Asi la misma imagen sirve para cualquier entorno.
set -e

if [ -z "$API_URL" ]; then
  echo "Falta la variable de entorno API_URL (p. ej. https://api.nekoor.com)" >&2
  exit 1
fi

# Solo se acepta una direccion http(s) simple: el valor se escribe dentro de un archivo JavaScript
case "$API_URL" in
  http://*|https://*) ;;
  *) echo "API_URL debe empezar por http:// o https://" >&2; exit 1 ;;
esac
if echo "$API_URL" | grep -q '[^A-Za-z0-9:/._-]'; then
  echo "API_URL contiene caracteres no permitidos" >&2
  exit 1
fi

printf 'window.__NEKOOR__ = { apiUrl: "%s" };\n' "${API_URL%/}" > /usr/share/nginx/html/config.js
echo "config.js generado: API_URL=${API_URL%/}"
