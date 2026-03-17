const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;

/**
 * Generate an X25519-style key pair for E2E encryption.
 * Uses ECDH with prime256v1 as a widely-supported alternative.
 * Private key stays on client; public key is stored on server.
 */
const generateKeyPair = () => {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();

  return {
    publicKey: ecdh.getPublicKey('base64'),
    privateKey: ecdh.getPrivateKey('base64'),
  };
};

/**
 * Compute a shared secret from your private key and the other party's public key.
 * Used on the client side to derive the AES key for message encryption.
 */
const computeSharedSecret = (privateKeyBase64, publicKeyBase64) => {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.setPrivateKey(Buffer.from(privateKeyBase64, 'base64'));

  const sharedSecret = ecdh.computeSecret(Buffer.from(publicKeyBase64, 'base64'));

  // Derive a 256-bit key from the shared secret using SHA-256
  return crypto.createHash('sha256').update(sharedSecret).digest();
};

/**
 * Encrypt a message using AES-256-GCM.
 * @param {string} plaintext - The message to encrypt
 * @param {Buffer|string} key - 32-byte encryption key (or base64 string)
 * @returns {{ ciphertext: string, iv: string, authTag: string }}
 */
const encryptMessage = (plaintext, key) => {
  const keyBuffer = Buffer.isBuffer(key) ? key : Buffer.from(key, 'base64');
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, keyBuffer.slice(0, 32), iv);

  let encrypted = cipher.update(plaintext, 'utf8', 'base64');
  encrypted += cipher.final('base64');

  const authTag = cipher.getAuthTag().toString('base64');

  return {
    ciphertext: encrypted,
    iv: iv.toString('base64'),
    authTag,
  };
};

/**
 * Decrypt a message using AES-256-GCM.
 * @param {string} ciphertext - Base64-encoded ciphertext
 * @param {string} iv - Base64-encoded IV
 * @param {string} authTag - Base64-encoded auth tag
 * @param {Buffer|string} key - 32-byte decryption key (or base64 string)
 * @returns {string} Decrypted plaintext
 */
const decryptMessage = (ciphertext, iv, authTag, key) => {
  const keyBuffer = Buffer.isBuffer(key) ? key : Buffer.from(key, 'base64');
  const ivBuffer = Buffer.from(iv, 'base64');
  const authTagBuffer = Buffer.from(authTag, 'base64');

  const decipher = crypto.createDecipheriv(ALGORITHM, keyBuffer.slice(0, 32), ivBuffer);
  decipher.setAuthTag(authTagBuffer);

  let decrypted = decipher.update(ciphertext, 'base64', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
};

/**
 * Server-side encryption using the server's ENCRYPTION_KEY from env.
 * Used as a fallback / additional layer when E2E keys are not yet exchanged.
 */
const serverEncrypt = (plaintext) => {
  const key = crypto
    .createHash('sha256')
    .update(process.env.ENCRYPTION_KEY || 'default-key')
    .digest();
  return encryptMessage(plaintext, key);
};

const serverDecrypt = (ciphertext, iv, authTag) => {
  const key = crypto
    .createHash('sha256')
    .update(process.env.ENCRYPTION_KEY || 'default-key')
    .digest();
  return decryptMessage(ciphertext, iv, authTag, key);
};

module.exports = {
  generateKeyPair,
  computeSharedSecret,
  encryptMessage,
  decryptMessage,
  serverEncrypt,
  serverDecrypt,
};
