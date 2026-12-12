const test = require('node:test');
const assert = require('node:assert/strict');

const {
    veterinarianIdSchema,
    listVeterinariansQuerySchema,
    availabilityQuerySchema,
} = require('../../src/validators/veterinarians.validators');

test('veterinarianId acepta un ID entero positivo', () => {
    const result = veterinarianIdSchema.safeParse({ id: '2' });

    assert.equal(result.success, true);
    assert.equal(result.data.id, 2);
});

test('veterinarianId rechaza un ID invalido', () => {
    assert.equal(veterinarianIdSchema.safeParse({ id: '0' }).success, false);
    assert.equal(veterinarianIdSchema.safeParse({ id: '-1' }).success, false);
});

test('listVeterinarians interpreta active como booleano', () => {
    const active = listVeterinariansQuerySchema.safeParse({
        active: 'true',
    });
    const inactive = listVeterinariansQuerySchema.safeParse({
        active: 'false',
    });

    assert.equal(active.success, true);
    assert.equal(active.data.active, true);
    assert.equal(inactive.data.active, false);
});

test('listVeterinarians interpreta all como sin filtro', () => {
    const result = listVeterinariansQuerySchema.safeParse({
        active: 'all',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.active, null);
});

test('listVeterinarians acepta busqueda', () => {
    const result = listVeterinariansQuerySchema.safeParse({
        search: 'Laura',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.search, 'Laura');
});

test('availability exige fecha y aplica duracion default', () => {
    const result = availabilityQuerySchema.safeParse({
        date: '2026-12-02',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.durationMinutes, 30);
});

test('availability rechaza fecha faltante', () => {
    const result = availabilityQuerySchema.safeParse({});

    assert.equal(result.success, false);
});

test('availability rechaza duracion invalida', () => {
    const result = availabilityQuerySchema.safeParse({
        date: '2026-12-02',
        durationMinutes: '45',
    });

    assert.equal(result.success, false);
});

test('availability acepta excludeAppointmentId', () => {
    const result = availabilityQuerySchema.safeParse({
        date: '2026-12-02',
        excludeAppointmentId: '15',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.excludeAppointmentId, 15);
});

test('availability rechaza excludeAppointmentId invalido', () => {
    const result = availabilityQuerySchema.safeParse({
        date: '2026-12-02',
        excludeAppointmentId: 'abc',
    });

    assert.equal(result.success, false);
});
