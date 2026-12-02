const reports = require('../repositories/reports.repository');
const { AppError } = require('../utils/errors');

function assertAdmin(reqUser) {
    if (reqUser.role !== 'admin') {
        throw new AppError(
            403,
            'FORBIDDEN',
            'No tenes permisos para consultar los reportes.'
        );
    }
}

async function summary(reqUser, query) {
    assertAdmin(reqUser);

    const data = await reports.getSummary({
        from: query.from,
        to: query.to,
    });

    return {
        range: {
            from: query.from,
            to: query.to,
        },
        ...data,
    };
}

module.exports = {
    summary,
};
