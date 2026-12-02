const { z } = require('zod');

const treatmentIdSchema = z.object({
    id: z.coerce.number().int().positive(),
});

const name = z.string().trim().min(1).max(150);

const notes = z.string().trim().max(2000).nullable();

const totalSessions = z.number().int().positive();

const startDate = z.string().date();

const createTreatmentSchema = z
    .object({
        petId: z.number().int().positive(),
        veterinarianId: z.number().int().positive().optional(),
        name,
        notes: notes.optional(),
        totalSessions,
        startDate,
    })
    .strict();

const updateTreatmentSchema = z
    .object({
        name: name.optional(),
        notes: notes.optional(),
        totalSessions: totalSessions.optional(),
        startDate: startDate.optional(),
        status: z.enum(['active', 'completed', 'cancelled']).optional(),
    })
    .strict()
    .refine((value) => Object.keys(value).length > 0, {
        message: 'Debes enviar al menos un campo para actualizar.',
    });

const listTreatmentsQuerySchema = z
    .object({
        petId: z.coerce.number().int().positive().optional(),
        veterinarianId: z.coerce.number().int().positive().optional(),
        status: z.enum(['active', 'completed', 'cancelled']).optional(),
        from: z.string().date().optional(),
        to: z.string().date().optional(),
        page: z.coerce.number().int().positive().default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        sort: z.enum(['startDate', 'createdAt', 'status']).default('startDate'),
        order: z.enum(['asc', 'desc']).default('desc'),
    })
    .refine(
        (value) => !value.from || !value.to || value.from <= value.to,
        {
            message: 'La fecha desde no puede ser posterior a la fecha hasta.',
            path: ['from'],
        }
    );

module.exports = {
    treatmentIdSchema,
    createTreatmentSchema,
    updateTreatmentSchema,
    listTreatmentsQuerySchema,
};
