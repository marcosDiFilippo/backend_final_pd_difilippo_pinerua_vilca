const test = require('node:test');
const assert = require('node:assert/strict');
const { z } = require('zod');

const { validate } = require('../../src/middlewares/validate');

test('validate reemplaza req.query aunque sea un getter de Express 5', () => {
    const schema = z.object({
        page: z.coerce.number().int().positive().default(1),
    });

    const req = {};
    Object.defineProperty(req, 'query', {
        configurable: true,
        enumerable: true,
        get() {
            return { page: '2' };
        },
    });

    let nextCalled = false;
    const next = () => {
        nextCalled = true;
    };

    validate(schema, 'query')(req, {}, next);

    assert.equal(nextCalled, true);
    assert.equal(req.query.page, 2);
});
