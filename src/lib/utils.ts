import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Validate an email address against the standard format rules:
 *   local-part@domain
 *
 * Rules:
 *   Local-part: letters a-z A-Z, numbers 0-9, dots (.), underscores (_), hyphens (-), plus signs (+)
 *   Cannot start or end with a dot
 *   No consecutive dots
 *   Max 64 characters
 *   Domain: two or more dot-separated segments
 *   Each segment: letters, numbers, hyphens only; no leading/trailing hyphen
 *   TLD (last segment): 2–63 letters only
 *   No spaces allowed
 */
export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateEmail(email: string): ValidationResult {
  const trimmed = email.trim();
  if (!trimmed) return { valid: false, error: 'Email is required' };
  if (/\s/.test(trimmed)) return { valid: false, error: 'Email must not contain spaces' };

  const atCount = (trimmed.match(/@/g) || []).length;
  if (atCount === 0) return { valid: false, error: 'Email must contain @ symbol' };
  if (atCount > 1) return { valid: false, error: 'Email must contain exactly one @ symbol' };

  const [localPart, ...rest] = trimmed.split('@');
  const domain = rest.join('@');

  // Local-part rules
  if (!localPart) return { valid: false, error: 'Missing local part (before @)' };
  if (localPart.length > 64) return { valid: false, error: 'Local part must be 64 characters or fewer' };
  if (localPart.startsWith('.')) return { valid: false, error: 'Local part must not start with a dot' };
  if (localPart.endsWith('.')) return { valid: false, error: 'Local part must not end with a dot' };
  if (/\.\./.test(localPart)) return { valid: false, error: 'Local part must not contain consecutive dots' };
  if (!/^[a-zA-Z0-9._+\-]+$/.test(localPart)) {
    return { valid: false, error: 'Local part contains invalid characters (use letters, numbers, . _ + -)' };
  }

  // Domain rules
  if (!domain) return { valid: false, error: 'Missing domain (after @)' };

  const segments = domain.split('.');
  if (segments.length < 2) return { valid: false, error: 'Domain must have at least two parts (e.g., gmail.com)' };

  for (const seg of segments) {
    if (!seg) return { valid: false, error: 'Domain contains empty segments' };
    if (seg.startsWith('-')) return { valid: false, error: 'Domain segment must not start with a hyphen' };
    if (seg.endsWith('-')) return { valid: false, error: 'Domain segment must not end with a hyphen' };
    if (!/^[a-zA-Z0-9-]+$/.test(seg)) return { valid: false, error: 'Domain segment contains invalid characters' };
  }

  const tld = segments[segments.length - 1];
  if (tld.length < 2) return { valid: false, error: 'Top-level domain must be at least 2 characters (e.g., .com, .lk)' };
  if (tld.length > 63) return { valid: false, error: 'Top-level domain is too long' };
  if (!/^[a-zA-Z]+$/.test(tld)) return { valid: false, error: 'Top-level domain must contain only letters (e.g., .com, .lk)' };

  return { valid: true };
}

/** Generate a strong random password with mixed character types. */
export function generatePassword(length = 16): string {
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const digits = '0123456789';
  const symbols = '!@#$%^&*()-_=+[]{}|;:,.<>?';
  const all = uppercase + lowercase + digits + symbols;

  // Ensure at least one of each required type
  const required = [
    uppercase[Math.floor(Math.random() * uppercase.length)],
    lowercase[Math.floor(Math.random() * lowercase.length)],
    digits[Math.floor(Math.random() * digits.length)],
    symbols[Math.floor(Math.random() * symbols.length)],
  ];

  const remaining = Array.from({ length: length - required.length }, () =>
    all[Math.floor(Math.random() * all.length)]
  );

  // Shuffle the combined array
  const combined = [...required, ...remaining];
  for (let i = combined.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }

  return combined.join('');
}
