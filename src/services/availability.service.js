const appointments = require('../repositories/appointments.repository');
const users = require('../repositories/users.repository');
const { AppError } = require('../utils/errors');
const { clinicNow } = require('../utils/clinic-time');
const {
    OPENING_MINUTES,
    CLOSING_MINUTES,
    SLOT_MINUTES,
    intervalsOverlap,
    isValidDuration,
    isPastDate,
    minutesToTime,
    normalizeTime,
    timeToMinutes,
} = require('../domain/rules/appointment.rules');

async function getAvailability(veterinarianId, reqUser, query) {
    const veterinarian = await users.findById(veterinarianId);

    if (
        !veterinarian ||
        veterinarian.role !== 'veterinarian' ||
        !veterinarian.active
    ) {
        throw new AppError(
            404,
            'VETERINARIAN_NOT_FOUND',
            'El veterinario no existe o esta inactivo.'
        );
    }

    const durationMinutes = Number(query.durationMinutes ?? 30);

    if (!isValidDuration(durationMinutes)) {
        throw new AppError(
            422,
            'INVALID_DURATION',
            'La duracion debe ser multiplo de 30 entre 30 y 510 minutos.'
        );
    }

    const now = clinicNow();

    if (
        reqUser.role === 'client' &&
        isPastDate(query.date, now)
    ) {
        throw new AppError(
            422,
            'PAST_DATE_NOT_ALLOWED',
            'El cliente no puede consultar disponibilidad de fechas pasadas.'
        );
    }

    const busyRows = await appointments.listBusyIntervals(
        veterinarianId,
        query.date
    );

    const busy = busyRows.map((row) => {
        const start = timeToMinutes(normalizeTime(row.appointment_time));
        return {
            start,
            end: start + Number(row.duration_minutes),
        };
    });

    const slots = [];

    for (
        let start = OPENING_MINUTES;
        start + durationMinutes <= CLOSING_MINUTES;
        start += SLOT_MINUTES
    ) {
        if (
            reqUser.role === 'client' &&
            query.date === now.date &&
            start <= now.minutes
        ) {
            continue;
        }

        const end = start + durationMinutes;
        const overlaps = busy.some((interval) =>
            intervalsOverlap(start, end, interval.start, interval.end)
        );

        if (!overlaps) {
            slots.push(minutesToTime(start));
        }
    }

    return {
        veterinarianId: Number(veterinarian.id),
        date: query.date,
        durationMinutes,
        openingTime: minutesToTime(OPENING_MINUTES),
        closingTime: minutesToTime(CLOSING_MINUTES),
        slots,
        busy: busy.map((interval) => ({
            start: minutesToTime(interval.start),
            end: minutesToTime(interval.end),
        })),
    };
}

module.exports = { getAvailability };
