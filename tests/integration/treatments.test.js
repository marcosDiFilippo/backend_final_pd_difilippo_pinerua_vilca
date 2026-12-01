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

test('GET /api/treatments sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/treatments`);
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'UNAUTHORIZED');
});

test('POST /api/treatments sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/treatments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            petId: 3,
            name: 'Tratamiento',
            totalSessions: 4,
            startDate: '2026-11-01',
        }),
    });

    assert.equal(response.status, 401);
});

test('GET /api/treatments/:id sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/treatments/abc`);

    assert.equal(response.status, 401);
});

test('PUT /api/treatments/:id sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/treatments/1`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: 'Tratamiento',
            notes: null,
            totalSessions: 4,
            startDate: '2026-11-01',
            status: 'active',
        }),
    });

    assert.equal(response.status, 401);
});

test('DELETE /api/treatments/:id sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/treatments/1`, {
        method: 'DELETE',
    });

    assert.equal(response.status, 401);
});
