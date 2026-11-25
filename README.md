# FiadoClaro — Frontend

Cuaderno digital de fiados para bodegas: la tienda registra a sus vecinos, les fía productos (a fin de
mes o en cuotas), genera los listados de pago en cada corte y cobra; el vecino consulta su estado de cuenta.

Este repositorio es la interfaz web (Vue 3). **Todos los cálculos financieros los hace el backend**
([fiadoclaro-backend](../fiadoclaro-backend)); el frontend solo envía datos y muestra lo que el backend responde.

![Mi estado de cuenta (portal del vecino)](docs/capturas/portal.png)

## Tecnologías

Vue 3 (`<script setup>` + TypeScript) · Vite · Vue Router · Pinia · Tailwind CSS · Axios ·
VeeValidate + Zod · Vitest · Playwright · Nginx (Docker).

## Requisitos

- Node.js 20 o superior (probado con 22).
- El backend corriendo en `http://localhost:8000` (ver su README). Para desarrollo y para las pruebas
  end-to-end se recomienda la base **local** de Docker (sección [Base local](#base-local-recomendada)).

## Instalación y uso

```bash
npm install
cp .env.example .env      # ajusta VITE_API_URL si el backend no está en localhost:8000
npm run dev               # http://localhost:5173
```

### Usuarios de demostración (semilla `--demo` del backend)

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador del sistema | `admin` | `Admin123*` |
| Administrador de tienda | `dlucho` | `Lucho2026*` |
| Cliente (vecino) | `08765432@bodegadonlucho.com` | `Rosa2024*Lucho` |

## Variables de entorno

| Variable | Ejemplo | Para qué |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8000/api/v1` | URL base de la API **tal como la ve el navegador**. Vite la incrusta al compilar. |

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente (puerto 5173). |
| `npm run build` | Revisa los tipos (`vue-tsc`) y compila a `dist/`. |
| `npm run preview` | Sirve la compilación de `dist/` para revisarla. |
| `npm test` | Pruebas unitarias y de componentes con Vitest (API simulada, no necesitan backend). |
| `npm run test:watch` | Vitest en modo observador. |
| `npm run test:e2e` | Prueba end-to-end con Playwright (necesita el backend con base local). |
| `npm run capturas` | Toma capturas de todas las pantallas en `docs/capturas/` (necesita front y backend con datos demo) y avisa si alguna página tiene scroll horizontal. Con `node scripts/capturas.mjs <carpeta> 400` revisa el ancho móvil. |
| `npm run type-check` | Solo la revisión de tipos. |
| `npm run types:api` | Regenera `src/types/api.ts` desde `docs/openapi.json` (copia del OpenAPI del backend). |

Para actualizar los tipos cuando cambia el backend:

```bash
curl http://localhost:8000/openapi.json -o docs/openapi.json
npm run types:api
```

## Base local (recomendada)

El `docker-compose.yml` del backend trae un PostgreSQL local opcional. Así las pruebas no tocan la base
compartida:

```powershell
# en la carpeta del backend, con Docker Desktop abierto
docker compose --profile local up -d db
# en el .env del backend:
#   DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/fiadoclaro
#   TEST_DATABASE_URL=postgresql+psycopg://postgres:postgres@localhost:5432/fiadoclaro_test
.venv\Scripts\alembic upgrade head
.venv\Scripts\python -m scripts.seed --demo
.venv\Scripts\uvicorn app.main:app --port 8000
```

Para empezar de cero: `docker compose --profile local down -v` y repetir los pasos.

## Pruebas

- **Vitest** (`npm test`): formatos, guardas de navegación, stores y cada pantalla con la API simulada
  (que envía exactamente lo que espera el backend y muestra sus respuestas y errores sin recalcular).
- **Playwright** (`npm run test:e2e`): el flujo completo del administrador de tienda contra el backend real:
  login → crear producto → crear cliente → compra en cuotas → generar listado → pagar.
  Cada corrida crea un producto `Arroz E2E ####` y un cliente `Vecino Prueba ####`; **úsala solo con la
  base local**. La primera vez instala el navegador con `npx playwright install chromium`.
  Si falla, el reporte queda en `playwright-report/` (`npx playwright show-report`).

## Docker

El `Dockerfile` compila con Node y sirve con Nginx (con redirección de las rutas de la SPA a `index.html`):

```bash
docker build -t fiadoclaro-web --build-arg VITE_API_URL=http://localhost:8000/api/v1 .
docker run -p 3000:80 fiadoclaro-web            # http://localhost:3000
```

El `docker-compose.yml` del backend incluye el servicio `web` (este repositorio debe estar al lado, en
`../fiadoclaro-frontend`): `docker compose up --build` levanta la API en `:8000` y la web en `:3000`.
El backend ya permite el origen `http://localhost:3000` (CORS).

## Estructura

```
src/
  api/          llamadas al backend, una por módulo (iam, stores, products, customers, purchases, …)
  assets/       estilos (tokens de color del Figma en main.css) e íconos SVG exportados del Figma
  components/   forms/ (FormField con ayuda "?", inputs), ui/ (tabla, sellos, diálogos, toast), …
  composables/  consultas con espera al backend (simulación de compra, equivalencias de tasas)
  layouts/      un layout por rol: AdminLayout, StoreLayout, CustomerLayout
  router/       rutas y guardas por rol
  stores/       Pinia: sesión (auth) y avisos (toast)
  types/api.ts  tipos generados del OpenAPI del backend
  utils/        formatos de dinero, tasas y fechas (hora de Lima), errores de formulario
  views/        pantallas, agrupadas por rol
e2e/            prueba end-to-end (Playwright)
docker/         configuración de Nginx
```

## Reglas del proyecto

- Cero cálculos financieros en el frontend: montos y tasas viajan como texto y se muestran tal cual.
- Cada campo de formulario tiene su ayuda "?" (`FormField`).
- Los mensajes de error del backend se muestran tal como llegan.
- Fechas y horas en hora de Lima, formato `dd/mm/aaaa` y 24 h.

## Capturas

| Tienda | Vecino |
|---|---|
| ![Clientes](docs/capturas/clientes.png) | ![Portal](docs/capturas/portal.png) |
| ![Registrar compra](docs/capturas/registrar-compra.png) | ![Cronograma](docs/capturas/cronograma.png) |
| ![Listado de pago](docs/capturas/listado.png) | ![Inicio de sesión](docs/capturas/login.png) |

## Uso de inteligencia artificial

Ver [USO_IA.md](USO_IA.md).
