const { z } = require('zod');

const veterinarianIdSchema = z.object({
    id: z.coerce.number().int().positive(),
});

const listVeterinariansQuerySchema = z.object({
    active: z.preprocess(
        (value) => {
            if (value === 'true') return true;
            if (value === 'false') return false;
            if (value === 'all') return null;
            return value;
        },
        z.boolean().nullable().optional()
    ),
    search: z.string().trim().max(100).optional(),
});

const availabilityQuerySchema = z.object({
    date: z.string().date(),
    durationMinutes: z.coerce
        .number()
        .int()
        .min(30)
        .max(510)
        .refine((value) => value % 30 === 0, {
            message: 'La duracion debe ser multiplo de 30 minutos.',
        })
        .default(30),
    excludeAppointmentId: z.coerce
        .number()
        .int()
        .positive()
        .optional(),
});

module.exports = {
    veterinarianIdSchema,
    listVeterinariansQuerySchema,
    availabilityQuerySchema,
};
