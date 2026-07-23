/**
 * QREndless — QR Password Protect Engine
 * 
 * Military-grade AES-256-GCM encryption via Web Crypto API.
 * All encryption/decryption happens CLIENT-SIDE ONLY.
 * Zero data leaves the browser — Cloudflare-level security, zero-trust architecture.
 * 
 * Encryption Flow:
 *   plaintext → PBKDF2(password, salt, 600k iterations) → AES-256-GCM key
 *   → encrypt(plaintext, key, iv) → { salt, iv, ciphertext, authTag }
 *   → base64 encode → "QRP:v1:..." payload string
 * 
 * Decryption Flow:
 *   "QRP:v1:..." → parse → decode base64 → PBKDF2(password, salt) → decrypt → plaintext
 */

// ─── Constants ─────────────────────────────────────────────────────────────────

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256; // bits
const KEY_USAGE: KeyUsage[] = ['encrypt', 'decrypt'];
const PBKDF2_ITERATIONS = 600_000; // OWASP 2023 recommendation for AES-256
const SALT_LENGTH = 16; // bytes
const IV_LENGTH = 12; // bytes (GCM standard)
const PAYLOAD_PREFIX = 'QRP';
const PAYLOAD_VERSION = 'v1';

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface EncryptedPayload {
  salt: Uint8Array;     // 16 bytes
  iv: Uint8Array;       // 12 bytes
  ciphertext: Uint8Array; // variable length (includes GCM auth tag)
}

export interface EncryptionResult {
  success: boolean;
  payload?: string;      // "QRP:v1:base64(salt):base64(iv):base64(ciphertext)"
  error?: string;
  timeMs?: number;
}

export interface DecryptionResult {
  success: boolean;
  plaintext?: string;
  error?: string;
  timeMs?: number;
}

// ─── Internal Helpers ──────────────────────────────────────────────────────────

/**
 * Derive an AES-256-GCM key from a password using PBKDF2.
 * Uses 600,000 iterations (OWASP 2023 recommendation) with SHA-256.
 */
async function deriveKey(
  password: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  
  // Import password as raw key material
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  // Derive AES-256-GCM key
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: ALGORITHM, length: KEY_LENGTH },
    false,
    KEY_USAGE
  );
}

/**
 * Convert a Uint8Array to base64 string (URL-safe).
 */
function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, ''); // URL-safe base64 without padding
}

/**
 * Convert a base64 string (URL-safe) back to Uint8Array.
 */
function fromBase64(base64: string): Uint8Array {
  // Restore standard base64 padding
  let std = base64.replace(/-/g, '+').replace(/_/g, '/');
  while (std.length % 4 !== 0) std += '=';
  const binary = atob(std);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Generate cryptographically secure random bytes.
 */
function randomBytes(length: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(length));
}

// ─── Public API ────────────────────────────────────────────────────────────────

/**
 * Encrypt plaintext using AES-256-GCM with a password.
 * 
 * Returns a compact payload string suitable for QR encoding:
 *   "QRP:v1:base64(salt):base64(iv):base64(ciphertext)"
 * 
 * The ciphertext includes the GCM authentication tag (16 bytes appended).
 * PBKDF2 with 600k iterations provides brute-force resistance.
 */
export async function encrypt(
  plaintext: string,
  password: string
): Promise<EncryptionResult> {
  const start = performance.now();

  try {
    if (!plaintext || !plaintext.trim()) {
      return { success: false, error: 'No content to encrypt' };
    }
    if (!password || password.length < 1) {
      return { success: false, error: 'Password is required' };
    }

    const encoder = new TextEncoder();
    const salt = randomBytes(SALT_LENGTH);
    const iv = randomBytes(IV_LENGTH);

    // Derive key from password
    const key = await deriveKey(password, salt);

    // Encrypt
    const encrypted = await crypto.subtle.encrypt(
      { name: ALGORITHM, iv },
      key,
      encoder.encode(plaintext)
    );

    const ciphertext = new Uint8Array(encrypted);

    // Build payload string: QRP:v1:salt:iv:ciphertext
    const payload = [
      PAYLOAD_PREFIX,
      PAYLOAD_VERSION,
      toBase64(salt),
      toBase64(iv),
      toBase64(ciphertext),
    ].join(':');

    const elapsed = performance.now() - start;

    return {
      success: true,
      payload,
      timeMs: Math.round(elapsed * 100) / 100,
    };
  } catch (err) {
    const elapsed = performance.now() - start;
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Encryption failed',
      timeMs: Math.round(elapsed * 100) / 100,
    };
  }
}

/**
 * Decrypt a QRP payload string using a password.
 * 
 * Parses the "QRP:v1:..." format, derives the key from password + salt,
 * and decrypts using AES-256-GCM.
 * 
 * GCM authentication ensures:
 * - Any wrong password fails with a clear error (auth tag mismatch)
 * - Tampered payloads are detected and rejected
 * - No silent corruption or padding oracle attacks possible
 */
export async function decrypt(
  payload: string,
  password: string
): Promise<DecryptionResult> {
  const start = performance.now();

  try {
    if (!payload || !payload.trim()) {
      return { success: false, error: 'No encrypted data provided' };
    }
    if (!password || password.length < 1) {
      return { success: false, error: 'Password is required' };
    }

    // Parse payload
    const parts = payload.trim().split(':');
    if (parts.length !== 5 || parts[0] !== PAYLOAD_PREFIX || parts[1] !== PAYLOAD_VERSION) {
      return {
        success: false,
        error: 'Invalid encrypted QR format. This QR was not created with QREndless Protect.',
      };
    }

    const salt = fromBase64(parts[2]);
    const iv = fromBase64(parts[3]);
    const ciphertext = fromBase64(parts[4]);

    // Derive key from password + salt
    const key = await deriveKey(password, salt);

    // Decrypt (GCM verifies auth tag automatically)
    const decrypted = await crypto.subtle.decrypt(
      { name: ALGORITHM, iv },
      key,
      ciphertext
    );

    const decoder = new TextDecoder();
    const plaintext = decoder.decode(decrypted);
    const elapsed = performance.now() - start;

    return {
      success: true,
      plaintext,
      timeMs: Math.round(elapsed * 100) / 100,
    };
  } catch (err) {
    const elapsed = performance.now() - start;
    // GCM auth failure → wrong password or tampered data
    if (err instanceof Error && err.name === 'OperationError') {
      return {
        success: false,
        error: 'Wrong password or corrupted data. GCM authentication failed.',
        timeMs: Math.round(elapsed * 100) / 100,
      };
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Decryption failed',
      timeMs: Math.round(elapsed * 100) / 100,
    };
  }
}

/**
 * Check if a string is a valid QRP encrypted payload.
 */
export function isEncryptedPayload(text: string): boolean {
  if (!text || typeof text !== 'string') return false;
  const parts = text.trim().split(':');
  return parts.length === 5 && parts[0] === PAYLOAD_PREFIX && parts[1] === PAYLOAD_VERSION;
}

/**
 * Estimate the byte size of an encrypted payload for QR capacity checking.
 * QR Version 40 (L) = 2953 bytes max for binary, ~4296 for alphanumeric
 */
export function estimateEncryptedSize(plaintextLength: number): number {
  // PBKDF2 salt (16) + GCM IV (12) + GCM auth tag (16) + ciphertext (same as plaintext)
  // Base64 overhead: ~1.33x, plus prefix "QRP:v1:" (7 bytes) and separators
  const rawBytes = 16 + 12 + 16 + plaintextLength;
  const base64Size = Math.ceil(rawBytes * 4 / 3);
  return 7 + base64Size + 2; // prefix + base64 + separators
}

/**
 * Check if plaintext can fit in a QR code after encryption.
 * Returns the max recommended plaintext length for a given error correction level.
 */
export function getMaxPlaintextLength(ecl: 'L' | 'M' | 'Q' | 'H'): number {
  // QR Version 40 byte capacities (byte mode):
  const capacities: Record<string, number> = { L: 2953, M: 2331, Q: 1663, H: 1273 };
  const qrCapacity = capacities[ecl] ?? 2331;
  // Reverse calculation: capacity = 7 + ceil((16+12+16+plaintextLen) * 4/3) + 2
  // Solve for plaintextLen: plaintextLen ≈ (capacity - 7 - 2) * 3/4 - 44
  return Math.max(0, Math.floor((qrCapacity - 9) * 3 / 4) - 44);
}
