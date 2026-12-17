import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, FileUp, LockKeyhole } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { useAuth } from "@/features/auth/useAuth";
import { useVault } from "@/features/vault/useVault";
import {
  CREDENTIALS_TABLE,
  CREDIT_CARDS_TABLE,
  SECURITY_CODES_TABLE,
  upsertEncryptedRow,
  updateVaultRecord,
} from "@/features/vault/vault.repository";
import { sealPayload } from "@/lib/crypto/vault-crypto";
import { formatDate } from "@/lib/format";
import {
  createBackup,
  decryptBackup,
  parseBackup,
  serializeBackup,
  type BackupPayload,
} from "./backup";

export function BackupsPage() {
  const { user } = useAuth();
  const { vault, vaultKey, refreshVault } = useVault();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);

  const [exportPassphrase, setExportPassphrase] = useState("");
  const [exportConfirm, setExportConfirm] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPassphrase, setImportPassphrase] = useState("");
  const [preview, setPreview] = useState<BackupPayload | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const counts = useMemo(
    () => ({
      credentials: preview?.credentials.length ?? 0,
      securityCodes: preview?.securityCodes.length ?? 0,
      creditCards: preview?.creditCards.length ?? 0,
    }),
    [preview],
  );

  const exportBackup = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !vaultKey) return;
    if (exportPassphrase.length < 12) {
      toast.error("Use at least 12 characters for the export passphrase.");
      return;
    }
    if (exportPassphrase !== exportConfirm) {
      toast.error("The export passphrases do not match.");
      return;
    }

    setIsExporting(true);
    try {
      const backup = await createBackup({
        userId: user.id,
        vaultKey,
        passphrase: exportPassphrase,
      });
      const blob = new Blob([serializeBackup(backup)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `fortress-backup-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setExportPassphrase("");
      setExportConfirm("");
      toast.success("Encrypted backup downloaded", {
        description: "Keep the export passphrase somewhere else.",
      });
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "The backup was not created.",
      );
    } finally {
      setIsExporting(false);
    }
  };

  const readFile = (file: File | undefined) => {
    if (!file) return;
    setImportFile(file);
    setPreview(null);
    setImportPassphrase("");
  };

  const decryptPreview = async () => {
    if (!importFile) return;
    setIsDecrypting(true);
    try {
      const text = await importFile.text();
      const backup = parseBackup(text);
      const payload = await decryptBackup(backup, importPassphrase);
      setPreview(payload);
      toast.success(
        `Backup opened: ${payload.credentials.length} credentials, ${payload.creditCards.length} cards, ${payload.securityCodes.length} code entries`,
      );
    } catch (cause) {
      setPreview(null);
      toast.error(
        cause instanceof Error ? cause.message : "The backup could not be opened.",
      );
    } finally {
      setIsDecrypting(false);
    }
  };

  const importPreview = async () => {
    if (!user || !vaultKey || !preview) return;
    setIsImporting(true);
    try {
      for (const credential of preview.credentials) {
        const encrypted = await sealPayload(
          vaultKey,
          {
            title: credential.title,
            url: credential.url,
            username: credential.username,
            password: credential.password,
            notes: credential.notes,
          },
          `credential:${credential.id}`,
        );
        await upsertEncryptedRow(
          CREDENTIALS_TABLE,
          user.id,
          encrypted,
          credential.id,
        );
      }

      for (const card of preview.creditCards) {
        const encrypted = await sealPayload(
          vaultKey,
          {
            title: card.title,
            number: card.number,
            expiry: card.expiry,
            notes: card.notes,
          },
          `credit-card:${card.id}`,
        );
        await upsertEncryptedRow(
          CREDIT_CARDS_TABLE,
          user.id,
          encrypted,
          card.id,
        );
      }

      for (const entry of preview.securityCodes) {
        const encrypted = await sealPayload(
          vaultKey,
          {
            title: entry.title,
            codes: entry.codes,
            fileName: entry.fileName,
            fileType: entry.fileType,
            fileData: entry.fileData,
          },
          `security-code:${entry.id}`,
        );
        await upsertEncryptedRow(
          SECURITY_CODES_TABLE,
          user.id,
          encrypted,
          entry.id,
        );
      }

      await updateVaultRecord(user.id, {
        imported_at: new Date().toISOString(),
      });
      await refreshVault();
      toast.success("Backup imported");
      navigate("/app/vault");
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "The backup was not imported.",
      );
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="w-full max-w-3xl space-y-7">
      <PageHeader
        title="Backups"
        meta="Portable encrypted exports and imports, protected by a passphrase you choose"
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Export this vault</CardTitle>
          <CardDescription>
            Downloads every credential, credit card and security code inside a
            versioned encrypted backup. Keep the export passphrase separate from
            the file.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={exportBackup} className="space-y-4" noValidate>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="export-passphrase">
                  Export passphrase
                </FieldLabel>
                <Input
                  id="export-passphrase"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 12 characters"
                  value={exportPassphrase}
                  onChange={(event) => setExportPassphrase(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="export-confirm">
                  Confirm export passphrase
                </FieldLabel>
                <Input
                  id="export-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={exportConfirm}
                  onChange={(event) => setExportConfirm(event.target.value)}
                />
              </Field>
              <Button type="submit" loading={isExporting}>
                <Download />
                Export encrypted backup
              </Button>
            </FieldGroup>
          </form>
          {vault?.imported_at ? (
            <p className="mt-4 text-xs text-muted-foreground">
              Last import recorded on {formatDate(vault.imported_at)}.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Import a backup</CardTitle>
          <CardDescription>
            Preview the contents before writing. Entries with the same ID are
            updated; new entries are added.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json,.fortress-backup"
            className="sr-only"
            onChange={(event) => readFile(event.target.files?.[0])}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInput.current?.click()}
          >
            <FileUp />
            {importFile?.name ?? "Choose .fortress-backup file"}
          </Button>

          {importFile ? (
            <div className="space-y-3">
              <Input
                type="password"
                autoComplete="off"
                placeholder="Export passphrase"
                value={importPassphrase}
                onChange={(event) => setImportPassphrase(event.target.value)}
              />
              <Button
                type="button"
                variant="secondary"
                loading={isDecrypting}
                onClick={() => void decryptPreview()}
              >
                <LockKeyhole />
                Open and preview
              </Button>
            </div>
          ) : null}

          {preview ? (
            <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-4">
              <p className="text-sm font-medium">Ready to import</p>
              <p className="text-sm text-muted-foreground">
                {counts.credentials} credentials · {counts.creditCards} cards ·{" "}
                {counts.securityCodes} code entries
              </p>
              <Button
                type="button"
                loading={isImporting}
                onClick={() => void importPreview()}
              >
                Import into this vault
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
