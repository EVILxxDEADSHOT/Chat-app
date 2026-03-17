import { useCallback } from 'react';
import useAuthStore from '../store/authStore';

// Note: In browser, Web Crypto API is asynchronous and returns Promises.
// We use a simplified version utilizing array buffers for AES-256-GCM.

export const useEncryption = () => {
  const { privateKey } = useAuthStore();

  /**
   * Import ECDH keys
   */
  const importPrivateKey = async (base64Key) => {
    // Basic implementation placeholder - WebCrypto requires specific formats (SPKI/PKCS8)
    // For this prototype, we're returning the raw key buffer processing.
    // In production, an external library like @noble/curves or subtle crypto wrappers are used for X25519.
    return base64Key;
  };

  /**
   * Derive AES key using ECDH shared secret
   * Returns a 32-byte ArrayBuffer
   */
  const deriveClientKey = useCallback(async (receiverPublicKeyBase64) => {
    if (!privateKey || !receiverPublicKeyBase64) return null;
    
    try {
      // PROTOTYPE: Simulating ECDH deriving by hashing both keys together
      // Real X25519 in browser requires wrapping libraries or exact JWK/PKCS8 formatting
      const combined = privateKey + receiverPublicKeyBase64;
      const encoder = new TextEncoder();
      const hash = await window.crypto.subtle.digest('SHA-256', encoder.encode(combined));
      
      return await window.crypto.subtle.importKey(
        'raw',
        hash,
        { name: 'AES-GCM' },
        false,
        ['encrypt', 'decrypt']
      );
    } catch (err) {
      console.error('Key derivation failed', err);
      return null;
    }
  }, [privateKey]);

  /**
   * Encrypt a message string using AES-GCM
   */
  const encryptMessage = useCallback(async (text, cryptoKey) => {
    if (!cryptoKey || !text) return { ciphertext: text }; // Fallback for prototype

    try {
      const iv = window.crypto.getRandomValues(new Uint8Array(12));
      const encodedUrl = new TextEncoder().encode(text);
      
      const encryptedContent = await window.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        cryptoKey,
        encodedUrl
      );

      // Convert IV array to base64
      const ivBase64 = btoa(String.fromCharCode.apply(null, iv));
      // Convert ArrayBuffer to base64
      const cipherBase64 = btoa(String.fromCharCode.apply(null, new Uint8Array(encryptedContent)));

      return {
        ciphertext: cipherBase64,
        iv: ivBase64,
        authTag: 'integrated_in_webcrypto_ciphertext', // WebCrypto appends authTag to ciphertext
      };
    } catch (err) {
      console.error('Encryption failed', err);
      return { ciphertext: text };
    }
  }, []);

  /**
   * Decrypt a message using AES-GCM
   */
  const decryptMessage = useCallback(async (ciphertextBase64, ivBase64, cryptoKey) => {
    if (!cryptoKey || !ciphertextBase64 || !ivBase64) return ciphertextBase64;

    try {
      const iv = new Uint8Array(atob(ivBase64).split('').map(c => c.charCodeAt(0)));
      const ciphertextArray = new Uint8Array(atob(ciphertextBase64).split('').map(c => c.charCodeAt(0)));

      const decryptedContent = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        cryptoKey,
        ciphertextArray
      );

      return new TextDecoder().decode(decryptedContent);
    } catch (err) {
      console.error('Decryption failed', err);
      return ciphertextBase64; // Return raw text if decryption fails (e.g. system messages)
    }
  }, []);

  return { deriveClientKey, encryptMessage, decryptMessage };
};

export default useEncryption;
