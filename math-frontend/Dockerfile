# Versión de Node para compilar (LTS). Puedes cambiarla si usas otra.
ARG NODE_VERSION=24

# ---------- Etapa 1: compilar la web ----------
FROM node:${NODE_VERSION}-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---------- Etapa 2: servir con nginx (sin root, puerto 8080) ----------
FROM nginxinc/nginx-unprivileged:stable-alpine
# Los archivos de /etc/nginx/templates se procesan al arrancar: ${API_UPSTREAM}
# se reemplaza por el valor de la variable de entorno.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

ENV GO_API_URL=http://go-first-api:3000
EXPOSE 8080