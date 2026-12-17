import { z } from "zod";
import {
  CREDENTIALS_TABLE,
  CREDIT_CARDS_TABLE,
  listEncryptedRows,
  parseEncrypted,
  SECURITY_CODES_TABLE,
} from "@/features/vault/vault.repository";
import { openPayload } from "@/lib/crypto/vault-crypto";
import {
  createKdfSalt,
  DEFAULT_KDF_PARAMS,
  deriveKek,
  type KdfParams,
} from "@/lib/crypto/kdf";
import { decryptJson, encryptJson } from "@/lib/crypto/aes";
import type {
  CredentialPayload,
  CreditCardPayload,
  SecurityCodePayload,
} from "@/features/vault/vault.types";

const KDF_SCHEMA = z.object({
  algorithm: z.literal("argon2id"),
  salt: z.string().min(1),
  memorySize: z.number().int().positive(),
  iterations: z.number().int().positive(),
  parallelism: z.number().int().positive(),
  hashLength: z.number().int().positive(),
});

export const BACKUP_FORMAT = "fortress-backup" as const;
export const BACKUP_VERSION = 1 as const;

export const backupPayloadSchema = z.object({
  credentials: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      url: z.string(),
      username: z.string(),
      password: z.string(),
      notes: z.string(),
      createdAt: z.string(),
      updatedAt: z.string(),
    }),
  ),
  securityCodes: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      codes: z.string(),
      fileName: z.string(),
      fileType: z.string(),
      fileData: z.string(),
      createdAt: z.string(),
      updatedAt: z.string(),
    }),
  ),
  creditCards: z
    .array(
      z.object({
        id: z.uuid(),
        title: z.string(),
        number: z.string(),
        expiry: z.string(),
        notes: z.string(),
        createdAt: z.string(),
        updatedAt: z.string(),
      }),
    )
    .default([]),
});

export type BackupPayload = z.infer<typeof backupPayloadSchema>;

export const backupFileSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  createdAt: z.string(),
  source: z.string(),
  kdf: KDF_SCHEMA,
  payload: z.object({
    iv: z.string(),
    ct: z.string(),
  }),
});

export type BackupFile = z.infer<typeof backupFileSchema>;

const credentialPayload = (
  id: string,
  payload: CredentialPayload,
  createdAt: string,
  updatedAt: string,
): BackupPayload["credentials"][number] => ({
  id,
  ...payload,
  createdAt,
  updatedAt,
});

const securityCodePayload = (
  id: string,
  payload: SecurityCodePayload,
  createdAt: string,
  updatedAt: string,
): BackupPayload["securityCodes"][number] => ({
  id,
  ...payload,
  createdAt,
  updatedAt,
});

const creditCardPayload = (
  id: string,
  payload: CreditCardPayload,
  createdAt: string,
  updatedAt: string,
): BackupPayload["creditCards"][number] => ({
  id,
  ...payload,
  createdAt,
  updatedAt,
});

export const createBackup = async ({
  userId,
  vaultKey,
  passphrase,
}: {
  userId: string;
  vaultKey: CryptoKey;
  passphrase: string;
}): Promise<BackupFile> => {
  const [credentialRows, securityRows, cardRows] = await Promise.all([
    listEncryptedRows(CREDENTIALS_TABLE, userId),
    listEncryptedRows(SECURITY_CODES_TABLE, userId),
    listEncryptedRows(CREDIT_CARDS_TABLE, userId),
  ]);

  const credentials = await Promise.all(
    credentialRows.map(async (row) => {
      const payload = await openPayload<CredentialPayload>(
        vaultKey,
        parseEncrypted(row.payload_ct),
        `credential:${row.id}`,
      );
      return credentialPayload(row.id, payload, row.created_at, row.updated_at);
    }),
  );

  const securityCodes = await Promise.all(
    securityRows.map(async (row) => {
      const payload = await openPayload<SecurityCodePayload>(
        vaultKey,
        parseEncrypted(row.payload_ct),
        `security-code:${row.id}`,
      );
      return securityCodePayload(row.id, payload, row.created_at, row.updated_at);
    }),
  );

  const creditCards = await Promise.all(
    cardRows.map(async (row) => {
      const payload = await openPayload<CreditCardPayload>(
        vaultKey,
        parseEncrypted(row.payload_ct),
        `credit-card:${row.id}`,
      );
      return creditCardPayload(row.id, payload, row.created_at, row.updated_at);
    }),
  );

  const salt = createKdfSalt();
  const backupKey = await deriveKek(
    passphrase,
    salt,
    DEFAULT_KDF_PARAMS as KdfParams,
  );
  const encrypted = await encryptJson(
    backupKey,
    { credentials, securityCodes, creditCards },
    "fortress:v3:backup",
  );

  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    source: "fortress-v3",
    kdf: { ...DEFAULT_KDF_PARAMS, salt },
    payload: encrypted,
  };
};

export const serializeBackup = (backup: BackupFile): string =>
  JSON.stringify(backup, null, 2);

export const parseBackup = (text: string): BackupFile => {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("The file is not valid JSON.");
  }
  const parsed = backupFileSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error("The file is not a valid Fortress backup.");
  }
  return parsed.data;
};

export const decryptBackup = async (
  backup: BackupFile,
  passphrase: string,
): Promise<BackupPayload> => {
  const key = await deriveKek(passphrase, backup.kdf.salt, backup.kdf);
  let payload: unknown;
  try {
    payload = await decryptJson(key, backup.payload, "fortress:v3:backup");
  } catch {
    throw new Error("The export passphrase is incorrect.");
  }
  const parsed = backupPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    throw new Error("The backup payload is corrupted or from an unknown version.");
  }
  return parsed.data;
};
