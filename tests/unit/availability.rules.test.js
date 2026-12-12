const test = require('node:test');
const assert = require('node:assert/strict');

const {
    buildAvailableSlots,
} = require('../../src/domain/rules/availability.rules');

const baseOptions = {
    openingMinutes: 660, // 11:00
    closingMinutes: 750, // 12:30
    slotMinutes: 30,
    durationMinutes: 30,
    date: '2026-12-20',
    now: { date: '2026-12-12', minutes: 0 },
    isClient: true,
};

test('permite un turno inmediatamente después de otro', () => {
    const slots = buildAvailableSlots({
        ...baseOptions,
        busy: [{ start: 660, end: 690 }], // 11:00–11:30
    });

    assert.deepEqual(slots, ['11:30', '12:00']);
});

test('no permite un turno dentro de otro de mayor duración', () => {
    const slots = buildAvailableSlots({
        ...baseOptions,
        closingMinutes: 780, // 13:00
        busy: [{ start: 660, end: 720 }], // 11:00–12:00
    });

    assert.equal(slots.includes('11:30'), false);
    assert.equal(slots.includes('12:00'), true);
});

test('evalúa correctamente la duración del turno a agendar', () => {
    const slots = buildAvailableSlots({
        ...baseOptions,
        closingMinutes: 780, // 13:00
        durationMinutes: 60,
        busy: [{ start: 660, end: 690 }], // 11:00–11:30
    });

    assert.deepEqual(slots, ['11:30', '12:00']);
});

test('no ofrece horarios pasados del día actual al cliente', () => {
    const slots = buildAvailableSlots({
        ...baseOptions,
        date: '2026-12-12',
        now: { date: '2026-12-12', minutes: 690 }, // 11:30
        busy: [],
    });

    assert.deepEqual(slots, ['12:00']);
});
