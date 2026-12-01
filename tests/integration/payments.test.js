process.env.NODE_ENV = 'test';
process.env.DB_USER = 'test';
process.env.DB_NAME = 'patasana_test';
process.env.JWT_ACCESS_TOKEN_SECRET = 'test-secret';

const test = require('node:test');
const assert = require('node:assert/strict');

const app = require('../../src/app');

let server;
let baseUrl;

test.before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
    server.close();
});

test('GET /api/payments sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/payments`);
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'UNAUTHORIZED');
});

test('POST /api/payments sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            appointmentId: 3,
            amount: 5000,
            method: 'cash',
        }),
    });
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'UNAUTHORIZED');
});

test('GET /api/payments/:id sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/payments/1`);
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'UNAUTHORIZED');
});