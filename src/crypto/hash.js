const crypto = require('crypto');

/** @see tests/unit/crypto/hash.test.js */
function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function hashObject(obj) {
  return sha256(JSON.stringify(obj));
}

function meetsDifficulty(hash, difficulty) {
  const prefix = '0'.repeat(difficulty);
  return hash.startsWith(prefix);
}

module.exports = { sha256, hashObject, meetsDifficulty };
