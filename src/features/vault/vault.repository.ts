import { supabase } from "@/lib/supabase";
import type { EncryptedValue } from "@/lib/crypto/aes";
import type {
  EncryptedRow,
  VaultRecord,
} from "./vault.types";

export const VAULTS_TABLE = "vaults_v3";
export const CREDENTIALS_TABLE = "credentials_v3";
export const SECURITY_CODES_TABLE = "security_codes_v3";

const ensure = <T>(data: T | null, error: { message: string } | null): T => {
  if (error) throw new Error(error.message);
  if (data === null) throw new Error("The vault record was not found.");
  return data;
};

export const serializeEncrypted = (value: EncryptedValue): string =>
  JSON.stringify(value);

export const parseEncrypted = (value: string): EncryptedValue => {
  const parsed = JSON.parse(value) as Partial<EncryptedValue>;
  if (typeof parsed.ct !== "string" || typeof parsed.iv !== "string") {
    throw new Error("Stored payload is not a valid encrypted value.");
  }
  return { ct: parsed.ct, iv: parsed.iv };
};

export const fetchVault = async (userId: string): Promise<VaultRecord | null> => {
  const { data, error } = await supabase
    .from(VAULTS_TABLE)
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as VaultRecord | null) ?? null;
};

export const createVaultRecord = async (
  record: Omit<VaultRecord, "created_at" | "updated_at">,
): Promise<VaultRecord> => {
  const { data, error } = await supabase
    .from(VAULTS_TABLE)
    .insert(record)
    .select()
    .single();

  return ensure(data as VaultRecord | null, error);
};

export const updateVaultRecord = async (
  userId: string,
  patch: Partial<VaultRecord>,
): Promise<VaultRecord> => {
  const { data, error } = await supabase
    .from(VAULTS_TABLE)
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .select()
    .single();

  return ensure(data as VaultRecord | null, error);
};

export const listEncryptedRows = async (
  table: typeof CREDENTIALS_TABLE | typeof SECURITY_CODES_TABLE,
  userId: string,
): Promise<EncryptedRow[]> => {
  const { data, error } = await supabase
    .from(table)
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as EncryptedRow[] | null) ?? [];
};

export const insertEncryptedRow = async (
  table: typeof CREDENTIALS_TABLE | typeof SECURITY_CODES_TABLE,
  userId: string,
  payload: EncryptedValue,
  id: string = crypto.randomUUID(),
): Promise<EncryptedRow> => {
  const { data, error } = await supabase
    .from(table)
    .insert({
      id,
      user_id: userId,
      payload_ct: serializeEncrypted(payload),
    })
    .select()
    .single();

  return ensure(data as EncryptedRow | null, error);
};

export const upsertEncryptedRow = async (
  table: typeof CREDENTIALS_TABLE | typeof SECURITY_CODES_TABLE,
  userId: string,
  payload: EncryptedValue,
  id: string,
): Promise<EncryptedRow> => {
  const { data, error } = await supabase
    .from(table)
    .upsert(
      {
        id,
        user_id: userId,
        payload_ct: serializeEncrypted(payload),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    )
    .select()
    .single();

  return ensure(data as EncryptedRow | null, error);
};

export const updateEncryptedRow = async (
  table: typeof CREDENTIALS_TABLE | typeof SECURITY_CODES_TABLE,
  userId: string,
  id: string,
  payload: EncryptedValue,
): Promise<EncryptedRow> => {
  const { data, error } = await supabase
    .from(table)
    .update({
      payload_ct: serializeEncrypted(payload),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  return ensure(data as EncryptedRow | null, error);
};

export const deleteEncryptedRow = async (
  table: typeof CREDENTIALS_TABLE | typeof SECURITY_CODES_TABLE,
  userId: string,
  id: string,
): Promise<void> => {
  const { error } = await supabase
    .from(table)
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
};
