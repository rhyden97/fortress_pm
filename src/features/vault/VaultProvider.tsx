import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/features/auth/useAuth";
import {
  createKdfSalt,
  DEFAULT_KDF_PARAMS,
  deriveKek,
} from "@/lib/crypto/kdf";
import {
  createVaultCheck,
  generateRecoveryKey,
  generateVaultKey,
  importVaultKey,
  normalizeRecoveryKey,
  unwrapVaultKeyRaw,
  unwrapVaultKeyWithRecoveryRaw,
  verifyVaultCheck,
  wrapVaultKey,
  wrapVaultKeyWithRecovery,
} from "@/lib/crypto/vault-crypto";
import {
  clearPinFailures,
  clearPinWrap,
  createPinWrap,
  decryptVaultKeyWithPin,
  getStoredPinWrap,
  isValidPin,
  PIN_MAX_LENGTH,
  PIN_MAX_ATTEMPTS,
  PIN_MIN_LENGTH,
  pinCooldownSeconds,
  registerPinFailure,
  savePinWrap,
} from "@/lib/crypto/pin";
import {
  createVaultRecord,
  fetchVault,
  updateVaultRecord,
} from "./vault.repository";
import type { VaultRecord } from "./vault.types";
import { VaultContext } from "./vaultContext";

export function VaultProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [status, setStatus] = useState<
    | "loading"
    | "signedOut"
    | "noVault"
    | "setup"
    | "locked"
    | "unlocked"
    | "error"
  >("loading");
  const [vault, setVault] = useState<VaultRecord | null>(null);
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const [vaultKeyRaw, setVaultKeyRaw] = useState<Uint8Array | null>(null);
  const [pinWrap, setPinWrap] = useState(getStoredPinWrap);
  const [pinLockedUntil, setPinLockedUntil] = useState<number | null>(
    () => getStoredPinWrap()?.lockedUntil ?? null,
  );
  const hasPin = Boolean(pinWrap && user && pinWrap.userId === user.id);
  const pinLength = hasPin ? (pinWrap?.length ?? PIN_MIN_LENGTH) : 0;
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthLoading) return;

    if (!user) {
      setVault(null);
      setVaultKey(null);
      setVaultKeyRaw(null);
      setStatus("signedOut");
      return;
    }

    let active = true;
    setStatus("loading");

    void fetchVault(user.id)
      .then((record) => {
        if (!active) return;
        setVault(record);
        setStatus(record ? "locked" : "noVault");
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "Vault lookup failed");
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [isAuthLoading, user]);

  const loadVault = useCallback(async (): Promise<VaultRecord> => {
    if (!user) throw new Error("Sign in first.");
    const record = await fetchVault(user.id);
    if (!record) throw new Error("No v3 vault exists for this account.");
    setVault(record);
    return record;
  }, [user]);

  const unlockVaultWith = useCallback(async (nextVaultKey: Uint8Array) => {
    const imported = await importVaultKey(nextVaultKey);
    const record = vault ?? (await loadVault());
    const check = {
      iv: record.vault_check_iv,
      ct: record.vault_check_ct,
    };

    if (!(await verifyVaultCheck(imported, check))) {
      throw new Error("The vault check failed. The data may be corrupted.");
    }

    setVaultKey(imported);
    setVaultKeyRaw(nextVaultKey);
    setStatus("unlocked");
    setError(null);
  }, [loadVault, vault]);

  const setupVault = useCallback(
    async (masterPassword: string): Promise<string> => {
      if (!user) throw new Error("Sign in first.");
      if (vault) throw new Error("This account already has a v3 vault.");

      try {
        setError(null);
        const salt = createKdfSalt();
        const kek = await deriveKek(masterPassword, salt, DEFAULT_KDF_PARAMS);
        const rawVaultKey = generateVaultKey();
        const wrapped = await wrapVaultKey(kek, rawVaultKey);
        const nextVaultKey = await importVaultKey(rawVaultKey);
        const check = await createVaultCheck(nextVaultKey);
        const recoveryKey = generateRecoveryKey();
        const recovery = await wrapVaultKeyWithRecovery(
          recoveryKey,
          rawVaultKey,
        );

        const record = await createVaultRecord({
          user_id: user.id,
          kdf_salt: salt,
          kdf_params: DEFAULT_KDF_PARAMS,
          wrapped_vault_key: wrapped.ct,
          wrap_iv: wrapped.iv,
          vault_check_ct: check.ct,
          vault_check_iv: check.iv,
          recovery_wrapped_key: recovery.ct,
          recovery_iv: recovery.iv,
          imported_at: null,
        });

        setVault(record);
        setVaultKey(nextVaultKey);
        setVaultKeyRaw(rawVaultKey);
        setStatus("setup");
        return recoveryKey;
      } catch (cause) {
        const message =
          cause instanceof Error ? cause.message : "Vault setup failed.";
        setError(message);
        setStatus("error");
        throw cause;
      }
    },
    [user, vault],
  );

  const completeSetup = useCallback(() => {
    setStatus("unlocked");
  }, []);

  const unlock = useCallback(
    async (masterPassword: string) => {
      try {
        setError(null);
        const record = vault ?? (await loadVault());
        const kek = await deriveKek(
          masterPassword,
          record.kdf_salt,
          record.kdf_params,
        );
        const raw = await unwrapVaultKeyRaw(kek, {
          iv: record.wrap_iv,
          ct: record.wrapped_vault_key,
        });
        await unlockVaultWith(raw);
      } catch (cause) {
        const message =
          cause instanceof Error && cause.name === "OperationError"
            ? "Incorrect master password."
            : cause instanceof Error
              ? cause.message
              : "Unlock failed.";
        setError(message);
        throw new Error(message);
      }
    },
    [loadVault, unlockVaultWith, vault],
  );

  const unlockWithPin = useCallback(
    async (pin: string) => {
      if (!user) throw new Error("Sign in first.");
      if (!isValidPin(pin)) {
        throw new Error(`Enter your ${PIN_MIN_LENGTH}–${PIN_MAX_LENGTH} digit PIN.`);
      }

      const wrap = getStoredPinWrap();
      if (!wrap || wrap.userId !== user.id) {
        throw new Error("No PIN is configured on this device.");
      }

      const cooldown = pinCooldownSeconds(wrap);
      if (cooldown > 0) {
        setPinLockedUntil(wrap.lockedUntil);
        throw new Error(`Too many attempts. Try again in ${cooldown}s.`);
      }

      let raw: Uint8Array;
      try {
        raw = await decryptVaultKeyWithPin(pin, wrap);
      } catch {
        const failed = registerPinFailure(wrap);
        savePinWrap(failed);
        setPinWrap(failed);
        setPinLockedUntil(failed.lockedUntil);

        const wait = pinCooldownSeconds(failed);
        if (wait > 0) {
          throw new Error(`Too many attempts. Try again in ${wait}s.`);
        }
        const left = Math.max(PIN_MAX_ATTEMPTS - failed.failedAttempts, 0);
        throw new Error(
          `Wrong PIN. ${left} ${left === 1 ? "attempt" : "attempts"} left.`,
        );
      }

      await unlockVaultWith(raw);

      const reset = clearPinFailures(wrap);
      savePinWrap(reset);
      setPinWrap(reset);
      setPinLockedUntil(null);
    },
    [unlockVaultWith, user],
  );

  const unlockWithRecovery = useCallback(
    async (recoveryKey: string) => {
      try {
        setError(null);
        const record = vault ?? (await loadVault());
        if (!record.recovery_wrapped_key || !record.recovery_iv) {
          throw new Error("This vault does not have a recovery key.");
        }
        const raw = await unwrapVaultKeyWithRecoveryRaw(
          normalizeRecoveryKey(recoveryKey),
          { iv: record.recovery_iv, ct: record.recovery_wrapped_key },
        );
        await unlockVaultWith(raw);
      } catch (cause) {
        const message =
          cause instanceof Error ? cause.message : "Recovery unlock failed.";
        setError(message);
        throw new Error(message);
      }
    },
    [loadVault, unlockVaultWith, vault],
  );

  const lock = useCallback(() => {
    setVaultKey(null);
    setVaultKeyRaw(null);
    setStatus((current) => (current === "unlocked" ? "locked" : current));
  }, []);

  const refreshVault = useCallback(async () => {
    if (!user) return;
    try {
      const record = await fetchVault(user.id);
      setVault(record);
      setStatus((current) => {
        if (!record) return "noVault";
        if (current === "unlocked") return "unlocked";
        return "locked";
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Vault refresh failed");
      setStatus("error");
    }
  }, [user]);

  const changeMasterPassword = useCallback(
    async (nextPassword: string) => {
      if (!user || !vault || !vaultKeyRaw) {
        throw new Error("Unlock the vault before changing the master password.");
      }

      try {
        setError(null);
        const salt = createKdfSalt();
        const kek = await deriveKek(nextPassword, salt, DEFAULT_KDF_PARAMS);
        const wrapped = await wrapVaultKey(kek, vaultKeyRaw);
        const updated = await updateVaultRecord(user.id, {
          kdf_salt: salt,
          kdf_params: DEFAULT_KDF_PARAMS,
          wrapped_vault_key: wrapped.ct,
          wrap_iv: wrapped.iv,
        });
        setVault(updated);
      } catch (cause) {
        const message =
          cause instanceof Error ? cause.message : "Password change failed.";
        setError(message);
        throw cause;
      }
    },
    [user, vault, vaultKeyRaw],
  );

  const enablePin = useCallback(
    async (pin: string) => {
      if (!user || !vaultKeyRaw) {
        throw new Error("Unlock the vault before setting a PIN.");
      }
      if (!isValidPin(pin)) {
        throw new Error(`Use between ${PIN_MIN_LENGTH} and ${PIN_MAX_LENGTH} digits.`);
      }
      const wrap = await createPinWrap(pin, vaultKeyRaw, user.id);
      savePinWrap(wrap);
      setPinWrap(wrap);
      setPinLockedUntil(null);
    },
    [user, vaultKeyRaw],
  );

  const disablePin = useCallback(() => {
    clearPinWrap();
    setPinWrap(null);
    setPinLockedUntil(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const value = useMemo(
    () => ({
      status,
      vault,
      vaultKey,
      hasPin,
      pinLength,
      pinLockedUntil,
      error,
      setupVault,
      completeSetup,
      unlock,
      unlockWithPin,
      unlockWithRecovery,
      lock,
      refreshVault,
      changeMasterPassword,
      enablePin,
      disablePin,
      clearError,
    }),
    [
      status,
      vault,
      vaultKey,
      hasPin,
      pinLength,
      pinLockedUntil,
      error,
      setupVault,
      completeSetup,
      unlock,
      unlockWithPin,
      unlockWithRecovery,
      lock,
      refreshVault,
      changeMasterPassword,
      enablePin,
      disablePin,
      clearError,
    ],
  );

  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}
