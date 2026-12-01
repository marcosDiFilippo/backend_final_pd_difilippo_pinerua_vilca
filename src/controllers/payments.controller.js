const paymentsService = require('../services/payments.service');

async function list(req, res) {
    const result = await paymentsService.list(req.user, req.query);

    res.json({
        success: true,
        data: result.payments,
        meta: result.meta,
    });
}

async function create(req, res) {
    const payment = await paymentsService.create(
        req.user,
        req.body
    );

    res.status(201).json({
        success: true,
        data: payment,
    });
}

async function getById(req, res) {
    const payment = await paymentsService.getById(
        req.params.id,
        req.user
    );

    res.json({
        success: true,
        data: { payment },
    });
}

module.exports = {
    list,
    create,
    getById,
};