const mongoose = require('mongoose');

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_RETRY_DELAY_MS = 2000;

let listenersRegistered = false;
let inFlightConnection = null;

/**
 * Delays execution for the specified number of milliseconds.
 * @param {number} ms
 * @returns {Promise<void>}
 */
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Registers Mongoose connection lifecycle event listeners once.
 */
function registerConnectionListeners() {
  if (listenersRegistered) {
    return;
  }

  mongoose.connection.on('connected', () => {
    if (process.env.NODE_ENV !== 'test') {
      console.log('[DB] MongoDB connected');
    }
  });

  mongoose.connection.on('reconnected', () => {
    if (process.env.NODE_ENV !== 'test') {
      console.log('[DB] MongoDB reconnected');
    }
  });

  mongoose.connection.on('disconnected', () => {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('[DB] MongoDB disconnected');
    }
  });

  mongoose.connection.on('error', (error) => {
    if (process.env.NODE_ENV !== 'test') {
      console.error('[DB] MongoDB connection error:', error.message);
    }
  });

  listenersRegistered = true;
}

/**
 * Returns the current Mongoose connection status without exposing credentials.
 * @returns {{ connected: boolean, state: string, readyState: number, host: string | null, name: string | null }}
 */
function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  const connected = readyState === 1;

  return {
    connected,
    state: READY_STATE_LABELS[readyState] || 'unknown',
    readyState,
    host: connected && mongoose.connection.host ? mongoose.connection.host : null,
    name: connected && mongoose.connection.name ? mongoose.connection.name : null,
  };
}

/**
 * Connects to MongoDB using Mongoose with retry logic.
 * Avoids opening duplicate connections if already connected or connecting.
 *
 * @param {string} uri
 * @param {{ maxRetries?: number, retryDelayMs?: number, serverSelectionTimeoutMS?: number }} [options]
 * @returns {Promise<import('mongoose').Connection>}
 */
async function connectDatabase(uri, options = {}) {
  if (typeof uri !== 'string' || uri.trim() === '') {
    throw new Error('Database configuration error: MONGODB_URI must be a non-empty string.');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (inFlightConnection) {
    return inFlightConnection;
  }

  registerConnectionListeners();

  const maxRetries = Number.isInteger(options.maxRetries) && options.maxRetries > 0
    ? options.maxRetries
    : DEFAULT_MAX_RETRIES;
  const retryDelayMs = Number.isFinite(options.retryDelayMs) && options.retryDelayMs >= 0
    ? options.retryDelayMs
    : DEFAULT_RETRY_DELAY_MS;
  const serverSelectionTimeoutMS = options.serverSelectionTimeoutMS || 5000;

  inFlightConnection = (async () => {
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
      try {
        await mongoose.connect(uri, {
          serverSelectionTimeoutMS,
          socketTimeoutMS: 45000,
        });
        return mongoose.connection;
      } catch (error) {
        lastError = error;

        if (process.env.NODE_ENV !== 'test') {
          console.error(
            `[DB] Connection attempt ${attempt}/${maxRetries} failed: ${error.message}`
          );
        }

        if (attempt < maxRetries && retryDelayMs > 0) {
          await wait(retryDelayMs * attempt);
        }
      }
    }

    throw lastError;
  })();

  try {
    return await inFlightConnection;
  } finally {
    inFlightConnection = null;
  }
}

/**
 * Gracefully closes the active Mongoose connection if open.
 * @returns {Promise<void>}
 */
async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
};
