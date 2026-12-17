import { Copy, Ellipsis, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import type { DecryptedCreditCard } from "@/features/vault/vault.types";
import { formatCardNumber, maskedCardNumber } from "./cards";

export function CreditCardCard({
  card,
  isVisible,
  onToggleVisible,
  onCopy,
  onEdit,
  onDelete,
}: {
  card: DecryptedCreditCard;
  isVisible: boolean;
  onToggleVisible: () => void;
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="flex flex-col gap-5 rounded-2xl bg-card p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">{card.title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Expires{" "}
            <span className="font-mono tabular-nums">{card.expiry}</span>
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onCopy}
            aria-label={`Copy card number for ${card.title}`}
          >
            <Copy />
          </Button>

          <Menu>
            <MenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Actions for ${card.title}`}
                />
              }
            >
              <Ellipsis />
            </MenuTrigger>
            <MenuContent>
              <MenuItem onClick={onToggleVisible}>
                {isVisible ? <EyeOff /> : <Eye />}
                {isVisible ? "Hide number" : "Reveal number"}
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
      </div>

      <p className="font-mono text-base tracking-wide break-all tabular-nums sm:text-lg">
        {isVisible ? formatCardNumber(card.number) : maskedCardNumber(card.number)}
      </p>

      {card.notes ? (
        <p className="line-clamp-2 text-xs text-muted-foreground">{card.notes}</p>
      ) : null}
    </article>
  );
}
