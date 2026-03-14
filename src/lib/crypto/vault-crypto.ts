import type { EncryptedValue } from "./aes";
import {
  decryptBytes,
  decryptJson,
  encryptBytes,
  encryptJson,
  importAesKey,
  sha256,
} from "./aes";
import {
  base64UrlToBytes,
  bytesToBase64Url,
  fromUtf8,
  randomBytes,
  utf8,
} from "./encoding";

const WRAP_AAD = "fortress:v3:vault-key";
const CHECK_AAD = "fortress:v3:vault-check";
const RECOVERY_AAD = "fortress:v3:recovery-key";
const CHECK_VALUE = "fortress:v3:unlocked";

export const generateVaultKey = (): Uint8Array => randomBytes(32);

export const importVaultKey = (raw: Uint8Array): Promise<CryptoKey> =>
  importAesKey(raw);

export const wrapVaultKey = (
  kek: CryptoKey,
  vaultKey: Uint8Array,
): Promise<EncryptedValue> => encryptBytes(kek, vaultKey, WRAP_AAD);

export const unwrapVaultKeyRaw = async (
  kek: CryptoKey,
  wrapped: EncryptedValue,
): Promise<Uint8Array> => decryptBytes(kek, wrapped, WRAP_AAD);

export const unwrapVaultKey = async (
  kek: CryptoKey,
  wrapped: EncryptedValue,
): Promise<CryptoKey> => importAesKey(await unwrapVaultKeyRaw(kek, wrapped));

export const createVaultCheck = (vaultKey: CryptoKey): Promise<EncryptedValue> =>
  encryptBytes(vaultKey, utf8(CHECK_VALUE), CHECK_AAD);

export const verifyVaultCheck = async (
  vaultKey: CryptoKey,
  check: EncryptedValue,
): Promise<boolean> => {
  try {
    const plaintext = await decryptBytes(vaultKey, check, CHECK_AAD);
    return fromUtf8(plaintext) === CHECK_VALUE;
  } catch {
    return false;
  }
};

export const sealPayload = (
  vaultKey: CryptoKey,
  payload: unknown,
  scope: string,
): Promise<EncryptedValue> =>
  encryptJson(vaultKey, payload, `fortress:v3:${scope}`);

export const openPayload = <T>(
  vaultKey: CryptoKey,
  value: EncryptedValue,
  scope: string,
): Promise<T> =>
  decryptJson<T>(vaultKey, value, `fortress:v3:${scope}`);

export const generateRecoveryKey = (): string =>
  bytesToBase64Url(randomBytes(24));

const recoveryCryptoKey = async (recoveryKey: string): Promise<CryptoKey> =>
  importAesKey(await sha256(utf8(recoveryKey)));

export const wrapVaultKeyWithRecovery = async (
  recoveryKey: string,
  vaultKey: Uint8Array,
): Promise<EncryptedValue> =>
  encryptBytes(
    await recoveryCryptoKey(recoveryKey),
    vaultKey,
    RECOVERY_AAD,
  );

export const unwrapVaultKeyWithRecoveryRaw = async (
  recoveryKey: string,
  wrapped: EncryptedValue,
): Promise<Uint8Array> =>
  decryptBytes(
    await recoveryCryptoKey(recoveryKey),
    wrapped,
    RECOVERY_AAD,
  );

export const unwrapVaultKeyWithRecovery = async (
  recoveryKey: string,
  wrapped: EncryptedValue,
): Promise<CryptoKey> =>
  importAesKey(
    await unwrapVaultKeyWithRecoveryRaw(recoveryKey, wrapped),
  );

export const normalizeRecoveryKey = (value: string): string =>
  value
    .trim()
    .replaceAll(/\s+/g, "")
    .replaceAll("-", "+")
    .replaceAll("_", "/");

export const isLikelyRecoveryKey = (value: string): boolean => {
  const normalized = normalizeRecoveryKey(value);
  try {
    return base64UrlToBytes(normalized).length === 24;
  } catch {
    return false;
  }
};
