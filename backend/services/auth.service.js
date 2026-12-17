const User = require('../models/User');
const { USER_ROLES } = require('../models/User');
const { hashPassword, comparePassword, sanitizeUser } = require('../utils/password');
const { signAuthToken } = require('../utils/jwt');
const { AppError } = require('../middleware/error-handler');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

/**
 * Validates and normalizes registration payload fields.
 * @param {object} payload
 * @returns {{ fullName: string, email: string, password: string, role: string, gradeLevel: string | null, school: string | null }}
 */
function validateRegisterInput(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new AppError('Request body must be a JSON object.', 400, 'VALIDATION_ERROR');
  }

  const fullName = typeof payload.fullName === 'string' ? payload.fullName.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';
  const role = payload.role === undefined ? 'student' : String(payload.role).trim();
  const gradeLevel =
    typeof payload.gradeLevel === 'string' && payload.gradeLevel.trim() !== ''
      ? payload.gradeLevel.trim()
      : null;
  const school =
    typeof payload.school === 'string' && payload.school.trim() !== ''
      ? payload.school.trim()
      : null;

  if (fullName.length < 2 || fullName.length > 100) {
    throw new AppError(
      'Full name is required and must be between 2 and 100 characters.',
      400,
      'VALIDATION_ERROR'
    );
  }

  if (!EMAIL_REGEX.test(email)) {
    throw new AppError('A valid email address is required.', 400, 'VALIDATION_ERROR');
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
      400,
      'VALIDATION_ERROR'
    );
  }

  if (!USER_ROLES.includes(role)) {
    throw new AppError('Role must be either student or teacher.', 400, 'VALIDATION_ERROR');
  }

  return {
    fullName,
    email,
    password,
    role,
    gradeLevel,
    school,
  };
}

/**
 * Registers a new user account, hashing the password before persistence.
 * @param {object} payload
 * @returns {Promise<{ user: object }>}
 */
async function registerUser(payload) {
  const { fullName, email, password, role, gradeLevel, school } = validateRegisterInput(payload);

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_ALREADY_EXISTS');
  }

  const passwordHash = await hashPassword(password);

  try {
    const user = await User.create({
      fullName,
      email,
      passwordHash,
      role,
      gradeLevel,
      school,
    });

    const token = signAuthToken(user);

    return {
      token,
      user: sanitizeUser(user),
    };
  } catch (error) {
    if (error && error.code === 11000) {
      throw new AppError('An account with this email already exists.', 409, 'EMAIL_ALREADY_EXISTS');
    }
    throw error;
  }
}

/**
 * Validates login request credentials.
 * @param {object} payload
 * @returns {{ email: string, password: string }}
 */
function validateLoginInput(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new AppError('Request body must be a JSON object.', 400, 'VALIDATION_ERROR');
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!EMAIL_REGEX.test(email)) {
    throw new AppError('A valid email address is required.', 400, 'VALIDATION_ERROR');
  }

  if (password.length === 0) {
    throw new AppError('Password is required.', 400, 'VALIDATION_ERROR');
  }

  return { email, password };
}

/**
 * Looks up a user by normalized email including passwordHash for authentication.
 * @param {string} email
 * @returns {Promise<object>}
 */
async function findUserForAuthentication(email) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }
  return user;
}

/**
 * Authenticates a user by verifying email and password.
 * @param {object} payload
 * @returns {Promise<{ user: object }>}
 */
async function loginUser(payload) {
  const { email, password } = validateLoginInput(payload);
  const user = await findUserForAuthentication(email);

  const isPasswordValid = await comparePassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(user);

  return {
    token,
    user: sanitizeUser(user),
  };
}

/**
 * Retrieves the safe profile of the currently authenticated user.
 * @param {string} userId
 * @returns {Promise<{ user: object }>}
 */
async function getAuthenticatedUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('Authenticated user was not found.', 404, 'USER_NOT_FOUND');
  }

  return {
    user: sanitizeUser(user),
  };
}

module.exports = {
  validateRegisterInput,
  validateLoginInput,
  findUserForAuthentication,
  registerUser,
  loginUser,
  getAuthenticatedUser,
};
