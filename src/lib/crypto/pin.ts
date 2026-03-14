import { decryptBytes, encryptBytes } from "./aes";
import { randomBytes, bytesToBase64 } from "./encoding";
import { deriveKek, type KdfParams, DEFAULT_KDF_PARAMS } from "./kdf";

const PIN_STORAGE_KEY = "fortress_pin_wrap_v3";
const PIN_AAD = "fortress:v3:pin-wrap";

export const PIN_MIN_LENGTH = 6;
export const PIN_MAX_LENGTH = 10;
export const PIN_MAX_ATTEMPTS = 5;
export const PIN_COOLDOWN_BASE_SECONDS = 30;
export const PIN_COOLDOWN_MAX_SECONDS = 15 * 60;

/**
 * A PIN has far less entropy than the master password, so it is only used
 * locally: the vault key wrap never leaves this browser. Argon2id slows an
 * offline guess, but the real protection remains the device lock.
 */
export const PIN_KDF_PARAMS: KdfParams = {
  ...DEFAULT_KDF_PARAMS,
  memorySize: 32 * 1024,
  iterations: 3,
  parallelism: 1,
};

export interface PinWrap {
  userId: string;
  length: number;
  salt: string;
  params: KdfParams;
  iv: string;
  ct: string;
  failedAttempts: number;
  lockedUntil: number | null;
  createdAt: string;
}

export const isValidPin = (pin: string): boolean =>
  new RegExp(`^\\d{${PIN_MIN_LENGTH},${PIN_MAX_LENGTH}}$`).test(pin);

const isPinWrap = (value: unknown): value is PinWrap => {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<PinWrap>;
  return (
    typeof record.userId === "string" &&
    typeof record.salt === "string" &&
    typeof record.iv === "string" &&
    typeof record.ct === "string" &&
    typeof record.params === "object" &&
    record.params !== null
  );
};

export const getStoredPinWrap = (): PinWrap | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(PIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isPinWrap(parsed)) {
      localStorage.removeItem(PIN_STORAGE_KEY);
      return null;
    }
    return {
      ...parsed,
      length: parsed.length ?? PIN_MIN_LENGTH,
      failedAttempts: parsed.failedAttempts ?? 0,
      lockedUntil: parsed.lockedUntil ?? null,
    };
  } catch {
    return null;
  }
};

export const savePinWrap = (wrap: PinWrap): void => {
  localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(wrap));
};

export const clearPinWrap = (): void => {
  localStorage.removeItem(PIN_STORAGE_KEY);
};

export const createPinWrap = async (
  pin: string,
  vaultKey: Uint8Array,
  userId: string,
): Promise<PinWrap> => {
  const saltBytes = randomBytes(16);
  const salt = bytesToBase64(saltBytes);
  const kek = await deriveKek(pin, salt, PIN_KDF_PARAMS);
  const wrapped = await encryptBytes(kek, vaultKey, PIN_AAD);

  return {
    userId,
    length: pin.length,
    salt,
    params: PIN_KDF_PARAMS,
    iv: wrapped.iv,
    ct: wrapped.ct,
    failedAttempts: 0,
    lockedUntil: null,
    createdAt: new Date().toISOString(),
  };
};

export const decryptVaultKeyWithPin = async (
  pin: string,
  wrap: PinWrap,
): Promise<Uint8Array> => {
  const kek = await deriveKek(pin, wrap.salt, wrap.params);
  return decryptBytes(kek, { iv: wrap.iv, ct: wrap.ct }, PIN_AAD);
};

export const pinCooldownSeconds = (
  wrap: Pick<PinWrap, "lockedUntil">,
  now = Date.now(),
): number => {
  if (!wrap.lockedUntil || wrap.lockedUntil <= now) return 0;
  return Math.ceil((wrap.lockedUntil - now) / 1000);
};

export const registerPinFailure = (
  wrap: PinWrap,
  now = Date.now(),
): PinWrap => {
  const failedAttempts = wrap.failedAttempts + 1;
  let lockedUntil = wrap.lockedUntil;

  if (failedAttempts >= PIN_MAX_ATTEMPTS && pinCooldownSeconds(wrap, now) === 0) {
    const round = failedAttempts - PIN_MAX_ATTEMPTS;
    const seconds = Math.min(
      PIN_COOLDOWN_BASE_SECONDS * 2 ** round,
      PIN_COOLDOWN_MAX_SECONDS,
    );
    lockedUntil = now + seconds * 1000;
  }

  return { ...wrap, failedAttempts, lockedUntil };
};

export const clearPinFailures = (wrap: PinWrap): PinWrap => ({
  ...wrap,
  failedAttempts: 0,
  lockedUntil: null,
});
