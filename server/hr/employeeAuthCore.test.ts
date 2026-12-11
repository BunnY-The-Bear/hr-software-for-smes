import { describe, expect, it } from "vitest";
import {
  LoginRateLimiter,
  attendanceStatusForCheckIn,
  generateSessionToken,
  generateTemporaryPassword,
  hashPassword,
  hashSessionToken,
  verifyPassword,
  workedMinutesBetween,
  yangonNow,
} from "./employeeAuthCore";

describe("employee password hashing", () => {
  it("verifies the correct password and rejects others", () => {
    const stored = hashPassword("correct horse battery staple");
    expect(stored.startsWith("scrypt$")).toBe(true);
    expect(stored).not.toContain("correct horse");
    expect(verifyPassword("correct horse battery staple", stored)).toBe(true);
    expect(verifyPassword("wrong password", stored)).toBe(false);
  });

  it("salts each hash and rejects malformed stored values", () => {
    expect(hashPassword("same-password")).not.toBe(hashPassword("same-password"));
    expect(verifyPassword("same-password", "not-a-hash")).toBe(false);
    expect(verifyPassword("same-password", "")).toBe(false);
    // Hostile/corrupted stored parameters must not force huge scrypt work.
    expect(verifyPassword("x", `scrypt$1073741824$8$1$${"00".repeat(16)}$${"00".repeat(64)}`)).toBe(false);
  });

  it("generates typable temporary passwords and unique session tokens", () => {
    expect(generateTemporaryPassword()).toMatch(/^[A-Za-z2-9]{12}$/);
    const token = generateSessionToken();
    expect(token.length).toBeGreaterThanOrEqual(40);
    expect(generateSessionToken()).not.toBe(token);
    expect(hashSessionToken(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashSessionToken(token)).not.toBe(token);
  });
});

describe("Yangon work date and time", () => {
  it("uses Asia/Yangon rather than UTC", () => {
    // 17:30 UTC is midnight in Yangon (UTC+6:30).
    expect(yangonNow(new Date("2026-12-07T17:29:59.000Z"))).toEqual({
      workDate: "2026-12-07",
      time: "23:59",
    });
    expect(yangonNow(new Date("2026-12-07T17:30:00.000Z"))).toEqual({
      workDate: "2026-12-08",
      time: "00:00",
    });
    expect(yangonNow(new Date("2026-12-11T02:30:00.000Z"))).toEqual({
      workDate: "2026-12-11",
      time: "09:00",
    });
  });
});

describe("late calculation", () => {
  it("is present at start time and through the grace period", () => {
    expect(attendanceStatusForCheckIn("08:59", "09:00", 15)).toBe("present");
    expect(attendanceStatusForCheckIn("09:00", "09:00", 15)).toBe("present");
    expect(attendanceStatusForCheckIn("09:15", "09:00", 15)).toBe("present");
  });

  it("is late after start plus grace", () => {
    expect(attendanceStatusForCheckIn("09:16", "09:00", 15)).toBe("late");
    expect(attendanceStatusForCheckIn("09:01", "09:00", 0)).toBe("late");
  });
});

describe("worked minutes", () => {
  it("prefers server timestamps", () => {
    expect(
      workedMinutesBetween(
        new Date("2026-12-11T02:30:00.000Z"),
        new Date("2026-12-11T11:00:00.000Z"),
        "09:00",
        "17:30",
      ),
    ).toBe(510);
  });

  it("falls back to HH:MM and returns null when incomplete or negative", () => {
    expect(workedMinutesBetween(null, null, "09:00", "17:30")).toBe(510);
    expect(workedMinutesBetween(null, null, "09:00", null)).toBeNull();
    expect(workedMinutesBetween(null, null, "17:30", "09:00")).toBeNull();
  });
});

describe("login rate limiter", () => {
  it("blocks after the limit and resets after the window", () => {
    const limiter = new LoginRateLimiter(3, 60_000);
    expect(limiter.allow("a|1.1.1.1", 0)).toBe(true);
    expect(limiter.allow("a|1.1.1.1", 1)).toBe(true);
    expect(limiter.allow("a|1.1.1.1", 2)).toBe(true);
    expect(limiter.allow("a|1.1.1.1", 3)).toBe(false);
    expect(limiter.allow("b|1.1.1.1", 3)).toBe(true);
    expect(limiter.allow("a|1.1.1.1", 60_000)).toBe(true);
  });

  it("reset clears a key after a successful login", () => {
    const limiter = new LoginRateLimiter(1, 60_000);
    expect(limiter.allow("a|1.1.1.1", 0)).toBe(true);
    limiter.reset("a|1.1.1.1");
    expect(limiter.allow("a|1.1.1.1", 1)).toBe(true);
  });
});
