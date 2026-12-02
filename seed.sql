USE patasana;

-- Solo para base de demo: limpia datos de dominio y usuarios demo.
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
(id, firebase_uid, password_hash, first_name, last_name, email, email_verified, phone, role, active)
VALUES
    (2, NULL, '$2b$12$z35TYDSso9rXfoEdgWP5wuyVFY.8YkMKhY3GpI4YhFsR7q5teXoJW',
     'Daniela', 'Pinerua', 'cliente@patasana.com', TRUE, '1155550001', 'client', TRUE),
    (3, NULL, '$2b$12$8wM.ed6ff12MpeJL1QJ3eOPjvhmSXmfymOL2eNtMUwXmU9EJcYk9q',
     'Marcos', 'Di Filippo', 'veterinario@patasana.com', TRUE, '1155550002', 'veterinarian', TRUE),
    (4, NULL, '$2b$12$osvo0QH0NYa5aQQmkrKgFegQbgaKfXhC3.WQ2db3tFxYYERHt8FWW',
     'Gianluca', 'Vilca', 'recepcion@patasana.com', TRUE, '1155550003', 'receptionist', TRUE);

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