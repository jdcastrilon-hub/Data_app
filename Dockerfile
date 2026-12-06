# Imagen de las pantallas de Nekoor (Angular). Dos etapas: compila y luego sirve los archivos con nginx.

# --- Etapa 1: compilar
FROM node:24-alpine AS compilar
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# `ng build` usa la configuracion de produccion por defecto
RUN npm run build

# --- Etapa 2: servir
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nekoor-seguridad.inc /etc/nginx/nekoor-seguridad.inc
COPY --from=compilar /app/dist/data-app/browser /usr/share/nginx/html
# La imagen oficial de nginx ejecuta los .sh de /docker-entrypoint.d/ antes de arrancar
COPY docker-entrypoint.sh /docker-entrypoint.d/40-nekoor-config.sh
RUN chmod +x /docker-entrypoint.d/40-nekoor-config.sh
EXPOSE 80
