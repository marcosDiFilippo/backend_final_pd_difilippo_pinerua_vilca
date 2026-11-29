-- PataSana - Esquema inicial de base de datos
-- Motor: MySQL 8.0.16+ (InnoDB)
-- La autenticación y las contraseñas son administradas por Firebase Authentication.
-- Esta base almacena perfiles, roles y datos del dominio veterinario.

CREATE DATABASE IF NOT EXISTS patasana
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE patasana;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    firebase_uid VARCHAR(128) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NULL,
    role ENUM('client', 'veterinarian', 'receptionist', 'admin') NOT NULL DEFAULT 'client',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT uq_users_firebase_uid UNIQUE (firebase_uid),
    CONSTRAINT uq_users_email UNIQUE (email)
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
