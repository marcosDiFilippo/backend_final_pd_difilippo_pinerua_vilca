const {
    intervalsOverlap,
    minutesToTime,
} = require('./appointment.rules');

const DEFAULT_SLOT_MINUTES = 30;
const DEFAULT_DURATION_MINUTES = 30;

/**
 * Construye los horarios disponibles de un veterinario para una fecha.
 *
 * Los intervalos son semiabiertos: [inicio, fin). Por eso un turno que termina
 * a las 11:30 no bloquea el turno que empieza a las 11:30.
 *
 * @param {object} options
 * @param {number} options.openingMinutes Minuto de apertura.
 * @param {number} options.closingMinutes Minuto de cierre.
 * @param {number} [options.slotMinutes] Granularidad de la grilla.
 * @param {number} [options.durationMinutes] Duración del turno a agendar.
 * @param {Array<{start: number, end: number}>} [options.busy] Intervalos ocupados.
 * @param {string} options.date Fecha consultada en formato YYYY-MM-DD.
 * @param {{date: string, minutes: number}} options.now Fecha y minuto actuales.
 * @param {boolean} [options.isClient] Si el usuario es cliente.
 * @returns {string[]} Horarios disponibles en formato HH:MM.
 */
function buildAvailableSlots({
    openingMinutes,
    closingMinutes,
    slotMinutes = DEFAULT_SLOT_MINUTES,
    durationMinutes = DEFAULT_DURATION_MINUTES,
    busy = [],
    date,
    now,
    isClient = false,
}) {
    const slots = [];

    for (
        let start = openingMinutes;
        start + durationMinutes <= closingMinutes;
        start += slotMinutes
    ) {
        if (isClient && date === now.date && start <= now.minutes) {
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

    return slots;
}

module.exports = { buildAvailableSlots };
