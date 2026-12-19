const ApiError = require('../utils/ApiError');

// Validates req[source] against a zod schema and replaces it with the parsed
// (trimmed, coerced) value. Errors become a 400 with per-field messages.
const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    return next(ApiError.badRequest('Validation failed', details));
  }
  // req.query is a getter in Express 5, so store parsed values separately.
  req.validated = { ...(req.validated || {}), [source]: result.data };
  if (source === 'body') req.body = result.data;
  next();
};

module.exports = validate;
