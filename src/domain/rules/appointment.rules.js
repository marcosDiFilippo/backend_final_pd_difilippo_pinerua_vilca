const OPENING_MINUTES = 9 * 60;
const CLOSING_MINUTES = 17 * 60 + 30;
const SLOT_MINUTES = 30;
const MIN_DURATION = 30;
const MAX_DURATION = 510;

function timeToMinutes(value) {
    const [hours, minutes] = String(value).split(':').map(Number);

    if (Number.isNaN(hours) || Number.isNaN(minutes)) {
        return NaN;
    }

    return hours * 60 + minutes;
}

function minutesToTime(value) {
    const hours = Math.floor(Number(value) / 60);
    const minutes = Number(value) % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function normalizeTime(value) {
    return String(value).slice(0, 5);
}

function isValidTimeBlock(value) {
    const minutes = timeToMinutes(value);

    return (
        Number.isInteger(minutes) &&
        minutes >= OPENING_MINUTES &&
        minutes <= CLOSING_MINUTES &&
        minutes % SLOT_MINUTES === 0
    );
}

function isValidDuration(value) {
    return (
        Number.isInteger(Number(value)) &&
        Number(value) >= MIN_DURATION &&
        Number(value) <= MAX_DURATION &&
        Number(value) % SLOT_MINUTES === 0
    );
}

function appointmentEnd(startMinutes, durationMinutes) {
    return Number(startMinutes) + Number(durationMinutes);
}

function isWithinSchedule(startMinutes, durationMinutes) {
    return (
        Number(startMinutes) >= OPENING_MINUTES &&
        appointmentEnd(startMinutes, durationMinutes) <= CLOSING_MINUTES
    );
}

function intervalsOverlap(aStart, aEnd, bStart, bEnd) {
    return Number(aStart) < Number(bEnd) && Number(bStart) < Number(aEnd);
}

function canTransition(currentStatus, nextStatus) {
    if (currentStatus === 'pending') {
        return ['confirmed', 'completed', 'cancelled'].includes(nextStatus);
    }

    if (currentStatus === 'confirmed') {
        return ['completed', 'cancelled'].includes(nextStatus);
    }

    return false;
}

function canSetStatus(currentStatus, nextStatus) {
    return nextStatus === currentStatus || canTransition(currentStatus, nextStatus);
}

function isReschedulable(status) {
    return status === 'pending' || status === 'confirmed';
}

function isCancellable(status) {
    return status === 'pending' || status === 'confirmed';
}

function isPastDate(date, now) {
    return String(date) < String(now.date);
}

function isPastAppointment(date, time, now) {
    if (String(date) < String(now.date)) {
        return true;
    }

    if (String(date) > String(now.date)) {
        return false;
    }

    return timeToMinutes(normalizeTime(time)) <= Number(now.minutes);
}

module.exports = {
    OPENING_MINUTES,
    CLOSING_MINUTES,
    SLOT_MINUTES,
    MIN_DURATION,
    MAX_DURATION,
    timeToMinutes,
    minutesToTime,
    normalizeTime,
    isValidTimeBlock,
    isValidDuration,
    appointmentEnd,
    isWithinSchedule,
    intervalsOverlap,
    canTransition,
    canSetStatus,
    isReschedulable,
    isCancellable,
    isPastDate,
    isPastAppointment,
};
