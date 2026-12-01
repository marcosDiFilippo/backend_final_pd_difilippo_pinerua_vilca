const veterinariansService = require('../services/veterinarians.service');
const availabilityService = require('../services/availability.service');

async function list(req, res) {
    const veterinarians = await veterinariansService.list(
        req.user,
        req.query
    );

    res.json({
        success: true,
        data: veterinarians,
    });
}

async function availability(req, res) {
    const data = await availabilityService.getAvailability(
        req.params.id,
        req.user,
        req.query
    );

    res.json({
        success: true,
        data,
    });
}

module.exports = {
    list,
    availability,
};
