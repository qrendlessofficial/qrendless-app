/**
 * QREndless — QR Crypto Utilities
 * AES-256-GCM encryption/decryption for the QR Password Protect tool.
 *
 * 100% browser-based using Web Crypto API. No server calls.
 *
 * Key derivation: PBKDF2 with SHA-256, 100,000 iterations, 16-byte random salt.
 * Encryption: AES-256-GCM with 12-byte random IV.
 * Output format: base64(salt[16] + iv[12] + ciphertext + authTag[16])
 */

// ─── Constants ──────────────────────────────────────────────────────────────

const PBKDF2_ITERATIONS = 100_000;
const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const TAG_LENGTH = 16; // AES-GCM auth tag is always 128 bits = 16 bytes

// ─── Key Derivation ─────────────────────────────────────────────────────────

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

// ─── Encrypt ────────────────────────────────────────────────────────────────

/**
 * Encrypt plaintext using AES-256-GCM with PBKDF2-derived key.
 * Returns base64-encoded string: salt[16] + iv[12] + ciphertext + authTag[16]
 */
export async function encrypt(plaintext: string, password: string): Promise<string> {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const key = await deriveKey(password, salt);

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, tagLength: TAG_LENGTH * 8 },
    key,
    encoder.encode(plaintext)
  );

  // Concatenate salt + iv + ciphertext (includes authTag appended by AES-GCM)
  const combined = new Uint8Array(SALT_LENGTH + IV_LENGTH + ciphertext.byteLength);
  combined.set(salt, 0);
  combined.set(iv, SALT_LENGTH);
  combined.set(new Uint8Array(ciphertext), SALT_LENGTH + IV_LENGTH);

  // Base64 encode
  return btoa(String.fromCharCode(...combined));
}

// ─── Decrypt ────────────────────────────────────────────────────────────────

/**
 * Decrypt a base64-encoded ciphertext string produced by encrypt().
 * Returns the original plaintext string.
 */
export async function decrypt(encoded: string, password: string): Promise<string> {
  // Base64 decode
  const combined = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));

  const salt = combined.slice(0, SALT_LENGTH);
  const iv = combined.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
  const ciphertext = combined.slice(SALT_LENGTH + IV_LENGTH);

  const key = await deriveKey(password, salt);

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv, tagLength: TAG_LENGTH * 8 },
    key,
    ciphertext
  );

  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}

// ─── Max Plaintext Length ──────────────────────────────────────────────────

/**
 * Maximum plaintext length for QR encoding at a given error correction level.
 * These are the standard QR Code Model 2 capacity limits for binary/byte mode
 * (Version 40, the largest QR version).
 *
 * Used by QRProtectApp to warn if encrypted payload exceeds QR capacity.
 */
export function getMaxPlaintextLength(errorCorrection: string): number {
  const limits: Record<string, number> = {
    L: 2953,  // Low — max 2953 bytes
    M: 2331,  // Medium — max 2331 bytes
    Q: 1663,  // Quartile — max 1663 bytes
    H: 1273,  // High — max 1273 bytes
  };
  return limits[errorCorrection] ?? limits.M;
}
