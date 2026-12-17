const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

module.exports = {
  SALT_ROUNDS,
  bcrypt,
};
