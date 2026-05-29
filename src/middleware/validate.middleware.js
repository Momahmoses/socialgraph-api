'use strict';

const { error } = require('../utils/response');

function validate(schema, property = 'body') {
  return (req, res, next) => {
    const { error: validationError } = schema.validate(req[property], { abortEarly: false });
    if (validationError) {
      const errors = validationError.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/['"]/g, ''),
      }));
      return error(res, 'Validation failed.', 422, errors);
    }
    next();
  };
}

module.exports = { validate };
