import {
  base64ToBytes,
  bytesToBase64,
  fromUtf8,
  randomBytes,
  toArrayBuffer,
  utf8,
} from "./encoding";

export interface EncryptedValue {
  iv: string;
  ct: string;
}

const subtle = globalThis.crypto.subtle;

export const importAesKey = async (
  raw: Uint8Array,
  usages: KeyUsage[] = ["encrypt", "decrypt"],
): Promise<CryptoKey> =>
  subtle.importKey("raw", toArrayBuffer(raw), "AES-GCM", false, usages);

export const encryptBytes = async (
  key: CryptoKey,
  plaintext: Uint8Array,
  aad?: string,
): Promise<EncryptedValue> => {
  const iv = randomBytes(12);
  const algorithm: AesGcmParams = {
    name: "AES-GCM",
    iv: toArrayBuffer(iv),
    ...(aad ? { additionalData: toArrayBuffer(utf8(aad)) } : {}),
  };
  const ciphertext = await subtle.encrypt(
    algorithm,
    key,
    toArrayBuffer(plaintext),
  );

  return {
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(ciphertext)),
  };
};

export const decryptBytes = async (
  key: CryptoKey,
  value: EncryptedValue,
  aad?: string,
): Promise<Uint8Array> => {
  const algorithm: AesGcmParams = {
    name: "AES-GCM",
    iv: toArrayBuffer(base64ToBytes(value.iv)),
    ...(aad ? { additionalData: toArrayBuffer(utf8(aad)) } : {}),
  };
  const plaintext = await subtle.decrypt(
    algorithm,
    key,
    toArrayBuffer(base64ToBytes(value.ct)),
  );
  return new Uint8Array(plaintext);
};

export const encryptJson = async (
  key: CryptoKey,
  value: unknown,
  aad?: string,
): Promise<EncryptedValue> =>
  encryptBytes(key, utf8(JSON.stringify(value)), aad);

export const decryptJson = async <T>(
  key: CryptoKey,
  value: EncryptedValue,
  aad?: string,
): Promise<T> => JSON.parse(fromUtf8(await decryptBytes(key, value, aad))) as T;

export const sha256 = async (value: Uint8Array): Promise<Uint8Array> => {
  const digest = await subtle.digest("SHA-256", toArrayBuffer(value));
  return new Uint8Array(digest);
};
