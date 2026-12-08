# Documentación Oficial de la API REST — GL Hazlo Tuyo

**Base URL (Desarrollo):** `http://localhost:3000/api`  
**Swagger Interactivo (OpenAPI 3.0):** `http://localhost:3000/api-docs` (`http://localhost:3000/api-docs.json`)  
**Colección Postman v2.1:** `backend/docs/postman_collection.json` (`{{baseUrl}}`, `{{token}}`, `{{codigoGuia}}`)  
**Base de Datos:** MySQL 8.4 (`gl_hazlo_tuyo`)

---

## 1. Contrato Uniforme de Respuestas JSON

Todos los endpoints devuelven un objeto JSON uniforme y convierten todos los campos `TINYINT(1)` de MySQL a booleanos reales de JavaScript (`true` / `false`):

- **Éxito (`2xx`):**
  ```json
  {
    "ok": true,
    "message": "Descripción legible del resultado",
    "data": {}
  }
  ```
- **Error (`4xx` / `5xx`):**
  ```json
  {
    "ok": false,
    "message": "Mensaje principal del error",
    "errors": ["Detalle de validación opcional"]
  }
  ```
- **Garantías de seguridad:**
  - Ningún endpoint devuelve jamás `password_hash`.
  - Los endpoints públicos de cupones (`/api/cupones/activos` y `/api/cupones/validar`) jamás exponen `usos_actuales` ni `usos_maximos`.
  - Cuando `NODE_ENV=production`, jamás se exponen trazas de pila (`stack`) ni errores internos SQL.
  - Precios, subtotales, stock, `codigo_guia` y descuentos se calculan **100 % en el servidor** dentro de transacciones SQL con `SELECT ... FOR UPDATE`.

---

## 2. Catálogo de Endpoints

### Sistema
| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Público | Verifica estado del servidor y conexión activa con MySQL. |

### Autenticación (`/api/auth`)
| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/registro` | Público (Rate-Limit IP) | Ruta oficial de registro (`rol = 'cliente'`, `activo = true`, `descuento_bienvenida_usado = false`), crea dirección principal `'Casa'` si se envía `direccion` y devuelve `{ token, cliente }`. *(Alias temporal: `POST /api/auth/register`)* |
| `POST` | `/api/auth/login` | Público (Rate-Limit IP + Lockout 5 intentos) | Autentica con `{ correo, password }` y devuelve `{ token, cliente }`. Rechaza cuentas suspendidas (`403`) y bloquea temporalmente por 15 min tras 5 fallos (`429`). |
| `GET` | `/api/auth/perfil` | `Bearer JWT` | Ruta oficial que obtiene el perfil actualizado del usuario autenticado (verificando en tiempo real `activo = true` y `rol`). *(Alias temporal: `GET /api/auth/me`)* |

### Clientes y Libreta de Direcciones (`/api/clientes`)
| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/clientes/perfil` | `Bearer JWT` | Consulta el perfil del cliente autenticado y su beneficio de bienvenida. |
| `PUT` | `/api/clientes/perfil` | `Bearer JWT` | Actualiza `nombres`, `apellidos`, `telefono`, `direccion`, `acepta_novedades`. |
| `PUT` | `/api/clientes/password` | `Bearer JWT` | Cambia la contraseña validando `password_actual` y aplicando `bcrypt` (`salt rounds = 10`). |
| `GET` | `/api/clientes/mis-pedidos` | `Bearer JWT` | Lista el historial de pedidos del cliente autenticado con sus ítems. |
| `GET` | `/api/clientes/direcciones` | `Bearer JWT` | Lista la libreta multi-dirección del cliente (`Casa`, `Oficina`, `Otro`) ordenada por `es_principal`. |
| `POST` | `/api/clientes/direcciones` | `Bearer JWT` | Crea una dirección guardada (máx. 10 por cliente) y sincroniza la principal. |
| `PUT` | `/api/clientes/direcciones/:idDireccion` | `Bearer JWT` | Edita una dirección propia del cliente autenticado. |
| `PATCH` | `/api/clientes/direcciones/:idDireccion/principal` | `Bearer JWT` | Marca una dirección propia como `es_principal = true`. |
| `DELETE` | `/api/clientes/direcciones/:idDireccion` | `Bearer JWT` | Elimina una dirección propia (si era principal, promueve automáticamente la siguiente). |
| `GET` | `/api/clientes` | `Admin JWT` | Lista todas las cuentas registradas con su estado (`activo`, `rol`, `login_bloqueado`) sin `password_hash`. |
| `PATCH` | `/api/clientes/:id/estado` | `Admin JWT` | Suspende (`activo: false`, `motivo_suspension`) o reactiva (`activo: true`) una cuenta **sin perder su historial de pedidos**, revocando de inmediato el acceso de cualquier JWT emitido previamente. |
| `PATCH` | `/api/clientes/:id/rol` | `Admin JWT` | Asigna rol `cliente`, `despachador` o `admin` (con protección del último administrador activo). |
| `PATCH` | `/api/clientes/:id/desbloquear-login` | `Admin JWT` | Restablece el contador `intentos_fallidos_login` y `bloqueado_hasta` de una cuenta bloqueada. |

### Categorías (`/api/categorias`)
| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categorias` | Público | Lista las categorías con `total_productos`. |
| `GET` | `/api/categorias/:identificador` | Público | Obtiene una categoría por `id_categoria` numérico o `slug` (ej. `masajeadores`). |
| `POST` | `/api/categorias` | `Admin JWT` | Crea una nueva categoría. |
| `PUT` | `/api/categorias/:id` | `Admin JWT` | Actualiza una categoría existente. |
| `DELETE` | `/api/categorias/:id` | `Admin JWT` | Elimina una categoría sin productos asociados (`409` si está referenciada). |

### Productos (`/api/productos`)
| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/productos` | Público | Lista productos. Filtros query opcionales: `?categoria=masajeadores`, `?destacado=true`, `?busqueda=termo`. |
| `GET` | `/api/productos/sku/:sku` | Público | Obtiene un producto consultando estrictamente por `sku_producto` (ej. `GL-FACIAL-AY1688`). Responde `404` JSON si no existe. |
| `GET` | `/api/productos/slug/:slug` | Público | Obtiene un producto consultando estrictamente por `slug` (ej. `ay1688`). Responde `404` JSON si no existe. |
| `GET` | `/api/productos/:identificador` | Público | Ruta comodín compatible que resuelve por `sku_producto` o `slug`. |
| `POST` | `/api/productos` | `Admin JWT` | Crea un nuevo producto. |
| `PUT` | `/api/productos/:sku` | `Admin JWT` | Actualiza un producto por `sku_producto`. |
| `DELETE` | `/api/productos/:sku` | `Admin JWT` | Elimina un producto no referenciado en pedidos (`409` si tiene ventas históricas). |

### Cupones (`/api/cupones`)
| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/cupones/activos` | Opcional (`Bearer`) | Lista cupones activos vigentes sin exponer `usos_actuales` ni `usos_maximos`. Invitado: solo `solo_registrados = false`; Autenticado: todos los vigentes. |
| `POST` | `/api/cupones/validar` | Opcional (`Bearer`) | Valida vigencia, usos, monto mínimo y restricción `solo_registrados`. Informa qué descuento ganará en checkout. |
| `GET` | `/api/cupones` | `Admin JWT` | Lista todos los cupones configurados (incluye métricas de usos para administración). |
| `POST` | `/api/cupones` | `Admin JWT` | Crea un cupón de descuento. |
| `PUT` | `/api/cupones/:id` | `Admin JWT` | Actualiza un cupón existente. |
| `DELETE` | `/api/cupones/:id` | `Admin JWT` | Elimina un cupón. |

### Pedidos (`/api/pedidos`)
| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/pedidos` | Opcional (`Bearer`) | Crea un pedido transaccional (`SELECT ... FOR UPDATE`), acepta `id_direccion` opcional para clientes autenticados, valida y descuenta stock, calcula descuentos y genera `codigo_guia` (`GL-XXXXXX`). |
| `GET` | `/api/pedidos/rastreo/:codigoGuia` | Público | Consulta estado logístico, resumen e historial del pedido por guía sin exponer PII sensible. |
| `GET` | `/api/pedidos/mis-pedidos` | `Bearer JWT` | Historial de pedidos del cliente autenticado. |
| `GET` | `/api/pedidos/:id` | `Bearer JWT` | Detalle completo de un pedido (propietario, `admin` o `despachador`). |
| `GET` | `/api/pedidos` | `Admin / Despachador JWT` | Lista global de pedidos (soporta `?estado=Pendiente`). |
| `PATCH` | `/api/pedidos/:id/estado` | `Admin / Despachador JWT` | Avanza estado logístico (`Pendiente`, `Confirmado`, `En Preparación`, `Enviado`, `Entregado`). El paso a `Cancelado` (con reversión de stock) es exclusivo de `admin`. |

### Newsletter (`/api/newsletter`)
| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/newsletter/suscribir` | Público | Suscribe o reactiva un correo en `suscriptor_newsletter` (alias `POST /api/newsletter`). |
| `POST` | `/api/newsletter/desuscribir` | Público | Desactiva la suscripción de un correo (`activo = false`). |
| `GET` | `/api/newsletter` | `Admin JWT` | Lista todos los suscriptores registrados. |

---

## 3. Reglas de Descuento en `POST /api/pedidos` (No Acumulables)

1. **Compra como Invitado (sin token JWT -> `id_cliente = null`):**
   - Exige `nombre_destinatario`, `documento_destinatario`, `telefono_contacto`, `correo_contacto` y `direccion_envio`.
   - **No aplica** el 10 % de primera compra.
   - Permite cupones vigentes donde `solo_registrados = false` (ej. `INVITADO8`, `PROMO5`). Rechaza con `403` cupones exclusivos (`VIP15`).
2. **Cliente Registrado en su 1.ª Compra (`descuento_bienvenida_usado === false`):**
   - **Sin cupón:** aplica **10 % automático** (`tipo_descuento = 'primera_compra'`) y marca `descuento_bienvenida_usado = true`.
   - **Con cupón `> 10 %` (ej. `VIP15`):** aplica el cupón (`tipo_descuento = 'cupon'`), incrementa `usos_actuales` y **conserva `descuento_bienvenida_usado = false`**.
   - **Con cupón `<= 10 %` (ej. `PROMO5`):** prevalece el **10 % de primera compra** (`tipo_descuento = 'primera_compra'`), marca `descuento_bienvenida_usado = true` y **no consume** el cupón.
3. **Cliente Registrado desde su 2.ª Compra (`descuento_bienvenida_usado === true`):**
   - No recibe 10 % automático; puede aplicar cualquier cupón vigente (público o `solo_registrados = true`).
