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

test('GET /api/auth/me sin token devuelve 401', async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`);
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'UNAUTHORIZED');
});

test('POST /api/auth/login con body vacio devuelve 422', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  const body = await response.json();

  assert.equal(response.status, 422);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('POST /api/auth/register con password corta devuelve 422', async () => {
  const response = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Juan',
      lastName: 'Perez',
      email: 'juan@example.com',
      password: '123',
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 422);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('PATCH /api/auth/me sin sesion devuelve 401', async () => {
  const response = await fetch(`${baseUrl}/api/auth/me`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ firstName: 'Juan' }),
  });

  assert.equal(response.status, 401);
});

test('POST /api/auth/register-profile ya no existe', async () => {
  const response = await fetch(`${baseUrl}/api/auth/register-profile`, {
    method: 'POST',
  });
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.equal(body.error.code, 'NOT_FOUND_ROUTE');
});

test('PATCH /api/users/:id/email-verified ya no existe', async () => {
  const response = await fetch(`${baseUrl}/api/users/2/email-verified`, {
    method: 'PATCH',
  });
  const body = await response.json();

  assert.equal(response.status, 404);
  assert.equal(body.error.code, 'NOT_FOUND_ROUTE');
});
