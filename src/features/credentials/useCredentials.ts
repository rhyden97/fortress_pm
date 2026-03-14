import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/features/auth/useAuth";
import { useVault } from "@/features/vault/useVault";
import {
  CREDENTIALS_TABLE,
  deleteEncryptedRow,
  insertEncryptedRow,
  listEncryptedRows,
  parseEncrypted,
  updateEncryptedRow,
} from "@/features/vault/vault.repository";
import { openPayload, sealPayload } from "@/lib/crypto/vault-crypto";
import type {
  CredentialPayload,
  DecryptedCredential,
} from "@/features/vault/vault.types";

const decryptRows = async (
  rows: Awaited<ReturnType<typeof listEncryptedRows>>,
  vaultKey: CryptoKey,
): Promise<DecryptedCredential[]> => {
  const decrypted = await Promise.all(
    rows.map(async (row) => {
      const payload = await openPayload<CredentialPayload>(
        vaultKey,
        parseEncrypted(row.payload_ct),
        `credential:${row.id}`,
      );
      return {
        ...payload,
        id: row.id,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    }),
  );

  return decrypted.sort((a, b) => {
    const newestFirst =
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    return newestFirst !== 0 ? newestFirst : a.title.localeCompare(b.title);
  });
};

export function useCredentials() {
  const { user } = useAuth();
  const { vaultKey } = useVault();
  const [credentials, setCredentials] = useState<DecryptedCredential[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user || !vaultKey) return;
    try {
      setError(null);
      const rows = await listEncryptedRows(CREDENTIALS_TABLE, user.id);
      setCredentials(await decryptRows(rows, vaultKey));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Vault load failed.");
    } finally {
      setIsLoading(false);
    }
  }, [user, vaultKey]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = useCallback(
    async (payload: CredentialPayload, id?: string) => {
      if (!user || !vaultKey) throw new Error("Unlock the vault first.");
      if (id) {
        const encrypted = await sealPayload(
          vaultKey,
          payload,
          `credential:${id}`,
        );
        await updateEncryptedRow(CREDENTIALS_TABLE, user.id, id, encrypted);
      } else {
        const nextId = crypto.randomUUID();
        const encrypted = await sealPayload(
          vaultKey,
          payload,
          `credential:${nextId}`,
        );
        await insertEncryptedRow(
          CREDENTIALS_TABLE,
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
      await deleteEncryptedRow(CREDENTIALS_TABLE, user.id, id);
      await reload();
    },
    [reload, user],
  );

  return { credentials, isLoading, error, reload, save, remove };
}
