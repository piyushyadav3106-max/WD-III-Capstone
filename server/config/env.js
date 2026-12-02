import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load local backend configuration from server/.env. Container/hosting environment
// variables take precedence; the root .env.example is documentation only.
dotenv.config({ path: path.join(__dirname, '..', '.env') });

export const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/libratrack',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  // Set to false when the API is exposed directly (no reverse proxy), or to the
  // actual number of trusted proxy hops. Prevents X-Forwarded-For spoofing.
  trustProxy: process.env.TRUST_PROXY === 'false' ? false : (Number(process.env.TRUST_PROXY) || 1),
  // Rate limits are configurable so local test runs and screenshot tooling are
  // not blocked by the production defaults.
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 60,
  apiRateLimitMax: Number(process.env.API_RATE_LIMIT_MAX) || 600,
};

export function assertProductionSecrets() {
  if (config.nodeEnv === 'production') {
    if (!config.jwtSecret || config.jwtSecret.length < 32) {
      throw new Error('JWT_SECRET must be set to at least 32 characters in production');
    }
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI must be set in production');
    }
    if (!process.env.CLIENT_URL) {
      throw new Error('CLIENT_URL must be set in production');
    }
  }
}
