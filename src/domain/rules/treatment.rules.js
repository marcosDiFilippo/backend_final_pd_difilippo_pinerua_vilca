const TERMINAL_STATUSES = new Set(['completed', 'cancelled']);

function isTerminalStatus(status) {
    return TERMINAL_STATUSES.has(status);
}

function canTransition(currentStatus, nextStatus) {
    if (currentStatus === 'cancelled') {
        return false;
    }

    if (currentStatus === 'completed') {
        return nextStatus === 'completed';
    }

    if (currentStatus === 'active') {
        return (
            nextStatus === 'active' ||
            nextStatus === 'completed' ||
            nextStatus === 'cancelled'
        );
    }

    return false;
}

function remainingSessions(totalSessions, completedSessions, scheduledSessions) {
    return Math.max(
        0,
        Number(totalSessions) -
            Number(completedSessions) -
            Number(scheduledSessions)
    );
}

function canReduceTotalSessions(
    newTotalSessions,
    completedSessions,
    scheduledSessions
) {
    return (
        Number(newTotalSessions) >=
        Number(completedSessions) + Number(scheduledSessions)
    );
}

module.exports = {
    isTerminalStatus,
    canTransition,
    remainingSessions,
    canReduceTotalSessions,
};
