const path = require('path');
const dotenv = require('dotenv');

const REQUIRED_ENV_VARS = ['MONGODB_URI', 'JWT_SECRET', 'CLIENT_URL'];

let envLoaded = false;

/**
 * Loads environment variables from backend/.env once without overwriting
 * variables already present in process.env.
 */
function loadDotenv() {
  if (envLoaded) {
    return;
  }

  dotenv.config({ path: path.resolve(__dirname, '../.env') });
  envLoaded = true;
}

/**
 * Parses and validates the server port.
 * @param {string | undefined} rawPort
 * @returns {number}
 */
function parsePort(rawPort) {
  if (rawPort === undefined || rawPort === '') {
    return 5000;
  }

  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error('Environment configuration error: PORT must be an integer between 1 and 65535.');
  }

  return parsed;
}

/**
 * Reads current environment configuration with safe defaults.
 * Does not enforce required secrets; use loadEnv() at startup for strict validation.
 */
function getEnv() {
  loadDotenv();

  return Object.freeze({
    nodeEnv: process.env.NODE_ENV || 'development',
    port: parsePort(process.env.PORT),
    mongodbUri: process.env.MONGODB_URI || '',
    jwtSecret: process.env.JWT_SECRET || '',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
    clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  });
}

/**
 * Loads and validates all required environment variables.
 * Never includes secret values in thrown error messages.
 */
function loadEnv() {
  loadDotenv();

  const missing = REQUIRED_ENV_VARS.filter((name) => {
    const value = process.env[name];
    return typeof value !== 'string' || value.trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
        'Check backend/.env against backend/.env.example.'
    );
  }

  return getEnv();
}

module.exports = {
  REQUIRED_ENV_VARS,
  getEnv,
  loadEnv,
};
