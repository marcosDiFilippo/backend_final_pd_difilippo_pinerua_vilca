-- PataSana - Esquema de base de datos y datos de demostración
-- Motor: MySQL 8.0.16+ (InnoDB)
-- La autenticación web usa JWT propio y contraseñas bcrypt.
-- ADVERTENCIA: al final del script se cargan datos de demostración y se
-- limpian pagos, turnos, tratamientos y mascotas existentes. No ejecutar
-- este script sobre una base de producción.

CREATE DATABASE IF NOT EXISTS patasana
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE patasana;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    password_hash VARCHAR(255) NOT NULL COMMENT 'Hash bcrypt para autenticación web',
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NULL,
    role ENUM('client', 'veterinarian', 'receptionist', 'admin') NOT NULL DEFAULT 'client',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uq_users_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS auth_tokens (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    jti CHAR(36) NOT NULL,
    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    token_type ENUM('access', 'refresh') NOT NULL DEFAULT 'access',
    expires_at DATETIME NOT NULL,
    revoked_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_used_at DATETIME NULL,
    user_agent VARCHAR(255) NULL,
    ip VARCHAR(45) NULL,

    CONSTRAINT pk_auth_tokens PRIMARY KEY (id),
    CONSTRAINT uq_auth_tokens_jti UNIQUE (jti),
    CONSTRAINT uq_auth_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_auth_tokens_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE CASCADE,

    INDEX idx_auth_tokens_user (user_id),
    INDEX idx_auth_tokens_expires (expires_at),
    INDEX idx_auth_tokens_revoked (revoked_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS pets (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    owner_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(100) NOT NULL,
    species VARCHAR(50) NOT NULL,
    breed VARCHAR(100) NULL,
    sex ENUM('male', 'female', 'unknown') NOT NULL DEFAULT 'unknown',
    birth_date DATE NULL,
    weight DECIMAL(6,2) NULL COMMENT 'Peso expresado en kilogramos',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    photo_data MEDIUMBLOB NULL COMMENT 'JPEG binario de la foto; máximo 1 MB',
    photo_mime VARCHAR(50) NULL,
    photo_size INT UNSIGNED NULL,
    photo_sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
    photo_updated_at TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT pk_pets PRIMARY KEY (id),
    CONSTRAINT fk_pets_owner
        FOREIGN KEY (owner_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_pets_weight CHECK (weight IS NULL OR weight > 0),
    CONSTRAINT chk_pets_photo_consistency CHECK (
        (
            photo_data IS NULL
            AND photo_mime IS NULL
            AND photo_size IS NULL
            AND photo_sha256 IS NULL
            AND photo_updated_at IS NULL
        )
        OR
        (
            photo_data IS NOT NULL
            AND photo_mime = 'image/jpeg'
            AND photo_size BETWEEN 1 AND 1048576
            AND photo_sha256 IS NOT NULL
            AND CHAR_LENGTH(photo_sha256) = 64
            AND photo_updated_at IS NOT NULL
        )
    ),

    INDEX idx_pets_owner_id (owner_id),
    INDEX idx_pets_active (active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS treatments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    pet_id BIGINT UNSIGNED NOT NULL,
    veterinarian_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(150) NOT NULL,
    notes TEXT NULL,
    total_sessions INT UNSIGNED NOT NULL,
    start_date DATE NOT NULL,
    status ENUM('active', 'completed', 'cancelled') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT pk_treatments PRIMARY KEY (id),
    CONSTRAINT fk_treatments_pet
        FOREIGN KEY (pet_id) REFERENCES pets(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_treatments_veterinarian
        FOREIGN KEY (veterinarian_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_treatments_total_sessions CHECK (total_sessions > 0),

    INDEX idx_treatments_pet_id (pet_id),
    INDEX idx_treatments_veterinarian_id (veterinarian_id),
    INDEX idx_treatments_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appointments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    pet_id BIGINT UNSIGNED NOT NULL,
    veterinarian_id BIGINT UNSIGNED NOT NULL,
    treatment_id BIGINT UNSIGNED NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    duration_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 30
        COMMENT 'Duración del turno en minutos; múltiplo de 30',
    reason VARCHAR(255) NOT NULL,
    status ENUM('pending', 'confirmed', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
    amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT pk_appointments PRIMARY KEY (id),
    CONSTRAINT fk_appointments_pet
        FOREIGN KEY (pet_id) REFERENCES pets(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_veterinarian
        FOREIGN KEY (veterinarian_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_appointments_treatment
        FOREIGN KEY (treatment_id) REFERENCES treatments(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_appointments_amount CHECK (amount >= 0),
    CONSTRAINT chk_appointments_duration CHECK (
        duration_minutes BETWEEN 30 AND 510
        AND MOD(duration_minutes, 30) = 0
    ),
    CONSTRAINT chk_appointments_schedule CHECK (
        TIME_TO_SEC(appointment_time) BETWEEN 32400 AND 63000
        AND SECOND(appointment_time) = 0
        AND MINUTE(appointment_time) IN (0, 30)
        AND TIME_TO_SEC(appointment_time) + (duration_minutes * 60) <= 63000
    ),

    INDEX idx_appointments_pet_id (pet_id),
    INDEX idx_appointments_vet_schedule (veterinarian_id, appointment_date, appointment_time),
    INDEX idx_appointments_treatment_id (treatment_id),
    INDEX idx_appointments_status_date (status, appointment_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    appointment_id BIGINT UNSIGNED NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    method ENUM('cash', 'transfer', 'card') NOT NULL,
    payment_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    registered_by_id BIGINT UNSIGNED NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT pk_payments PRIMARY KEY (id),
    CONSTRAINT fk_payments_appointment
        FOREIGN KEY (appointment_id) REFERENCES appointments(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_payments_registered_by
        FOREIGN KEY (registered_by_id) REFERENCES users(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_payments_amount CHECK (amount > 0),

    INDEX idx_payments_appointment_id (appointment_id),
    INDEX idx_payments_registered_by_id (registered_by_id),
    INDEX idx_payments_payment_date (payment_date)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- Usuario administrador inicial de demostracion.
-- Email: admin@patasana.com
-- Contrasena: Admin1234
-- Cambiar la contrasena en un entorno real.
-- -----------------------------------------------------------------------------
INSERT IGNORE INTO users
    (password_hash, first_name, last_name, email, phone, role, active)
VALUES
    ('$2b$12$tKQlImGVicvYMfRImsgw3eZRIdwv8f6lQxrUFzxs/JnoXyBZckWjy',
     'Admin', 'PataSana', 'admin@patasana.com', NULL, 'admin', TRUE);

UPDATE users
SET password_hash = '$2b$12$tKQlImGVicvYMfRImsgw3eZRIdwv8f6lQxrUFzxs/JnoXyBZckWjy',
    first_name = 'Admin',
    last_name = 'PataSana',
    role = 'admin',
    active = TRUE
WHERE email = 'admin@patasana.com';

-- La foto de la mascota se guarda en la misma fila para simplificar el alcance.
-- Los listados NO deben seleccionar photo_data; usar:
--   (photo_sha256 IS NOT NULL) AS has_photo, photo_size, photo_sha256, photo_updated_at
-- El BLOB se lee únicamente en GET /api/pets/:id/photo.
--
-- La fecha de nacimiento, si se informa, no debe ser futura; validar en el backend.
-- Nota de negocio:
-- Cada turno ocupa el intervalo [appointment_time, appointment_time + duration_minutes).
-- La disponibilidad debe validarse en el backend dentro de una transacción,
-- bloqueando los turnos del veterinario para la fecha y rechazando solapamientos.
-- Los turnos cancelados no bloquean.
-- El índice de agenda no reemplaza la validación de intervalos.
-- La FK asegura que el veterinario exista, pero el backend también debe
-- verificar que su rol sea 'veterinarian'.
--
-- El historial clínico no tiene tabla propia: se obtiene consultando
-- appointments (principalmente status = 'completed') y treatments por pet_id.
--
-- Validación de solapamiento (ejecutar dentro de una transacción):
-- SELECT id
--   FROM appointments
--  WHERE veterinarian_id = ?
--    AND appointment_date = ?
--    AND status <> 'cancelled'
--    AND appointment_time < :nuevo_fin
--    AND ADDTIME(appointment_time, SEC_TO_TIME(duration_minutes * 60)) > :nuevo_inicio
--  FOR UPDATE;

-- -----------------------------------------------------------------------------
-- Migración para bases existentes (ejecutar una sola vez si la tabla ya existe).
-- El CREATE TABLE IF NOT EXISTS no agrega columnas a tablas ya creadas.
-- -----------------------------------------------------------------------------
-- ALTER TABLE appointments
--     ADD COLUMN duration_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 30
--         COMMENT 'Duración del turno en minutos; múltiplo de 30'
--         AFTER appointment_time;

-- ALTER TABLE appointments
--     ADD CONSTRAINT chk_appointments_duration CHECK (
--         duration_minutes BETWEEN 30 AND 510
--         AND MOD(duration_minutes, 30) = 0
--     );

-- ALTER TABLE appointments
--     ADD CONSTRAINT chk_appointments_schedule CHECK (
--         TIME_TO_SEC(appointment_time) BETWEEN 32400 AND 63000
--         AND SECOND(appointment_time) = 0
--         AND MINUTE(appointment_time) IN (0, 30)
--         AND TIME_TO_SEC(appointment_time) + (duration_minutes * 60) <= 63000
--     );

-- -----------------------------------------------------------------------------
-- Migración para bases existentes: columnas de foto en pets.
-- Ejecutar una sola vez si la tabla pets ya existía sin estas columnas.
-- No ejecutar si la tabla ya fue creada con el nuevo script.
-- -----------------------------------------------------------------------------
-- ALTER TABLE pets
--     ADD COLUMN photo_data MEDIUMBLOB NULL
--         COMMENT 'JPEG binario de la foto; máximo 1 MB'
--         AFTER active,
--     ADD COLUMN photo_mime VARCHAR(50) NULL AFTER photo_data,
--     ADD COLUMN photo_size INT UNSIGNED NULL AFTER photo_mime,
--     ADD COLUMN photo_sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL
--         AFTER photo_size,
--     ADD COLUMN photo_updated_at TIMESTAMP NULL DEFAULT NULL AFTER photo_sha256,
--     ADD CONSTRAINT chk_pets_photo_consistency CHECK (
--         (
--             photo_data IS NULL
--             AND photo_mime IS NULL
--             AND photo_size IS NULL
--             AND photo_sha256 IS NULL
--             AND photo_updated_at IS NULL
--         )
--         OR
--         (
--             photo_data IS NOT NULL
--             AND photo_mime = 'image/jpeg'
--             AND photo_size BETWEEN 1 AND 1048576
--             AND photo_sha256 IS NOT NULL
--             AND CHAR_LENGTH(photo_sha256) = 64
--             AND photo_updated_at IS NOT NULL
--         )
--     );

-- -----------------------------------------------------------------------------
-- Migración para bases existentes: eliminar Firebase.
-- Ejecutar una sola vez el archivo migrations/2026-12-04-remove-firebase.sql.
-- No ejecutar si la base se creó con este script.
-- -----------------------------------------------------------------------------

-- =============================================================================
-- DATOS DE DEMOSTRACIÓN
-- Se cargan al final para que una única importación deje la base lista.
-- ADVERTENCIA: limpia pagos, turnos, tratamientos, mascotas y usuarios demo.
-- No ejecutar este script sobre una base de producción.
-- =============================================================================

USE patasana;

-- Datos de demostración.
-- ADVERTENCIA: limpia pagos, turnos, tratamientos, mascotas y usuarios demo.
-- No ejecutar sobre una base de producción.

DELETE FROM payments;
DELETE FROM appointments;
DELETE FROM treatments;
DELETE FROM pets;
DELETE FROM users
WHERE email IN (
                'cliente@patasana.com',
                'veterinario@patasana.com',
                'recepcion@patasana.com'
    );

-- Usuarios demo. Password para los tres: 123456
INSERT INTO users
(id, password_hash, first_name, last_name, email, phone, role, active)
VALUES
    (2, '$2b$12$z35TYDSso9rXfoEdgWP5wuyVFY.8YkMKhY3GpI4YhFsR7q5teXoJW',
     'Daniela', 'Pinerua', 'cliente@patasana.com', '1155550001', 'client', TRUE),
    (3, '$2b$12$8wM.ed6ff12MpeJL1QJ3eOPjvhmSXmfymOL2eNtMUwXmU9EJcYk9q',
     'Marcos', 'Di Filippo', 'veterinario@patasana.com', '1155550002', 'veterinarian', TRUE),
    (4, '$2b$12$osvo0QH0NYa5aQQmkrKgFegQbgaKfXhC3.WQ2db3tFxYYERHt8FWW',
     'Gianluca', 'Vilca', 'recepcion@patasana.com', '1155550003', 'receptionist', TRUE);

-- Mascotas del cliente (id 2)
INSERT INTO pets
(id, owner_id, name, species, breed, sex, birth_date, weight, active)
VALUES
    (1, 2, 'Luna',  'dog',  'Labrador', 'female', '2019-04-12', 28.5, TRUE),
    (2, 2, 'Milo',  'cat',  'Siames',   'male',   '2021-08-03', 4.2,  TRUE),
    (3, 2, 'Toby',  'dog',  'Beagle',   'male',   '2017-01-20', 12.1, TRUE),
    (4, 2, 'Kiwi',  'bird', 'Cotorra',  'female', '2022-06-15', 0.4,  TRUE),
    (5, 2, 'Nala',  'cat',  'Persa',    'female', '2020-11-09', 3.8,  TRUE),
    (6, 2, 'Rocky', 'dog',  'Bulldog',  'male',   '2018-02-25', 22.0, TRUE),
    (7, 2, 'Simba', 'cat',  'Naranja',  'male',   '2016-09-30', 5.1,  TRUE),
    (8, 2, 'Coco',  'dog',  'Caniche',  'female', '2023-01-10', 6.4,  TRUE);

-- Tratamientos del veterinario (id 3)
INSERT INTO treatments
(id, pet_id, veterinarian_id, name, notes, total_sessions, start_date, status)
VALUES
    (1, 3, 3, 'Rehabilitacion de cadera', 'Fisioterapia semanal.', 6,
     DATE_ADD(CURDATE(), INTERVAL -21 DAY), 'active'),
    (2, 2, 3, 'Tratamiento dermatologico', 'Control de alergia en la piel.', 4,
     DATE_ADD(CURDATE(), INTERVAL -7 DAY), 'active'),
    (3, 5, 3, 'Recuperacion post quirurgica', 'Control tras cirugia.', 1,
     DATE_ADD(CURDATE(), INTERVAL -60 DAY), 'completed'),
    (4, 7, 3, 'Control cardiaco', 'Seguimiento de soplo leve.', 5,
     DATE_ADD(CURDATE(), INTERVAL -35 DAY), 'active');

-- Turnos
INSERT INTO appointments
(id, pet_id, veterinarian_id, treatment_id, appointment_date, appointment_time,
 duration_minutes, reason, status, amount, notes)
VALUES
    (1, 1, 3, NULL, DATE_ADD(CURDATE(), INTERVAL -120 DAY), '09:00:00', 30,
     'Vacunacion anual', 'completed', 9000, 'Se aplica vacuna sextuple.'),
    (2, 8, 3, NULL, DATE_ADD(CURDATE(), INTERVAL -110 DAY), '10:30:00', 30,
     'Control general', 'completed', 10000, 'Buen estado general.'),
    (3, 6, 3, NULL, DATE_ADD(CURDATE(), INTERVAL -100 DAY), '11:00:00', 30,
     'Limpieza de oidos', 'completed', 8000, 'Leve otitis, se indican gotas.'),
    (4, 7, 3, NULL, DATE_ADD(CURDATE(), INTERVAL -95 DAY), '15:00:00', 30,
     'Control de peso', 'completed', 7000, 'Peso adecuado.'),
    (5, 5, 3, NULL, DATE_ADD(CURDATE(), INTERVAL -90 DAY), '09:30:00', 30,
     'Control geriatrico', 'completed', 11000, 'Se detecta soplo leve.'),
    (6, 3, 3, 1, DATE_ADD(CURDATE(), INTERVAL -30 DAY), '10:00:00', 30,
     'Sesion de rehabilitacion', 'completed', 10000, 'Buena evolucion.'),
    (7, 2, 3, 2, DATE_ADD(CURDATE(), INTERVAL -20 DAY), '11:30:00', 30,
     'Control dermatologico', 'completed', 9500, 'Mejora parcial.'),
    (8, 3, 3, 1, DATE_ADD(CURDATE(), INTERVAL -15 DAY), '10:00:00', 30,
     'Sesion de rehabilitacion', 'completed', 10000, 'Continua tratamiento.'),
    (9, 5, 3, 3, DATE_ADD(CURDATE(), INTERVAL -50 DAY), '16:00:00', 30,
     'Control post quirurgico', 'completed', 12000, 'Sin complicaciones.'),
    (10, 3, 3, 1, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '10:00:00', 30,
     'Sesion de rehabilitacion', 'confirmed', 10000, NULL),
    (11, 2, 3, 2, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '11:30:00', 30,
     'Control dermatologico', 'pending', 9500, NULL),
    (12, 7, 3, 4, DATE_ADD(CURDATE(), INTERVAL 5 DAY), '15:30:00', 30,
     'Control cardiaco', 'confirmed', 11000, NULL),
    (13, 1, 3, NULL, DATE_ADD(CURDATE(), INTERVAL 7 DAY), '09:00:00', 30,
     'Control general', 'pending', 10000, NULL),
    (14, 6, 3, NULL, DATE_ADD(CURDATE(), INTERVAL 10 DAY), '09:30:00', 30,
     'Vacunacion', 'confirmed', 8000, NULL);

-- Pagos registrados por recepcion (id 4)
INSERT INTO payments
(id, appointment_id, amount, method, payment_date, registered_by_id)
VALUES
    (1, 1, 9000,  'cash',     DATE_ADD(NOW(), INTERVAL -120 DAY), 4),
    (2, 2, 10000, 'transfer', DATE_ADD(NOW(), INTERVAL -110 DAY), 4),
    (3, 3, 8000,  'card',     DATE_ADD(NOW(), INTERVAL -100 DAY), 4),
    (4, 4, 7000,  'cash',     DATE_ADD(NOW(), INTERVAL -95 DAY),  4),
    (5, 5, 5000,  'cash',     DATE_ADD(NOW(), INTERVAL -90 DAY),  4),
    (6, 6, 10000, 'transfer', DATE_ADD(NOW(), INTERVAL -30 DAY),  4),
    (7, 7, 9500,  'card',     DATE_ADD(NOW(), INTERVAL -20 DAY),  4),
    (8, 8, 10000, 'cash',     DATE_ADD(NOW(), INTERVAL -15 DAY),  4),
    (9, 9, 12000, 'transfer', DATE_ADD(NOW(), INTERVAL -50 DAY),  4);
