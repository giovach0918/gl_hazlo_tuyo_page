-- =============================================================================
-- 02_seed_gl_hazlo_tuyo.sql
-- Seed idempotente inicial para MySQL 8.4 (`gl_hazlo_tuyo`)
-- Metodología WebArchitect-AI | Agente DBA / SQL
--
-- Contenido:
--   1. 4 categorías oficiales sincronizadas con frontend/src/data/mockData.js
--   2. 12 productos oficiales exactos con SKU, slug, precios, stock y variantes JSON
--   3. 3 cupones de prueba QA (PROMO5, VIP15, INVITADO8)
--   4. 1 usuario administrador con password_hash bcrypt (cost 10)
--
-- Nota: Utiliza sintaxis de alias de fila de MySQL 8.4 (`AS nuevo`) en
--       `ON DUPLICATE KEY UPDATE` para garantizar 100 % idempotencia sin
--       advertencias de deprecación de `VALUES()`.
-- =============================================================================

SET NAMES utf8mb4;

USE gl_hazlo_tuyo;

-- -----------------------------------------------------------------------------
-- 1. Categorías oficiales (4)
-- -----------------------------------------------------------------------------
INSERT INTO categoria (nombre_categoria, slug, descripcion, imagen)
VALUES
    (
        'Masajeadores',
        'masajeadores',
        'Terapia de percusión y electroestimulación para alivio localizado.',
        '/assets/cat-masajeadores.jpg'
    ),
    (
        'Termos Inteligentes',
        'termos',
        'Botellas térmicas con display LED de temperatura y acero inoxidable.',
        '/assets/cat_termos.jpg'
    ),
    (
        'Bandas Elásticas',
        'bandas',
        'Entrenamiento de resistencia y movilidad para cualquier nivel.',
        '/assets/cat-bandas-lifestyle.jpg'
    ),
    (
        'Accesorios',
        'accesorios',
        'Complementos ideales para maximizar tu recuperación y rendimiento deportivo.',
        'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600&auto=format&fit=crop&q=80'
    ) AS nuevo
ON DUPLICATE KEY UPDATE
    nombre_categoria = nuevo.nombre_categoria,
    slug             = nuevo.slug,
    descripcion      = nuevo.descripcion,
    imagen           = nuevo.imagen;

-- Resolución dinámica de FKs de categorías (evita asumir IDs fijos en re-ejecuciones)
SET @cat_masajeadores = (SELECT id_categoria FROM categoria WHERE slug = 'masajeadores');
SET @cat_termos       = (SELECT id_categoria FROM categoria WHERE slug = 'termos');
SET @cat_bandas       = (SELECT id_categoria FROM categoria WHERE slug = 'bandas');
SET @cat_accesorios   = (SELECT id_categoria FROM categoria WHERE slug = 'accesorios');

-- -----------------------------------------------------------------------------
-- 2. Productos oficiales (12) — Exactos de frontend/src/data/mockData.js
-- -----------------------------------------------------------------------------
INSERT INTO producto (
    sku_producto,
    nombre_producto,
    slug,
    descripcion,
    precio,
    precio_anterior,
    stock,
    id_categoria,
    imagen,
    destacado,
    variantes
)
VALUES
    -- MASAJEADORES (3)
    (
        'GL-FACIAL-AY1688',
        'Masajeador facial y anti-papada (Ref. AY-1688)',
        'ay1688',
        'Microcorrientes y fototerapia LED para rejuvenecimiento facial y reducción de papada.',
        89900.00,
        120000.00,
        25,
        @cat_masajeadores,
        '/assets/prod-facial.jpg',
        TRUE,
        JSON_ARRAY('Estándar', 'Blanco Perla', 'Oro Rosa')
    ),
    (
        'GL-CUELLO-JT600',
        'Masajeador de cuello (Ref. JT-600)',
        'jt600',
        'Pulsos electromagnéticos y termoterapia constante para eliminar la rigidez del cuello.',
        119900.00,
        160000.00,
        20,
        @cat_masajeadores,
        '/assets/prod-cuello.jpg',
        TRUE,
        JSON_ARRAY('Gris Titanio', 'Blanco Glaciar')
    ),
    (
        'GL-PISTOLA-PRO',
        'Pistola de Masaje Pro',
        'pistola-pro',
        '6 niveles de intensidad y 4 cabezales intercambiables para recuperación muscular profunda.',
        149900.00,
        220000.00,
        18,
        @cat_masajeadores,
        '/assets/prod-pistola.jpg',
        TRUE,
        JSON_ARRAY('Negro Mate', 'Fibra de Carbono', 'Gris Plata')
    ),

    -- TERMOS INTELIGENTES (3)
    (
        'GL-TERMO-LED-NEGRO',
        'Termo Inteligente con Pantalla LED (500ml)',
        'termo-led-negro',
        'Acero inoxidable 304 con display táctil LED de temperatura y aislamiento al vacío.',
        59900.00,
        85000.00,
        40,
        @cat_termos,
        '/assets/Termonegro.jpg',
        TRUE,
        JSON_ARRAY('Negro Mate', 'Azul Noche', 'Plata Espejo')
    ),
    (
        'GL-TERMO-SPORT',
        'Termo Deportivo Sport Inox Térmico 1L',
        'termo-sport',
        'Termo deportivo de alto impacto en acero inoxidable, mantiene bebidas frías 24h y calientes 12h.',
        79900.00,
        110000.00,
        30,
        @cat_termos,
        '/assets/Termo-lifestyle.jpg',
        FALSE,
        JSON_ARRAY('Gris Titanio', 'Negro Mate', 'Azul Metálico')
    ),
    (
        'GL-BOTELLA-MOTIVACIONAL',
        'Botella Motivacional 2L',
        'botella-motivacional',
        'Botella ergonómica con marcador de horarios motivacional y pitillo de silicona libre de BPA.',
        39900.00,
        55000.00,
        45,
        @cat_termos,
        '/assets/prod-termo.jpg',
        FALSE,
        JSON_ARRAY('Degradé Azul/Rosa', 'Degradé Negro/Gris', 'Degradé Verde/Morado')
    ),

    -- BANDAS ELÁSTICAS (3)
    (
        'GL-BANDAS-SET5',
        'Set de 5 Bandas Elásticas de Látex',
        'bandas-set5',
        'Kit de 5 niveles de resistencia progresiva para entrenamiento funcional, tonificación y calentamiento.',
        29900.00,
        45000.00,
        50,
        @cat_bandas,
        '/assets/prod-bandas-set.jpg',
        FALSE,
        JSON_ARRAY('Multicolor (5 Niveles)')
    ),
    (
        'GL-BANDA-TELA',
        'Banda de Resistencia en Tela Antideslizante',
        'banda-tela',
        'Banda ancha de tela reforzada con hilos de látex antideslizante, ideal para piernas y glúteos.',
        35900.00,
        50000.00,
        35,
        @cat_bandas,
        '/assets/Dest-Bandastela-lifestyle.jpg',
        TRUE,
        JSON_ARRAY('Rosa / Mediana', 'Gris / Fuerte', 'Negra / Extra Fuerte')
    ),
    (
        'GL-BANDA-TUBULAR',
        'Kit de Bandas Tubulares con Agarre y Anclaje',
        'banda-tubular',
        'Sistema integral de bandas tubulares con manijas acolchadas, correas de tobillo y anclaje de puerta.',
        45900.00,
        65000.00,
        28,
        @cat_bandas,
        '/assets/bandas_elasticas.jpg',
        FALSE,
        JSON_ARRAY('Kit Completo Pro (100 lbs)', 'Kit Avanzado (150 lbs)')
    ),

    -- ACCESORIOS (3)
    (
        'GL-FOAM-ROLLER',
        'Foam Roller (Rodillo de Espuma) Texturizado',
        'foam-roller',
        'Herramienta de liberación miofascial para aliviar puntos de tensión muscular y mejorar la flexibilidad.',
        55900.00,
        75000.00,
        22,
        @cat_accesorios,
        'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=600&auto=format&fit=crop&q=80',
        FALSE,
        JSON_ARRAY('Negro / Alta Densidad', 'Azul / Alta Densidad')
    ),
    (
        'GL-PELOTA-CORCHO',
        'Pelota de Masaje para Liberación Muscular (Corcho)',
        'pelota-corcho',
        'Pelota de densidad firme para masaje de tejido profundo y puntos gatillo en pies, espalda y cuello.',
        25000.00,
        35000.00,
        60,
        @cat_accesorios,
        'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600&auto=format&fit=crop&q=80',
        FALSE,
        JSON_ARRAY('Corcho Natural (7.5cm)', 'Duo Pack (2 Unidades)')
    ),
    (
        'GL-YOGA-MAT',
        'Tapete de Yoga Antideslizante Pro (6mm)',
        'yoga-mat',
        'Colchoneta de alta densidad eco-amigable con líneas de guía postural y amortiguación para articulaciones.',
        65000.00,
        90000.00,
        24,
        @cat_accesorios,
        'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600&auto=format&fit=crop&q=80',
        FALSE,
        JSON_ARRAY('Morado / Guía Postural', 'Verde Oliva', 'Azul Océano')
    ) AS nuevo
ON DUPLICATE KEY UPDATE
    nombre_producto = nuevo.nombre_producto,
    slug            = nuevo.slug,
    descripcion     = nuevo.descripcion,
    precio          = nuevo.precio,
    precio_anterior = nuevo.precio_anterior,
    stock           = nuevo.stock,
    id_categoria    = nuevo.id_categoria,
    imagen          = nuevo.imagen,
    destacado       = nuevo.destacado,
    variantes       = nuevo.variantes;

-- -----------------------------------------------------------------------------
-- 3. Cupones de prueba para QA (3) — Inactivos por defecto (activo = FALSE)
--    - PROMO5    : 5 % público (en 1.ª compra registrada debe ganar el 10 % bienvenida)
--    - VIP15     : 15 % solo registrados, mínimo $50.000 (prevalece sobre 10 % sin acumular)
--    - INVITADO8 : 8 % público, mínimo $30.000 (válido en compra como invitado)
-- -----------------------------------------------------------------------------
INSERT INTO cupon (
    codigo,
    descripcion,
    porcentaje_descuento,
    monto_minimo,
    solo_registrados,
    activo,
    usos_maximos,
    fecha_fin
)
VALUES
    (
        'PROMO5',
        'Descuento promocional público del 5 % sin monto mínimo (QA: en 1.ª compra gana 10 % bienvenida).',
        5.00,
        0.00,
        FALSE,
        FALSE,
        NULL,
        NULL
    ),
    (
        'VIP15',
        'Descuento exclusivo del 15 % para clientes registrados en compras desde $50.000 COP (QA: prevalece sobre 10 % sin acumular).',
        15.00,
        50000.00,
        TRUE,
        FALSE,
        100,
        NULL
    ),
    (
        'INVITADO8',
        'Descuento público del 8 % en compras desde $30.000 COP (QA: aplicable a compras como invitado).',
        8.00,
        30000.00,
        FALSE,
        FALSE,
        200,
        NULL
    ) AS nuevo
ON DUPLICATE KEY UPDATE
    descripcion          = nuevo.descripcion,
    porcentaje_descuento = nuevo.porcentaje_descuento,
    monto_minimo         = nuevo.monto_minimo,
    solo_registrados     = nuevo.solo_registrados,
    activo               = nuevo.activo,
    usos_maximos         = nuevo.usos_maximos,
    fecha_fin            = nuevo.fecha_fin;

-- -----------------------------------------------------------------------------
-- 4. Usuario Administrador inicial (1)
--    Credenciales de desarrollo local (SOLO EN COMENTARIO, NUNCA EN TEXTO PLANO):
--      Correo     : admin@glhazlotuyo.com
--      Contraseña : AdminGL2026!
--      Hash       : bcrypt ($2b$10$, salt rounds = 10)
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
    descuento_bienvenida_usado,
    acepta_novedades
)
VALUES (
    '1000000000',
    'Administrador',
    'GL Hazlo Tuyo',
    '3000000000',
    'admin@glhazlotuyo.com',
    'Bogotá, Colombia',
    '$2b$10$AwO292Ibw3MzYT5s3bORIOmrBJknxoFn8tHz/hZYDNSeEOHRL2sNi',
    'admin',
    TRUE,
    FALSE
) AS nuevo
ON DUPLICATE KEY UPDATE
    nombres                    = nuevo.nombres,
    apellidos                  = nuevo.apellidos,
    telefono                   = nuevo.telefono,
    correo                     = nuevo.correo,
    direccion                  = nuevo.direccion,
    password_hash              = nuevo.password_hash,
    rol                        = nuevo.rol,
    descuento_bienvenida_usado = nuevo.descuento_bienvenida_usado,
    acepta_novedades           = nuevo.acepta_novedades;
