# 🚀 GL Hazlo Tuyo — Plataforma E-Commerce Full-Stack (Monorepo)

Plataforma e-commerce modular, segura y transaccional para **GL Hazlo Tuyo**, especializada en bienestar, masajeadores ergonómicos, hidratación inteligente y accesorios de recuperación física en Colombia (Pago Contra Entrega y envío nacional).

Evolucionada a una arquitectura **Monorepo Full-Stack** que conecta una **SPA en React 18 + Vite + Tailwind CSS** (`frontend/`) con una **API REST en capas en Node.js + Express** (`backend/`) respaldada por **MySQL 8.4 (`gl_hazlo_tuyo`)** y scripts SQL versionados (`database/`).

---

## 🌟 Funcionalidades Destacadas

* ⚛️ **Frontend React SPA (`frontend/`):** Navegación instantánea (`react-router-dom` v6), guardas declarativas de rutas por rol (`ProtectedRoute`), componentes atómicos (`common`, `admin`, `cart`, `home`, `product`), diseño Mobile-First con áreas táctiles ≥ 48×48 px (WCAG 2.2) y proxy `/api` integrado en Vite.
* 🔐 **Seguridad Avanzada (`bcrypt` + JWT + Anti-Fuerza Bruta + Suspensión en Vivo):**
  * Contraseñas con `bcryptjs` (cost ≥ 10), limitador por IP (`HTTP 429`) y bloqueo temporal de cuenta por 15 min tras 5 intentos fallidos de login (con desbloqueo desde `/admin`).
  * **Suspensión de cuentas sin pérdida de historial:** Revoca al instante tokens JWT activos (`activo = FALSE` validado en BD en cada petición) conservando intactos todos los pedidos históricos.
  * **Control RBAC de 3 roles (`cliente` · `despachador` · `admin`):** Rol logístico `despachador` con acceso exclusivo al tablero de preparación y envío de pedidos, y Centro Operativo `/admin` 100 % conectado a MySQL.
* 📍 **Libreta Multi-Dirección (`Casa` / `Oficina` / `Otro`):** Hasta 10 direcciones estructuradas por cliente con dirección principal sincronizada y selector en un toque durante el checkout.
* 🛒 **Checkout Híbrido (Invitado o Cliente Registrado):**
  * **Compra como Invitado (`id_cliente = NULL`):** Compra rápida ingresando solo datos de envío, sin registro obligatorio.
  * **10 % OFF Automático en 1.ª Compra:** Exclusivo para clientes registrados (`descuento_bienvenida_usado = FALSE`), calculado y bloqueado en el servidor.
  * **Cupones Promocionales por Campaña:** Validación en tiempo real en servidor sin acumulación de descuentos y con control de vigencia, monto mínimo y límite de usos.
* 🏦 **Integridad Transaccional SQL (`SELECT ... FOR UPDATE`):** Precios, subtotales, descuentos y validación/descuento de inventario ejecutados 100 % en el servidor dentro de transacciones ACID con generación única de guía (`GL-XXXXXX`).
* 🚚 **Rastreo Público en Tiempo Real (`/soporte-rastreo`):** Consulta logística por `codigo_guia` con línea de tiempo real protegiendo datos sensibles (PII) del comprador.
* 📘 **Documentación API Interactiva (Paridad 100 %):** Swagger OpenAPI 3.0 en `/api-docs` (`/api-docs.json`), colección Postman lista para importar en `backend/docs/postman_collection.json`, guía detallada en `backend/docs/API_DOCUMENTATION.md` y pruebas HTTP en `backend/docs/pruebas_api.http`.

---

## 🛠️ Stack Tecnológico

| Capa | Tecnología |
| :--- | :--- |
| **Frontend** | React 18.3 · Vite 5.4 · React Router DOM v6 · Tailwind CSS v3 |
| **Estado Global Frontend** | `AuthContext` (JWT + perfil real) · `CartContext` (`useReducer` + `localStorage`) |
| **Backend API REST** | Node.js · Express 4 · `mysql2/promise` · `helmet` · `cors` · `dotenv` |
| **Seguridad** | `bcryptjs` (salt rounds ≥ 10) · `jsonwebtoken` (JWT) · Rate-limit IP + Lockout login · RBAC (`cliente` / `despachador` / `admin`) |
| **Base de Datos** | MySQL 8.4 (`InnoDB`, `utf8mb4_0900_ai_ci`) — esquema `gl_hazlo_tuyo` |
| **Pruebas Unitarias** | `node:test` (`backend/tests/` · 21 tests) · `Vitest` + `React Testing Library` (`frontend/src/__tests__/` · 18 tests) |
| **Documentación API** | `swagger-jsdoc` · `swagger-ui-express` (`/api-docs`) · Postman v2.1 · Markdown + `.http` |

---

## 📂 Arquitectura del Monorepo

```text
gl_hazlo_tuyo_page/
├── database/                              # Scripts SQL idempotentes y versionados (MySQL 8.4)
│   ├── 00_schema_base_gl_hazlo_tuyo.sql   # Crea BD `gl_hazlo_tuyo` y las 5 tablas base desde cero
│   ├── 01_migracion_gl_hazlo_tuyo.sql     # Evolución de tablas, FKs, CHECKs e índices
│   ├── 02_seed_gl_hazlo_tuyo.sql          # Seed idempotente: 4 categorías, 12 productos, cupones y admin
│   └── 03_migracion_seguridad_operacion.sql # Suspensión de cuentas, rol despachador, lockout login y `direccion_cliente`
│
├── backend/                               # API REST Node.js + Express en capas estrictas
│   ├── .env.example                       # Plantilla de variables para development y production
│   ├── .env.test.example                  # Plantilla aislada para ambiente de pruebas (`NODE_ENV=test`)
│   ├── package.json
│   ├── server.js                          # Punto de arranque HTTP (:3000)
│   ├── tests/                             # Suite unitaria por módulo (`node --test`)
│   ├── docs/
│   │   ├── API_DOCUMENTATION.md           # Referencia completa de endpoints y contratos JSON
│   │   ├── postman_collection.json        # Colección Postman v2.1 ({{baseUrl}}, {{token}}, ejemplos JSON)
│   │   └── pruebas_api.http               # Casos de prueba HTTP listos para ejecutar
│   └── src/
│       ├── app.js                         # Middlewares globales, rutas /api y Swagger /api-docs
│       ├── config/                        # env.js (multi-ambiente), db.js (pool MySQL2), swagger.js
│       ├── middlewares/                   # auth, optionalAuth, role, rateLimit y errorHandler
│       ├── models/                        # Capa de acceso a datos (SOLO SQL parametrizado)
│       ├── services/                      # Reglas de negocio y transacciones ACID
│       ├── controllers/                   # Capa HTTP (req/res con JSON uniforme)
│       ├── routes/                        # Enrutadores modulares por dominio
│       └── utils/                         # apiResponse, password (bcrypt), jwt y generador de guías
│
├── frontend/                              # Aplicación SPA React 18 + Vite + Tailwind CSS
│   ├── .env.example                       # Configuración de VITE_API_URL (/api en dev o URL prod)
│   ├── index.html
│   ├── vite.config.js                     # Servidor :5173 + proxy '/api' + entorno Vitest jsdom
│   ├── tailwind.config.js
│   ├── public/assets/                     # Recursos gráficos estáticos servidos en /assets/*
│   └── src/
│       ├── __tests__/                     # Suite unitaria modular (Vitest + Testing Library)
│       ├── components/                    # common/ (ProtectedRoute, SessionNoticeBanner), admin/, cart/, home/, product/
│       ├── context/                       # AuthContext.jsx (exp timer + avisos) y CartContext.jsx
│       ├── hooks/                         # useAuth, useCart, useProducts, useCategories, useCarousel
│       ├── pages/                         # Home, Category, ProductDetail, Login, Register, Account, Checkout, Legal, Admin, 404
│       ├── services/                      # apiClient (Bearer + 401/403) + servicios por entidad
│       └── utils/                         # formatCurrency, cn, jwt, ScrollToTop
│
├── docs/
│   └── AMBIENTES_Y_DESPLIEGUE.md          # Matriz de ambientes (dev/test/prod), variables, npm test y build
├── package.json                           # Orquestador raíz (`npm test` y `npm run build`)
├── orquestacion.md                        # Gobierno de arquitectura y fronteras WebArchitect-AI
└── readme.md                              # Documentación general del Monorepo
```

---

## ⚙️ Instalación y Puesta en Marcha Local

### Prerrequisitos
* **Node.js** v18+ (recomendado v20+) y `npm`
* **MySQL Server** 8.0 / 8.4 activo localmente (el esquema `gl_hazlo_tuyo` se crea automáticamente desde cero en el paso 2)

### 1. Clonar el repositorio
```bash
git clone https://github.com/giovach0918/gl_hazlo_tuyo_page.git
cd gl_hazlo_tuyo_page
```

### 2. Preparar la Base de Datos MySQL desde Cero (`database/`)
Ejecuta en orden sobre tu instancia local de MySQL (compatible con una máquina limpia o con una instancia existente gracias a sentencias idempotentes):
```bash
# 2.1 Crear la BD `gl_hazlo_tuyo` y las 5 tablas base iniciales (clean clone)
mysql -u root -p < database/00_schema_base_gl_hazlo_tuyo.sql

# 2.2 Aplicar evolución de esquema, claves foráneas, restricciones CHECK e índices
mysql -u root -p gl_hazlo_tuyo < database/01_migracion_gl_hazlo_tuyo.sql

# 2.3 Cargar catálogo inicial (4 categorías, 12 productos, cupones de campaña y usuario admin)
mysql -u root -p gl_hazlo_tuyo < database/02_seed_gl_hazlo_tuyo.sql

# 2.4 Aplicar evolución Nivel 2 (suspensión sin pérdida, rol despachador, lockout login y libreta multi-dirección)
mysql -u root -p gl_hazlo_tuyo < database/03_migracion_seguridad_operacion.sql
```

### 3. Configurar e iniciar el Backend (`backend/` en `:3000`)
```bash
cd backend
cp .env.example .env
# Edita backend/.env con tu DB_PASSWORD local y un JWT_SECRET seguro (mín. 32 caracteres)
npm install
npm run dev
```
* **Healthcheck:** `http://localhost:3000/api/health`
* **Swagger UI interactivo:** `http://localhost:3000/api-docs` (`http://localhost:3000/api-docs.json`)
* **Colección Postman v2.1:** importa `backend/docs/postman_collection.json` en Postman (`{{baseUrl}}`, `{{token}}`, `{{codigoGuia}}`)

### 4. Configurar e iniciar el Frontend (`frontend/` en `:5173`)
En una segunda terminal:
```bash
cd frontend
npm install
npm run dev
```
* **Tienda Web:** `http://localhost:5173`
* **Build de producción:** `npm run build` desde la raíz (o `cd frontend && npm run build`, genera `frontend/dist/`)

### 5. Ejecutar Pruebas Unitarias y Consultar Ambientes (`dev` · `test` · `prod`)
```bash
# Desde la raíz del monorepo: ejecuta las 39 pruebas unitarias (Backend + Frontend)
npm test

# O por capa independiente:
npm run test:backend
npm run test:frontend
```
Consulta la matriz completa de variables por entorno y checklist de despliegue en [docs/AMBIENTES_Y_DESPLIEGUE.md](docs/AMBIENTES_Y_DESPLIEGUE.md).

---

## 🔗 Resumen de Módulos de la API REST (`/api`)

| Recurso | Rutas Principales | Acceso |
| :--- | :--- | :--- |
| **Salud y Docs** | `GET /api/health` · `GET /api-docs` · `GET /api-docs.json` | Público |
| **Autenticación** | `POST /api/auth/registro` · `POST /api/auth/login` · `GET /api/auth/perfil` | Público / JWT |
| **Clientes y Direcciones** | `GET/PUT /api/clientes/perfil` · `PUT /api/clientes/password` · `CRUD /api/clientes/direcciones` · `GET /api/clientes` · `PATCH /api/clientes/:id/{estado,rol,desbloquear-login}` | JWT / `admin` |
| **Categorías** | `GET /api/categorias` · `GET /api/categorias/:identificador` · `POST/PUT/DELETE /api/categorias` | Público / `admin` |
| **Productos** | `GET /api/productos` · `GET /api/productos/slug/:slug` · `GET /api/productos/sku/:sku` · `POST/PUT/DELETE /api/productos` | Público / `admin` |
| **Cupones** | `GET /api/cupones/activos` · `POST /api/cupones/validar` · `GET/POST/PUT/DELETE /api/cupones` | `optionalAuth` / `admin` |
| **Pedidos y Logística** | `POST /api/pedidos` · `GET /api/pedidos/mis-pedidos` · `GET /api/pedidos/:id` · `GET /api/pedidos/rastreo/:codigoGuia` · `GET/PATCH /api/pedidos` | `optionalAuth` / JWT / Público / `despachador` / `admin` |
| **Newsletter** | `POST /api/newsletter/suscribir` · `POST /api/newsletter/desuscribir` · `GET /api/newsletter` | Público / `admin` |

Consulta el detalle completo de parámetros, encabezados y respuestas JSON en [backend/docs/API_DOCUMENTATION.md](backend/docs/API_DOCUMENTATION.md) o importa directamente [backend/docs/postman_collection.json](backend/docs/postman_collection.json).

---

## 👨‍💻 Metodología WebArchitect-AI
Desarrollado bajo separación estricta de responsabilidades por capas y compuertas de calidad (QA Gates):
* **Equipo Datos & Backend:** Agente DBA / SQL · Agente Seguridad & Core · Agente API & Dominio · Agente Documentación API.
* **Equipo Frontend:** Agente React JSX · Agente Tailwind UI · Agente React State & Hooks.
* **Gobierno Técnico:** Agente Auditor QA (auditoría de fronteras, seguridad, transacciones y pruebas End-to-End).

---

## 📄 Licencia
© 2026 **GL Hazlo Tuyo**. Todos los derechos reservados.
