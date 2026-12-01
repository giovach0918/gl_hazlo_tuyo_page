const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');

const env = require('./config/env');
const swaggerSpec = require('./config/swagger');
const apiRoutes = require('./routes');
const { AppError, notFoundHandler, errorHandler } = require('./middlewares/error.middleware');

const app = express();

// 1. Seguridad HTTP con Helmet (compatible con Swagger UI en /api-docs)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// 2. CORS controlado por lista blanca desde variables de entorno
app.use(
  cors({
    origin(origin, callback) {
      // Permitir herramientas locales / servidor a servidor sin encabezado Origin
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new AppError(`Origen CORS no permitido: ${origin}`, 403));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
  })
);

// 3. Parseo seguro de JSON
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// 4. Documentación interactiva OpenAPI 3.0
app.get('/api-docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).send(swaggerSpec);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { explorer: true }));

// 5. Enrutador principal de la API REST
app.use('/api', apiRoutes);

// 6. Manejo de rutas inexistentes y errores centralizados
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
