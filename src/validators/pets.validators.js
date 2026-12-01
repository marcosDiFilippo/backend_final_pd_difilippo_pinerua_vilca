const { z } = require('zod');

const petIdSchema = z.object({
    id: z.coerce.number().int().positive(),
});

const name = z.string().trim().min(1).max(100);

const species = z.enum([
    'dog',
    'cat',
    'bird',
    'rodent',
    'other',
]);

const sex = z.enum(['male', 'female', 'unknown']);

const breed = z.string().trim().max(100).nullable();

const birthDate = z
    .string()
    .date()
    .refine((value) => value <= new Date().toISOString().slice(0, 10), {
        message: 'La fecha de nacimiento no puede ser futura.',
    })
    .nullable();

const weight = z.number().positive().max(9999.99).nullable();

const createPetSchema = z
    .object({
        ownerId: z.number().int().positive().optional(),
        name,
        species,
        breed: breed.optional(),
        sex: sex.optional().default('unknown'),
        birthDate: birthDate.optional(),
        weight: weight.optional(),
    })
    .strict();

const updatePetSchema = z
    .object({
        name,
        species,
        breed,
        sex,
        birthDate,
        weight,
        active: z.boolean().optional(),
    })
    .strict();


const listPetsQuerySchema = z.object({
    ownerId: z.coerce.number().int().positive().optional(),

    active: z.preprocess(
        (value) => {
            if (value === 'true') return true;
            if (value === 'false') return false;
            return value;
        },
        z.boolean().optional()
    ),

    species: species.optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z.enum(['name', 'createdAt', 'species']).default('createdAt'),
    order: z.enum(['asc', 'desc']).default('desc'),
});

module.exports = {
    petIdSchema,
    createPetSchema,
    updatePetSchema,
    listPetsQuerySchema,
};
