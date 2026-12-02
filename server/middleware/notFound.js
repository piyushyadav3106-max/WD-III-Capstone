import { notFound } from '../utils/api.js';

export const notFoundHandler = (req, _res, next) => {
  next(notFound(`Endpoint ${req.method} ${req.originalUrl} was not found`));
};
