import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/features/auth/useAuth";
import { useVault } from "@/features/vault/useVault";
import {
  CREDIT_CARDS_TABLE,
  deleteEncryptedRow,
  insertEncryptedRow,
  listEncryptedRows,
  parseEncrypted,
  updateEncryptedRow,
} from "@/features/vault/vault.repository";
import { openPayload, sealPayload } from "@/lib/crypto/vault-crypto";
import type {
  CreditCardPayload,
  DecryptedCreditCard,
} from "@/features/vault/vault.types";

export function useCreditCards() {
  const { user } = useAuth();
  const { vaultKey } = useVault();
  const [cards, setCards] = useState<DecryptedCreditCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!user || !vaultKey) return;
    try {
      setError(null);
      const rows = await listEncryptedRows(CREDIT_CARDS_TABLE, user.id);
      const decrypted = await Promise.all(
        rows.map(async (row) => {
          const payload = await openPayload<CreditCardPayload>(
            vaultKey,
            parseEncrypted(row.payload_ct),
            `credit-card:${row.id}`,
          );
          return {
            ...payload,
            id: row.id,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
          };
        }),
      );
      setCards(
        decrypted.sort((a, b) => {
          const newestFirst =
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          return newestFirst !== 0 ? newestFirst : a.title.localeCompare(b.title);
        }),
      );
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Credit cards load failed.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [user, vaultKey]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = useCallback(
    async (payload: CreditCardPayload, id?: string) => {
      if (!user || !vaultKey) throw new Error("Unlock the vault first.");
      if (id) {
        const encrypted = await sealPayload(
          vaultKey,
          payload,
          `credit-card:${id}`,
        );
        await updateEncryptedRow(CREDIT_CARDS_TABLE, user.id, id, encrypted);
      } else {
        const nextId = crypto.randomUUID();
        const encrypted = await sealPayload(
          vaultKey,
          payload,
          `credit-card:${nextId}`,
        );
        await insertEncryptedRow(
          CREDIT_CARDS_TABLE,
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
      await deleteEncryptedRow(CREDIT_CARDS_TABLE, user.id, id);
      await reload();
    },
    [reload, user],
  );

  return { cards, isLoading, error, reload, save, remove };
}
