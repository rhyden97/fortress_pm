import "dotenv/config";
import { writeFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import {
  DEFAULT_KDF_PARAMS,
  createKdfSalt,
  deriveKek,
} from "../src/lib/crypto/kdf";
import {
  decryptBytes,
  decryptJson,
  encryptJson,
  importAesKey,
} from "../src/lib/crypto/aes";
import { fromUtf8, utf8 } from "../src/lib/crypto/encoding";

type Row = Record<string, any>;

const env = process.env;
const required = (name: string): string => {
  const value = env[name];
  if (!value) throw new Error(`Missing ${name} in .env`);
  return value;
};

const hexToBytes = (hex: string): Uint8Array => {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
};

const buffer = (bytes: Uint8Array): ArrayBuffer =>
  bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;

const deriveV1Key = async (
  masterPassword: string,
  saltHex: string,
  iterations = 100_000,
): Promise<CryptoKey> => {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    buffer(utf8(masterPassword)),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: buffer(hexToBytes(saltHex)),
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
};

const decryptV1Field = async (
  key: CryptoKey,
  ct: string,
  iv: string,
): Promise<string> => {
  if (!ct || !iv) return "";
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: buffer(hexToBytes(iv)) },
    key,
    buffer(hexToBytes(ct)),
  );
  return fromUtf8(new Uint8Array(plaintext));
};

const decryptV2Row = async (
  vaultKey: CryptoKey,
  row: Row,
  scope: string,
): Promise<Row> => {
  const encrypted = JSON.parse(String(row.payload_ct)) as {
    iv: string;
    ct: string;
  };
  return decryptJson<Row>(vaultKey, encrypted, `fortress:v2:${scope}`);
};

const main = async () => {
  const url = required("VITE_SUPABASE_URL");
  const anonKey = required("VITE_SUPABASE_ANON_KEY");
  const email = required("FORTRESS_EMAIL");
  const accountPassword = required("FORTRESS_PASSWORD");
  const exportPassphrase = required("EXPORT_PASSPHRASE");
  const legacyVersion = env.LEGACY_VERSION ?? "v1";
  const output =
    env.EXPORT_OUTPUT ??
    `fortress-backup-${new Date().toISOString().slice(0, 10)}.json`;

  const supabase = createClient(url, anonKey);
  const { data: auth, error: authError } =
    await supabase.auth.signInWithPassword({
      email,
      password: accountPassword,
    });

  if (authError || !auth.user) {
    throw new Error(authError?.message ?? "Could not sign in.");
  }

  let payload: {
    credentials: Row[];
    securityCodes: Row[];
  };

  if (legacyVersion === "v1") {
    const { data: vault, error } = await supabase
      .from("vaults")
      .select("*")
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!vault) throw new Error("No v1 vault found for this account.");

    const storedFlag = env.LEGACY_USE_STORED_CODE?.trim();
    const inlineCode =
      storedFlag && storedFlag !== "0" && storedFlag !== "1"
        ? storedFlag
        : null;

    if (!/^[0-9a-f]+$/i.test(vault.salt ?? "")) {
      throw new Error("The v1 salt is not hex; cannot derive the old key.");
    }

    console.log(
      `v1 vault found (salt ${vault.salt.length} hex chars, stored code ${vault.vault_code ? "present" : "missing"}).`,
    );

    const candidates = [
      env.LEGACY_MASTER_PASSWORD?.trim(),
      inlineCode,
      storedFlag === "1" ? vault.vault_code : null,
      vault.account_password,
    ].filter((value): value is string => Boolean(value));

    console.log(`Trying ${new Set(candidates).size} v1 password candidate(s).`);

    let oldKey: CryptoKey | null = null;
    let usedStoredCode = false;
    let usedIterations = 0;

    outer: for (const candidate of new Set(candidates)) {
      for (const iterations of [100_000, 600_000]) {
        try {
          const key = await deriveV1Key(candidate, vault.salt, iterations);
          const check = await decryptV1Field(key, vault.val_ct, vault.val_iv);
          if (check === "fortress-vault-unlocked") {
            oldKey = key;
            usedStoredCode = candidate === vault.vault_code;
            usedIterations = iterations;
            break outer;
          }
        } catch {
          // Try the next iteration count or candidate.
        }
      }
    }

    if (!oldKey) {
      const sameAsLogin =
        env.LEGACY_MASTER_PASSWORD?.trim() === accountPassword;
      throw new Error(
        [
          "Could not unlock the v1 vault.",
          sameAsLogin
            ? "LEGACY_MASTER_PASSWORD is the same as FORTRESS_PASSWORD (the Supabase login). The v1 master password is the secret you typed when creating the vault, not the account login."
            : "LEGACY_MASTER_PASSWORD does not match the v1 vault.",
          vault.vault_code
            ? "You can also set LEGACY_USE_STORED_CODE=1 to try the vault code stored by v1."
            : "This vault has no stored vault_code, so the master password is required.",
        ].join(" "),
      );
    }

    console.log(
      usedStoredCode
        ? `v1 vault unlocked with the stored vault code (${usedIterations} PBKDF2 iterations).`
        : `v1 vault unlocked with the supplied master password (${usedIterations} PBKDF2 iterations).`,
    );

    const [credentialsRes, codesRes] = await Promise.all([
      supabase.from("credentials").select("*").eq("user_id", auth.user.id),
      supabase.from("security_codes").select("*").eq("user_id", auth.user.id),
    ]);
    if (credentialsRes.error) throw new Error(credentialsRes.error.message);
    if (codesRes.error) throw new Error(codesRes.error.message);

    const credentials = await Promise.all(
      (credentialsRes.data ?? []).map(async (row: Row) => ({
        id: row.id,
        title: await decryptV1Field(oldKey, row.title_ct, row.ivs?.title),
        url: await decryptV1Field(oldKey, row.url_ct, row.ivs?.url),
        username: await decryptV1Field(oldKey, row.username_ct, row.ivs?.username),
        password: await decryptV1Field(oldKey, row.password_ct, row.ivs?.password),
        notes: await decryptV1Field(oldKey, row.notes_ct, row.ivs?.notes),
        createdAt: row.created_at ?? new Date().toISOString(),
        updatedAt: row.updated_at ?? new Date().toISOString(),
      })),
    );

    const securityCodes = await Promise.all(
      (codesRes.data ?? []).map(async (row: Row) => {
        const rawCodes = await decryptV1Field(
          oldKey,
          row.codes_ct,
          row.ivs?.codes,
        );
        let codes = rawCodes;
        let fileData = "";
        try {
          const parsed = JSON.parse(rawCodes) as {
            text?: string;
            fileData?: string;
          };
          codes = parsed.text ?? "";
          fileData = parsed.fileData ?? "";
        } catch {
          // Older v1 rows stored plain text codes.
        }
        return {
          id: row.id,
          title: await decryptV1Field(oldKey, row.title_ct, row.ivs?.title),
          codes,
          fileName: await decryptV1Field(
            oldKey,
            row.file_name_ct,
            row.ivs?.file_name,
          ),
          fileType: await decryptV1Field(
            oldKey,
            row.file_type_ct,
            row.ivs?.file_type,
          ),
          fileData,
          createdAt: row.created_at ?? new Date().toISOString(),
          updatedAt: row.updated_at ?? new Date().toISOString(),
        };
      }),
    );

    payload = { credentials, securityCodes };
  } else if (legacyVersion === "v2") {
    const masterPassword = required("LEGACY_MASTER_PASSWORD");
    const { data: vault, error } = await supabase
      .from("vaults_v2")
      .select("*")
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!vault) throw new Error("No v2 vault found for this account.");

    const kek = await deriveKek(
      masterPassword,
      vault.kdf_salt,
      vault.kdf_params,
    );
    const rawVaultKey = await decryptBytes(
      kek,
      { iv: vault.wrap_iv, ct: vault.wrapped_vault_key },
      "fortress:v2:vault-key",
    );
    const vaultKey = await importAesKey(rawVaultKey);
    const check = await decryptBytes(
      vaultKey,
      { iv: vault.vault_check_iv, ct: vault.vault_check_ct },
      "fortress:v2:vault-check",
    );
    if (fromUtf8(check) !== "fortress:v2:unlocked") {
      throw new Error("The v2 master password is not correct.");
    }

    const [credentialsRes, codesRes] = await Promise.all([
      supabase.from("credentials_v2").select("*").eq("user_id", auth.user.id),
      supabase.from("security_codes_v2").select("*").eq("user_id", auth.user.id),
    ]);
    if (credentialsRes.error) throw new Error(credentialsRes.error.message);
    if (codesRes.error) throw new Error(codesRes.error.message);

    const credentials = await Promise.all(
      (credentialsRes.data ?? []).map(async (row: Row) => ({
        id: row.id,
        ...(await decryptV2Row(vaultKey, row, `credential:${row.id}`)),
        createdAt: row.created_at ?? new Date().toISOString(),
        updatedAt: row.updated_at ?? new Date().toISOString(),
      })),
    );

    const securityCodes = await Promise.all(
      (codesRes.data ?? []).map(async (row: Row) => ({
        id: row.id,
        ...(await decryptV2Row(vaultKey, row, `security-code:${row.id}`)),
        createdAt: row.created_at ?? new Date().toISOString(),
        updatedAt: row.updated_at ?? new Date().toISOString(),
      })),
    );

    payload = { credentials, securityCodes };
  } else {
    throw new Error("LEGACY_VERSION must be v1 or v2.");
  }

  const salt = createKdfSalt();
  const backupKey = await deriveKek(
    exportPassphrase,
    salt,
    DEFAULT_KDF_PARAMS,
  );
  const encrypted = await encryptJson(
    backupKey,
    payload,
    "fortress:v3:backup",
  );

  const backup = {
    format: "fortress-backup",
    version: 1,
    createdAt: new Date().toISOString(),
    source: `fortress-${legacyVersion}`,
    kdf: { ...DEFAULT_KDF_PARAMS, salt },
    payload: encrypted,
  };

  await writeFile(output, JSON.stringify(backup, null, 2), "utf8");
  await supabase.auth.signOut();

  console.log(
    `Exported ${payload.credentials.length} credentials and ${payload.securityCodes.length} code entries.`,
  );
  console.log(`Encrypted backup: ${output}`);
  console.log("The export passphrase is not stored in the file.");
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exit(1);
});
