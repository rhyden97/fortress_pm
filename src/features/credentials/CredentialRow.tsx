import { Copy, Ellipsis, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import type { DecryptedCredential } from "@/features/vault/vault.types";

export function CredentialRow({
  credential,
  isVisible,
  onToggleVisible,
  onCopy,
  onEdit,
  onDelete,
}: {
  credential: DecryptedCredential;
  isVisible: boolean;
  onToggleVisible: () => void;
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="relative flex flex-col gap-1.5 rounded-xl px-3 py-3 pr-24 transition-colors hover:bg-muted/60 sm:flex-row sm:items-center sm:gap-6 sm:pr-3">
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-sm font-semibold">{credential.title}</h2>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {credential.username || "No username"}
          {credential.url ? ` · ${credential.url}` : ""}
        </p>
      </div>

      <p className="truncate font-mono text-xs text-muted-foreground sm:w-52 sm:shrink-0">
        {isVisible ? credential.password : "••••••••••••••••"}
      </p>

      <div className="absolute top-2 right-1.5 flex shrink-0 items-center gap-0.5 sm:static sm:top-auto sm:right-auto">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onCopy}
          aria-label="Copy password"
        >
          <Copy />
        </Button>

        <Menu>
          <MenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Actions for ${credential.title}`}
              />
            }
          >
            <Ellipsis />
          </MenuTrigger>
          <MenuContent>
            <MenuItem onClick={onToggleVisible}>
              {isVisible ? <EyeOff /> : <Eye />}
              {isVisible ? "Hide password" : "Reveal password"}
            </MenuItem>
            <MenuItem onClick={onEdit}>
              <Pencil />
              Edit
            </MenuItem>
            <MenuSeparator />
            <MenuItem variant="destructive" onClick={onDelete}>
              <Trash2 />
              Delete
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </article>
  );
}
