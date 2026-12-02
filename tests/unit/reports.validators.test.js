const test = require('node:test');
const assert = require('node:assert/strict');

const {
    reportSummaryQuerySchema,
} = require('../../src/validators/reports.validators');

test('Acepta un rango de fechas válido', () => {
    const result = reportSummaryQuerySchema.safeParse({
        from: '2026-11-01',
        to: '2026-11-30',
    });

    assert.equal(result.success, true);
});

test('Rechaza una fecha desde posterior a fecha hasta', () => {
    const result = reportSummaryQuerySchema.safeParse({
        from: '2026-11-30',
        to: '2026-11-01',
    });

    assert.equal(result.success, false);
});

test('Rechaza fechas con formato inválido', () => {
    const result = reportSummaryQuerySchema.safeParse({
        from: '01-11-2026',
        to: '2026-11-30',
    });

    assert.equal(result.success, false);
});

test('Rechaza parámetros adicionales', () => {
    const result = reportSummaryQuerySchema.safeParse({
        from: '2026-11-01',
        to: '2026-11-30',
        page: 1,
    });

    assert.equal(result.success, false);
});

test('Aplica valores predeterminados cuando no se envían fechas', () => {
    const result = reportSummaryQuerySchema.safeParse({});

    assert.equal(result.success, true);
    assert.match(result.data.from, /^\d{4}-\d{2}-01$/);
    assert.match(result.data.to, /^\d{4}-\d{2}-\d{2}$/);
});
