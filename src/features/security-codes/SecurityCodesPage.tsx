import { useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { DecryptedSecurityCode } from "@/features/vault/vault.types";
import { SecurityCodeDialog } from "./SecurityCodeDialog";
import { SecurityCodeCard } from "./SecurityCodeCard";
import { splitCodes } from "./codes";
import { useSecurityCodes } from "./useSecurityCodes";

export function SecurityCodesPage() {
  const { codes, isLoading, error, save, remove } = useSecurityCodes();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<DecryptedSecurityCode | null>(null);
  const [deleting, setDeleting] = useState<DecryptedSecurityCode | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copying, setCopying] = useState<string | null>(null);

  const copyCode = async (entry: DecryptedSecurityCode, index: number) => {
    const list = splitCodes(entry.codes);
    const code = list[index];
    if (!code) return;

    const key = `${entry.id}:${index}`;
    setCopying(key);
    try {
      await navigator.clipboard.writeText(code);
      const remaining = list.filter((_, current) => current !== index);

      if (remaining.length === 0 && !entry.fileData) {
        await remove(entry.id);
        toast.success("Code copied", {
          description: "That was the last code, so the entry was removed.",
        });
      } else {
        await save(
          {
            title: entry.title,
            codes: remaining.join("\n"),
            fileName: entry.fileName,
            fileType: entry.fileType,
            fileData: entry.fileData,
          },
          entry.id,
        );
        toast.success("Code copied", {
          description: "It was removed from this entry.",
        });
      }
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "The code could not be copied.",
      );
    } finally {
      setCopying(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      await remove(deleting.id);
      toast.success("Entry deleted");
      setDeleting(null);
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "The entry was not deleted.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-7">
      <PageHeader
        title="Security codes"
        meta="Recovery codes, licenses and small attachments"
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus />
            New codes
          </Button>
        }
      />

      {error ? (
        <p className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
          <Spinner />
          Decrypting codes…
        </div>
      ) : codes.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No security codes yet</EmptyTitle>
            <EmptyDescription>
              Store recovery codes, software licenses or a small scanned
              document. Everything is encrypted before sync.
            </EmptyDescription>
          </EmptyHeader>
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <ShieldCheck />
            Add codes
          </Button>
        </Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {codes.map((entry) => (
            <SecurityCodeCard
              key={entry.id}
              entry={entry}
              copyingKey={copying}
              onCopyCode={(index) => void copyCode(entry, index)}
              onEdit={() => {
                setEditing(entry);
                setDialogOpen(true);
              }}
              onDelete={() => setDeleting(entry)}
            />
          ))}
        </div>
      )}

      <SecurityCodeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        entry={editing}
        onSave={save}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete these codes?"
        description={
          deleting
            ? `"${deleting.title}" will be removed permanently.`
            : ""
        }
        confirmLabel="Delete entry"
        onConfirm={confirmDelete}
        loading={isDeleting}
      />
    </div>
  );
}
