-- =============================================================================
-- 00_schema_base_gl_hazlo_tuyo.sql
-- Esquema base inicial para instalación limpia desde cero (Clean Clone)
-- Motor: MySQL 8.0 / 8.4 | InnoDB | utf8mb4_0900_ai_ci
-- Metodología WebArchitect-AI | GL Hazlo Tuyo
--
-- Orden de ejecución en una máquina nueva:
--   1. database/00_schema_base_gl_hazlo_tuyo.sql
--   2. database/01_migracion_gl_hazlo_tuyo.sql
--   3. database/02_seed_gl_hazlo_tuyo.sql
-- =============================================================================

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS gl_hazlo_tuyo
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;

USE gl_hazlo_tuyo;

-- -----------------------------------------------------------------------------
-- 1. Tabla base: categoria
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categoria (
    id_categoria INT NOT NULL AUTO_INCREMENT,
    nombre_categoria VARCHAR(100) NOT NULL,
    PRIMARY KEY (id_categoria),
    UNIQUE KEY nombre_categoria (nombre_categoria)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- 2. Tabla base: cliente
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cliente (
    id_cliente INT NOT NULL AUTO_INCREMENT,
    documento VARCHAR(20) NOT NULL,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) DEFAULT NULL,
    correo VARCHAR(150) NOT NULL,
    direccion VARCHAR(255) DEFAULT NULL,
    PRIMARY KEY (id_cliente),
    UNIQUE KEY documento (documento),
    UNIQUE KEY correo (correo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- 3. Tabla base: producto (PK: sku_producto)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS producto (
    sku_producto VARCHAR(50) NOT NULL,
    nombre_producto VARCHAR(150) NOT NULL,
    descripcion TEXT NULL,
    precio DECIMAL(10,2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    id_categoria INT NOT NULL,
    PRIMARY KEY (sku_producto),
    KEY fk_producto_categoria (id_categoria),
    CONSTRAINT fk_producto_categoria
        FOREIGN KEY (id_categoria) REFERENCES categoria (id_categoria)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT producto_chk_1 CHECK (precio >= 0),
    CONSTRAINT producto_chk_2 CHECK (stock >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- 4. Tabla base: pedido
--    (En 01_migracion_gl_hazlo_tuyo.sql `id_cliente` pasa a NULL para invitados)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pedido (
    id_pedido INT NOT NULL AUTO_INCREMENT,
    fecha_orden DATETIME DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(50) NOT NULL DEFAULT 'Pendiente',
    total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    id_cliente INT NOT NULL,
    PRIMARY KEY (id_pedido),
    KEY fk_pedido_cliente (id_cliente),
    CONSTRAINT fk_pedido_cliente
        FOREIGN KEY (id_cliente) REFERENCES cliente (id_cliente)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT pedido_chk_1 CHECK (total >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- 5. Tabla base: detalle_pedido
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS detalle_pedido (
    id_detalle INT NOT NULL AUTO_INCREMENT,
    id_pedido INT NOT NULL,
    sku_producto VARCHAR(50) NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    PRIMARY KEY (id_detalle),
    KEY fk_detalle_pedido (id_pedido),
    KEY fk_detalle_producto (sku_producto),
    CONSTRAINT fk_detalle_pedido
        FOREIGN KEY (id_pedido) REFERENCES pedido (id_pedido)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_detalle_producto
        FOREIGN KEY (sku_producto) REFERENCES producto (sku_producto)
        ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT detalle_pedido_chk_1 CHECK (cantidad > 0),
    CONSTRAINT detalle_pedido_chk_2 CHECK (precio_unitario >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
