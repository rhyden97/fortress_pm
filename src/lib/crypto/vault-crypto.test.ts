import { describe, expect, it } from "vitest";
import { deriveKek, type KdfParams } from "./kdf";
import {
  createVaultCheck,
  generateRecoveryKey,
  generateVaultKey,
  importVaultKey,
  openPayload,
  sealPayload,
  unwrapVaultKey,
  unwrapVaultKeyWithRecovery,
  verifyVaultCheck,
  wrapVaultKey,
  wrapVaultKeyWithRecovery,
} from "./vault-crypto";

const testKdf: KdfParams = {
  algorithm: "argon2id",
  memorySize: 8 * 1024,
  iterations: 2,
  parallelism: 1,
  hashLength: 32,
};

describe("Fortress v3 vault crypto", () => {
  it("wraps and unwraps the vault key", async () => {
    const salt = "Zm9ydHJlc3MtdGVzdC1zYWx0";
    const rawVaultKey = generateVaultKey();
    const kek = await deriveKek("correct horse battery staple", salt, testKdf);
    const wrapped = await wrapVaultKey(kek, rawVaultKey);
    const unwrapped = await unwrapVaultKey(kek, wrapped);
    const check = await createVaultCheck(unwrapped);

    await expect(verifyVaultCheck(unwrapped, check)).resolves.toBe(true);
  });

  it("rejects the wrong master password", async () => {
    const salt = "Zm9ydHJlc3MtdGVzdC1zYWx0";
    const rawVaultKey = generateVaultKey();
    const kek = await deriveKek("correct horse battery staple", salt, testKdf);
    const wrapped = await wrapVaultKey(kek, rawVaultKey);
    const wrongKek = await deriveKek("wrong password", salt, testKdf);

    await expect(unwrapVaultKey(wrongKek, wrapped)).rejects.toThrow();
  });

  it("seals and opens structured payloads with AAD", async () => {
    const vaultKey = await importVaultKey(generateVaultKey());
    const payload = {
      title: "GitHub",
      username: "octocat",
      password: "s3cret",
    };
    const encrypted = await sealPayload(vaultKey, payload, "credential:1");

    await expect(
      openPayload<typeof payload>(vaultKey, encrypted, "credential:1"),
    ).resolves.toEqual(payload);

    await expect(
      openPayload(vaultKey, encrypted, "credential:2"),
    ).rejects.toThrow();
  });

  it("wraps the vault key with a recovery key", async () => {
    const rawVaultKey = generateVaultKey();
    const recoveryKey = generateRecoveryKey();
    const wrapped = await wrapVaultKeyWithRecovery(recoveryKey, rawVaultKey);
    const recovered = await unwrapVaultKeyWithRecovery(recoveryKey, wrapped);
    const check = await createVaultCheck(recovered);

    await expect(verifyVaultCheck(recovered, check)).resolves.toBe(true);
  });
});
