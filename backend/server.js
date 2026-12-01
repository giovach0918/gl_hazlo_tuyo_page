const app = require('./src/app');
const env = require('./src/config/env');
const { pool, testConnection } = require('./src/config/db');

async function bootstrap() {
  try {
    await testConnection();
    console.log(`[DB] Conectado exitosamente a MySQL (${env.db.database} en ${env.db.host}:${env.db.port})`);

    const server = app.listen(env.port, () => {
      console.log(`[API] Servidor GL Hazlo Tuyo activo en http://localhost:${env.port}`);
      console.log(`[DOCS] Swagger UI disponible en http://localhost:${env.port}/api-docs`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[${signal}] Cerrando servidor HTTP y pool MySQL...`);
      server.close(async () => {
        try {
          await pool.end();
          process.exit(0);
        } catch {
          process.exit(1);
        }
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[FATAL] No se pudo iniciar el servidor Backend:', err.message);
    process.exit(1);
  }
}

bootstrap();
