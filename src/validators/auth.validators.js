const { z } = require('zod');

const email = z
  .string()
  .trim()
  .email('El correo electronico no es valido.')
  .max(255)
  .transform((value) => value.toLowerCase());

const name = z.string().trim().min(1).max(100);
const phone = z.string().trim().max(30).nullable().optional();
const password = z.string().min(8).max(72);

const registerSchema = z
  .object({
    firstName: name,
    lastName: name,
    email,
    password,
    phone,
  })
  .strict();

const loginSchema = z
  .object({
    email,
    password: z.string().min(1).max(72),
  })
  .strict();

const updateMeSchema = z
  .object({
    firstName: name.optional(),
    lastName: name.optional(),
    phone,
  })
  .strict()
  .refine(
    (value) =>
      value.firstName !== undefined ||
      value.lastName !== undefined ||
      value.phone !== undefined,
    { message: 'Debes enviar al menos un campo para actualizar.' }
  );

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(72),
    newPassword: password,
    confirmPassword: password,
  })
  .strict()
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: 'La nueva contrasena y su confirmacion no coinciden.',
    path: ['confirmPassword'],
  });

const registerProfileSchema = z
  .object({
    firstName: name,
    lastName: name,
    phone,
  })
  .strict();

const verifyEmailSchema = z
  .object({
    emailVerified: z.boolean(),
  })
  .strict();

module.exports = {
  registerSchema,
  loginSchema,
  updateMeSchema,
  changePasswordSchema,
  registerProfileSchema,
  verifyEmailSchema,
};
