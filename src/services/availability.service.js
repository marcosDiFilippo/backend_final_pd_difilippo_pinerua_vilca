const appointments = require('../repositories/appointments.repository');
const users = require('../repositories/users.repository');
const { AppError } = require('../utils/errors');
const { clinicNow } = require('../utils/clinic-time');
const {
    OPENING_MINUTES,
    CLOSING_MINUTES,
    SLOT_MINUTES,
    isValidDuration,
    isPastDate,
    minutesToTime,
    normalizeTime,
    timeToMinutes,
} = require('../domain/rules/appointment.rules');
const {
    buildAvailableSlots,
} = require('../domain/rules/availability.rules');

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

    let excludeAppointmentId = null;

    if (query.excludeAppointmentId !== undefined) {
        if (reqUser.role === 'client') {
            throw new AppError(
                403,
                'FORBIDDEN',
                'No tenes permisos para excluir turnos de la disponibilidad.'
            );
        }

        const excluded = await appointments.findById(
            query.excludeAppointmentId
        );

        if (
            !excluded ||
            Number(excluded.veterinarian_id) !== Number(veterinarianId) ||
            String(excluded.appointment_date).slice(0, 10) !== query.date
        ) {
            throw new AppError(
                422,
                'INVALID_EXCLUDE_APPOINTMENT',
                'El turno a excluir no corresponde al veterinario y fecha consultados.'
            );
        }

        if (
            reqUser.role === 'veterinarian' &&
            Number(excluded.veterinarian_id) !== Number(reqUser.id)
        ) {
            throw new AppError(
                404,
                'APPOINTMENT_NOT_FOUND',
                'El turno no existe.'
            );
        }

        excludeAppointmentId = Number(excluded.id);
    }

    const busyRows = await appointments.listBusyIntervals(
        veterinarianId,
        query.date,
        excludeAppointmentId
    );

    const busy = busyRows.map((row) => {
        const start = timeToMinutes(normalizeTime(row.appointment_time));
        return {
            start,
            end: start + Number(row.duration_minutes),
        };
    });

    const slots = buildAvailableSlots({
        openingMinutes: OPENING_MINUTES,
        closingMinutes: CLOSING_MINUTES,
        slotMinutes: SLOT_MINUTES,
        durationMinutes,
        busy,
        date: query.date,
        now,
        isClient: reqUser.role === 'client',
    });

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
