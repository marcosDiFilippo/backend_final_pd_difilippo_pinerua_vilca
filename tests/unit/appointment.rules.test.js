const test = require('node:test');
const assert = require('node:assert/strict');

const {
    timeToMinutes,
    minutesToTime,
    normalizeTime,
    isValidTimeBlock,
    isValidDuration,
    isWithinSchedule,
    intervalsOverlap,
    canTransition,
    canSetStatus,
    isReschedulable,
    isCancellable,
    isPastDate,
    isPastAppointment,
} = require('../../src/domain/rules/appointment.rules');

test('timeToMinutes y minutesToTime convierten correctamente', () => {
    assert.equal(timeToMinutes('09:00'), 540);
    assert.equal(timeToMinutes('17:30'), 1050);
    assert.equal(minutesToTime(570), '09:30');
    assert.equal(normalizeTime('09:30:00'), '09:30');
});

test('isValidTimeBlock acepta bloques de 30 dentro del horario', () => {
    assert.equal(isValidTimeBlock('09:00'), true);
    assert.equal(isValidTimeBlock('09:30'), true);
    assert.equal(isValidTimeBlock('17:30'), true);
});

test('isValidTimeBlock rechaza horas fuera de grilla o rango', () => {
    assert.equal(isValidTimeBlock('09:15'), false);
    assert.equal(isValidTimeBlock('08:30'), false);
    assert.equal(isValidTimeBlock('18:00'), false);
});

test('isValidDuration acepta multiplos de 30 entre 30 y 510', () => {
    assert.equal(isValidDuration(30), true);
    assert.equal(isValidDuration(60), true);
    assert.equal(isValidDuration(510), true);
});

test('isValidDuration rechaza valores fuera de rango', () => {
    assert.equal(isValidDuration(0), false);
    assert.equal(isValidDuration(45), false);
    assert.equal(isValidDuration(540), false);
});

test('isWithinSchedule valida el fin del turno', () => {
    assert.equal(isWithinSchedule(540, 30), true);
    assert.equal(isWithinSchedule(1020, 30), true);
    assert.equal(isWithinSchedule(1020, 60), false);
    assert.equal(isWithinSchedule(510, 30), false);
});

test('intervalsOverlap detecta solapamientos exactos, parciales y adyacentes', () => {
    assert.equal(intervalsOverlap(540, 600, 540, 600), true);
    assert.equal(intervalsOverlap(540, 600, 570, 630), true);
    assert.equal(intervalsOverlap(540, 600, 600, 630), false);
});

test('canTransition permite las transiciones documentadas', () => {
    assert.equal(canTransition('pending', 'confirmed'), true);
    assert.equal(canTransition('pending', 'completed'), true);
    assert.equal(canTransition('pending', 'cancelled'), true);
    assert.equal(canTransition('confirmed', 'completed'), true);
    assert.equal(canTransition('confirmed', 'cancelled'), true);
    assert.equal(canTransition('completed', 'cancelled'), false);
    assert.equal(canTransition('cancelled', 'confirmed'), false);
});

test('canSetStatus permite mantener el estado actual', () => {
    assert.equal(canSetStatus('pending', 'pending'), true);
    assert.equal(canSetStatus('confirmed', 'confirmed'), true);
    assert.equal(canSetStatus('completed', 'completed'), true);
});

test('isReschedulable e isCancellable solo para pending y confirmed', () => {
    assert.equal(isReschedulable('pending'), true);
    assert.equal(isReschedulable('confirmed'), true);
    assert.equal(isReschedulable('completed'), false);
    assert.equal(isCancellable('cancelled'), false);
});

test('isPastDate compara contra la fecha de la clinica', () => {
    const now = { date: '2026-12-02', time: '10:00', minutes: 600 };

    assert.equal(isPastDate('2026-12-01', now), true);
    assert.equal(isPastDate('2026-12-02', now), false);
    assert.equal(isPastDate('2026-12-03', now), false);
});

test('isPastAppointment compara fecha y hora', () => {
    const now = { date: '2026-12-02', time: '10:00', minutes: 600 };

    assert.equal(isPastAppointment('2026-12-01', '09:00', now), true);
    assert.equal(isPastAppointment('2026-12-02', '09:30', now), true);
    assert.equal(isPastAppointment('2026-12-02', '10:00', now), true);
    assert.equal(isPastAppointment('2026-12-02', '10:30', now), false);
    assert.equal(isPastAppointment('2026-12-03', '09:00', now), false);
});
