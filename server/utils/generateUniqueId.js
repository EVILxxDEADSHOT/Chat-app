const crypto = require('crypto');

/**
 * Generate a unique 8-character user ID.
 * Format: GC-XXXXXX (e.g. GC-a3f8b1c2)
 */
const generateUniqueId = () => {
  const randomPart = crypto.randomBytes(4).toString('hex');
  return `GC-${randomPart}`;
};

module.exports = generateUniqueId;
