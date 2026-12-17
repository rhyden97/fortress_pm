import type { EncryptedValue } from "@/lib/crypto/aes";
import type { KdfParams } from "@/lib/crypto/kdf";

export interface VaultRecord {
  user_id: string;
  kdf_salt: string;
  kdf_params: KdfParams;
  wrapped_vault_key: string;
  wrap_iv: string;
  vault_check_ct: string;
  vault_check_iv: string;
  recovery_wrapped_key: string | null;
  recovery_iv: string | null;
  imported_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface EncryptedRow {
  id: string;
  user_id: string;
  payload_ct: string;
  created_at: string;
  updated_at: string;
}

export interface CredentialPayload {
  title: string;
  url: string;
  username: string;
  password: string;
  notes: string;
}

export interface CreditCardPayload {
  title: string;
  number: string;
  expiry: string;
  notes: string;
}

export interface SecurityCodePayload {
  title: string;
  codes: string;
  fileName: string;
  fileType: string;
  fileData: string;
}

export interface DecryptedCredential extends CredentialPayload {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface DecryptedCreditCard extends CreditCardPayload {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface DecryptedSecurityCode extends SecurityCodePayload {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface VaultKeyMaterial {
  kek: CryptoKey;
  vaultKey: CryptoKey;
  vaultKeyRaw: Uint8Array;
}

export interface SetupResult {
  vault: VaultRecord;
  recoveryKey: string;
}

export const emptyCredential: CredentialPayload = {
  title: "",
  url: "",
  username: "",
  password: "",
  notes: "",
};

export const emptyCreditCard: CreditCardPayload = {
  title: "",
  number: "",
  expiry: "",
  notes: "",
};

export const emptySecurityCode: SecurityCodePayload = {
  title: "",
  codes: "",
  fileName: "",
  fileType: "",
  fileData: "",
};

export const encryptedValue = (iv: string, ct: string): EncryptedValue => ({
  iv,
  ct,
});
