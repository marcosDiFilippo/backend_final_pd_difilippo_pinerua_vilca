function notFound(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND_ROUTE',
      message: 'La ruta no existe.',
      requestId: req.id,
    },
  });
}

module.exports = notFound;
