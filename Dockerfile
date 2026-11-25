# FiadoClaro — frontend (Vue 3). Dos etapas: compila con Node y sirve los archivos estáticos con Nginx.
#   docker build -t fiadoclaro-web --build-arg VITE_API_URL=http://localhost:8000/api/v1 .
#   docker run -p 3000:80 fiadoclaro-web
# VITE_API_URL se fija al COMPILAR (Vite la incrusta en el JavaScript): es la URL de la API tal como
# la ve el NAVEGADOR del usuario, no la del contenedor.

# ---------- 1. Compilación ----------
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ARG VITE_API_URL=http://localhost:8000/api/v1
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# ---------- 2. Servidor ----------
FROM nginx:1.27-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
