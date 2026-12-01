const test = require('node:test');
const assert = require('node:assert/strict');

const {
    appointmentIdSchema,
    createAppointmentSchema,
    putAppointmentSchema,
    patchAppointmentSchema,
    listAppointmentsQuerySchema,
} = require('../../src/validators/appointments.validators');

test('appointmentId acepta un ID entero positivo', () => {
    const result = appointmentIdSchema.safeParse({ id: '15' });

    assert.equal(result.success, true);
    assert.equal(result.data.id, 15);
});

test('appointmentId rechaza un ID cero o negativo', () => {
    const zero = appointmentIdSchema.safeParse({ id: '0' });
    const negative = appointmentIdSchema.safeParse({ id: '-5' });

    assert.equal(zero.success, false);
    assert.equal(negative.success, false);
});

test('createAppointment acepta datos validos y aplica duracion default', () => {
    const result = createAppointmentSchema.safeParse({
        petId: 3,
        veterinarianId: 2,
        appointmentDate: '2026-12-02',
        appointmentTime: '09:30',
        reason: 'Control general',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.durationMinutes, 30);
    assert.equal(result.data.treatmentId, undefined);
});

test('createAppointment acepta tratamiento y notas nulas', () => {
    const result = createAppointmentSchema.safeParse({
        petId: 3,
        veterinarianId: 2,
        treatmentId: 5,
        appointmentDate: '2026-12-02',
        appointmentTime: '09:30',
        durationMinutes: 60,
        reason: 'Control general',
        notes: null,
        amount: 10000,
        status: 'confirmed',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.treatmentId, 5);
    assert.equal(result.data.notes, null);
});

test('createAppointment rechaza campos obligatorios faltantes', () => {
    const result = createAppointmentSchema.safeParse({
        appointmentDate: '2026-12-02',
        appointmentTime: '09:30',
    });

    assert.equal(result.success, false);
});

test('createAppointment rechaza una hora fuera de grilla', () => {
    const result = createAppointmentSchema.safeParse({
        petId: 3,
        veterinarianId: 2,
        appointmentDate: '2026-12-02',
        appointmentTime: '09:15',
        reason: 'Control general',
    });

    assert.equal(result.success, false);
});

test('createAppointment rechaza una duracion invalida', () => {
    const result = createAppointmentSchema.safeParse({
        petId: 3,
        veterinarianId: 2,
        appointmentDate: '2026-12-02',
        appointmentTime: '09:30',
        durationMinutes: 45,
        reason: 'Control general',
    });

    assert.equal(result.success, false);
});

test('createAppointment rechaza campos no permitidos', () => {
    const result = createAppointmentSchema.safeParse({
        petId: 3,
        veterinarianId: 2,
        appointmentDate: '2026-12-02',
        appointmentTime: '09:30',
        reason: 'Control general',
        ownerId: 9,
    });

    assert.equal(result.success, false);
});

test('putAppointment exige todos los campos', () => {
    const result = putAppointmentSchema.safeParse({
        petId: 3,
        veterinarianId: 2,
        treatmentId: null,
        appointmentDate: '2026-12-02',
        appointmentTime: '09:30',
        durationMinutes: 30,
        reason: 'Control general',
        amount: 10000,
        notes: null,
        status: 'confirmed',
    });

    assert.equal(result.success, true);
});

test('putAppointment rechaza campos faltantes', () => {
    const result = putAppointmentSchema.safeParse({
        petId: 3,
        veterinarianId: 2,
        appointmentDate: '2026-12-02',
        appointmentTime: '09:30',
        status: 'confirmed',
    });

    assert.equal(result.success, false);
});

test('putAppointment rechaza el estado completed', () => {
    const result = putAppointmentSchema.safeParse({
        petId: 3,
        veterinarianId: 2,
        treatmentId: null,
        appointmentDate: '2026-12-02',
        appointmentTime: '09:30',
        durationMinutes: 30,
        reason: 'Control general',
        amount: 10000,
        notes: null,
        status: 'completed',
    });

    assert.equal(result.success, false);
});

test('patchAppointment acepta un cambio parcial', () => {
    const result = patchAppointmentSchema.safeParse({
        status: 'confirmed',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.status, 'confirmed');
});

test('patchAppointment rechaza un body vacio', () => {
    const result = patchAppointmentSchema.safeParse({});

    assert.equal(result.success, false);
});

test('patchAppointment rechaza el estado pending', () => {
    const result = patchAppointmentSchema.safeParse({
        status: 'pending',
    });

    assert.equal(result.success, false);
});

test('patchAppointment rechaza campos inmutables', () => {
    const result = patchAppointmentSchema.safeParse({
        petId: 3,
    });

    assert.equal(result.success, false);
});

test('listAppointments aplica valores predeterminados', () => {
    const result = listAppointmentsQuerySchema.safeParse({});

    assert.equal(result.success, true);
    assert.equal(result.data.page, 1);
    assert.equal(result.data.limit, 20);
    assert.equal(result.data.sort, 'appointmentDate');
    assert.equal(result.data.order, 'desc');
});

test('listAppointments convierte parametros de texto', () => {
    const result = listAppointmentsQuerySchema.safeParse({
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

test('listAppointments rechaza from posterior a to', () => {
    const result = listAppointmentsQuerySchema.safeParse({
        from: '2026-12-03',
        to: '2026-12-02',
    });

    assert.equal(result.success, false);
});

test('listAppointments rechaza un limite mayor a 100', () => {
    const result = listAppointmentsQuerySchema.safeParse({ limit: '101' });

    assert.equal(result.success, false);
});

test('listAppointments rechaza un estado invalido', () => {
    const result = listAppointmentsQuerySchema.safeParse({
        status: 'inventado',
    });

    assert.equal(result.success, false);
});
