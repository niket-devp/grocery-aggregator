export function sendSuccess(res, { statusCode = 200, message, data = null, meta } = {}) {
  const payload = {
    success: true,
    ...(message ? { message } : {}),
    data,
    ...(meta ? { meta } : {}),
  };
  return res.status(statusCode).json(payload);
}

export function sendError(res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'Internal server error' } = {}) {
  return res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
    },
  });
}
