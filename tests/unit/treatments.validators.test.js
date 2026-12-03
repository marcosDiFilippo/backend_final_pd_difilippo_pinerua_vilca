const test = require('node:test');
const assert = require('node:assert/strict');

const {
    treatmentIdSchema,
    createTreatmentSchema,
    updateTreatmentSchema,
    listTreatmentsQuerySchema,
} = require('../../src/validators/treatments.validators');

test('treatmentId acepta un ID entero positivo', () => {
    const result = treatmentIdSchema.safeParse({ id: '15' });

    assert.equal(result.success, true);
    assert.equal(result.data.id, 15);
});

test('treatmentId rechaza un ID cero o negativo', () => {
    const zero = treatmentIdSchema.safeParse({ id: '0' });
    const negative = treatmentIdSchema.safeParse({ id: '-5' });

    assert.equal(zero.success, false);
    assert.equal(negative.success, false);
});

test('createTreatment acepta datos validos con veterinario y notas', () => {
    const result = createTreatmentSchema.safeParse({
        petId: 3,
        veterinarianId: 2,
        name: 'Tratamiento dermatologico',
        notes: 'Control cada 15 dias.',
        totalSessions: 4,
        startDate: '2026-11-01',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.petId, 3);
    assert.equal(result.data.veterinarianId, 2);
});

test('createTreatment acepta datos sin veterinario y sin notas', () => {
    const result = createTreatmentSchema.safeParse({
        petId: 3,
        name: 'Tratamiento dermatologico',
        totalSessions: 4,
        startDate: '2026-11-01',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.veterinarianId, undefined);
    assert.equal(result.data.notes, undefined);
});

test('createTreatment acepta notas nulas', () => {
    const result = createTreatmentSchema.safeParse({
        petId: 3,
        name: 'Tratamiento dermatologico',
        notes: null,
        totalSessions: 4,
        startDate: '2026-11-01',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.notes, null);
});

test('createTreatment rechaza datos obligatorios faltantes', () => {
    const withoutPet = createTreatmentSchema.safeParse({
        name: 'Tratamiento',
        totalSessions: 4,
        startDate: '2026-11-01',
    });

    const withoutName = createTreatmentSchema.safeParse({
        petId: 3,
        totalSessions: 4,
        startDate: '2026-11-01',
    });

    assert.equal(withoutPet.success, false);
    assert.equal(withoutName.success, false);
});

test('createTreatment rechaza totalSessions igual a cero', () => {
    const result = createTreatmentSchema.safeParse({
        petId: 3,
        name: 'Tratamiento',
        totalSessions: 0,
        startDate: '2026-11-01',
    });

    assert.equal(result.success, false);
});

test('createTreatment rechaza una fecha invalida', () => {
    const result = createTreatmentSchema.safeParse({
        petId: 3,
        name: 'Tratamiento',
        totalSessions: 4,
        startDate: '01/11/2026',
    });

    assert.equal(result.success, false);
});

test('createTreatment rechaza campos no permitidos', () => {
    const withStatus = createTreatmentSchema.safeParse({
        petId: 3,
        name: 'Tratamiento',
        totalSessions: 4,
        startDate: '2026-11-01',
        status: 'active',
    });

    const withOwner = createTreatmentSchema.safeParse({
        petId: 3,
        name: 'Tratamiento',
        totalSessions: 4,
        startDate: '2026-11-01',
        ownerId: 9,
    });

    assert.equal(withStatus.success, false);
    assert.equal(withOwner.success, false);
});

test('updateTreatment acepta una actualizacion completa y notas nulas', () => {
    const result = updateTreatmentSchema.safeParse({
        name: 'Tratamiento actualizado',
        notes: null,
        totalSessions: 5,
        startDate: '2026-11-02',
        status: 'completed',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.notes, null);
    assert.equal(result.data.status, 'completed');
});

test('updateTreatment rechaza un body vacio', () => {
    const result = updateTreatmentSchema.safeParse({});

    assert.equal(result.success, false);
});

test('updateTreatment acepta una actualizacion parcial', () => {
    const result = updateTreatmentSchema.safeParse({
        status: 'completed',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.status, 'completed');
});

test('updateTreatment acepta el estado cancelled', () => {
    const result = updateTreatmentSchema.safeParse({
        status: 'cancelled',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.status, 'cancelled');
});

test('updateTreatment rechaza null en campos no nullable', () => {
    assert.equal(
        updateTreatmentSchema.safeParse({ name: null }).success,
        false
    );
    assert.equal(
        updateTreatmentSchema.safeParse({ totalSessions: null }).success,
        false
    );
    assert.equal(
        updateTreatmentSchema.safeParse({ startDate: null }).success,
        false
    );
    assert.equal(
        updateTreatmentSchema.safeParse({ status: null }).success,
        false
    );
});

test('updateTreatment rechaza campos inmutables', () => {
    const result = updateTreatmentSchema.safeParse({
        name: 'Tratamiento',
        notes: null,
        totalSessions: 5,
        startDate: '2026-11-02',
        status: 'active',
        petId: 3,
    });

    assert.equal(result.success, false);
});

test('listTreatments aplica valores predeterminados', () => {
    const result = listTreatmentsQuerySchema.safeParse({});

    assert.equal(result.success, true);
    assert.equal(result.data.page, 1);
    assert.equal(result.data.limit, 20);
    assert.equal(result.data.sort, 'startDate');
    assert.equal(result.data.order, 'desc');
});

test('listTreatments convierte parametros de texto', () => {
    const result = listTreatmentsQuerySchema.safeParse({
        petId: '3',
        veterinarianId: '2',
        page: '2',
        limit: '50',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.petId, 3);
    assert.equal(result.data.veterinarianId, 2);
    assert.equal(result.data.page, 2);
    assert.equal(result.data.limit, 50);
});

test('listTreatments rechaza from posterior a to', () => {
    const result = listTreatmentsQuerySchema.safeParse({
        from: '2026-12-01',
        to: '2026-11-01',
    });

    assert.equal(result.success, false);
});

test('listTreatments rechaza un limite mayor a 100', () => {
    const result = listTreatmentsQuerySchema.safeParse({ limit: '101' });

    assert.equal(result.success, false);
});

test('listTreatments rechaza un estado invalido', () => {
    const result = listTreatmentsQuerySchema.safeParse({ status: 'pending' });

    assert.equal(result.success, false);
});

test('listTreatments rechaza una fecha con formato invalido', () => {
    const result = listTreatmentsQuerySchema.safeParse({ from: '2026/11/01' });

    assert.equal(result.success, false);
});
