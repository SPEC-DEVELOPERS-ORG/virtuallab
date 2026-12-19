const { loadEnv } = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const app = require('./app');

let activeServer = null;
let isShuttingDown = false;

/**
 * Gracefully shuts down the HTTP server and closes the MongoDB connection.
 * @param {string} signal
 * @param {import('http').Server | null} [serverInstance=activeServer]
 */
async function shutdown(signal, serverInstance = activeServer) {
  if (isShuttingDown) {
    return;
  }
  isShuttingDown = true;

  console.log(`[SERVER] Received ${signal}. Starting graceful shutdown...`);

  const forceExitTimer = setTimeout(() => {
    console.error('[SERVER] Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (serverInstance && serverInstance.listening) {
      await new Promise((resolve, reject) => {
        serverInstance.close((err) => {
          if (err) {
            return reject(err);
          }
          return resolve();
        });
      });
      console.log('[SERVER] HTTP server closed.');
    }

    await disconnectDatabase();
    console.log('[SERVER] Database connection closed.');

    clearTimeout(forceExitTimer);
    process.exit(0);
  } catch (error) {
    clearTimeout(forceExitTimer);
    console.error('[SERVER] Error during graceful shutdown:', error.message);
    process.exit(1);
  }
}

/**
 * Validates environment, connects to MongoDB, and starts the Express HTTP server.
 * @returns {Promise<import('http').Server>}
 */
async function startServer() {
  const env = loadEnv();

  await connectDatabase(env.mongodbUri);

  activeServer = await new Promise((resolve, reject) => {
    const server = app.listen(env.port, () => resolve(server));
    server.on('error', reject);
  });

  console.log(`[SERVER] VirtualLab API listening on port ${env.port} (${env.nodeEnv})`);

  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));

  return activeServer;
}

if (require.main === module) {
  process.on('unhandledRejection', (reason) => {
    const message = reason instanceof Error ? reason.message : String(reason);
    console.error('[SERVER] Unhandled promise rejection:', message);
    shutdown('unhandledRejection');
  });

  startServer().catch((error) => {
    console.error('[SERVER] Startup failed:', error.message);
    process.exit(1);
  });
}

module.exports = {
  startServer,
  shutdown,
};
