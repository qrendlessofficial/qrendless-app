/**
 * QRForge PRO — Password Utility Library
 * 
 * Cryptographically secure password generation with entropy calculation
 * and NIST SP 800-63 compliant strength metering.
 * 
 * Uses Web Crypto API (crypto.getRandomValues) for all randomness —
 * no Math.random() anywhere. Suitable for high-security applications.
 */

// ─── Character Sets ────────────────────────────────────────────────────────────

const CHARSETS = {
  lowercase: 'abcdefghijkmnopqrstuvwxyz', // removed l (confused with 1/I)
  uppercase: 'ABCDEFGHJKLMNPQRSTUVWXYZ', // removed I/O (confused with 1/0)
  numbers:   '23456789',                   // removed 0/1 (confused with O/l)
  symbols:   '!@#$%^&*()-_=+[]{}|;:,.<>?',
} as const;

export type CharsetKey = keyof typeof CHARSETS;

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface PasswordOptions {
  length: number;
  charsets: Partial<Record<CharsetKey, boolean>>;
  excludeAmbiguous?: boolean; // already excluded by default charsets
  minLength?: number;
  maxLength?: number;
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4;  // 0=very weak, 4=very strong
  label: string;
  color: string;
  percent: number;            // 0-100
  entropy: number;            // bits of entropy
  crackTime: string;          // human-readable estimate
  suggestions: string[];
}

export interface GeneratedPassword {
  password: string;
  strength: PasswordStrength;
  entropy: number;
  charsetSize: number;
}

// ─── Password Generation ──────────────────────────────────────────────────────

/**
 * Generate a cryptographically secure password.
 * 
 * Uses crypto.getRandomValues() with rejection sampling to ensure
 * uniform distribution across the selected character set.
 */
export function generatePassword(options: PasswordOptions): GeneratedPassword {
  const {
    length = 16,
    charsets = { lowercase: true, uppercase: true, numbers: true, symbols: true },
  } = options;

  // Build character pool from selected charsets
  const activeCharsets = Object.entries(charsets)
    .filter(([, enabled]) => enabled)
    .map(([key]) => key as CharsetKey);

  if (activeCharsets.length === 0) {
    // Default to lowercase if nothing selected
    activeCharsets.push('lowercase');
  }

  let pool = '';
  const requiredChars: string[] = [];

  // Ensure at least one character from each selected charset
  for (const key of activeCharsets) {
    const charset = CHARSETS[key];
    pool += charset;
    // Pick one required character from each charset
    requiredChars.push(charset[secureRandomIndex(charset.length)]);
  }

  const poolLength = pool.length;

  // Generate remaining characters
  const remaining = Math.max(0, length - requiredChars.length);
  const chars: string[] = [...requiredChars];

  for (let i = 0; i < remaining; i++) {
    chars.push(pool[secureRandomIndex(poolLength)]);
  }

  // Shuffle the characters to randomize position of required chars
  fisherYatesShuffle(chars);

  const password = chars.join('');
  const strength = calculateStrength(password, poolLength);
  const entropy = calculateEntropy(length, poolLength);

  return {
    password,
    strength,
    entropy,
    charsetSize: poolLength,
  };
}

/**
 * Generate multiple unique passwords.
 */
export function generatePasswordBatch(
  count: number,
  options: PasswordOptions
): GeneratedPassword[] {
  const passwords: GeneratedPassword[] = [];
  const seen = new Set<string>();

  let attempts = 0;
  while (passwords.length < count && attempts < count * 10) {
    const result = generatePassword(options);
    if (!seen.has(result.password)) {
      seen.add(result.password);
      passwords.push(result);
    }
    attempts++;
  }

  return passwords;
}

// ─── Strength Calculation ─────────────────────────────────────────────────────

/**
 * Calculate password strength based on NIST SP 800-63B guidelines
 * combined with entropy calculation.
 * 
 * Factors:
 * - Length (most important per NIST)
 * - Character diversity
 * - Entropy bits
 * - Common patterns (sequential, repeated)
 * - Dictionary words (basic check)
 */
export function calculateStrength(password: string, poolSize?: number): PasswordStrength {
  const len = password.length;
  const suggestions: string[] = [];

  // Calculate character set diversity
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);
  const diversityCount = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;

  // Calculate actual pool size
  const actualPoolSize = poolSize ?? (
    (hasLower ? 26 : 0) + (hasUpper ? 26 : 0) + (hasDigit ? 10 : 0) + (hasSymbol ? 32 : 0)
  );

  // Entropy calculation
  const entropy = calculateEntropy(len, Math.max(actualPoolSize, 1));

  // Pattern detection
  const hasSequential = hasSequentialChars(password);
  const hasRepeated = hasRepeatedChars(password);
  const isCommonPassword = COMMON_PASSWORDS.has(password.toLowerCase());

  // NIST scoring
  let score: 0 | 1 | 2 | 3 | 4 = 0;

  if (isCommonPassword) {
    score = 0;
    suggestions.push('This is a commonly used password — avoid it');
  } else if (len < 6) {
    score = 0;
    suggestions.push('Use at least 8 characters');
  } else if (len < 8) {
    score = 1;
    suggestions.push('Use at least 8 characters for better security');
  } else if (len >= 8 && len < 12) {
    score = 2;
    if (diversityCount < 3) suggestions.push('Add more character types (numbers, symbols)');
  } else if (len >= 12 && len < 16) {
    score = 3;
    if (diversityCount < 3) suggestions.push('Mix in symbols for maximum security');
  } else if (len >= 16 && len < 24) {
    score = 4;
  } else {
    score = 4; // 24+ chars = very strong
  }

  // Adjust score for patterns
  if (hasSequential && score > 1) score = (score - 1) as PasswordStrength['score'];
  if (hasRepeated && score > 1) score = (score - 1) as PasswordStrength['score'];
  if (diversityCount <= 1 && score > 2) score = (score - 1) as PasswordStrength['score'];

  // Labels and colors
  const labels: Record<number, { label: string; color: string; percent: number }> = {
    0: { label: 'Very Weak', color: '#ef4444', percent: 10 },
    1: { label: 'Weak', color: '#f97316', percent: 25 },
    2: { label: 'Fair', color: '#eab308', percent: 50 },
    3: { label: 'Strong', color: '#22c55e', percent: 75 },
    4: { label: 'Very Strong', color: '#10b981', percent: 100 },
  };

  const { label, color, percent } = labels[score];

  return {
    score,
    label,
    color,
    percent,
    entropy: Math.round(entropy * 10) / 10,
    crackTime: estimateCrackTime(entropy),
    suggestions,
  };
}

// ─── Entropy & Crack Time ─────────────────────────────────────────────────────

/**
 * Calculate Shannon entropy for a password of given length and pool size.
 * entropy = length * log2(poolSize)
 */
export function calculateEntropy(length: number, poolSize: number): number {
  if (poolSize <= 0 || length <= 0) return 0;
  return length * Math.log2(poolSize);
}

/**
 * Estimate crack time assuming 10 billion guesses/second (modern GPU cluster).
 * Returns human-readable string.
 */
function estimateCrackTime(entropyBits: number): string {
  // Average case = 2^(entropy-1) guesses at 10B/sec
  const guessesPerSecond = 10_000_000_000;
  const totalGuesses = Math.pow(2, Math.max(0, entropyBits - 1));
  const seconds = totalGuesses / guessesPerSecond;

  if (seconds < 1) return 'Instant';
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 86400 * 365) return `${Math.round(seconds / 86400)} days`;
  if (seconds < 86400 * 365 * 1000) return `${Math.round(seconds / (86400 * 365))} years`;
  if (seconds < 86400 * 365 * 1e6) return `${Math.round(seconds / (86400 * 365 * 1000))}K years`;
  if (seconds < 86400 * 365 * 1e9) return `${Math.round(seconds / (86400 * 365 * 1e6))}M years`;
  return `${Math.round(seconds / (86400 * 365 * 1e9))}B+ years`;
}

// ─── Pattern Detection ────────────────────────────────────────────────────────

function hasSequentialChars(password: string): boolean {
  const sequences = 'abcdefghijklmnopqrstuvwxyz0123456789qwertyuiopasdfghjklzxcvbnm';
  const lower = password.toLowerCase();
  for (let i = 0; i < lower.length - 2; i++) {
    const triple = lower.slice(i, i + 3);
    if (sequences.includes(triple)) return true;
    // Check reverse sequences
    if (sequences.includes(triple.split('').reverse().join(''))) return true;
  }
  return false;
}

function hasRepeatedChars(password: string): boolean {
  for (let i = 0; i < password.length - 2; i++) {
    if (password[i] === password[i + 1] && password[i] === password[i + 2]) {
      return true;
    }
  }
  return false;
}

// ─── Internal Crypto Helpers ──────────────────────────────────────────────────

/**
 * Cryptographically secure random index using rejection sampling.
 * Ensures uniform distribution over [0, max).
 */
function secureRandomIndex(max: number): number {
  const array = new Uint32Array(1);
  const limit = Math.floor(0xFFFFFFFF / max) * max;
  do {
    crypto.getRandomValues(array);
  } while (array[0] >= limit);
  return array[0] % max;
}

/**
 * Fisher-Yates shuffle with crypto-grade randomness.
 */
function fisherYatesShuffle(array: string[]): void {
  for (let i = array.length - 1; i > 0; i--) {
    const j = secureRandomIndex(i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
}

// ─── Common Passwords Set ─────────────────────────────────────────────────────

const COMMON_PASSWORDS = new Set([
  'password', '123456', '12345678', 'qwerty', 'abc123', 'monkey', 'master',
  'dragon', '111111', 'baseball', 'iloveyou', 'trustno1', 'sunshine',
  'princess', 'football', 'shadow', 'superman', 'michael', 'letmein',
  'welcome', '1234567', '123456789', '1234567890', 'password1', 'password123',
  'admin', 'admin123', 'root', 'toor', 'pass', 'test', 'guest', 'qwerty123',
]);

// ─── Password Recommendations ─────────────────────────────────────────────────

export interface PasswordPreset {
  name: string;
  description: string;
  options: PasswordOptions;
}

export const PASSWORD_PRESETS: PasswordPreset[] = [
  {
    name: 'Quick PIN',
    description: '6-digit numeric code',
    options: { length: 6, charsets: { numbers: true } },
  },
  {
    name: 'Standard',
    description: '8 chars, mixed types',
    options: { length: 8, charsets: { lowercase: true, uppercase: true, numbers: true } },
  },
  {
    name: 'Strong',
    description: '12 chars, all types',
    options: { length: 12, charsets: { lowercase: true, uppercase: true, numbers: true, symbols: true } },
  },
  {
    name: 'Ultra Secure',
    description: '20 chars, all types',
    options: { length: 20, charsets: { lowercase: true, uppercase: true, numbers: true, symbols: true } },
  },
  {
    name: 'Passphrase',
    description: '32 chars, maximum entropy',
    options: { length: 32, charsets: { lowercase: true, uppercase: true, numbers: true, symbols: true } },
  },
];
