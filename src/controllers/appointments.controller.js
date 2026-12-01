const appointmentsService = require('../services/appointments.service');

async function list(req, res) {
    const result = await appointmentsService.list(req.user, req.query);

    res.json({
        success: true,
        data: result.appointments,
        meta: result.meta,
    });
}

async function create(req, res) {
    const appointment = await appointmentsService.create(
        req.user,
        req.body
    );

    res.status(201).json({
        success: true,
        data: { appointment },
    });
}

async function getById(req, res) {
    const appointment = await appointmentsService.getById(
        req.params.id,
        req.user
    );

    res.json({
        success: true,
        data: { appointment },
    });
}

async function patch(req, res) {
    const appointment = await appointmentsService.patch(
        req.params.id,
        req.body,
        req.user
    );

    res.json({
        success: true,
        data: { appointment },
    });
}

async function replace(req, res) {
    const appointment = await appointmentsService.replace(
        req.params.id,
        req.body,
        req.user
    );

    res.json({
        success: true,
        data: { appointment },
    });
}

async function remove(req, res) {
    await appointmentsService.remove(req.params.id, req.user);

    res.status(204).send();
}

module.exports = {
    list,
    create,
    getById,
    patch,
    replace,
    remove,
};
