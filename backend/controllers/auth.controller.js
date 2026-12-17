const authService = require('../services/auth.service');

/**
 * POST /api/v1/auth/register
 * Registers a new student or teacher account and returns a signed JWT.
 */
async function register(req, res, next) {
  try {
    const result = await authService.registerUser(req.body);
    return res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/v1/auth/login
 * Authenticates an existing user and returns a signed JWT.
 */
async function login(req, res, next) {
  try {
    const result = await authService.loginUser(req.body);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/auth/me
 * Returns the authenticated user's safe profile.
 */
async function getMe(req, res, next) {
  try {
    const result = await authService.getAuthenticatedUser(req.user.id);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  register,
  login,
  getMe,
};
