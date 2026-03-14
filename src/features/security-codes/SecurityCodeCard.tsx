import { Copy, FileDown, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { DecryptedSecurityCode } from "@/features/vault/vault.types";
import { splitCodes } from "./codes";

export function SecurityCodeCard({
  entry,
  copyingKey,
  onCopyCode,
  onEdit,
  onDelete,
}: {
  entry: DecryptedSecurityCode;
  copyingKey: string | null;
  onCopyCode: (index: number) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const entryCodes = splitCodes(entry.codes);

  return (
    <article className="flex flex-col gap-3 rounded-xl bg-card p-4 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">{entry.title}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {entryCodes.length} {entryCodes.length === 1 ? "code" : "codes"}
            {entry.fileName ? ` · ${entry.fileName}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onEdit}
            aria-label="Edit codes"
          >
            <Pencil />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:text-destructive"
            onClick={onDelete}
            aria-label="Delete codes"
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      {entryCodes.length === 0 ? (
        <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
          No codes left. Add more with Edit.
        </p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {entryCodes.map((code, index) => {
            const key = `${entry.id}:${index}`;
            return (
              <div
                key={key}
                className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 py-1 pr-1 pl-3"
              >
                <code className="min-w-0 font-mono text-xs break-all text-foreground">
                  {code}
                </code>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onCopyCode(index)}
                  disabled={copyingKey === key}
                  aria-label={`Copy code ${index + 1} and remove it`}
                  title="Copy and remove"
                >
                  {copyingKey === key ? <Spinner /> : <Copy />}
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {entry.fileData ? (
        <a
          href={entry.fileData}
          download={entry.fileName || "fortress-attachment"}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
        >
          <FileDown className="size-3.5" />
          Download attachment
        </a>
      ) : null}
    </article>
  );
}
