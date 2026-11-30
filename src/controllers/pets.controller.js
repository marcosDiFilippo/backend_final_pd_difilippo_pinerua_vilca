const petsService = require('../services/pets.service');

async function list(req, res) {
    const result = await petsService.list(req.user, req.query);

    res.json({
        success: true,
        data: result.pets,
        meta: result.meta,
    });
}

async function create(req, res) {
    const pet = await petsService.create(req.user, req.body);

    res.status(201).json({
        success: true,
        data: { pet },
    });
}

async function getById(req, res) {
    const pet = await petsService.getById(
        req.params.id,
        req.user
    );

    res.json({
        success: true,
        data: { pet },
    });
}

async function update(req, res) {
    const pet = await petsService.update(
        req.params.id,
        req.body,
        req.user
    );

    res.json({
        success: true,
        data: { pet },
    });
}

async function deactivate(req, res) {
    await petsService.deactivate(
        req.params.id,
        req.user
    );

    res.status(204).send();
}

module.exports = {
  list,
  create,
  getById,
  update,
  deactivate,
};
