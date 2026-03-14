import { argon2id } from "hash-wasm";
import { importAesKey } from "./aes";
import {
  base64ToBytes,
  bytesToBase64,
  randomBytes,
  utf8,
} from "./encoding";

export interface KdfParams {
  algorithm: "argon2id";
  memorySize: number;
  iterations: number;
  parallelism: number;
  hashLength: number;
}

export const DEFAULT_KDF_PARAMS: KdfParams = {
  algorithm: "argon2id",
  memorySize: 64 * 1024,
  iterations: 3,
  parallelism: 1,
  hashLength: 32,
};

export const createKdfSalt = (): string => bytesToBase64(randomBytes(16));

export const deriveKek = async (
  masterPassword: string,
  saltBase64: string,
  params: KdfParams = DEFAULT_KDF_PARAMS,
): Promise<CryptoKey> => {
  const derived = await argon2id({
    password: utf8(masterPassword),
    salt: base64ToBytes(saltBase64),
    iterations: params.iterations,
    parallelism: params.parallelism,
    memorySize: params.memorySize,
    hashLength: params.hashLength,
    outputType: "binary",
  });

  return importAesKey(derived);
};
