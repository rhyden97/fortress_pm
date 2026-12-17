import { describe, expect, it } from "vitest";
import { encryptJson } from "@/lib/crypto/aes";
import { createKdfSalt, deriveKek, type KdfParams } from "@/lib/crypto/kdf";
import {
  BACKUP_FORMAT,
  BACKUP_VERSION,
  decryptBackup,
  parseBackup,
  type BackupFile,
  type BackupPayload,
} from "./backup";

const testKdf: KdfParams = {
  algorithm: "argon2id",
  memorySize: 8 * 1024,
  iterations: 2,
  parallelism: 1,
  hashLength: 32,
};

const makeBackup = async (
  passphrase: string,
  payload: unknown,
): Promise<BackupFile> => {
  const salt = createKdfSalt();
  const key = await deriveKek(passphrase, salt, testKdf);
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    source: "fortress-test",
    kdf: { ...testKdf, salt },
    payload: await encryptJson(key, payload, "fortress:v3:backup"),
  };
};

const payload: BackupPayload = {
  credentials: [
    {
      id: "6d6f3f34-8c51-4f3a-9f6a-1f3e6e1b8f1f",
      title: "GitHub",
      url: "https://github.com",
      username: "octocat",
      password: "s3cret",
      notes: "",
      createdAt: "2026-12-09T00:00:00.000Z",
      updatedAt: "2026-12-09T00:00:00.000Z",
    },
  ],
  securityCodes: [],
  creditCards: [
    {
      id: "7a3c4e6f-2b1d-4c8a-9e0f-1a2b3c4d5e6f",
      title: "Visa personal",
      number: "4242424242424242",
      expiry: "12/30",
      notes: "",
      createdAt: "2026-12-17T00:00:00.000Z",
      updatedAt: "2026-12-17T00:00:00.000Z",
    },
  ],
};

describe("portable backup format", () => {
  it("round-trips an encrypted backup", async () => {
    const backup = await makeBackup("backup passphrase", payload);
    await expect(decryptBackup(backup, "backup passphrase")).resolves.toEqual(
      payload,
    );
    expect(parseBackup(JSON.stringify(backup)).format).toBe(BACKUP_FORMAT);
  });

  it("defaults creditCards to empty for older backups", async () => {
    const backup = await makeBackup("backup passphrase", {
      credentials: payload.credentials,
      securityCodes: [],
    });
    const decrypted = await decryptBackup(backup, "backup passphrase");
    expect(decrypted.creditCards).toEqual([]);
    expect(decrypted.credentials).toEqual(payload.credentials);
  });

  it("rejects a wrong passphrase", async () => {
    const backup = await makeBackup("backup passphrase", payload);
    await expect(decryptBackup(backup, "wrong")).rejects.toThrow(
      /passphrase/i,
    );
  });

  it("rejects an invalid format", () => {
    expect(() => parseBackup(JSON.stringify({ format: "other" }))).toThrow(
      /valid Fortress backup/,
    );
  });
});
