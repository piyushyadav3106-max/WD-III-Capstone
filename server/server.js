import app from './app.js';
import { config, assertProductionSecrets } from './config/env.js';
import { connectDB } from './config/db.js';
import { logger } from './utils/logger.js';

process.on('unhandledRejection', (reason) => logger.error('Unhandled rejection:', reason));

async function start() {
  assertProductionSecrets();
  await connectDB();
  const server = app.listen(config.port, () => {
    logger.success(`LibraTrack API listening on http://localhost:${config.port}/api (${config.nodeEnv})`);
  });

  const shutdown = async () => {
    logger.warn('Shutting down server...');
    server.close(async () => {
      const { disconnectDB } = await import('./config/db.js');
      await disconnectDB();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((error) => {
  logger.error('Failed to start server:', error.message);
  process.exit(1);
});
