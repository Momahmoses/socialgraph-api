'use strict';

const Joi = require('joi');

const createPost = Joi.object({
  caption: Joi.string().max(2200).allow('').default(''),
  media_urls: Joi.array().items(Joi.string().uri()).min(1).max(10).required(),
  media_type: Joi.string().valid('image', 'video', 'carousel').required(),
});

const createComment = Joi.object({
  content: Joi.string().min(1).max(1000).required(),
  parent_id: Joi.number().integer().positive().optional(),
});

module.exports = { createPost, createComment };
