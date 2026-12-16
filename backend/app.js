const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const { getEnv } = require('./config/env');
const healthRoutes = require('./routes/health.routes');
const notFoundHandler = require('./middleware/not-found');
const errorHandler = require('./middleware/error-handler');

/**
 * Builds and configures the Express application instance
 * without starting the HTTP server.
 * @returns {import('express').Express}
 */
function createApp() {
  const app = express();
  const { nodeEnv, clientUrl } = getEnv();

  // Security headers
  app.use(helmet());

  // Cross-origin resource sharing restricted to configured client origin
  app.use(
    cors({
      origin: clientUrl,
      credentials: true,
    })
  );

  // Gzip compression for low-bandwidth clients
  app.use(compression());

  // HTTP request logging (suppressed during automated tests)
  if (nodeEnv !== 'test') {
    app.use(morgan(nodeEnv === 'production' ? 'combined' : 'dev'));
  }

  // Request body parsing
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Health check endpoint
  app.use('/api/v1/health', healthRoutes);

  // Unmatched routes and centralized error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

module.exports = app;
module.exports.createApp = createApp;
