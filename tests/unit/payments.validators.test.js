const test = require('node:test');
const assert = require('node:assert/strict');

const {
    paymentIdSchema,
    createPaymentSchema,
    listPaymentsQuerySchema,
} = require('../../src/validators/payments.validators');

test('paymentId acepta un ID entero positivo', () => {
    const result = paymentIdSchema.safeParse({ id: '15' });

    assert.equal(result.success, true);
    assert.equal(result.data.id, 15);
});

test('paymentId rechaza un ID cero o negativo', () => {
    const zero = paymentIdSchema.safeParse({ id: '0' });
    const negative = paymentIdSchema.safeParse({ id: '-5' });

    assert.equal(zero.success, false);
    assert.equal(negative.success, false);
});

test('createPayment acepta datos validos', () => {
    const result = createPaymentSchema.safeParse({
        appointmentId: 3,
        amount: 5000,
        method: 'cash',
    });

    assert.equal(result.success, true);
});

test('createPayment acepta los metodos de pago permitidos', () => {
    const methods = ['cash', 'transfer', 'card'];

    for (const method of methods) {
        const result = createPaymentSchema.safeParse({
            appointmentId: 3,
            amount: 5000,
            method,
        });

        assert.equal(result.success, true);
    }
});

test('createPayment rechaza un importe igual o menor a cero', () => {
    const zero = createPaymentSchema.safeParse({
        appointmentId: 3,
        amount: 0,
        method: 'cash',
    });

    const negative = createPaymentSchema.safeParse({
        appointmentId: 3,
        amount: -100,
        method: 'cash',
    });

    assert.equal(zero.success, false);
    assert.equal(negative.success, false);
});

test('createPayment rechaza un importe superior al maximo permitido', () => {
    const result = createPaymentSchema.safeParse({
        appointmentId: 3,
        amount: 100000000,
        method: 'cash',
    });

    assert.equal(result.success, false);
});

test('createPayment rechaza un metodo de pago invalido', () => {
    const result = createPaymentSchema.safeParse({
        appointmentId: 3,
        amount: 5000,
        method: 'crypto',
    });

    assert.equal(result.success, false);
});

test('createPayment rechaza datos obligatorios faltantes', () => {
    const result = createPaymentSchema.safeParse({
        appointmentId: 3,
        amount: 5000,
    });

    assert.equal(result.success, false);
});

test('createPayment rechaza campos no permitidos', () => {
    const result = createPaymentSchema.safeParse({
        appointmentId: 3,
        amount: 5000,
        method: 'cash',
        registeredById: 2,
    });

    assert.equal(result.success, false);
});

test('amount acepta hasta dos decimales', () => {
    const result = createPaymentSchema.safeParse({
        appointmentId: 1,
        amount: 1500.75,
        method: 'cash',
    });

    assert.equal(result.success, true);
});

test('amount rechaza más de dos decimales', () => {
    const result = createPaymentSchema.safeParse({
        appointmentId: 1,
        amount: 1500.755,
        method: 'cash',
    });

    assert.equal(result.success, false);
});

test('listPayments aplica valores predeterminados', () => {
    const result = listPaymentsQuerySchema.safeParse({});

    assert.equal(result.success, true);
    assert.equal(result.data.page, 1);
    assert.equal(result.data.limit, 20);
});

test('listPayments convierte parametros de texto', () => {
    const result = listPaymentsQuerySchema.safeParse({
        appointmentId: '3',
        page: '2',
        limit: '50',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.appointmentId, 3);
    assert.equal(result.data.page, 2);
    assert.equal(result.data.limit, 50);
});

test('listPayments rechaza un limite mayor a 100', () => {
    const result = listPaymentsQuerySchema.safeParse({
        limit: '101',
    });

    assert.equal(result.success, false);
});

test('listPayments rechaza parametros invalidos', () => {
    const result = listPaymentsQuerySchema.safeParse({
        appointmentId: 'abc',
    });

    assert.equal(result.success, false);
});

test('listPayments rechaza campos no permitidos', () => {
    const result = listPaymentsQuerySchema.safeParse({
        page: '1',
        status: 'completed',
    });

    assert.equal(result.success, false);
});

test('createPayment acepta una fecha de pago valida', () => {
    const result = createPaymentSchema.safeParse({
        appointmentId: 3,
        amount: 5000,
        method: 'cash',
        paymentDate: '2026-11-30T14:30:00-03:00',
    });

    assert.equal(result.success, true);
});

test('createPayment rechaza una fecha de pago futura', () => {
    const result = createPaymentSchema.safeParse({
        appointmentId: 3,
        amount: 5000,
        method: 'cash',
        paymentDate: '2099-12-30T14:30:00-03:00',
    });

    assert.equal(result.success, false);
});

test('createPayment rechaza un formato de fecha invalido', () => {
    const result = createPaymentSchema.safeParse({
        appointmentId: 3,
        amount: 5000,
        method: 'cash',
        paymentDate: '30/11/2026',
    });

    assert.equal(result.success, false);
});

test('createPayment acepta que no se envie paymentDate', () => {
    const result = createPaymentSchema.safeParse({
        appointmentId: 3,
        amount: 5000,
        method: 'cash',
    });

    assert.equal(result.success, true);
});

test('listPayments acepta todos los filtros documentados', () => {
    const result = listPaymentsQuerySchema.safeParse({
        appointmentId: '3',
        from: '2026-11-01',
        to: '2026-11-30',
        method: 'transfer',
        page: '2',
        limit: '50',
        sort: 'amount',
        order: 'asc',
    });

    assert.equal(result.success, true);
});

test('listPayments aplica valores predeterminados de orden', () => {
    const result = listPaymentsQuerySchema.safeParse({});

    assert.equal(result.success, true);
    assert.equal(result.data.sort, 'paymentDate');
    assert.equal(result.data.order, 'desc');
});

test('listPayments rechaza un rango de fechas invertido', () => {
    const result = listPaymentsQuerySchema.safeParse({
        from: '2026-11-30',
        to: '2026-11-01',
    });

    assert.equal(result.success, false);
});

test('listPayments rechaza filtros no permitidos', () => {
    const result = listPaymentsQuerySchema.safeParse({
        method: 'crypto',
        sort: 'registeredBy',
        order: 'random',
    });

    assert.equal(result.success, false);
});