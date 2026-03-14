import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/features/auth/useAuth";
import { useVault } from "@/features/vault/useVault";
import {
  deleteEncryptedRow,
  insertEncryptedRow,
  listEncryptedRows,
  parseEncrypted,
  SECURITY_CODES_TABLE,
  updateEncryptedRow,
} from "@/features/vault/vault.repository";
import { openPayload, sealPayload } from "@/lib/crypto/vault-crypto";
import type {
  DecryptedSecurityCode,
  SecurityCodePayload,
} from "@/features/vault/vault.types";
import { normalizeCodes } from "./codes";

export function useSecurityCodes() {
  const { user } = useAuth();
  const { vaultKey } = useVault();
  const [codes, setCodes] = useState<DecryptedSecurityCode[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user || !vaultKey) return;
    try {
      setError(null);
      const rows = await listEncryptedRows(SECURITY_CODES_TABLE, user.id);
      const decrypted = await Promise.all(
        rows.map(async (row) => {
          const payload = await openPayload<SecurityCodePayload>(
            vaultKey,
            parseEncrypted(row.payload_ct),
            `security-code:${row.id}`,
          );
          return {
            ...payload,
            id: row.id,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          };
        }),
      );
      setCodes(decrypted.sort((a, b) => a.title.localeCompare(b.title)));
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Security codes load failed.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [user, vaultKey]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = useCallback(
    async (payload: SecurityCodePayload, id?: string) => {
      if (!user || !vaultKey) throw new Error("Unlock the vault first.");
      const nextPayload = {
        ...payload,
        codes: normalizeCodes(payload.codes),
      };
      if (id) {
        const encrypted = await sealPayload(
          vaultKey,
          nextPayload,
          `security-code:${id}`,
        );
        await updateEncryptedRow(SECURITY_CODES_TABLE, user.id, id, encrypted);
      } else {
        const nextId = crypto.randomUUID();
        const encrypted = await sealPayload(
          vaultKey,
          nextPayload,
          `security-code:${nextId}`,
        );
        await insertEncryptedRow(
          SECURITY_CODES_TABLE,
          user.id,
          encrypted,
          nextId,
        );
      }
      await reload();
    },
    [reload, user, vaultKey],
  );

  const remove = useCallback(
    async (id: string) => {
      if (!user) throw new Error("Sign in first.");
      await deleteEncryptedRow(SECURITY_CODES_TABLE, user.id, id);
      await reload();
    },
    [reload, user],
  );

  return { codes, isLoading, error, reload, save, remove };
}
