const { z } = require('zod');

const getToday = () => {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
};

const getFirstDayOfCurrentMonth = () => {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    return `${year}-${month}-01`;
};

const reportSummaryQuerySchema = z
    .object({
        from: z.string().date().default(getFirstDayOfCurrentMonth),
        to: z.string().date().default(getToday),
    })
    .strict()
    .refine(
        (value) => value.from <= value.to,
        {
            message: 'La fecha desde no puede ser posterior a la fecha hasta.',
            path: ['from'],
        }
    );

module.exports = {
    reportSummaryQuerySchema,
};
