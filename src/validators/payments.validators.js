const { z } = require('zod');

const paymentIdSchema = z.object({
    id: z.coerce.number().int().positive(),
});

const amountField = z
    .number()
    .positive()
    .max(99999999.99)
    .refine(
        (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
        {
            message: 'El importe debe tener como máximo dos decimales.',
        }
    );

const paymentDateField = z
    .string()
    .datetime({ offset: true })
    .refine((value) => new Date(value) <= new Date(), {
        message: 'La fecha del pago no puede ser futura.',
    });

const createPaymentSchema = z
    .object({
        appointmentId: z.number().int().positive(),
        amount: amountField,
        method: z.enum(['cash', 'transfer', 'card']),
        paymentDate: paymentDateField.optional(),
    })
    .strict();

const updatePaymentSchema = z
    .object({
        amount: amountField.optional(),
        method: z.enum(['cash', 'transfer', 'card']).optional(),
        paymentDate: paymentDateField.optional(),
    })
    .strict()
    .refine((value) => Object.keys(value).length > 0, {
        message: 'Hay que enviar al menos un campo para actualizar.',
    });

const listPaymentsQuerySchema = z
    .object({
        appointmentId: z.coerce.number().int().positive().optional(),
        from: z.string().date().optional(),
        to: z.string().date().optional(),
        method: z.enum(['cash', 'transfer', 'card']).optional(),
        page: z.coerce.number().int().positive().default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        sort: z.enum(['paymentDate', 'amount']).default('paymentDate'),
        order: z.enum(['asc', 'desc']).default('desc'),
    })
    .strict()
    .refine(
        (value) => !value.from || !value.to || value.from <= value.to,
        {
            message: 'La fecha desde no puede ser posterior a la fecha hasta.',
            path: ['from'],
        }
    );

module.exports = {
    paymentIdSchema,
    createPaymentSchema,
    updatePaymentSchema,
    listPaymentsQuerySchema,
};