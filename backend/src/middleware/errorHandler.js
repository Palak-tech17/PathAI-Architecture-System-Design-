/**
 * Central error handling middleware.
 * Maps typed errors to appropriate HTTP status codes.
 */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  // Log in development
  if (process.env.NODE_ENV !== 'production') {
    console.error(`[Error] ${err.name || 'Error'}: ${err.message}`);
    if (err.raw) console.error('[LLM Raw]', err.raw.slice(0, 500));
  }

  const status = err.statusCode || err.status || 500;
  const error = err.code || err.name || 'INTERNAL_ERROR';
  const message = err.message || 'An unexpected error occurred.';

  // Zod validation errors (from route validation)
  if (err.name === 'ZodError') {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Request body validation failed.',
      details: err.errors,
    });
  }

  // Knex/PG unique violation
  if (err.code === '23505') {
    return res.status(409).json({
      error: 'CONFLICT',
      message: 'A record with those values already exists.',
    });
  }

  // Multer errors (in case handleMulterError wasn't applied)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: 'FILE_TOO_LARGE',
      message: 'File exceeds the 15 MB size limit.',
    });
  }

  return res.status(status).json({ error, message });
}

module.exports = errorHandler;
