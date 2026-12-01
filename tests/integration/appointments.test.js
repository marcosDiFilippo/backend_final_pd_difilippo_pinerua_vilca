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

test('GET /api/appointments sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/appointments`);

    assert.equal(response.status, 401);
});

test('POST /api/appointments sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            petId: 3,
            veterinarianId: 2,
            appointmentDate: '2026-12-02',
            appointmentTime: '09:30',
            reason: 'Control general',
        }),
    });

    assert.equal(response.status, 401);
});

test('GET /api/appointments/:id sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/appointments/abc`);

    assert.equal(response.status, 401);
});

test('PUT /api/appointments/:id sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/appointments/1`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
    });

    assert.equal(response.status, 401);
});

test('PATCH /api/appointments/:id sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/appointments/1`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'confirmed' }),
    });

    assert.equal(response.status, 401);
});

test('DELETE /api/appointments/:id sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/appointments/1`, {
        method: 'DELETE',
    });

    assert.equal(response.status, 401);
});

test('GET /api/veterinarians sin token devuelve 401', async () => {
    const response = await fetch(`${baseUrl}/api/veterinarians`);

    assert.equal(response.status, 401);
});

test('GET /api/veterinarians/:id/availability sin token devuelve 401', async () => {
    const response = await fetch(
        `${baseUrl}/api/veterinarians/2/availability?date=2026-12-02`
    );

    assert.equal(response.status, 401);
});
