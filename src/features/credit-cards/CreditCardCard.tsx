import {
  Copy,
  Ellipsis,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/ui/menu";
import type { DecryptedCreditCard } from "@/features/vault/vault.types";
import { cn } from "@/lib/utils";
import {
  cardBrand,
  formatCardNumber,
  maskedCardNumber,
  type CardBrand,
} from "./cards";

function ChipIcon() {
  return (
    <svg
      viewBox="0 0 40 30"
      className="h-7 w-9 shrink-0"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="28.5"
        rx="5"
        fill="currentColor"
        fillOpacity="0.16"
        strokeOpacity="0.45"
        strokeWidth="1.2"
      />
      <path
        d="M13 1v28M27 1v28M1 10h12M1 20h12M27 10h12M27 20h12"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
      <rect
        x="13"
        y="9"
        width="14"
        height="12"
        rx="2"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
    </svg>
  );
}

function ContactlessIcon() {
  return (
    <svg
      viewBox="0 0 20 24"
      className="h-6 w-5 shrink-0 opacity-60"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <path d="M5 8.5a6 6 0 0 1 0 7" />
      <path d="M9 5.5a10 10 0 0 1 0 13" />
      <path d="M13 2.5a14 14 0 0 1 0 19" />
    </svg>
  );
}

function BrandMark({ brand }: { brand: CardBrand }) {
  if (brand === "Card") return null;

  if (brand === "Mastercard") {
    return (
      <span className="flex items-center gap-1.5">
        <span className="flex -space-x-2.5" aria-hidden="true">
          <span className="size-5 rounded-full bg-current opacity-80" />
          <span className="size-5 rounded-full bg-current opacity-45" />
        </span>
        <span className="text-[10px] font-semibold tracking-tight">
          mastercard
        </span>
      </span>
    );
  }

  return (
    <span
      className={cn(
        "font-semibold tracking-wide",
        brand === "Visa" && "text-lg font-bold italic tracking-tight",
        brand === "Amex" && "text-sm font-bold tracking-[0.18em]",
        brand === "Discover" && "text-xs tracking-[0.12em]",
      )}
    >
      {brand.toUpperCase()}
    </span>
  );
}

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
  const brand = cardBrand(card.number);

  return (
    <article className="flex min-w-0 flex-col gap-2">
      <div className="relative flex aspect-[1.586/1] flex-col justify-between overflow-hidden rounded-2xl bg-[var(--credit-card)] p-5 text-[var(--credit-card-foreground)] shadow-md">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -bottom-24 size-56 rounded-full border border-current opacity-[0.08]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -bottom-12 size-36 rounded-full border border-current opacity-[0.08]"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ChipIcon />
            <ContactlessIcon />
          </div>
          <BrandMark brand={brand} />
        </div>

        <p className="relative font-mono text-[clamp(0.95rem,3.8vw,1.25rem)] leading-none tracking-[0.06em] whitespace-nowrap tabular-nums">
          {isVisible ? formatCardNumber(card.number) : maskedCardNumber(card.number)}
        </p>

        <div className="relative flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[9px] font-medium tracking-[0.16em] uppercase opacity-60">
              Card
            </p>
            <h2 className="mt-0.5 truncate text-xs font-medium tracking-wide uppercase sm:text-sm">
              {card.title}
            </h2>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[9px] font-medium tracking-[0.16em] uppercase opacity-60">
              Expires
            </p>
            <p className="mt-0.5 font-mono text-xs tabular-nums sm:text-sm">
              {card.expiry}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 px-1">
        <p className="line-clamp-1 min-w-0 text-xs text-muted-foreground">
          {card.notes || (brand === "Card" ? "Credit card" : brand)}
        </p>

        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onCopy}
            aria-label={`Copy card number for ${card.title}`}
            title="Copy card number"
          >
            <Copy />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggleVisible}
            aria-label={isVisible ? `Hide number for ${card.title}` : `Reveal number for ${card.title}`}
            aria-pressed={isVisible}
            title={isVisible ? "Hide number" : "Reveal number"}
          >
            {isVisible ? <EyeOff /> : <Eye />}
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
    </article>
  );
}
