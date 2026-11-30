const env = require('../config/env');

function errorHandler(err, req, res, next) {
  const requestId = req.id;
  const isProduction = env.nodeEnv === 'production';

  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'El cuerpo JSON no es valido.',
        requestId,
      },
    });
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      error: {
        code: 'DUPLICATE',
        message: 'El recurso ya existe.',
        requestId,
      },
    });
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(422).json({
      success: false,
      error: {
        code: 'INVALID_REFERENCE',
        message: 'El recurso relacionado no existe.',
        requestId,
      },
    });
  }

  const status = err.status || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message =
    status >= 500 && isProduction
      ? 'Ocurrio un error inesperado.'
      : err.message;

  if (status >= 500) {
    console.error({ requestId, method: req.method, path: req.path, err });
  }

  return res.status(status).json({
    success: false,
    error: {
      code,
      message,
      details: err.details,
      requestId,
    },
  });
}

module.exports = errorHandler;
