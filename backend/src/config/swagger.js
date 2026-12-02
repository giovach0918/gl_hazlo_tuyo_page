const swaggerJsdoc = require('swagger-jsdoc');
const env = require('./env');

const swaggerDefinition = {
  openapi: '3.0.3',
  info: {
    title: 'GL Hazlo Tuyo - API REST E-Commerce',
    version: '1.0.0',
    description:
      'API REST oficial de GL Hazlo Tuyo (Node.js + Express + MySQL 8.4). Soporta catálogo real, autenticación JWT, checkout transaccional de invitados y clientes registrados con regla de 10 % en primera compra no acumulable con cupones, rastreo por guía y newsletter.',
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
          rol: { type: 'string', enum: ['cliente', 'admin'], example: 'cliente' },
          descuento_bienvenida_usado: { type: 'boolean', example: false },
          descuento_bienvenida_disponible: { type: 'boolean', example: true },
          acepta_novedades: { type: 'boolean', example: true },
          fecha_registro: { type: 'string', format: 'date-time' },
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
      Cupon: {
        type: 'object',
        properties: {
          id_cupon: { type: 'integer', example: 1 },
          codigo: { type: 'string', example: 'VIP15' },
          descripcion: { type: 'string', nullable: true },
          porcentaje_descuento: { type: 'number', example: 15 },
          monto_minimo: { type: 'number', example: 50000 },
          solo_registrados: { type: 'boolean', example: true },
          activo: { type: 'boolean', example: true },
          usos_maximos: { type: 'integer', nullable: true, example: 100 },
          usos_actuales: { type: 'integer', example: 0 },
          fecha_inicio: { type: 'string', format: 'date-time' },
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
          nombre_destinatario: { type: 'string', example: 'Carlos Ramírez' },
          documento_destinatario: { type: 'string', example: '1032456789' },
          telefono_contacto: { type: 'string', example: '3109876543' },
          correo_contacto: { type: 'string', format: 'email', example: 'carlos@correo.com' },
          direccion_envio: { type: 'string', example: 'Calle 100 # 19-61 Apto 402, Bogotá' },
          codigo_cupon: { type: 'string', nullable: true, example: 'INVITADO8' },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Sistema'],
        summary: 'Estado del servidor y conexión MySQL',
        responses: { 200: { description: 'Servidor y base de datos operativos' } },
      },
    },
    '/api/auth/registro': {
      post: {
        tags: ['Autenticación'],
        summary: 'Registro de nuevo cliente (habilita 10 % en primera compra). Alias temporal: /api/auth/register',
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
        },
      },
    },
    '/api/auth/perfil': {
      get: {
        tags: ['Autenticación'],
        summary: 'Obtiene el perfil actualizado del usuario autenticado + descuento_bienvenida_usado. Alias temporal: /api/auth/me',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Perfil actual' }, 401: { description: 'No autenticado' } },
      },
    },
    '/api/clientes/perfil': {
      get: {
        tags: ['Clientes'],
        summary: 'Consultar perfil propio y estado del 10 % de bienvenida',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Perfil obtenido' } },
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
                  nombres: { type: 'string' },
                  apellidos: { type: 'string' },
                  telefono: { type: 'string' },
                  direccion: { type: 'string' },
                  acepta_novedades: { type: 'boolean' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Perfil actualizado' } },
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
                  password_actual: { type: 'string' },
                  password_nueva: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Contraseña actualizada' } },
      },
    },
    '/api/clientes/mis-pedidos': {
      get: {
        tags: ['Clientes'],
        summary: 'Historial de pedidos del cliente autenticado',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Listado de pedidos del cliente' } },
      },
    },
    '/api/clientes': {
      get: {
        tags: ['Clientes'],
        summary: 'Listar todos los clientes (solo Admin)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Listado de clientes sin password_hash' }, 403: { description: 'Prohibido' } },
      },
    },
    '/api/categorias': {
      get: {
        tags: ['Categorías'],
        summary: 'Listar todas las categorías',
        responses: { 200: { description: 'Categorías obtenidas' } },
      },
      post: {
        tags: ['Categorías'],
        summary: 'Crear categoría (solo Admin)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Categoría creada' } },
      },
    },
    '/api/categorias/{identificador}': {
      get: {
        tags: ['Categorías'],
        summary: 'Obtener categoría por ID numérico o slug',
        parameters: [{ name: 'identificador', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Categoría encontrada' }, 404: { description: 'No encontrada' } },
      },
    },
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
        summary: 'Crear producto (solo Admin)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Producto creado' } },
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
        parameters: [{ name: 'identificador', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Producto encontrado' }, 404: { description: 'No encontrado' } },
      },
    },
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
        summary: 'Validar cupón de descuento (invitado o registrado con Bearer opcional)',
        security: [{ bearerAuth: [] }, {}],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['codigo'],
                properties: {
                  codigo: { type: 'string', example: 'VIP15' },
                  subtotal: { type: 'number', example: 89900 },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Cupón válido y descuento estimado' }, 403: { description: 'Solo registrados' } },
      },
    },
    '/api/pedidos': {
      post: {
        tags: ['Pedidos'],
        summary: 'Crear pedido transaccional (Invitado sin JWT o Cliente Registrado con JWT)',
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
          201: { description: 'Pedido creado con guía GL-XXXXXX y stock actualizado' },
          400: { description: 'Datos inválidos' },
          409: { description: 'Stock insuficiente' },
        },
      },
      get: {
        tags: ['Pedidos'],
        summary: 'Listar todos los pedidos (solo Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'estado', in: 'query', schema: { type: 'string' } }],
        responses: { 200: { description: 'Listado de pedidos' } },
      },
    },
    '/api/pedidos/rastreo/{codigoGuia}': {
      get: {
        tags: ['Pedidos'],
        summary: 'Rastrear estado e historial de un pedido por código de guía (Público)',
        parameters: [{ name: 'codigoGuia', in: 'path', required: true, schema: { type: 'string', example: 'GL-A2B3C4' } }],
        responses: { 200: { description: 'Información de rastreo' }, 404: { description: 'Guía no encontrada' } },
      },
    },
    '/api/pedidos/{id}/estado': {
      patch: {
        tags: ['Pedidos'],
        summary: 'Actualizar estado logístico del pedido (solo Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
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
        responses: { 200: { description: 'Estado actualizado' } },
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
              schema: {
                type: 'object',
                required: ['correo'],
                properties: { correo: { type: 'string', format: 'email', example: 'cliente@ejemplo.com' } },
              },
            },
          },
        },
        responses: { 201: { description: 'Suscrito' }, 200: { description: 'Ya suscrito o reactivado' } },
      },
    },
  },
};

const swaggerSpec = swaggerJsdoc({
  swaggerDefinition,
  apis: [],
});

module.exports = swaggerSpec;
