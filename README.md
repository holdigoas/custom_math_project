# Custom Math Project

El rpesente proyecto fue desarrollado como reto de una entrevista de trabajo para calcular la descomposición (Factorización QR) de una matriz y unos indicadores estadisticos. Se trabajo con un monorepo de microservicios contenerizados que integra un frontend web con Nginx como proxy inverso, una API principal en Go (Fiber) con autenticación JWT y un microservicio secundario en Node.js.

## Arquitectura

| Servicio | Carpeta / Imagen | Puerto | Descripción |
| :--- | :--- | :---: | :--- |
| **Frontend** | `math-frontend` | `8080` | Interfaz web servida con Nginx (actúa como reverse proxy hacia `/api` y `/auth` sin problemas de CORS). |
| **API Principal** | `go-first-api` | `3000` | API en Go (Fiber) encargada de la autenticación JWT y la orquestación de peticiones hacia Node.js. |
| **API Secundaria** | `node-second-api` | `3001` | Microservicio interno en Node.js encargado del procesamiento matemático. |

```text
[ Navegador ] ──▶ [ math-frontend (Nginx :8080) ] ──▶ [ go-first-api (Go :3000) ] ──▶ [ node-second-api (Node :3001) ]
```

---

## Variables de Entorno

| Servicio | Variable | Valor en Local (`localhost`) | Descripción |
| :--- | :--- | :--- | :--- |
| **`node-second-api`** | `PORT` | `3001` | Puerto de escucha del servicio Node.js. |
| **`go-first-api`** | `PORT` | `3000` | Puerto de escucha de la API en Go. |
| | `NODE_API_URL` | `http://localhost:3001` | URL base del microservicio Node.js. |
| | `JWT_SECRET` | `<clave_secreta_de_32+_caracteres>` | Clave para firmar tokens JWT. |
| | `AUTH_USERNAME` | `<tu_usuario>` | Usuario de acceso para `/auth/login`. |
| | `AUTH_PASSWORD` | `<tu_password>` | Contraseña de acceso para `/auth/login`. |
| **`math-frontend`** | `PORT` | `8080` | Puerto donde sirve Nginx. |
| | `GO_API_URL` | `http://localhost:3000` | Destino del `proxy_pass` hacia la API en Go. |

---

## Cómo ejecutar el proyecto

### Opción 1: Ejecución Local (`localhost`)

**Requisitos:** Node.js, Go y Nginx (o Vite en modo desarrollo).

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/holdigoas/custom_math_project.git
   cd custom_math_project
   ```

2. **Configurar variables de entorno** (crear `.env` o exportarlas en tu terminal según la tabla superior).

3. **Levantar cada servicio en terminales separadas:**
   ```bash
   # Terminal 1: node-second-api (puerto 3001)
   cd node-second-api
   npm install
   PORT=3001 npm start

   # Terminal 2: go-first-api (puerto 3000)
   cd go-first-api
   go run .

   # Terminal 3: math-frontend (puerto 8080)
   cd math-frontend
   npm install
   npm run dev
   ```

---

### Opción 2: Ejecución con Docker Compose

**Requisitos:** Docker y Docker Compose.

1. Configura tu archivo `.env` en la raíz (o en los servicios correspondientes) con las credenciales (`JWT_SECRET`, `AUTH_USERNAME`, `AUTH_PASSWORD`).
2. Construye y levanta los 3 contenedores:
   ```bash
   docker compose up --build
   ```
3. Accede a la aplicación en **`http://localhost:8080`**.

Para detener los servicios:
```bash
docker compose down
```

---

### Opción 3: Despliegue en Azure Container Apps (ACA)

El proyecto está preparado para desplegarse en **Azure Container Apps** usando:
* **Azure Container Registry (ACR)** con **ABAC** (sin credenciales de administrador).
* **User-Assigned Managed Identities** por microservicio.
* **GitHub Actions (OIDC)** para CI/CD sin secretos estáticos.
* **Log Analytics Workspace** con tope diario de consumo.

Consulta la guía paso a paso completa (con comandos comentados para **Bash** y **PowerShell**) en el archivo de la raíz del proyecto:

👉 **[`deploy-azure.txt`](./deploy-azure.txt)**