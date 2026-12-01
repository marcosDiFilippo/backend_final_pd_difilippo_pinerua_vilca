const env = require('../config/env');

function clinicNow(date = new Date()) {
    const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: env.clinic.timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    });

    const parts = formatter.formatToParts(date).reduce((acc, part) => {
        if (part.type !== 'literal') {
            acc[part.type] = part.value;
        }
        return acc;
    }, {});

    const hour = Number(parts.hour);
    const minute = Number(parts.minute);

    return {
        date: `${parts.year}-${parts.month}-${parts.day}`,
        time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
        minutes: hour * 60 + minute,
    };
}

module.exports = { clinicNow };
