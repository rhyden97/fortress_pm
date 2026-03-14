import { useMemo, useState } from "react";
import { KeyRound, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { DecryptedCredential } from "@/features/vault/vault.types";
import { CredentialDialog } from "./CredentialDialog";
import { CredentialRow } from "./CredentialRow";
import { useCredentials } from "./useCredentials";

export function CredentialsPage() {
  const { credentials, isLoading, error, save, remove } = useCredentials();
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<DecryptedCredential | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<DecryptedCredential | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return credentials;
    return credentials.filter((credential) =>
      [credential.title, credential.username, credential.url]
        .join(" ")
        .toLowerCase()
        .includes(value),
    );
  }, [credentials, query]);

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const copy = async (credential: DecryptedCredential) => {
    try {
      await navigator.clipboard.writeText(credential.password);
      toast.success("Password copied", {
        description: "It will stay in your clipboard until replaced.",
      });
    } catch {
      toast.error("Clipboard access was blocked by the browser.");
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      await remove(deleting.id);
      toast.success("Credential deleted");
      setDeleting(null);
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "The credential was not deleted.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-7">
      <PageHeader
        title="Vault"
        meta={`${credentials.length} encrypted ${
          credentials.length === 1 ? "entry" : "entries"
        }`}
        actions={
          <Button onClick={openNew}>
            <Plus />
            New credential
          </Button>
        }
      />

      <div className="relative w-full max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name, username or URL…"
          className="pl-9"
          aria-label="Search credentials"
        />
      </div>

      {error ? (
        <p className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
          <Spinner />
          Decrypting vault…
        </div>
      ) : filtered.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {credentials.length === 0 ? "Your vault is empty" : "No matches"}
            </EmptyTitle>
            <EmptyDescription>
              {credentials.length === 0
                ? "Add the first credential. It will be encrypted before it leaves this browser."
                : "Try a different name, username or URL."}
            </EmptyDescription>
          </EmptyHeader>
          {credentials.length === 0 ? (
            <Button onClick={openNew}>
              <KeyRound />
              Add credential
            </Button>
          ) : null}
        </Empty>
      ) : (
        <div className="flex flex-col gap-0.5 rounded-2xl bg-card p-1 shadow-xs">
          {filtered.map((credential) => {
            const isVisible = Boolean(visible[credential.id]);
            return (
              <CredentialRow
                key={credential.id}
                credential={credential}
                isVisible={isVisible}
                onToggleVisible={() =>
                  setVisible((current) => ({
                    ...current,
                    [credential.id]: !current[credential.id],
                  }))
                }
                onCopy={() => void copy(credential)}
                onEdit={() => {
                  setEditing(credential);
                  setDialogOpen(true);
                }}
                onDelete={() => setDeleting(credential)}
              />
            );
          })}
        </div>
      )}

      <CredentialDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        credential={editing}
        onSave={save}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete this credential?"
        description={
          deleting
            ? `"${deleting.title}" will be removed from the encrypted vault. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete credential"
        onConfirm={confirmDelete}
        loading={isDeleting}
      />
    </div>
  );
}
