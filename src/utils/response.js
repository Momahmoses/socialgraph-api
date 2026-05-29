'use strict';

const success = (res, data = {}, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({ success: true, message, data });
};

const created = (res, data = {}, message = 'Resource created successfully') => {
  return success(res, data, message, 201);
};

const paginated = (res, data, pagination) => {
  return res.status(200).json({
    success: true,
    message: 'Success',
    data,
    pagination,
  });
};

const error = (res, message = 'Internal server error', statusCode = 500, errors = null) => {
  const body = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
};

module.exports = { success, created, paginated, error };
