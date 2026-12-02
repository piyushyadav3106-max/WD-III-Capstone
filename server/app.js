import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import routes from './routes/index.js';
import { errorHandler } from './middleware/error.js';
import { notFoundHandler } from './middleware/notFound.js';
import { config } from './config/env.js';
import { logger } from './utils/logger.js';

const app = express();
app.set('trust proxy', config.trustProxy);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const allowedOrigins = config.clientUrl.split(',').map((origin) => origin.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    // Requests without an Origin header (mobile apps, Postman, curl) are permitted.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '1mb' }));

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    if (req.path.startsWith('/api/health')) return;
    const line = `${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`;
    if (res.statusCode >= 500) logger.error(line);
    else logger.info(line);
  });
  next();
});

const limitMessage = { success: false, message: 'Too many requests. Please try again later.', errors: [] };
const authLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  limit: config.authRateLimitMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: limitMessage,
});
const apiLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  limit: config.apiRateLimitMax,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: limitMessage,
});

app.use('/api/auth', authLimiter);
app.use('/api', apiLimiter, routes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
