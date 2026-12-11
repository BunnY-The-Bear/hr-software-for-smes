import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Pure helpers for employee accounts and check-in/out.
 * No database or framework imports here so these stay unit-testable.
 */

// --- Passwords (scrypt, per-password salt, no extra dependency) ---

const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 } as const;

/** Returns `scrypt$N$r$p$saltHex$hashHex`. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, SCRYPT_KEY_LENGTH, SCRYPT_PARAMS);
  return [
    "scrypt",
    SCRYPT_PARAMS.N,
    SCRYPT_PARAMS.r,
    SCRYPT_PARAMS.p,
    salt.toString("hex"),
    hash.toString("hex"),
  ].join("$");
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltHex, hashHex] = parts;
  const expected = Buffer.from(hashHex, "hex");
  // Cap stored parameters so a corrupted/hostile row cannot force huge work.
  const N = Number(n), R = Number(r), P = Number(p);
  if (
    expected.length === 0 || expected.length > 128 ||
    saltHex.length > 128 ||
    !Number.isInteger(N) || N < 1024 || N > 131072 || (N & (N - 1)) !== 0 ||
    !Number.isInteger(R) || R < 1 || R > 32 ||
    !Number.isInteger(P) || P < 1 || P > 16
  ) return false;
  let actual: Buffer;
  try {
    actual = scryptSync(password, Buffer.from(saltHex, "hex"), expected.length, {
      N,
      r: R,
      p: P,
    });
  } catch {
    return false;
  }
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Human-typable temporary password, shown to the owner exactly once. */
export function generateTemporaryPassword(): string {
  // Avoid look-alike characters (0/O, 1/l/I) since this is read aloud / typed.
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(12);
  return Array.from(bytes, byte => alphabet[byte % alphabet.length]).join("");
}

// --- Session tokens (opaque; only the hash is stored) ---

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

// --- Asia/Yangon calendar derivation (server clock is the source of truth) ---

const yangonFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Yangon",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export type YangonNow = { workDate: string; time: string };

/** Work date (YYYY-MM-DD) and wall-clock time (HH:MM) in Asia/Yangon. */
export function yangonNow(now: Date): YangonNow {
  const parts = Object.fromEntries(
    yangonFormatter.formatToParts(now).map(part => [part.type, part.value]),
  );
  return {
    workDate: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

// --- Late / worked-time arithmetic ---

export function minutesOfDay(hhmm: string): number {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
}

/** Late only when check-in is strictly after start + grace. */
export function attendanceStatusForCheckIn(
  checkInTime: string,
  workStartTime: string,
  lateGraceMinutes: number,
): "present" | "late" {
  return minutesOfDay(checkInTime) > minutesOfDay(workStartTime) + lateGraceMinutes
    ? "late"
    : "present";
}

export function workedMinutesBetween(
  checkInAt: Date | null,
  checkOutAt: Date | null,
  checkIn: string | null,
  checkOut: string | null,
): number | null {
  if (checkInAt && checkOutAt) {
    const minutes = Math.floor((checkOutAt.getTime() - checkInAt.getTime()) / 60_000);
    return minutes >= 0 ? minutes : null;
  }
  if (checkIn && checkOut) {
    const minutes = minutesOfDay(checkOut) - minutesOfDay(checkIn);
    return minutes >= 0 ? minutes : null;
  }
  return null;
}

// --- Login rate limiting (in-memory; resets on server restart) ---

export class LoginRateLimiter {
  private attempts = new Map<string, { count: number; windowStart: number }>();

  constructor(
    private readonly maxAttempts = 10,
    private readonly windowMs = 15 * 60 * 1000,
  ) {}

  /** Records an attempt; returns false when the key is over the limit. */
  allow(key: string, now: number = Date.now()): boolean {
    // Bound memory: prune expired windows when the map grows large.
    if (this.attempts.size > 10_000) {
      for (const [k, v] of this.attempts) {
        if (now - v.windowStart >= this.windowMs) this.attempts.delete(k);
      }
    }
    const entry = this.attempts.get(key);
    if (!entry || now - entry.windowStart >= this.windowMs) {
      this.attempts.set(key, { count: 1, windowStart: now });
      return true;
    }
    entry.count += 1;
    return entry.count <= this.maxAttempts;
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }
}
