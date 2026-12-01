const test = require('node:test');
const assert = require('node:assert/strict');

const {
    petIdSchema,
    createPetSchema,
    updatePetSchema,
    listPetsQuerySchema,
} = require('../../src/validators/pets.validators');

test('petId acepta un ID entero positivo', () => {
    const result = petIdSchema.safeParse({
        id: '15',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.id, 15);
});

test('petId rechaza un ID cero o negativo', () => {
    const zero = petIdSchema.safeParse({
        id: '0',
    });

    const negative = petIdSchema.safeParse({
        id: '-5',
    });

    assert.equal(zero.success, false);
    assert.equal(negative.success, false);
});

test('createPet acepta datos validos', () => {
    const result = createPetSchema.safeParse({
        name: 'Luna',
        species: 'dog',
        breed: 'Mestiza',
        sex: 'female',
        birthDate: '2021-05-10',
        weight: 13.2,
    });

    assert.equal(result.success, true);
    assert.equal(result.data.name, 'Luna');
    assert.equal(result.data.sex, 'female');
});

test('createPet rechaza datos obligatorios faltantes', () => {
    const result = createPetSchema.safeParse({
        species: 'dog',
    });

    assert.equal(result.success, false);
});

test('createPet aplica valores predeterminados', () => {
    const result = createPetSchema.safeParse({
        name: 'Michi',
        species: 'cat',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.sex, 'unknown');
});

test('createPet rechaza una especie no permitida', () => {
    const result = createPetSchema.safeParse({
        name: 'Luna',
        species: 'dinosaur',
    });

    assert.equal(result.success, false);
});

test('createPet rechaza una fecha de nacimiento futura', () => {
    const result = createPetSchema.safeParse({
        name: 'Luna',
        species: 'dog',
        birthDate: '2099-01-01',
    });

    assert.equal(result.success, false);
});

test('createPet rechaza un peso igual o menor a cero', () => {
    const zero = createPetSchema.safeParse({
        name: 'Luna',
        species: 'dog',
        weight: 0,
    });

    const negative = createPetSchema.safeParse({
        name: 'Luna',
        species: 'dog',
        weight: -5,
    });

    assert.equal(zero.success, false);
    assert.equal(negative.success, false);
});

test('updatePet acepta todos los campos obligatorios y valores null', () => {
    const result = updatePetSchema.safeParse({
        name: 'Luna',
        species: 'dog',
        breed: null,
        sex: 'female',
        birthDate: null,
        weight: null,
    });

    assert.equal(result.success, true);
    assert.equal(result.data.breed, null);
    assert.equal(result.data.birthDate, null);
    assert.equal(result.data.weight, null);
});

test('updatePet rechaza campos obligatorios faltantes', () => {
    const result = updatePetSchema.safeParse({
        name: 'Luna',
        species: 'dog',
    });

    assert.equal(result.success, false);
});

test('updatePet acepta active como booleano', () => {
    const result = updatePetSchema.safeParse({
        name: 'Luna',
        species: 'dog',
        breed: null,
        sex: 'female',
        birthDate: null,
        weight: null,
        active: false,
    });

    assert.equal(result.success, true);
    assert.equal(result.data.active, false);
});

test('updatePet rechaza campos adicionales', () => {
    const result = updatePetSchema.safeParse({
        name: 'Luna',
        species: 'dog',
        breed: null,
        sex: 'female',
        birthDate: null,
        weight: null,
        ownerId: 5,
    });

    assert.equal(result.success, false);
});

test('listPets aplica valores predeterminados', () => {
    const result = listPetsQuerySchema.safeParse({});

    assert.equal(result.success, true);
    assert.equal(result.data.page, 1);
    assert.equal(result.data.limit, 20);
    assert.equal(result.data.sort, 'createdAt');
    assert.equal(result.data.order, 'desc');
});

test('listPets convierte active desde un parametro de texto', () => {
    const result = listPetsQuerySchema.safeParse({
        active: 'false',
    });

    assert.equal(result.success, true);
    assert.equal(result.data.active, false);
});

test('listPets rechaza un limite mayor a 100', () => {
    const result = listPetsQuerySchema.safeParse({
        limit: '150',
    });

    assert.equal(result.success, false);
});


