import { describe, expect, it } from "vitest";
import {
  clearPinFailures,
  isValidPin,
  PIN_COOLDOWN_BASE_SECONDS,
  PIN_MAX_ATTEMPTS,
  PIN_MAX_LENGTH,
  PIN_MIN_LENGTH,
  pinCooldownSeconds,
  registerPinFailure,
  type PinWrap,
} from "./pin";

const makeWrap = (overrides: Partial<PinWrap> = {}): PinWrap => ({
  userId: "user-1",
  length: PIN_MIN_LENGTH,
  salt: "salt",
  params: {
    algorithm: "argon2id",
    memorySize: 32768,
    iterations: 3,
    parallelism: 1,
    hashLength: 32,
  },
  iv: "iv",
  ct: "ct",
  failedAttempts: 0,
  lockedUntil: null,
  createdAt: new Date(0).toISOString(),
  ...overrides,
});

describe("PIN validation", () => {
  it("accepts lengths from the minimum to the maximum", () => {
    expect(isValidPin("123456")).toBe(true);
    expect(isValidPin("1234567890")).toBe(true);
    expect(isValidPin("000000")).toBe(true);
  });

  it("rejects other lengths and non-digits", () => {
    expect(isValidPin("12345")).toBe(false);
    expect(isValidPin("12345678901")).toBe(false);
    expect(isValidPin("12345a")).toBe(false);
    expect(isValidPin("")).toBe(false);
  });

  it("keeps the configured bounds", () => {
    expect(PIN_MIN_LENGTH).toBe(6);
    expect(PIN_MAX_LENGTH).toBe(10);
  });
});

describe("PIN failure policy", () => {
  it("locks after the configured number of attempts", () => {
    const now = 1_000_000;
    let wrap = makeWrap();

    for (let attempt = 1; attempt < PIN_MAX_ATTEMPTS; attempt += 1) {
      wrap = registerPinFailure(wrap, now);
      expect(pinCooldownSeconds(wrap, now)).toBe(0);
    }

    wrap = registerPinFailure(wrap, now);
    expect(pinCooldownSeconds(wrap, now)).toBe(PIN_COOLDOWN_BASE_SECONDS);
  });

  it("doubles the cooldown on further failures", () => {
    const now = 2_000_000;
    const locked = makeWrap({
      failedAttempts: PIN_MAX_ATTEMPTS,
      lockedUntil: now - 1,
    });

    const next = registerPinFailure(locked, now);
    expect(pinCooldownSeconds(next, now)).toBe(PIN_COOLDOWN_BASE_SECONDS * 2);
  });

  it("clears counters after a successful unlock", () => {
    const wrap = makeWrap({ failedAttempts: 3, lockedUntil: 9_999_999 });
    const cleared = clearPinFailures(wrap);

    expect(cleared.failedAttempts).toBe(0);
    expect(cleared.lockedUntil).toBeNull();
    expect(pinCooldownSeconds(cleared)).toBe(0);
  });
});
