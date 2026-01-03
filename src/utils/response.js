/**
 * Common API response helpers.
 *
 * Current API shape used across the codebase:
 * - Success: { success: true, message?, data? }
 * - Error:   { success: false, error_code, message, errors? }
 */

function prepareSuccess({ message, data, meta, extra } = {}) {
  const payload = { success: true };

  if (message) payload.message = message;
  if (data !== undefined) payload.data = data;
  if (meta !== undefined) payload.meta = meta;
  if (extra && typeof extra === 'object') Object.assign(payload, extra);

  return payload;
}

function prepareError({ code = 'INTERNAL_ERROR', message = 'Internal server error', errors, extra } = {}) {
  const payload = {
    success: false,
    error_code: code,
    message
  };

  if (errors !== undefined) payload.errors = errors;
  if (extra && typeof extra === 'object') Object.assign(payload, extra);

  return payload;
}

function sendSuccess(res, { status = 200, message, data, meta, extra } = {}) {
  return res.status(status).json(prepareSuccess({ message, data, meta, extra }));
}

function sendError(res, { status = 500, code, message, errors, extra } = {}) {
  return res.status(status).json(prepareError({ code, message, errors, extra }));
}

/**
 * Wrap an async route handler and forward errors to Express error middleware.
 */
function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

/**
 * Create an Error with commonly used HTTP fields for the global error handler.
 */
function createHttpError(statusCode, code, message, errors) {
  const err = new Error(message || 'Error');
  err.statusCode = statusCode;
  err.code = code;
  if (errors !== undefined) err.errors = errors;
  return err;
}

module.exports = {
  prepareSuccess,
  prepareError,
  sendSuccess,
  sendError,
  asyncHandler,
  createHttpError
};
