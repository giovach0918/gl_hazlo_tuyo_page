# 🌍 Guía Oficial de Ambientes, Pruebas Automatizadas y Compilación de Producción — GL Hazlo Tuyo

Este documento define la configuración estandarizada de los **3 ambientes operativos** (`development`, `test` y `production`), la ejecución de la suite de pruebas unitarias (`npm test`) y el proceso certificado de compilación a producción (`npm run build`) del monorepo **GL Hazlo Tuyo**.

---

## 1. Matriz de Ambientes del Sistema

| Parámetro | Desarrollo (`development`) | Pruebas Unitarias (`test`) | Producción (`production`) |
| :--- | :--- | :--- | :--- |
| **`NODE_ENV` (Backend)** | `development` | `test` (inyectado automáticamente por `tests/setup-env.js`) | `production` |
| **Archivo de entorno Backend** | `backend/.env` (desde `backend/.env.example`) | Defaults seguros aislados o `backend/.env.test` (desde `.env.test.example`) | Variables del servidor / orquestador (`backend/.env` seguro) |
| **Validación `JWT_SECRET`** | Obligatoria (no vacía) | Clave aislada de test (`>= 32` caracteres) | **Obligatoria y estrictamente `>= 32` caracteres** |
| **Exposición de errores HTTP 500** | Detalle controlado para depuración local | Validado en tests unitarios (`middlewares.test.js`) | **Cero exposición** de stack traces ni SQL interno (`errors: []`) |
| **Conexión Frontend → API** | `VITE_API_URL=/api` (proxy Vite `:5173` → `:3000`) | `jsdom` + mocks aislados en `Vitest` (sin red externa) | `VITE_API_URL=https://api.tudominio.com/api` o proxy inverso `/api` |
| **Artefacto Frontend** | Servidor HMR (`npm run dev:frontend`) | Runner en memoria (`npm run test:frontend`) | Bundle estático minificado en `frontend/dist/` (`npm run build`) |

---

## 2. Variables de Entorno Documentadas

### 2.1 Backend (`backend/.env.example` y `backend/.env.test.example`)

| Variable | Obligatoria | Default | Descripción |
| :--- | :---: | :---: | :--- |
| `PORT` | No | `3000` | Puerto HTTP del servidor Express. |
| `NODE_ENV` | No | `development` | Ambiente activo (`development`, `test`, `production`). |
| `DB_HOST` | **Sí** | *(solo en `test`: `localhost`)* | Host de la instancia MySQL 8.0 / 8.4. |
| `DB_PORT` | No | `3306` | Puerto TCP de MySQL. |
| `DB_USER` | **Sí** | *(solo en `test`: `gl_test_runner`)* | Usuario de conexión a MySQL. |
| `DB_PASSWORD` | Condicional | `""` | Contraseña de MySQL (nunca imprimir ni subir a Git). |
| `DB_NAME` | **Sí** | *(solo en `test`: `gl_hazlo_tuyo_test`)* | Esquema MySQL (`gl_hazlo_tuyo`). |
| `JWT_SECRET` | **Sí** | *(solo en `test`)* | Secreto HMAC para firmar tokens JWT (**mín. 32 caracteres en producción**). |
| `JWT_EXPIRES_IN` | No | `24h` | Vigencia del JWT emitido al iniciar sesión o registrarse. |
| `LOGIN_MAX_ATTEMPTS` | No | `5` | Intentos fallidos consecutivos antes de bloquear temporalmente la cuenta. |
| `LOGIN_LOCKOUT_MINUTES` | No | `15` | Minutos de bloqueo temporal de la cuenta tras superar `LOGIN_MAX_ATTEMPTS`. |
| `AUTH_RATE_LIMIT_WINDOW_MS` | No | `900000` | Ventana de tiempo (ms) del limitador anti-fuerza bruta por IP (15 min). |
| `AUTH_RATE_LIMIT_MAX` | No | `10` | Máximo de peticiones fallidas permitidas por IP dentro de la ventana. |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Lista blanca de orígenes CORS permitidos separados por coma. |

### 2.2 Frontend (`frontend/.env.example`)

| Variable | Default | Descripción |
| :--- | :---: | :--- |
| `VITE_API_URL` | `/api` | Prefijo o URL base de la API REST. En desarrollo `/api` redirige automáticamente a `http://localhost:3000/api` mediante `vite.config.js`. |

---

## 3. Ejecución de Pruebas Unitarias (`npm test`)

El monorepo cuenta con **39 pruebas unitarias automatizadas** (`21` en Backend + `18` en Frontend) que se ejecutan en menos de 8 segundos sin requerir conexión externa ni alterar datos reales de MySQL:

```bash
# Ejecutar TODA la suite unitaria del monorepo (Backend + Frontend) desde la raíz
npm test

# Ejecutar únicamente las pruebas unitarias del Backend (Node Test Runner nativo)
cd backend && npm test

# Ejecutar únicamente las pruebas unitarias del Frontend (Vitest + React Testing Library)
cd frontend && npm test
```

### Cobertura Modular Certificada
* **Backend (`backend/tests/`):**
  * `utils.test.js`: Hashing `bcryptjs` (`cost >= 10`), firma/expiración/rechazo de JWT, generador de guías `GL-XXXXXX` sin caracteres ambiguos y contrato `{ ok, message, data/errors }`.
  * `middlewares.test.js`: Hidratación de rol en tiempo real y revocación inmediata de cuentas suspendidas (`activo = false` → `403`), compra como invitado en `optionalAuth`, control RBAC (`admin`, `despachador`, `cliente`), `rateLimit` por IP (`429` + `Retry-After`) y ocultamiento de detalles SQL/stack en `NODE_ENV=production`.
  * `auth-cliente.service.test.js`: Prevención de escalamiento de privilegios en registro, creación de dirección principal `Casa`, bloqueo de cuenta al 5.º login fallido (`429`) y protección anti-autobloqueo del último administrador activo (`409`).
  * `cupon-pedido-direccion.service.test.js`: Compra de invitado (`0 %` bienvenida), 10 % automático en 1.ª compra registrada, no acumulación entre 10 % y cupones (`PROMO5` vs `VIP15`), restricción de `Cancelado` para `despachador` (`403`), restauración de inventario al cancelar como `admin` y promoción automática de dirección principal.
* **Frontend (`frontend/src/__tests__/`):**
  * `utils.test.js`: Formato COP (`formatCurrency`), `cn` y detección de expiración `exp` de JWT (`isJwtExpired`).
  * `apiClient-services.test.js`: Inyección de `Bearer` token, cierre limpio ante `401` (sesión expirada) y `403` (cuenta suspendida) preservando el carrito, y adaptadores `mapProductFromApi` / `mapCategoryFromApi`.
  * `contexts.test.jsx`: `CartContext` (variantes, cantidades, subtotal, `localStorage`) y `AuthContext` (detección proactiva de token expirado sin perder carrito e hidratación de rol).
  * `ProtectedRoute.test.jsx`: Estado `loading`, redirección a `/login` con `state.from` y vista `403` por rol.
  * `AdminAndLogin.test.jsx`: Avisos diferenciados de `Sesión Expirada` y bloqueo `429` en `/login`, `SessionNoticeBanner`, y panel `/admin` diferenciado entre `admin` (3 pestañas + confirmación accesible `alertdialog` al cancelar) y `despachador` (tablero exclusivamente logístico).

---

## 4. Compilación y Verificación para Producción

1. **Aplicar esquema y migraciones idempotentes en MySQL 8.0 / 8.4:**
   ```bash
   mysql -u root -p < database/00_schema_base_gl_hazlo_tuyo.sql
   mysql -u root -p gl_hazlo_tuyo < database/01_migracion_gl_hazlo_tuyo.sql
   mysql -u root -p gl_hazlo_tuyo < database/02_seed_gl_hazlo_tuyo.sql
   mysql -u root -p gl_hazlo_tuyo < database/03_migracion_seguridad_operacion.sql
   ```
2. **Validar pruebas unitarias y generar bundle de producción:**
   ```bash
   npm test
   npm run build
   ```
   * El artefacto optimizado de producción se genera en `frontend/dist/` (`index.html` + assets con hash inmutable para caché CDN).
3. **Arrancar API Backend en modo producción:**
   ```bash
   cd backend
   # Configurar NODE_ENV=production, DB_PASSWORD real, CORS_ORIGIN del dominio y JWT_SECRET >= 32 caracteres
   npm start
   ```
