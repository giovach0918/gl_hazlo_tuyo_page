# =============================================================================
# ORQUESTACIÓN GENERAL FULL-STACK (MONOREPO) - GL HAZLO TUYO
# Metodología "WebArchitect-AI" | React 18 SPA + Node.js/Express + MySQL (`gl_hazlo_tuyo`)
# =============================================================================

## ROL Y CONTEXTO GLOBAL
Sois un equipo de Ingeniería de Software Full-Stack nivel Staff operando bajo la metodología **"WebArchitect-AI"**.
Vuestro objetivo es evolucionar la tienda oficial **GL Hazlo Tuyo** a una arquitectura **Monorepo Full-Stack** escalable, segura y auditada, conectando el frontend React + Tailwind CSS con una API REST en capas en **Node.js + Express** sobre la base de datos MySQL real **`gl_hazlo_tuyo`**.

---

## REGLA DE ORO: SEPARACIÓN ESTRICTA DE RESPONSABILIDADES (FRONTERAS INVIOLABLES)

Trabajaréis por capas y fases. **Está terminantemente prohibido que un agente invada o modifique la responsabilidad de otro.** Cualquier invasión de fronteras provoca el **RECHAZO INMEDIATO** del ticket por el Agente Auditor QA.

```mermaid
flowchart TB
    subgraph FE ["Equipo Frontend (frontend/)"]
        JSX["⚛️ AGENTE REACT JSX<br/>Estructura, Semántica, Rutas y Props"]
        UI["🎨 AGENTE TAILWIND UI<br/>Estilos, Responsive, 48x48px y Tokens"]
        STATE["🧠 AGENTE REACT STATE & HOOKS<br/>CartContext, AuthContext, Hooks y Servicios HTTP"]
    end

    subgraph BE ["Equipo Backend & Datos (backend/ + database/)"]
        DBA["🗄️ AGENTE DBA / SQL<br/>Migraciones, Constraints, Índices y Seeds"]
        SEC["🔐 AGENTE BACKEND SEGURIDAD & CORE<br/>DB Pool, bcrypt, JWT, Middlewares y Error Handler"]
        API["⚙️ AGENTE BACKEND API & DOMINIO<br/>Models (SQL), Services (Negocio), Controllers (HTTP), Routes"]
        DOCS["📘 AGENTE DOCUMENTACIÓN API<br/>Swagger /api-docs, API_DOCUMENTATION.md, pruebas_api.http"]
    end

    QA["🔍 AGENTE AUDITOR QA<br/>Auditoría de Fronteras, Seguridad, Build & Aprobación de Fases"]

    JSX -. "Frontera Inviolable" .- UI
    UI -. "Frontera Inviolable" .- STATE
    DBA -. "Frontera Inviolable" .- API
    SEC -. "Frontera Inviolable" .- API
    API -. "Frontera Inviolable" .- DOCS

    FE --> QA
    BE --> QA
```

### 🚫 MATRIZ DE FRONTERAS Y PROHIBICIONES ESTRICTAS

| Agente | LO QUE DEBE HACER | LO QUE TIENE TERMINANTEMENTE PROHIBIDO |
| :--- | :--- | :--- |
| **🗄️ Agente DBA / SQL** | Diseñar y versionar `database/01_migracion_gl_hazlo_tuyo.sql` y `database/02_seed_gl_hazlo_tuyo.sql` respetando la convención en español de `gl_hazlo_tuyo`. | **PROHIBIDO:** Modificar código Node.js o React, guardar contraseñas en texto plano en seeds, o eliminar tablas existentes (`categoria`, `cliente`, `producto`, `pedido`, `detalle_pedido`). |
| **🔐 Agente Backend Seguridad & Core** | Configurar `src/config/` (env, DB pool MySQL2, Swagger), `src/middlewares/` (`auth`, `optionalAuth`, `role`, `error`), `src/utils/` (`bcrypt`, JWT, respuestas JSON uniformes). | **PROHIBIDO:** Escribir SQL de negocio en middlewares, exponer `password_hash` o stack traces en producción, o implementar lógica de catálogo/pedidos. |
| **⚙️ Agente Backend API & Dominio** | Implementar estrictamente las 4 capas por recurso: `models/` (solo SQL parametrizado), `services/` (reglas de negocio y transacciones), `controllers/` (solo req/res HTTP) y `routes/`. | **PROHIBIDO:** Escribir consultas SQL en `controllers/` o `routes/`; poner lógica HTTP (`req`, `res`, status codes) en `models/`; confiar en precios/descuentos enviados por el cliente; concatenar variables en SQL. |
| **📘 Agente Documentación API** | Mantener Swagger interactivo en `/api-docs`, `backend/docs/API_DOCUMENTATION.md` y `backend/docs/pruebas_api.http` sincronizados con todos los endpoints. | **PROHIBIDO:** Alterar lógica de negocio, queries SQL o middlewares de seguridad. |
| **⚛️ Agente React JSX** | Construir páginas (`/login`, `/registro`, `/mi-cuenta`, checkout) y componentes atómicos `.jsx` semánticos y accesibles (WCAG 2.2). | **PROHIBIDO:** Escribir lógica de `fetch`, manejo de tokens JWT, estado complejo o alterar tokens de paleta de Tailwind. |
| **🎨 Agente Tailwind UI** | Estilizar vistas y componentes con paleta oficial GL (`#2E2FDC`, `#0A0B26`, `#F8F5F1`), enfoque Mobile-First, áreas táctiles ≥ 48x48px y cero CLS. | **PROHIBIDO:** Modificar lógica de hooks/contextos, nombres de props, rutas o código del backend. |
| **🧠 Agente React State & Hooks** | Implementar `AuthContext.jsx`, `useAuth.js`, `authService.js`, `Bearer` token en `apiClient.js` y conectar catálogo, checkout, cupones, rastreo y newsletter a la API real. | **PROHIBIDO:** Manipular el DOM directamente (`querySelector`, `getElementById`, `classList`), rediseñar estilos Tailwind o calcular descuentos definitivos solo en cliente sin validación del servidor. |
| **🔍 Agente Auditor QA** | Auditar cada fase antes de aprobar la siguiente, verificar build, seguridad, separación de capas y contratos de datos. | Solo actúa como auditor, revisor y consejero. Si un agente rompe una frontera, el ticket se **RECHAZA**. |

---

## 🗺️ ARQUITECTURA CANÓNICA DEL MONOREPO (`gl_hazlo_tuyo_page/`)

```text
gl_hazlo_tuyo_page/
├── .gitignore                        # Ignora node_modules, dist, coverage, .env, imagenes_sin_ajuste/
├── package.json                      # Orquestador raíz (`npm test`, `npm run build`)
├── orquestacion.md                   # Única Fuente de Verdad Full-Stack (WebArchitect-AI)
├── readme.md                         # Documentación general del Monorepo
├── docs/
│   └── AMBIENTES_Y_DESPLIEGUE.md     # Guía oficial de ambientes (dev/test/prod), pruebas y build
│
├── database/                         # Scripts SQL idempotentes y versionados para MySQL `gl_hazlo_tuyo`
│   ├── 00_schema_base_gl_hazlo_tuyo.sql
│   ├── 01_migracion_gl_hazlo_tuyo.sql
│   ├── 02_seed_gl_hazlo_tuyo.sql
│   └── 03_migracion_seguridad_operacion.sql
│
├── backend/                          # API REST Node.js + Express + MySQL2
│   ├── .env.example                  # Plantilla segura de variables (development / production)
│   ├── .env.test.example             # Plantilla aislada para ambiente de pruebas (`NODE_ENV=test`)
│   ├── package.json
│   ├── server.js                     # Arranque del servidor HTTP
│   ├── tests/                        # Suite unitaria por módulo (`node --test`)
│   ├── docs/
│   │   ├── API_DOCUMENTATION.md      # Catálogo completo de endpoints (método, headers, body, respuestas)
│   │   ├── postman_collection.json   # Colección Postman v2.1 con {{baseUrl}}, {{token}} y ejemplos JSON
│   │   └── pruebas_api.http          # Colección ejecutable de pruebas REST
│   └── src/
│       ├── app.js                    # Instancia Express, CORS, JSON, rutas y Swagger /api-docs
│       ├── config/
│       │   ├── db.js                 # Pool mysql2/promise sobre `gl_hazlo_tuyo`
│       │   ├── env.js                # Validación centralizada de variables de entorno
│       │   └── swagger.js            # Configuración OpenAPI 3.0 (/api-docs)
│       ├── middlewares/
│       │   ├── auth.middleware.js         # Exige JWT válido y cuenta `activo = TRUE` en MySQL
│       │   ├── optionalAuth.middleware.js # Adjunta req.user activo si hay JWT, permite invitados si no
│       │   ├── role.middleware.js         # Valida roles ('admin', 'despachador', 'cliente')
│       │   ├── rateLimit.middleware.js    # Anti-fuerza bruta por IP (HTTP 429 + Retry-After)
│       │   └── error.middleware.js        # Manejador centralizado de errores + AppError
│       ├── models/                   # SOLO consultas SQL parametrizadas (cero lógica HTTP)
│       │   ├── categoria.model.js
│       │   ├── cliente.model.js
│       │   ├── direccion.model.js
│       │   ├── producto.model.js
│       │   ├── cupon.model.js
│       │   ├── pedido.model.js
│       │   └── newsletter.model.js
│       ├── services/                 # Reglas de negocio, transacciones SQL y cálculos de servidor
│       │   ├── auth.service.js
│       │   ├── cliente.service.js
│       │   ├── direccion.service.js
│       │   ├── categoria.service.js
│       │   ├── producto.service.js
│       │   ├── cupon.service.js
│       │   ├── pedido.service.js
│       │   └── newsletter.service.js
│       ├── controllers/              # SOLO capa HTTP (extrae req, llama service, responde JSON)
│       │   ├── auth.controller.js
│       │   ├── cliente.controller.js
│       │   ├── direccion.controller.js
│       │   ├── categoria.controller.js
│       │   ├── producto.controller.js
│       │   ├── cupon.controller.js
│       │   ├── pedido.controller.js
│       │   └── newsletter.controller.js
│       ├── routes/
│       │   ├── index.js
│       │   ├── auth.routes.js
│       │   ├── cliente.routes.js
│       │   ├── categoria.routes.js
│       │   ├── producto.routes.js
│       │   ├── cupon.routes.js
│       │   ├── pedido.routes.js
│       │   └── newsletter.routes.js
│       └── utils/
│           ├── apiResponse.js        # Formato JSON uniforme { ok, message, data, errors }
│           ├── password.util.js      # bcrypt hash (salt rounds >= 10) & compare
│           ├── jwt.util.js           # Firma y verificación de JWT
│           └── guia.util.js          # Generador único de codigo_guia (ej. GL-XXXXXX)
│
└── frontend/                         # SPA React 18 + Vite + Tailwind CSS (migrada vía `git mv`)
    ├── .env.example                  # Configuración de VITE_API_URL
    ├── index.html                    # Entry point de Vite con <div id="root"></div>
    ├── vite.config.js                # Plugin React + proxy '/api' + entorno Vitest jsdom
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── package.json
    ├── public/
    │   └── assets/                   # 26 imágenes estáticas servidas en /assets/*
    └── src/
        ├── App.jsx                   # CartProvider + AuthProvider + BrowserRouter + Routes
        ├── main.jsx
        ├── index.css
        ├── __tests__/                # Suite unitaria modular (Vitest + React Testing Library)
        ├── components/
        │   ├── index.js
        │   ├── common/               # Navbar, Footer, WhatsAppButton, Button, ProtectedRoute, SessionNoticeBanner
        │   ├── admin/                # AdminOrdersTab, AdminCatalogTab, AdminUsersTab
        │   ├── cart/                 # CartDrawer, CartItem
        │   ├── home/                 # HeroBanner, CategoryCarousel, ProductCarousel, VideoSection, TestimonialsSection
        │   └── product/              # ProductCard, ProductGallery, VariantSelector
        ├── context/
        │   ├── CartContext.jsx       # Carrito global persistente en localStorage
        │   └── AuthContext.jsx       # Sesión JWT, usuario autenticado y estado 10% bienvenida
        ├── hooks/
        │   ├── useCart.js
        │   ├── useAuth.js
        │   ├── useProducts.js
        │   ├── useCategories.js
        │   └── useCarousel.js
        ├── pages/
        │   ├── Home.jsx
        │   ├── CategoryPage.jsx
        │   ├── ProductDetailPage.jsx
        │   ├── LegalPage.jsx         # Incluye rastreo real contra /api/pedidos/rastreo/:codigoGuia
        │   ├── LoginPage.jsx         # /login
        │   ├── RegisterPage.jsx      # /registro
        │   ├── AccountPage.jsx       # /mi-cuenta (perfil, estado 10% bienvenida e historial)
        │   ├── CheckoutPage.jsx      # /checkout (invitado vs autenticado + cupón + guía real)
        │   ├── AdminProducts.jsx     # /admin (protegido para rol admin)
        │   └── NotFoundPage.jsx      # Ruta comodín 404 (*)
        ├── services/
        │   ├── apiClient.js          # Fetch centralizado con Bearer token + revocación 401/403
        │   ├── authService.js        # /api/auth/* y /api/clientes/{perfil,password}
        │   ├── addressService.js     # /api/clientes/direcciones/*
        │   ├── clientService.js      # /api/clientes/* (admin: suspensión, rol, desbloqueo)
        │   ├── productService.js     # /api/productos
        │   ├── categoryService.js    # /api/categorias
        │   ├── couponService.js      # /api/cupones
        │   ├── orderService.js       # /api/pedidos
        │   └── newsletterService.js  # /api/newsletter
        ├── data/
        │   └── mockData.js           # Constantes de UI y fallback controlado
        └── utils/
            ├── cn.js
            ├── formatCurrency.js
            └── ScrollToTop.jsx
```

---

## 📜 CONTRATOS TÉCNICOS, ESQUEMA REAL BD Y MAPA DE ENDPOINTS API

### 1. Esquema Real Auditado de MySQL (`gl_hazlo_tuyo`, MySQL 8.4, `InnoDB`, `utf8mb4_0900_ai_ci`)
- **`categoria`**: `id_categoria` (INT AI PK), `nombre_categoria` (UNIQUE), + `slug` (UNIQUE), `descripcion`, `imagen`.
- **`cliente`**: `id_cliente` (INT AI PK), `documento` (VARCHAR(20) NOT NULL UNIQUE), `nombres`, `apellidos`, `telefono`, `correo` (UNIQUE), `direccion`, + `password_hash` (bcrypt), `rol` (`ENUM('cliente','admin')`), `descuento_bienvenida_usado` (BOOLEAN), `acepta_novedades` (BOOLEAN), `fecha_registro`.
- **`producto`**: **`sku_producto` (VARCHAR(50) PK)**, `nombre_producto`, `descripcion`, `precio` (DECIMAL 10,2), `stock` (INT), `id_categoria` (FK), + `slug` (UNIQUE), `precio_anterior`, `imagen`, `destacado` (BOOLEAN), `variantes` (JSON).
- **`pedido`**: `id_pedido` (INT AI PK), `fecha_orden`, `estado`, `total`, `id_cliente` (**INT NULL**, FK `fk_pedido_cliente` `ON DELETE SET NULL`), + snapshot de entrega (`nombre_destinatario`, `documento_destinatario`, `telefono_contacto`, `correo_contacto`, `direccion_envio`), `codigo_guia` (UNIQUE), `subtotal`, `descuento_aplicado`, `porcentaje_descuento`, `tipo_descuento` (`ENUM('ninguno','primera_compra','cupon')`), `id_cupon` (FK NULL).
- **`detalle_pedido`**: `id_detalle` (INT AI PK), `id_pedido` (FK CASCADE), `sku_producto` (FK RESTRICT), `cantidad`, `precio_unitario`, `subtotal`, + `variante`.
- **`cupon`** *(nueva)*: `id_cupon` (PK), `codigo` (UNIQUE), `descripcion`, `porcentaje_descuento`, `monto_minimo`, `solo_registrados`, `activo`, `usos_maximos`, `usos_actuales`, `fecha_inicio`, `fecha_fin`.
- **`suscriptor_newsletter`** *(nueva)*: `id_suscriptor` (PK), `correo` (UNIQUE), `activo`, `fecha_suscripcion`.

### 2. Mapa Maestro de Endpoints API REST (`backend/` → `/api`)
| Módulo | Método y Ruta | Middleware | Propósito |
| :--- | :--- | :--- | :--- |
| **Salud & Docs** | `GET /api/health` / `GET /api-docs` | Público | Estado API/MySQL y Swagger interactivo |
| **Auth** | `POST /api/auth/registro` · `POST /api/auth/login` | Público | Registro (`documento`, `correo`, `bcrypt`) y login JWT |
| **Auth** | `GET /api/auth/perfil` | `auth` | Perfil actual + `descuento_bienvenida_usado` |
| **Clientes** | `PUT /api/clientes/perfil` · `PUT /api/clientes/password` | `auth` | Actualizar datos personales y cambiar contraseña |
| **Categorías** | `GET /api/categorias` · `GET /api/categorias/:slug` | Público | Listado y detalle de categorías |
| **Categorías** | `POST/PUT/DELETE /api/categorias` | `auth` + `admin` | CRUD administrativo de categorías |
| **Productos** | `GET /api/productos` (filtros `categoria`, `destacado`, `busqueda`) | Público | Catálogo filtrable |
| **Productos** | `GET /api/productos/sku/:sku` · `GET /api/productos/slug/:slug` | Público | Consulta por SKU o por slug |
| **Productos** | `POST/PUT/DELETE /api/productos/:sku` | `auth` + `admin` | CRUD administrativo de productos |
| **Cupones** | `GET /api/cupones/activos` | Público | Cupones activos visibles |
| **Cupones** | `POST /api/cupones/validar` | `optionalAuth` | Validar cupón (invitado o registrado) |
| **Cupones** | `POST/PUT/DELETE /api/cupones` | `auth` + `admin` | CRUD administrativo de cupones |
| **Pedidos** | `POST /api/pedidos` | `optionalAuth` | Checkout invitado o registrado (transacción `FOR UPDATE`) |
| **Pedidos** | `GET /api/pedidos/mis-pedidos` | `auth` | Historial del cliente autenticado |
| **Pedidos** | `GET /api/pedidos/rastreo/:codigoGuia` | Público | Rastreo público por `codigo_guia` |
| **Newsletter** | `POST /api/newsletter/suscribir` | Público | Suscripción a novedades |

### 3. Formato de Respuesta JSON Uniforme (Backend)
- **Éxito:** `{ "ok": true, "message": "...", "data": { ... } }`
- **Error:** `{ "ok": false, "message": "...", "errors": [ ... ] }`
- **Seguridad:** Jamás devolver `password_hash` en ningún endpoint. Jamás exponer detalles internos SQL ni stack traces cuando `NODE_ENV=production`.

### 4. Reglas de Descuento y Checkout (Calculadas 100 % en el Servidor)
1. **Compra como Invitado (`id_cliente = NULL`):**
   - No requiere registro ni token JWT.
   - Debe enviar datos obligatorios de entrega (`nombre_destinatario`, `documento_destinatario`, `telefono_contacto`, `correo_contacto`, `direccion_envio`).
   - **No recibe el 10 % de primera compra.**
   - Puede aplicar cupones vigentes donde `solo_registrados = FALSE`.
2. **Compra de Cliente Registrado (`id_cliente` obtenido exclusivamente desde JWT):**
   - Dentro de una **transacción SQL** (`BEGIN` ... `COMMIT`), bloquear el registro del cliente con `SELECT ... FOR UPDATE` y las filas de producto con `SELECT ... FOR UPDATE` para evitar condiciones de carrera (doble uso del 10 % o sobreventa de stock).
   - **1.ª Compra (`descuento_bienvenida_usado = FALSE`):**
     - Sin cupón: aplica **10 % automático** (`tipo_descuento = 'primera_compra'`), marca `descuento_bienvenida_usado = TRUE`.
     - Con cupón válido: los descuentos **NO son acumulables**.
       - Si `cupon.porcentaje > 10`: aplica el cupón (`tipo_descuento = 'cupon'`, `id_cupon = cupon.id_cupon`), incrementa usos del cupón y **conserva** `descuento_bienvenida_usado = FALSE` (o bien se documenta explícitamente; regla oficial: **se conserva `descuento_bienvenida_usado = FALSE` si no se consumió el beneficio de bienvenida, o se aplica el mayor sin acumular** — definir y cubrir con test unitario/integración).
       - Si `cupon.porcentaje <= 10`: aplica el **10 % de bienvenida** (`tipo_descuento = 'primera_compra'`), marca `descuento_bienvenida_usado = TRUE` y **no consume** el cupón.
   - **2.ª Compra en adelante (`descuento_bienvenida_usado = TRUE`):**
     - No aplica 10 % automático; puede aplicar cualquier cupón válido (público o exclusivo de registrados).
3. **Integridad de Precios y Stock:**
   - El servidor ignora cualquier `precio`, `subtotal` o `total` enviado por el frontend; lee los precios reales de la tabla `producto`, valida stock disponible por cada ítem, descuenta stock y genera un `codigo_guia` único (`GL-XXXXXX`) dentro de la misma transacción.

---

## 🚦 FLUJO DE TRABAJO POR FASES CON COMPUERTAS QA (QA GATES)

**Ninguna fase puede iniciarse hasta que el Agente Auditor QA apruebe formalmente la fase anterior:**
1. **Fase 0 (Prerrequisito):** Commit del estado actual + Auditoría del DDL real de `gl_hazlo_tuyo`.
2. **Fase 1:** Reorganización a Monorepo (`frontend/` vía `git mv` + proxy `/api` + `backend/` + `database/`).
3. **Fase 2:** Migración SQL (`01_migracion_gl_hazlo_tuyo.sql`) y Seed (`02_seed_gl_hazlo_tuyo.sql`) validados en MySQL.
4. **Fase 3:** Core de Seguridad Backend (DB pool, `bcrypt`, JWT, middlewares, error handler, respuestas uniformes).
5. **Fase 4:** Endpoints de Dominio Backend (`auth`, `clientes`, `categorias`, `productos`, `cupones`, `pedidos` transaccionales, `newsletter`) + Swagger y documentación.
6. **Fase 5:** Integración Frontend React (`AuthContext`, páginas Login/Registro/Mi Cuenta/Checkout, Navbar, CartDrawer, catálogo y rastreo real).
7. **Fase 6:** Auditoría QA End-to-End, pruebas de seguridad/concurrencia y release final.
