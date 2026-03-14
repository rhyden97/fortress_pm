import { createContext } from "react";
import type { VaultRecord } from "./vault.types";

export type VaultStatus =
  | "loading"
  | "signedOut"
  | "noVault"
  | "setup"
  | "locked"
  | "unlocked"
  | "error";

export interface VaultContextValue {
  status: VaultStatus;
  vault: VaultRecord | null;
  vaultKey: CryptoKey | null;
  hasPin: boolean;
  pinLength: number;
  pinLockedUntil: number | null;
  error: string | null;
  setupVault: (masterPassword: string) => Promise<string>;
  completeSetup: () => void;
  unlock: (masterPassword: string) => Promise<void>;
  unlockWithPin: (pin: string) => Promise<void>;
  unlockWithRecovery: (recoveryKey: string) => Promise<void>;
  lock: () => void;
  refreshVault: () => Promise<void>;
  changeMasterPassword: (nextPassword: string) => Promise<void>;
  enablePin: (pin: string) => Promise<void>;
  disablePin: () => void;
  clearError: () => void;
}

export const VaultContext = createContext<VaultContextValue | undefined>(
  undefined,
);
