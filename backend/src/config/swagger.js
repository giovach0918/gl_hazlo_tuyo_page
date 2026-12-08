const swaggerJsdoc = require('swagger-jsdoc');
const env = require('./env');

const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'GL Hazlo Tuyo - API REST E-Commerce',
    version: '1.0.0',
    description:
      'API REST oficial de GL Hazlo Tuyo (Node.js + Express + MySQL 8.4). Soporta catálogo real, autenticación JWT, checkout transaccional de invitados y clientes registrados con regla de 10 % en primera compra no acumulable con cupones, rastreo por guía, CRUD administrativo y newsletter.',
  },
  servers: [
    {
      url: `http://localhost:${env.port}`,
      description: 'Servidor local de desarrollo',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ApiSuccess: {
        type: 'object',
        properties: {
          ok: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Operación exitosa' },
          data: { nullable: true },
        },
      },
      ApiError: {
        type: 'object',
        properties: {
          ok: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Descripción del error' },
          errors: { type: 'array', items: { type: 'string' } },
        },
      },
      Cliente: {
        type: 'object',
        properties: {
          id_cliente: { type: 'integer', example: 2 },
          documento: { type: 'string', example: '1020304050' },
          nombres: { type: 'string', example: 'Laura' },
          apellidos: { type: 'string', example: 'Martínez' },
          telefono: { type: 'string', nullable: true, example: '3001234567' },
          correo: { type: 'string', format: 'email', example: 'laura@ejemplo.com' },
          direccion: { type: 'string', nullable: true, example: 'Cra 15 # 85-20, Bogotá' },
          rol: { type: 'string', enum: ['cliente', 'admin', 'despachador'], example: 'cliente' },
          activo: { type: 'boolean', example: true },
          motivo_suspension: { type: 'string', nullable: true, example: null },
          suspendido_en: { type: 'string', format: 'date-time', nullable: true, example: null },
          intentos_fallidos_login: { type: 'integer', example: 0 },
          login_bloqueado: { type: 'boolean', example: false },
          bloqueado_hasta: { type: 'string', format: 'date-time', nullable: true, example: null },
          descuento_bienvenida_usado: { type: 'boolean', example: false },
          descuento_bienvenida_disponible: { type: 'boolean', example: true },
          acepta_novedades: { type: 'boolean', example: true },
          fecha_registro: { type: 'string', format: 'date-time' },
        },
      },
      DireccionCliente: {
        type: 'object',
        properties: {
          id_direccion: { type: 'integer', example: 1 },
          id_cliente: { type: 'integer', example: 2 },
          etiqueta: { type: 'string', enum: ['Casa', 'Oficina', 'Otro'], example: 'Casa' },
          alias: { type: 'string', nullable: true, example: 'Apto Chapinero' },
          nombre_destinatario: { type: 'string', example: 'Laura Martínez' },
          telefono_contacto: { type: 'string', example: '3001234567' },
          departamento: { type: 'string', example: 'Bogotá D.C.' },
          ciudad: { type: 'string', example: 'Bogotá' },
          direccion_linea: { type: 'string', example: 'Cra 15 # 85-20' },
          referencia: { type: 'string', nullable: true, example: 'Torre 2 Apto 402' },
          es_principal: { type: 'boolean', example: true },
          direccion_formateada: { type: 'string', example: 'Cra 15 # 85-20 (Torre 2 Apto 402) — Bogotá, Bogotá D.C.' },
        },
      },
      DireccionInput: {
        type: 'object',
        required: ['etiqueta', 'departamento', 'ciudad', 'direccion_linea'],
        properties: {
          etiqueta: { type: 'string', enum: ['Casa', 'Oficina', 'Otro'], example: 'Oficina' },
          alias: { type: 'string', nullable: true, example: 'Sede Norte' },
          nombre_destinatario: { type: 'string', example: 'Laura Martínez' },
          telefono_contacto: { type: 'string', example: '3001234567' },
          departamento: { type: 'string', example: 'Bogotá D.C.' },
          ciudad: { type: 'string', example: 'Bogotá' },
          direccion_linea: { type: 'string', example: 'Calle 100 # 19-61' },
          referencia: { type: 'string', nullable: true, example: 'Oficina 604' },
          es_principal: { type: 'boolean', example: true },
        },
      },
      Categoria: {
        type: 'object',
        properties: {
          id_categoria: { type: 'integer', example: 1 },
          nombre_categoria: { type: 'string', example: 'Masajeadores' },
          slug: { type: 'string', example: 'masajeadores' },
          descripcion: { type: 'string', nullable: true },
          imagen: { type: 'string', nullable: true, example: '/assets/cat-masajeadores.jpg' },
          total_productos: { type: 'integer', example: 3 },
        },
      },
      CategoriaInput: {
        type: 'object',
        required: ['nombre_categoria'],
        properties: {
          nombre_categoria: { type: 'string', example: 'Recuperación Deportiva' },
          slug: { type: 'string', example: 'recuperacion-deportiva' },
          descripcion: { type: 'string', nullable: true, example: 'Equipos avanzados de fisioterapia en casa.' },
          imagen: { type: 'string', nullable: true, example: '/assets/cat-masajeadores.jpg' },
        },
      },
      Producto: {
        type: 'object',
        properties: {
          sku_producto: { type: 'string', example: 'GL-FACIAL-AY1688' },
          nombre_producto: { type: 'string', example: 'Masajeador facial y anti-papada (Ref. AY-1688)' },
          slug: { type: 'string', example: 'ay1688' },
          descripcion: { type: 'string', nullable: true },
          precio: { type: 'number', example: 89900 },
          precio_anterior: { type: 'number', nullable: true, example: 120000 },
          imagen: { type: 'string', nullable: true, example: '/assets/prod-facial.jpg' },
          destacado: { type: 'boolean', example: true },
          variantes: { type: 'array', items: { type: 'string' }, example: ['Estándar', 'Blanco Perla'] },
          stock: { type: 'integer', example: 25 },
          id_categoria: { type: 'integer', example: 1 },
          categoria_nombre: { type: 'string', example: 'Masajeadores' },
          categoria_slug: { type: 'string', example: 'masajeadores' },
        },
      },
      ProductoInput: {
        type: 'object',
        required: ['sku_producto', 'nombre_producto', 'slug', 'precio', 'id_categoria'],
        properties: {
          sku_producto: { type: 'string', example: 'GL-COMPRESION-01' },
          nombre_producto: { type: 'string', example: 'Botas de Compresión Neumática' },
          slug: { type: 'string', example: 'botas-compresion-pro' },
          descripcion: { type: 'string', nullable: true, example: 'Recuperación linfática y muscular para piernas.' },
          precio: { type: 'number', example: 249900 },
          precio_anterior: { type: 'number', nullable: true, example: 320000 },
          imagen: { type: 'string', nullable: true, example: '/assets/prod-pistola.jpg' },
          destacado: { type: 'boolean', example: false },
          variantes: { type: 'array', items: { type: 'string' }, example: ['Talla M', 'Talla L'] },
          stock: { type: 'integer', example: 15 },
          id_categoria: { type: 'integer', example: 1 },
        },
      },
      ProductoUpdateInput: {
        type: 'object',
        properties: {
          nombre_producto: { type: 'string', example: 'Botas de Compresión Neumática Pro' },
          slug: { type: 'string', example: 'botas-compresion-pro' },
          descripcion: { type: 'string', nullable: true },
          precio: { type: 'number', example: 239900 },
          precio_anterior: { type: 'number', nullable: true, example: 320000 },
          imagen: { type: 'string', nullable: true },
          destacado: { type: 'boolean', example: true },
          variantes: { type: 'array', items: { type: 'string' } },
          stock: { type: 'integer', example: 20 },
          id_categoria: { type: 'integer', example: 1 },
        },
      },
      Cupon: {
        type: 'object',
        properties: {
          id_cupon: { type: 'integer', example: 1 },
          codigo: { type: 'string', example: 'VIP15' },
          descripcion: { type: 'string', nullable: true },
          porcentaje_descuento: { type: 'number', example: 15 },
          monto_minimo: { type: 'number', example: 50000 },
          solo_registrados: { type: 'boolean', example: true },
          activo: { type: 'boolean', example: false },
          usos_maximos: { type: 'integer', nullable: true, example: 100 },
          usos_actuales: { type: 'integer', example: 0 },
          fecha_inicio: { type: 'string', format: 'date-time' },
          fecha_fin: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      CuponInput: {
        type: 'object',
        required: ['codigo', 'porcentaje_descuento'],
        properties: {
          codigo: { type: 'string', example: 'CAMPANA12' },
          descripcion: { type: 'string', nullable: true, example: 'Campaña especial de fin de semana (12 % OFF).' },
          porcentaje_descuento: { type: 'number', example: 12 },
          monto_minimo: { type: 'number', example: 60000 },
          solo_registrados: { type: 'boolean', example: false },
          activo: { type: 'boolean', example: true },
          usos_maximos: { type: 'integer', nullable: true, example: 50 },
          fecha_inicio: { type: 'string', format: 'date-time', nullable: true },
          fecha_fin: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      CrearPedidoInput: {
        type: 'object',
        required: ['items'],
        properties: {
          items: {
            type: 'array',
            items: {
              type: 'object',
              required: ['sku_producto', 'cantidad'],
              properties: {
                sku_producto: { type: 'string', example: 'GL-FACIAL-AY1688' },
                cantidad: { type: 'integer', minimum: 1, example: 1 },
                variante: { type: 'string', example: 'Blanco Perla' },
              },
            },
          },
          id_direccion: {
            type: 'integer',
            nullable: true,
            example: 1,
            description: 'Opcional para clientes autenticados: toma destinatario, teléfono y dirección desde su libreta guardada.',
          },
          nombre_destinatario: { type: 'string', example: 'Carlos Ramírez' },
          documento_destinatario: { type: 'string', example: '1032456789' },
          telefono_contacto: { type: 'string', example: '3109876543' },
          correo_contacto: { type: 'string', format: 'email', example: 'carlos@correo.com' },
          direccion_envio: { type: 'string', example: 'Calle 100 # 19-61 Apto 402, Bogotá' },
          codigo_cupon: { type: 'string', nullable: true, example: 'CAMPANA12' },
        },
      },
      NewsletterInput: {
        type: 'object',
        required: ['correo'],
        properties: {
          correo: { type: 'string', format: 'email', example: 'cliente@ejemplo.com' },
        },
      },
    },
  },
  paths: {
    // ================= SISTEMA =================
    '/api/health': {
      get: {
        tags: ['Sistema'],
        summary: 'Estado del servidor y conexión MySQL',
        responses: { 200: { description: 'Servidor y base de datos operativos' } },
      },
    },

    // ================= AUTENTICACIÓN =================
    '/api/auth/registro': {
      post: {
        tags: ['Autenticación'],
        summary: 'Registro de nuevo cliente (habilita 10 % en primera compra)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['documento', 'nombres', 'apellidos', 'correo', 'password'],
                properties: {
                  documento: { type: 'string', example: '1020304050' },
                  nombres: { type: 'string', example: 'Laura' },
                  apellidos: { type: 'string', example: 'Martínez' },
                  telefono: { type: 'string', example: '3001234567' },
                  correo: { type: 'string', example: 'laura@ejemplo.com' },
                  direccion: { type: 'string', example: 'Cra 15 # 85-20, Bogotá' },
                  password: { type: 'string', example: 'ClaveSegura2026!' },
                  acepta_novedades: { type: 'boolean', example: true },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Cliente registrado con token JWT' },
          400: { description: 'Datos inválidos' },
          409: { description: 'Correo o documento duplicado' },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Autenticación'],
        deprecated: true,
        summary: 'Alias de compatibilidad para POST /api/auth/registro',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['documento', 'nombres', 'apellidos', 'correo', 'password'],
                properties: {
                  documento: { type: 'string', example: '1020304050' },
                  nombres: { type: 'string', example: 'Laura' },
                  apellidos: { type: 'string', example: 'Martínez' },
                  correo: { type: 'string', example: 'laura@ejemplo.com' },
                  password: { type: 'string', example: 'ClaveSegura2026!' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Cliente registrado con token JWT' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Inicio de sesión con correo y contraseña',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['correo', 'password'],
                properties: {
                  correo: { type: 'string', example: 'admin@glhazlotuyo.com' },
                  password: { type: 'string', example: 'AdminGL2026!' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Autenticación exitosa con token JWT' },
          401: { description: 'Credenciales inválidas' },
          403: { description: 'Cuenta suspendida' },
          429: { description: 'Cuenta bloqueada temporalmente o límite por IP excedido' },
        },
      },
    },
    '/api/auth/perfil': {
      get: {
        tags: ['Autenticación'],
        summary: 'Obtiene el perfil actualizado del usuario autenticado y estado del 10 % bienvenida',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Perfil actual' }, 401: { description: 'No autenticado' } },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Autenticación'],
        deprecated: true,
        summary: 'Alias de compatibilidad para GET /api/auth/perfil',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Perfil actual' }, 401: { description: 'No autenticado' } },
      },
    },

    // ================= CLIENTES =================
    '/api/clientes/perfil': {
      get: {
        tags: ['Clientes'],
        summary: 'Consultar perfil propio y estado del 10 % de bienvenida',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Perfil obtenido' }, 401: { description: 'No autenticado' } },
      },
      put: {
        tags: ['Clientes'],
        summary: 'Actualizar datos personales del cliente autenticado',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  nombres: { type: 'string', example: 'Laura Camila' },
                  apellidos: { type: 'string', example: 'Martínez' },
                  telefono: { type: 'string', nullable: true, example: '3001234567' },
                  direccion: { type: 'string', nullable: true, example: 'Cra 15 # 85-20, Bogotá' },
                  acepta_novedades: { type: 'boolean', example: true },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Perfil actualizado' }, 400: { description: 'Datos inválidos' } },
      },
    },
    '/api/clientes/password': {
      put: {
        tags: ['Clientes'],
        summary: 'Cambiar contraseña del cliente autenticado',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['password_actual', 'password_nueva'],
                properties: {
                  password_actual: { type: 'string', example: 'ClaveSegura2026!' },
                  password_nueva: { type: 'string', example: 'NuevaClave2026!' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Contraseña actualizada' }, 401: { description: 'Contraseña actual incorrecta' } },
      },
    },
    '/api/clientes/mis-pedidos': {
      get: {
        tags: ['Clientes'],
        summary: 'Historial de pedidos del cliente autenticado (alias de /api/pedidos/mis-pedidos)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Listado de pedidos del cliente' } },
      },
    },
    '/api/clientes/direcciones': {
      get: {
        tags: ['Clientes'],
        summary: 'Listar todas las direcciones guardadas del cliente autenticado (Casa / Oficina / Otro)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Libreta de direcciones del cliente' },
          401: { description: 'No autenticado' },
        },
      },
      post: {
        tags: ['Clientes'],
        summary: 'Guardar una nueva dirección en la libreta del cliente autenticado',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/DireccionInput' },
            },
          },
        },
        responses: {
          201: { description: 'Dirección creada exitosamente' },
          400: { description: 'Datos inválidos' },
          409: { description: 'Límite máximo de direcciones alcanzado' },
        },
      },
    },
    '/api/clientes/direcciones/{idDireccion}': {
      put: {
        tags: ['Clientes'],
        summary: 'Actualizar una dirección guardada del cliente autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'idDireccion', in: 'path', required: true, schema: { type: 'integer', example: 1 } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/DireccionInput' },
            },
          },
        },
        responses: {
          200: { description: 'Dirección actualizada' },
          404: { description: 'Dirección no encontrada' },
        },
      },
      delete: {
        tags: ['Clientes'],
        summary: 'Eliminar una dirección de la libreta del cliente autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'idDireccion', in: 'path', required: true, schema: { type: 'integer', example: 1 } },
        ],
        responses: {
          200: { description: 'Dirección eliminada' },
          404: { description: 'Dirección no encontrada' },
        },
      },
    },
    '/api/clientes/direcciones/{idDireccion}/principal': {
      patch: {
        tags: ['Clientes'],
        summary: 'Marcar una dirección guardada como principal',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'idDireccion', in: 'path', required: true, schema: { type: 'integer', example: 1 } },
        ],
        responses: {
          200: { description: 'Dirección establecida como principal' },
          404: { description: 'Dirección no encontrada' },
        },
      },
    },
    '/api/clientes': {
      get: {
        tags: ['Clientes'],
        summary: 'Listar todos los clientes registrados (solo Admin)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Listado de clientes sanitizado (sin credenciales)' },
          403: { description: 'Requiere rol admin' },
        },
      },
    },
    '/api/clientes/{id}/estado': {
      patch: {
        tags: ['Clientes'],
        summary: 'Suspender o reactivar una cuenta sin perder su historial de pedidos (solo Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 2 } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['activo'],
                properties: {
                  activo: { type: 'boolean', example: false },
                  motivo_suspension: {
                    type: 'string',
                    nullable: true,
                    example: 'Verificación preventiva de seguridad',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Estado de la cuenta actualizado' },
          403: { description: 'Requiere rol admin' },
          404: { description: 'Cliente no encontrado' },
          409: { description: 'Protección anti-autobloqueo o último admin activo' },
        },
      },
    },
    '/api/clientes/{id}/rol': {
      patch: {
        tags: ['Clientes'],
        summary: 'Cambiar el rol operativo de una cuenta: cliente, despachador o admin (solo Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 2 } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['rol'],
                properties: {
                  rol: { type: 'string', enum: ['cliente', 'despachador', 'admin'], example: 'despachador' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Rol actualizado' },
          400: { description: 'Rol inválido' },
          403: { description: 'Requiere rol admin' },
          409: { description: 'Protección del último administrador activo' },
        },
      },
    },
    '/api/clientes/{id}/desbloquear-login': {
      patch: {
        tags: ['Clientes'],
        summary: 'Restablecer bloqueo temporal por intentos fallidos de inicio de sesión (solo Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 2 } }],
        responses: {
          200: { description: 'Cuenta desbloqueada exitosamente' },
          403: { description: 'Requiere rol admin' },
          404: { description: 'Cliente no encontrado' },
        },
      },
    },

    // ================= CATEGORÍAS =================
    '/api/categorias': {
      get: {
        tags: ['Categorías'],
        summary: 'Listar todas las categorías con conteo de productos',
        responses: { 200: { description: 'Categorías obtenidas' } },
      },
      post: {
        tags: ['Categorías'],
        summary: 'Crear nueva categoría (solo Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CategoriaInput' },
            },
          },
        },
        responses: {
          201: { description: 'Categoría creada' },
          400: { description: 'Datos inválidos' },
          403: { description: 'Requiere rol admin' },
          409: { description: 'Nombre o slug duplicado' },
        },
      },
    },
    '/api/categorias/{identificador}': {
      get: {
        tags: ['Categorías'],
        summary: 'Obtener categoría por ID numérico o slug',
        parameters: [{ name: 'identificador', in: 'path', required: true, schema: { type: 'string', example: 'masajeadores' } }],
        responses: { 200: { description: 'Categoría encontrada' }, 404: { description: 'No encontrada' } },
      },
    },
    '/api/categorias/{id}': {
      put: {
        tags: ['Categorías'],
        summary: 'Actualizar categoría por ID (solo Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 1 } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CategoriaInput' },
            },
          },
        },
        responses: {
          200: { description: 'Categoría actualizada' },
          403: { description: 'Requiere rol admin' },
          404: { description: 'No encontrada' },
        },
      },
      delete: {
        tags: ['Categorías'],
        summary: 'Eliminar categoría sin productos asociados (solo Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 5 } }],
        responses: {
          200: { description: 'Categoría eliminada' },
          403: { description: 'Requiere rol admin' },
          404: { description: 'No encontrada' },
          409: { description: 'Tiene productos asociados' },
        },
      },
    },

    // ================= PRODUCTOS =================
    '/api/productos': {
      get: {
        tags: ['Productos'],
        summary: 'Listar productos con filtros opcionales',
        parameters: [
          { name: 'categoria', in: 'query', schema: { type: 'string' }, description: 'Slug o ID de categoría' },
          { name: 'destacado', in: 'query', schema: { type: 'boolean' }, description: 'Filtrar productos destacados' },
          { name: 'busqueda', in: 'query', schema: { type: 'string' }, description: 'Texto en nombre, descripción o SKU' },
        ],
        responses: { 200: { description: 'Listado de productos' } },
      },
      post: {
        tags: ['Productos'],
        summary: 'Crear producto nuevo (solo Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ProductoInput' },
            },
          },
        },
        responses: {
          201: { description: 'Producto creado' },
          400: { description: 'Datos inválidos' },
          403: { description: 'Requiere rol admin' },
          409: { description: 'SKU o slug duplicado' },
        },
      },
    },
    '/api/productos/sku/{sku}': {
      get: {
        tags: ['Productos'],
        summary: 'Obtener detalle de producto estrictamente por sku_producto',
        parameters: [{ name: 'sku', in: 'path', required: true, schema: { type: 'string', example: 'GL-FACIAL-AY1688' } }],
        responses: { 200: { description: 'Producto encontrado' }, 404: { description: 'SKU no encontrado' } },
      },
    },
    '/api/productos/slug/{slug}': {
      get: {
        tags: ['Productos'],
        summary: 'Obtener detalle de producto estrictamente por slug',
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string', example: 'ay1688' } }],
        responses: { 200: { description: 'Producto encontrado' }, 404: { description: 'Slug no encontrado' } },
      },
    },
    '/api/productos/{identificador}': {
      get: {
        tags: ['Productos'],
        summary: 'Obtener detalle de producto por SKU o slug (comodín compatible)',
        parameters: [{ name: 'identificador', in: 'path', required: true, schema: { type: 'string', example: 'ay1688' } }],
        responses: { 200: { description: 'Producto encontrado' }, 404: { description: 'No encontrado' } },
      },
    },
    '/api/productos/{sku}': {
      put: {
        tags: ['Productos'],
        summary: 'Actualizar producto existente por SKU (solo Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'sku', in: 'path', required: true, schema: { type: 'string', example: 'GL-FACIAL-AY1688' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ProductoUpdateInput' },
            },
          },
        },
        responses: {
          200: { description: 'Producto actualizado' },
          403: { description: 'Requiere rol admin' },
          404: { description: 'Producto no encontrado' },
        },
      },
      delete: {
        tags: ['Productos'],
        summary: 'Eliminar producto por SKU si no tiene pedidos asociados (solo Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'sku', in: 'path', required: true, schema: { type: 'string', example: 'GL-COMPRESION-01' } }],
        responses: {
          200: { description: 'Producto eliminado' },
          403: { description: 'Requiere rol admin' },
          404: { description: 'Producto no encontrado' },
          409: { description: 'Producto referenciado en pedidos existentes' },
        },
      },
    },

    // ================= CUPONES =================
    '/api/cupones/activos': {
      get: {
        tags: ['Cupones'],
        summary: 'Listar cupones activos vigentes (Invitado: solo públicos; Autenticado: todos). Sin exponer usos.',
        security: [{ bearerAuth: [] }, {}],
        responses: { 200: { description: 'Listado público de cupones vigentes' } },
      },
    },
    '/api/cupones/validar': {
      post: {
        tags: ['Cupones'],
        summary: 'Validar código de cupón frente al subtotal o ítems (Bearer opcional)',
        security: [{ bearerAuth: [] }, {}],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['codigo'],
                properties: {
                  codigo: { type: 'string', example: 'CAMPANA12' },
                  subtotal: { type: 'number', example: 89900 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Cupón válido y cálculo estimado' },
          400: { description: 'Cupón vencido, inactivo o monto mínimo insuficiente' },
          403: { description: 'Cupón exclusivo para clientes registrados' },
          404: { description: 'Cupón no existe' },
        },
      },
    },
    '/api/cupones': {
      get: {
        tags: ['Cupones'],
        summary: 'Listar todos los cupones incluyendo inactivos y métricas de uso (solo Admin)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Listado completo de cupones' }, 403: { description: 'Requiere rol admin' } },
      },
      post: {
        tags: ['Cupones'],
        summary: 'Crear nuevo cupón promocional de campaña (solo Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CuponInput' },
            },
          },
        },
        responses: {
          201: { description: 'Cupón creado' },
          400: { description: 'Datos inválidos' },
          403: { description: 'Requiere rol admin' },
          409: { description: 'Código de cupón duplicado' },
        },
      },
    },
    '/api/cupones/{id}': {
      put: {
        tags: ['Cupones'],
        summary: 'Actualizar cupón existente — activar/desactivar campaña o vigencia (solo Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 1 } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CuponInput' },
            },
          },
        },
        responses: {
          200: { description: 'Cupón actualizado' },
          403: { description: 'Requiere rol admin' },
          404: { description: 'Cupón no encontrado' },
        },
      },
      delete: {
        tags: ['Cupones'],
        summary: 'Eliminar cupón promocional (solo Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 4 } }],
        responses: {
          200: { description: 'Cupón eliminado' },
          403: { description: 'Requiere rol admin' },
          404: { description: 'Cupón no encontrado' },
        },
      },
    },

    // ================= PEDIDOS =================
    '/api/pedidos': {
      post: {
        tags: ['Pedidos'],
        summary: 'Crear pedido transaccional ACID (Invitado sin JWT o Cliente Registrado con JWT)',
        security: [{ bearerAuth: [] }, {}],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CrearPedidoInput' },
            },
          },
        },
        responses: {
          201: { description: 'Pedido creado con guía GL-XXXXXX y stock descontado' },
          400: { description: 'Datos inválidos' },
          409: { description: 'Stock insuficiente' },
        },
      },
      get: {
        tags: ['Pedidos'],
        summary: 'Listar todos los pedidos del sistema con filtro opcional por estado (Admin o Despachador)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'estado',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['Pendiente', 'Confirmado', 'En Preparación', 'Enviado', 'Entregado', 'Cancelado'],
            },
          },
        ],
        responses: { 200: { description: 'Listado general de pedidos' }, 403: { description: 'Requiere rol admin o despachador' } },
      },
    },
    '/api/pedidos/mis-pedidos': {
      get: {
        tags: ['Pedidos'],
        summary: 'Obtener historial de pedidos propios del cliente autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Historial de pedidos del usuario' },
          401: { description: 'Autenticación requerida' },
        },
      },
    },
    '/api/pedidos/rastreo/{codigoGuia}': {
      get: {
        tags: ['Pedidos'],
        summary: 'Rastrear estado e historial logístico por código de guía (Público, sin exponer PII sensible)',
        parameters: [{ name: 'codigoGuia', in: 'path', required: true, schema: { type: 'string', example: 'GL-A2B3C4' } }],
        responses: { 200: { description: 'Información de rastreo' }, 404: { description: 'Guía no encontrada' } },
      },
    },
    '/api/pedidos/{id}': {
      get: {
        tags: ['Pedidos'],
        summary: 'Obtener detalle completo de un pedido por ID (propietario, Admin o Despachador)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 1 } }],
        responses: {
          200: { description: 'Detalle del pedido' },
          401: { description: 'No autenticado' },
          403: { description: 'No es propietario, admin ni despachador' },
          404: { description: 'Pedido no encontrado' },
        },
      },
    },
    '/api/pedidos/{id}/estado': {
      patch: {
        tags: ['Pedidos'],
        summary: 'Actualizar estado logístico del pedido — Admin o Despachador (pasar a Cancelado y restaurar stock es exclusivo de Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', example: 1 } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['estado'],
                properties: {
                  estado: {
                    type: 'string',
                    enum: ['Pendiente', 'Confirmado', 'En Preparación', 'Enviado', 'Entregado', 'Cancelado'],
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Estado actualizado' },
          403: { description: 'Requiere rol admin' },
          404: { description: 'Pedido no encontrado' },
          409: { description: 'Transición de estado inválida' },
        },
      },
    },

    // ================= NEWSLETTER =================
    '/api/newsletter': {
      get: {
        tags: ['Newsletter'],
        summary: 'Listar todos los suscriptores del boletín (solo Admin)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Listado de suscriptores' }, 403: { description: 'Requiere rol admin' } },
      },
      post: {
        tags: ['Newsletter'],
        summary: 'Suscribir correo electrónico al boletín (ruta raíz equivalente a /suscribir)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/NewsletterInput' },
            },
          },
        },
        responses: { 201: { description: 'Suscrito' }, 200: { description: 'Ya suscrito o reactivado' } },
      },
    },
    '/api/newsletter/suscribir': {
      post: {
        tags: ['Newsletter'],
        summary: 'Suscribir correo electrónico al boletín de novedades',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/NewsletterInput' },
            },
          },
        },
        responses: { 201: { description: 'Suscrito' }, 200: { description: 'Ya suscrito o reactivado' } },
      },
    },
    '/api/newsletter/desuscribir': {
      post: {
        tags: ['Newsletter'],
        summary: 'Cancelar suscripción de un correo electrónico en el boletín',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/NewsletterInput' },
            },
          },
        },
        responses: { 200: { description: 'Suscripción desactivada' }, 404: { description: 'Correo no encontrado' } },
      },
    },
  },
};

const swaggerSpec = swaggerJsdoc({
  swaggerDefinition,
  apis: [],
});

module.exports = swaggerSpec;
