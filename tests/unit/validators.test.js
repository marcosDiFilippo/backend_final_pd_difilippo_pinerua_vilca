const test = require('node:test');
const assert = require('node:assert/strict');

const authValidators = require('../../src/validators/auth.validators');
const {
  adminUpdateUserSchema,
} = require('../../src/validators/users.validators');

const {
  registerSchema,
  loginSchema,
  changePasswordSchema,
} = authValidators;

test('auth validators ya no exportan flujos mobile', () => {
  assert.equal(authValidators.registerProfileSchema, undefined);
  assert.equal(authValidators.verifyEmailSchema, undefined);
});

test('adminUpdateUserSchema rechaza emailVerified', () => {
  const result = adminUpdateUserSchema.safeParse({ emailVerified: true });

  assert.equal(result.success, false);
});

test('register acepta datos validos', () => {
  const result = registerSchema.safeParse({
    firstName: 'Juan',
    lastName: 'Perez',
    email: 'JUAN@EXAMPLE.COM',
    password: '12345678',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.email, 'juan@example.com');
});

test('register rechaza password corta', () => {
  const result = registerSchema.safeParse({
    firstName: 'Juan',
    lastName: 'Perez',
    email: 'juan@example.com',
    password: '123',
  });

  assert.equal(result.success, false);
});

test('login rechaza email invalido', () => {
  const result = loginSchema.safeParse({
    email: 'no-es-email',
    password: '12345678',
  });

  assert.equal(result.success, false);
});

test('changePassword exige confirmacion igual', () => {
  const result = changePasswordSchema.safeParse({
    currentPassword: 'actual123',
    newPassword: 'nueva1234',
    confirmPassword: 'otra1234',
  });

  assert.equal(result.success, false);
});
