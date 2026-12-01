const { z } = require('zod');

const appointmentIdSchema = z.object({
    id: z.coerce.number().int().positive(),
});

const appointmentDate = z.string().date();

const appointmentTime = z
    .string()
    .regex(
        /^([01]\d|2[0-3]):(00|30)$/,
        'La hora debe tener el formato HH:mm y estar en bloques de 30 minutos.'
    );

const durationMinutes = z
    .number()
    .int()
    .min(30)
    .max(510)
    .refine((value) => value % 30 === 0, {
        message: 'La duracion debe ser multiplo de 30 minutos.',
    });

const reason = z.string().trim().min(1).max(255);

const amount = z.number().min(0).max(99999999.99);

const notes = z.string().trim().max(2000).nullable();

const createAppointmentSchema = z
    .object({
        petId: z.number().int().positive(),
        veterinarianId: z.number().int().positive(),
        treatmentId: z.number().int().positive().nullable().optional(),
        appointmentDate,
        appointmentTime,
        durationMinutes: durationMinutes.default(30),
        reason,
        amount: amount.optional(),
        notes: notes.optional(),
        status: z.enum(['pending', 'confirmed']).optional(),
    })
    .strict();

const putAppointmentSchema = z
    .object({
        petId: z.number().int().positive(),
        veterinarianId: z.number().int().positive(),
        treatmentId: z.number().int().positive().nullable(),
        appointmentDate,
        appointmentTime,
        durationMinutes,
        reason,
        amount,
        notes,
        status: z.enum(['pending', 'confirmed', 'cancelled']),
    })
    .strict();

const patchAppointmentSchema = z
    .object({
        status: z.enum(['confirmed', 'completed', 'cancelled']).optional(),
        appointmentDate: appointmentDate.optional(),
        appointmentTime: appointmentTime.optional(),
        durationMinutes: durationMinutes.optional(),
        veterinarianId: z.number().int().positive().optional(),
        reason: reason.optional(),
        notes: notes.optional(),
        amount: amount.optional(),
    })
    .strict()
    .refine((value) => Object.keys(value).length > 0, {
        message: 'Debes enviar al menos un campo para actualizar.',
    });

const listAppointmentsQuerySchema = z
    .object({
        date: appointmentDate.optional(),
        from: appointmentDate.optional(),
        to: appointmentDate.optional(),
        status: z
            .enum(['pending', 'confirmed', 'completed', 'cancelled'])
            .optional(),
        veterinarianId: z.coerce.number().int().positive().optional(),
        petId: z.coerce.number().int().positive().optional(),
        treatmentId: z.coerce.number().int().positive().optional(),
        ownerId: z.coerce.number().int().positive().optional(),
        page: z.coerce.number().int().positive().default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        sort: z
            .enum(['appointmentDate', 'appointmentTime', 'createdAt', 'status'])
            .default('appointmentDate'),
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
    appointmentIdSchema,
    createAppointmentSchema,
    putAppointmentSchema,
    patchAppointmentSchema,
    listAppointmentsQuerySchema,
};
