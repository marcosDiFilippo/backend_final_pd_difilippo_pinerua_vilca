const { z } = require('zod');

const name = z.string().trim().min(1).max(100);
const phone = z.string().trim().max(30).nullable().optional();

const adminUpdateUserSchema = z
  .object({
    firstName: name.optional(),
    lastName: name.optional(),
    phone,
    role: z
      .enum(['client', 'veterinarian', 'receptionist', 'admin'])
      .optional(),
    active: z.boolean().optional(),
    emailVerified: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar.',
  });

module.exports = { adminUpdateUserSchema };
