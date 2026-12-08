-- =============================================================================
-- 03_migracion_seguridad_operacion.sql
-- Evolución Nivel 2: Suspensión de Cuentas, Rol Despachador, Anti-Brute-Force
-- en Login y Libreta Multi-Dirección (`direccion_cliente` 1:N)
-- Motor: MySQL 8.0 / 8.4 | InnoDB | utf8mb4_0900_ai_ci
-- Metodología WebArchitect-AI | Agente DBA / SQL
--
-- Orden de ejecución completo desde cero (Clean Clone):
--   1. database/00_schema_base_gl_hazlo_tuyo.sql
--   2. database/01_migracion_gl_hazlo_tuyo.sql
--   3. database/02_seed_gl_hazlo_tuyo.sql
--   4. database/03_migracion_seguridad_operacion.sql
--
-- Nota de idempotencia:
--   Este script utiliza bloques dinámicos PREPARE/EXECUTE sobre
--   INFORMATION_SCHEMA (sin DELIMITER de cliente) para poder ejecutarse
--   múltiples veces tanto desde CLI (`mysql < ...`) como desde `mysql2`.
-- =============================================================================

SET NAMES utf8mb4;

USE gl_hazlo_tuyo;

-- -----------------------------------------------------------------------------
-- 1. Ampliar ENUM de roles en `cliente` para incorporar `despachador`
-- -----------------------------------------------------------------------------
ALTER TABLE cliente
    MODIFY COLUMN rol ENUM('cliente', 'admin', 'despachador') NOT NULL DEFAULT 'cliente';

-- -----------------------------------------------------------------------------
-- 2. Columnas de suspensión de cuenta sin pérdida de historial y protección
--    contra intentos repetidos de login en `cliente` (100 % idempotentes)
-- -----------------------------------------------------------------------------

-- 2.1 activo
SET @col_activo := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'cliente'
      AND COLUMN_NAME = 'activo'
);
SET @sql_activo := IF(
    @col_activo = 0,
    'ALTER TABLE cliente ADD COLUMN activo BOOLEAN NOT NULL DEFAULT TRUE AFTER rol',
    'SELECT 1'
);
PREPARE stmt_activo FROM @sql_activo;
EXECUTE stmt_activo;
DEALLOCATE PREPARE stmt_activo;

-- 2.2 motivo_suspension
SET @col_motivo := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'cliente'
      AND COLUMN_NAME = 'motivo_suspension'
);
SET @sql_motivo := IF(
    @col_motivo = 0,
    'ALTER TABLE cliente ADD COLUMN motivo_suspension VARCHAR(255) NULL DEFAULT NULL AFTER activo',
    'SELECT 1'
);
PREPARE stmt_motivo FROM @sql_motivo;
EXECUTE stmt_motivo;
DEALLOCATE PREPARE stmt_motivo;

-- 2.3 suspendido_en
SET @col_susp_en := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'cliente'
      AND COLUMN_NAME = 'suspendido_en'
);
SET @sql_susp_en := IF(
    @col_susp_en = 0,
    'ALTER TABLE cliente ADD COLUMN suspendido_en DATETIME NULL DEFAULT NULL AFTER motivo_suspension',
    'SELECT 1'
);
PREPARE stmt_susp_en FROM @sql_susp_en;
EXECUTE stmt_susp_en;
DEALLOCATE PREPARE stmt_susp_en;

-- 2.4 intentos_fallidos_login
SET @col_intentos := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'cliente'
      AND COLUMN_NAME = 'intentos_fallidos_login'
);
SET @sql_intentos := IF(
    @col_intentos = 0,
    'ALTER TABLE cliente ADD COLUMN intentos_fallidos_login INT NOT NULL DEFAULT 0 AFTER suspendido_en',
    'SELECT 1'
);
PREPARE stmt_intentos FROM @sql_intentos;
EXECUTE stmt_intentos;
DEALLOCATE PREPARE stmt_intentos;

-- 2.5 bloqueado_hasta
SET @col_bloq := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'cliente'
      AND COLUMN_NAME = 'bloqueado_hasta'
);
SET @sql_bloq := IF(
    @col_bloq = 0,
    'ALTER TABLE cliente ADD COLUMN bloqueado_hasta DATETIME NULL DEFAULT NULL AFTER intentos_fallidos_login',
    'SELECT 1'
);
PREPARE stmt_bloq FROM @sql_bloq;
EXECUTE stmt_bloq;
DEALLOCATE PREPARE stmt_bloq;

-- 2.6 Índice idx_cliente_activo para verificación rápida en middlewares JWT
SET @idx_activo := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'cliente'
      AND INDEX_NAME = 'idx_cliente_activo'
);
SET @sql_idx_activo := IF(
    @idx_activo = 0,
    'ALTER TABLE cliente ADD INDEX idx_cliente_activo (activo)',
    'SELECT 1'
);
PREPARE stmt_idx_activo FROM @sql_idx_activo;
EXECUTE stmt_idx_activo;
DEALLOCATE PREPARE stmt_idx_activo;

-- -----------------------------------------------------------------------------
-- 3. Ampliar longitud del snapshot `pedido.direccion_envio` a VARCHAR(400)
--    para alojar direcciones estructuradas completas con ciudad y referencia
-- -----------------------------------------------------------------------------
ALTER TABLE pedido
    MODIFY COLUMN direccion_envio VARCHAR(400) NOT NULL;

-- -----------------------------------------------------------------------------
-- 4. Nueva tabla: `direccion_cliente` (Libreta Multi-Dirección 1:N)
--    Soporta etiquetas Casa / Oficina / Otro y dirección principal por cliente
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS direccion_cliente (
    id_direccion INT NOT NULL AUTO_INCREMENT,
    id_cliente INT NOT NULL,
    etiqueta ENUM('Casa', 'Oficina', 'Otro') NOT NULL DEFAULT 'Casa',
    alias VARCHAR(60) NULL DEFAULT NULL,
    nombre_destinatario VARCHAR(150) NOT NULL,
    telefono_contacto VARCHAR(20) NOT NULL,
    departamento VARCHAR(80) NOT NULL DEFAULT 'Bogotá D.C.',
    ciudad VARCHAR(80) NOT NULL DEFAULT 'Bogotá',
    direccion_linea VARCHAR(200) NOT NULL,
    referencia VARCHAR(150) NULL DEFAULT NULL,
    es_principal BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id_direccion),
    CONSTRAINT fk_direccion_cliente
        FOREIGN KEY (id_cliente) REFERENCES cliente (id_cliente)
        ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_direccion_cliente_principal (id_cliente, es_principal)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- 5. Backfill idempotente: migrar `cliente.direccion` previa (si no es vacía)
--    como primera dirección 'Casa' (`es_principal = TRUE`) para cada cliente
-- -----------------------------------------------------------------------------
INSERT INTO direccion_cliente (
    id_cliente,
    etiqueta,
    alias,
    nombre_destinatario,
    telefono_contacto,
    departamento,
    ciudad,
    direccion_linea,
    referencia,
    es_principal
)
SELECT
    c.id_cliente,
    'Casa',
    'Dirección Principal',
    TRIM(CONCAT(c.nombres, ' ', c.apellidos)),
    COALESCE(NULLIF(TRIM(c.telefono), ''), '3000000000'),
    'Colombia',
    'Principal',
    TRIM(c.direccion),
    NULL,
    TRUE
FROM cliente c
WHERE c.direccion IS NOT NULL
  AND TRIM(c.direccion) <> ''
  AND NOT EXISTS (
      SELECT 1
      FROM direccion_cliente dc
      WHERE dc.id_cliente = c.id_cliente
  );

-- -----------------------------------------------------------------------------
-- 6. Usuario Operativo Despachador inicial (idempotente para logística)
--    Credenciales de desarrollo local (SOLO EN COMENTARIO, NUNCA EN TEXTO PLANO):
--      Correo     : despachador@glhazlotuyo.com
--      Contraseña : DespachoGL2026!
--      Hash       : bcrypt ($2a$10$, salt rounds = 10)
-- -----------------------------------------------------------------------------
INSERT INTO cliente (
    documento,
    nombres,
    apellidos,
    telefono,
    correo,
    direccion,
    password_hash,
    rol,
    activo,
    descuento_bienvenida_usado,
    acepta_novedades
)
VALUES (
    '1000000001',
    'Operador Logístico',
    'Despachos GL',
    '3000000001',
    'despachador@glhazlotuyo.com',
    'Centro Logístico GL, Bogotá',
    '$2a$10$7Z5Fr0C7HmhUNxadzXqXQuyFFKz.dE/LwrMAnDyz86vEx/rvyKV0S',
    'despachador',
    TRUE,
    TRUE,
    FALSE
) AS nuevo
ON DUPLICATE KEY UPDATE
    nombres                    = nuevo.nombres,
    apellidos                  = nuevo.apellidos,
    telefono                   = nuevo.telefono,
    direccion                  = nuevo.direccion,
    password_hash              = nuevo.password_hash,
    rol                        = nuevo.rol,
    activo                     = nuevo.activo,
    descuento_bienvenida_usado = nuevo.descuento_bienvenida_usado,
    acepta_novedades           = nuevo.acepta_novedades;
