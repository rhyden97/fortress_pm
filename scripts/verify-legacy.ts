import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

const env = process.env;
const required = (name: string): string => {
  const value = env[name];
  if (!value) throw new Error(`Missing ${name}`);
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

const makeKey = async (
  password: string,
  salt: Uint8Array,
  iterations: number,
): Promise<CryptoKey> => {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    buffer(new TextEncoder().encode(password)),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: buffer(salt),
      iterations,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
};

const tryDecrypt = async (
  label: string,
  password: string,
  salt: Uint8Array,
  iterations: number,
  ctHex: string,
  ivHex: string,
) => {
  try {
    const key = await makeKey(password, salt, iterations);
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: buffer(hexToBytes(ivHex)) },
      key,
      buffer(hexToBytes(ctHex)),
    );
    const text = new TextDecoder().decode(plaintext);
    console.log(
      `${label}: decrypted (${text.length} chars, expected=${text === "fortress-vault-unlocked"})`,
    );
    return text === "fortress-vault-unlocked";
  } catch (error) {
    console.log(
      `${label}: failed (${error instanceof Error ? error.name : "unknown"})`,
    );
    return false;
  }
};

const main = async () => {
  const supabase = createClient(
    required("VITE_SUPABASE_URL"),
    required("VITE_SUPABASE_ANON_KEY"),
  );
  const { data: auth, error } = await supabase.auth.signInWithPassword({
    email: required("FORTRESS_EMAIL"),
    password: required("FORTRESS_PASSWORD"),
  });
  if (error || !auth.user) throw new Error(error?.message ?? "login failed");

  const { data: vault, error: vaultError } = await supabase
    .from("vaults")
    .select("*")
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (vaultError) throw new Error(vaultError.message);
  if (!vault) throw new Error("No v1 vault row");

  console.log(
    `vault row: salt=${vault.salt?.length ?? 0} chars, val_ct=${vault.val_ct?.length ?? 0}, val_iv=${vault.val_iv?.length ?? 0}, vault_code=${vault.vault_code ? "present" : "missing"}, account_password=${vault.account_password ? "present" : "missing"}`,
  );

  const passwords = new Map<string, string>();
  passwords.set("LEGACY_MASTER_PASSWORD", required("LEGACY_MASTER_PASSWORD"));
  passwords.set("FORTRESS_PASSWORD", required("FORTRESS_PASSWORD"));
  if (vault.account_password) {
    passwords.set("v1.account_password", String(vault.account_password));
  }
  if (vault.vault_code) {
    passwords.set("v1.vault_code", String(vault.vault_code));
  }

  const saltVariants = new Map<string, Uint8Array>();
  saltVariants.set("salt=hex", hexToBytes(vault.salt));
  try {
    saltVariants.set(
      "salt=base64",
      Uint8Array.from(atob(vault.salt), (char) => char.charCodeAt(0)),
    );
  } catch {
    // Not base64.
  }
  saltVariants.set("salt=utf8", new TextEncoder().encode(vault.salt));

  let matched = false;
  for (const [passwordLabel, password] of passwords) {
    for (const [saltLabel, salt] of saltVariants) {
      for (const iterations of [100_000, 600_000]) {
        const ok = await tryDecrypt(
          `${passwordLabel} / ${saltLabel} / ${iterations}`,
          password,
          salt,
          iterations,
          vault.val_ct,
          vault.val_iv,
        );
        matched ||= ok;
      }
    }
  }

  await supabase.auth.signOut();
  console.log(matched ? "MATCH FOUND" : "NO MATCH");
  if (!matched) process.exitCode = 2;
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
