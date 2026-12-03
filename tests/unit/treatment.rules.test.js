const test = require('node:test');
const assert = require('node:assert/strict');

const {
    isTerminalStatus,
    canTransition,
    remainingSessions,
    canReduceTotalSessions,
} = require('../../src/domain/rules/treatment.rules');

test('isTerminalStatus identifica completed y cancelled', () => {
    assert.equal(isTerminalStatus('completed'), true);
    assert.equal(isTerminalStatus('cancelled'), true);
    assert.equal(isTerminalStatus('active'), false);
});

test('canTransition permite active a active, completed y cancelled', () => {
    assert.equal(canTransition('active', 'active'), true);
    assert.equal(canTransition('active', 'completed'), true);
    assert.equal(canTransition('active', 'cancelled'), true);
});

test('canTransition permite completed a completed para editar datos', () => {
    assert.equal(canTransition('completed', 'completed'), true);
});

test('canTransition prohibe reactivar un completed', () => {
    assert.equal(canTransition('completed', 'active'), false);
});

test('canTransition prohibe cualquier cambio desde cancelled', () => {
    assert.equal(canTransition('cancelled', 'active'), false);
    assert.equal(canTransition('cancelled', 'completed'), false);
    assert.equal(canTransition('cancelled', 'cancelled'), false);
});

test('remainingSessions descuenta completadas y agendadas', () => {
    assert.equal(remainingSessions(4, 2, 1), 1);
    assert.equal(remainingSessions(5, 0, 0), 5);
});

test('remainingSessions nunca es negativo', () => {
    assert.equal(remainingSessions(2, 3, 0), 0);
    assert.equal(remainingSessions(1, 0, 5), 0);
});

test('canReduceTotalSessions acepta un total mayor o igual a completadas mas agendadas', () => {
    assert.equal(canReduceTotalSessions(5, 2, 1), true);
    assert.equal(canReduceTotalSessions(3, 2, 1), true);
});

test('canReduceTotalSessions rechaza un total menor a completadas mas agendadas', () => {
    assert.equal(canReduceTotalSessions(2, 2, 1), false);
    assert.equal(canReduceTotalSessions(1, 1, 1), false);
});
