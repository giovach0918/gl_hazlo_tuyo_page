-- =============================================================================
-- 01_migracion_gl_hazlo_tuyo.sql
-- Migración transaccional E-commerce para MySQL 8.4 (`gl_hazlo_tuyo`)
-- Metodología WebArchitect-AI | Agente DBA / SQL
--
-- Reglas respetadas:
--   - Preserva intactas las 5 tablas base: categoria, cliente, producto,
--     pedido y detalle_pedido, así como sus PKs existentes (ej. sku_producto).
--   - Compatible con MySQL 8.4.9, InnoDB, utf8mb4_0900_ai_ci.
--   - Soporta compra como invitado (pedido.id_cliente NULL) y cliente registrado
--     con descuento único de 10 % en primera compra, cupones no acumulables,
--     rastreo por codigo_guia único y suscripción a newsletter.
-- =============================================================================

SET NAMES utf8mb4;

USE gl_hazlo_tuyo;

-- -----------------------------------------------------------------------------
-- 1. Nueva tabla: cupon
--    (Se crea antes de alterar `pedido` para poder referenciar `id_cupon` vía FK)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cupon (
    id_cupon INT NOT NULL AUTO_INCREMENT,
    codigo VARCHAR(50) NOT NULL,
    descripcion VARCHAR(255) NULL,
    porcentaje_descuento DECIMAL(5,2) NOT NULL,
    monto_minimo DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    solo_registrados BOOLEAN NOT NULL DEFAULT FALSE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    usos_maximos INT NULL,
    usos_actuales INT NOT NULL DEFAULT 0,
    fecha_inicio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_fin DATETIME NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id_cupon),
    CONSTRAINT uq_cupon_codigo UNIQUE (codigo),
    CONSTRAINT chk_cupon_porcentaje CHECK (porcentaje_descuento > 0 AND porcentaje_descuento <= 100),
    CONSTRAINT chk_cupon_monto_minimo CHECK (monto_minimo >= 0),
    CONSTRAINT chk_cupon_usos_maximos CHECK (usos_maximos IS NULL OR usos_maximos > 0),
    CONSTRAINT chk_cupon_usos_actuales CHECK (usos_actuales >= 0),
    CONSTRAINT chk_cupon_fechas CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio),
    INDEX idx_cupon_activo_vigencia (activo, fecha_inicio, fecha_fin)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- 2. Nueva tabla: suscriptor_newsletter
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS suscriptor_newsletter (
    id_suscriptor INT NOT NULL AUTO_INCREMENT,
    correo VARCHAR(150) NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_suscripcion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id_suscriptor),
    CONSTRAINT uq_suscriptor_correo UNIQUE (correo),
    INDEX idx_suscriptor_activo (activo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- -----------------------------------------------------------------------------
-- 3. Alteración de tabla existente: cliente
--    (Agrega autenticación bcrypt, rol, control de 10 % bienvenida y auditoría)
-- -----------------------------------------------------------------------------
ALTER TABLE cliente
    ADD COLUMN password_hash VARCHAR(255) NOT NULL AFTER direccion,
    ADD COLUMN rol ENUM('cliente', 'admin') NOT NULL DEFAULT 'cliente' AFTER password_hash,
    ADD COLUMN descuento_bienvenida_usado BOOLEAN NOT NULL DEFAULT FALSE AFTER rol,
    ADD COLUMN acepta_novedades BOOLEAN NOT NULL DEFAULT TRUE AFTER descuento_bienvenida_usado,
    ADD COLUMN fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER acepta_novedades,
    ADD INDEX idx_cliente_rol (rol);

-- -----------------------------------------------------------------------------
-- 4. Alteración de tabla existente: categoria
--    (Agrega slug único para rutas SPA, descripción e imagen)
-- -----------------------------------------------------------------------------
ALTER TABLE categoria
    ADD COLUMN slug VARCHAR(100) NOT NULL AFTER nombre_categoria,
    ADD COLUMN descripcion TEXT NULL AFTER slug,
    ADD COLUMN imagen VARCHAR(255) NULL AFTER descripcion,
    ADD CONSTRAINT uq_categoria_slug UNIQUE (slug);

-- -----------------------------------------------------------------------------
-- 5. Alteración de tabla existente: producto
--    (Conserva sku_producto VARCHAR(50) como PK; agrega metadatos de catálogo)
-- -----------------------------------------------------------------------------
ALTER TABLE producto
    ADD COLUMN slug VARCHAR(150) NOT NULL AFTER nombre_producto,
    ADD COLUMN precio_anterior DECIMAL(10,2) NULL AFTER precio,
    ADD COLUMN imagen VARCHAR(255) NULL AFTER precio_anterior,
    ADD COLUMN destacado BOOLEAN NOT NULL DEFAULT FALSE AFTER imagen,
    ADD COLUMN variantes JSON NULL AFTER destacado,
    ADD CONSTRAINT uq_producto_slug UNIQUE (slug),
    ADD CONSTRAINT chk_producto_precio_anterior CHECK (precio_anterior IS NULL OR precio_anterior >= 0),
    ADD INDEX idx_producto_destacado (destacado);

-- -----------------------------------------------------------------------------
-- 6. Alteración de tabla existente: pedido
--    6.1 Se elimina la FK previa en sentencia separada para evitar Error 1826
--        al recrear la restricción con el mismo nombre `fk_pedido_cliente`.
-- -----------------------------------------------------------------------------
ALTER TABLE pedido
    DROP FOREIGN KEY fk_pedido_cliente;

--    6.2 Se vuelve `id_cliente` nullable (mismo tipo INT que cliente.id_cliente),
--        se agregan snapshot de entrega, guía de rastreo, desglose de descuentos
--        y se configuran las FKs con ON DELETE SET NULL ON UPDATE CASCADE.
ALTER TABLE pedido
    MODIFY COLUMN id_cliente INT NULL,
    ADD COLUMN nombre_destinatario VARCHAR(150) NOT NULL AFTER id_cliente,
    ADD COLUMN documento_destinatario VARCHAR(20) NOT NULL AFTER nombre_destinatario,
    ADD COLUMN telefono_contacto VARCHAR(20) NOT NULL AFTER documento_destinatario,
    ADD COLUMN correo_contacto VARCHAR(150) NOT NULL AFTER telefono_contacto,
    ADD COLUMN direccion_envio VARCHAR(255) NOT NULL AFTER correo_contacto,
    ADD COLUMN codigo_guia VARCHAR(30) NOT NULL AFTER direccion_envio,
    ADD COLUMN subtotal DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER codigo_guia,
    ADD COLUMN descuento_aplicado DECIMAL(12,2) NOT NULL DEFAULT 0.00 AFTER subtotal,
    ADD COLUMN porcentaje_descuento DECIMAL(5,2) NOT NULL DEFAULT 0.00 AFTER descuento_aplicado,
    ADD COLUMN tipo_descuento ENUM('ninguno', 'primera_compra', 'cupon') NOT NULL DEFAULT 'ninguno' AFTER porcentaje_descuento,
    ADD COLUMN id_cupon INT NULL AFTER tipo_descuento,
    ADD CONSTRAINT uq_pedido_codigo_guia UNIQUE (codigo_guia),
    ADD CONSTRAINT chk_pedido_subtotal CHECK (subtotal >= 0),
    ADD CONSTRAINT chk_pedido_descuento_aplicado CHECK (descuento_aplicado >= 0),
    ADD CONSTRAINT chk_pedido_porcentaje_descuento CHECK (porcentaje_descuento >= 0 AND porcentaje_descuento <= 100),
    ADD CONSTRAINT fk_pedido_cliente
        FOREIGN KEY (id_cliente) REFERENCES cliente(id_cliente)
        ON DELETE SET NULL ON UPDATE CASCADE,
    ADD CONSTRAINT fk_pedido_cupon
        FOREIGN KEY (id_cupon) REFERENCES cupon(id_cupon)
        ON DELETE SET NULL ON UPDATE CASCADE,
    ADD INDEX idx_pedido_estado (estado),
    ADD INDEX idx_pedido_fecha_orden (fecha_orden),
    ADD INDEX idx_pedido_cupon (id_cupon);

-- -----------------------------------------------------------------------------
-- 7. Alteración de tabla existente: detalle_pedido
--    (Agrega la variante seleccionada por ítem en el pedido)
-- -----------------------------------------------------------------------------
ALTER TABLE detalle_pedido
    ADD COLUMN variante VARCHAR(100) NOT NULL DEFAULT 'Estándar' AFTER sku_producto;
