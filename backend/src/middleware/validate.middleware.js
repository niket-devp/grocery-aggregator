import AppError from '../utils/AppError.js';

export function validateRequest(validatorFn, target = 'body') {
  return (req, _res, next) => {
    const data = target === 'query' ? req.query : req.body;
    const errorMessage = validatorFn(data || {}, req);
    if (errorMessage) {
      return next(new AppError(errorMessage, 400, 'VALIDATION_ERROR'));
    }
    return next();
  };
}

