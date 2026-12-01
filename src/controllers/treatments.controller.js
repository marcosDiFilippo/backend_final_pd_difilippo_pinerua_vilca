const treatmentsService = require('../services/treatments.service');

async function list(req, res) {
    const result = await treatmentsService.list(req.user, req.query);

    res.json({
        success: true,
        data: result.treatments,
        meta: result.meta,
    });
}

async function create(req, res) {
    const treatment = await treatmentsService.create(req.user, req.body);

    res.status(201).json({
        success: true,
        data: { treatment },
    });
}

async function getById(req, res) {
    const treatment = await treatmentsService.getById(
        req.params.id,
        req.user
    );

    res.json({
        success: true,
        data: { treatment },
    });
}

async function update(req, res) {
    const treatment = await treatmentsService.update(
        req.params.id,
        req.body,
        req.user
    );

    res.json({
        success: true,
        data: { treatment },
    });
}

async function deactivate(req, res) {
    await treatmentsService.deactivate(req.params.id, req.user);

    res.status(204).send();
}

module.exports = {
    list,
    create,
    getById,
    update,
    deactivate,
};
