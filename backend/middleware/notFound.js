/**
 * 404 Not Found middleware.
 * Catches any request that doesn't match a defined route.
 * Returns JSON instead of Express's default HTML 404 page.
 */
function notFound(req, res, next) {
  res.status(404).json({
    error: 'Route not found',
    code: 'NOT_FOUND',
  });
}

module.exports = notFound;
