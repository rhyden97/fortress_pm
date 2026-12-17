import { useMemo, useState } from "react";
import { CreditCard, Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { DecryptedCreditCard } from "@/features/vault/vault.types";
import { CreditCardCard } from "./CreditCardCard";
import { CreditCardDialog } from "./CreditCardDialog";
import { last4 } from "./cards";
import { useCreditCards } from "./useCreditCards";

export function CreditCardsPage() {
  const { cards, isLoading, error, save, remove } = useCreditCards();
  const [query, setQuery] = useState("");
  const [visible, setVisible] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<DecryptedCreditCard | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState<DecryptedCreditCard | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return cards;
    return cards.filter((card) =>
      [card.title, last4(card.number), card.notes]
        .join(" ")
        .toLowerCase()
        .includes(value),
    );
  }, [cards, query]);

  const openNew = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const copy = async (card: DecryptedCreditCard) => {
    try {
      await navigator.clipboard.writeText(card.number);
      toast.success("Card number copied", {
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
      toast.success("Card deleted");
      setDeleting(null);
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "The card was not deleted.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-7">
      <PageHeader
        title="Credit cards"
        meta={`${cards.length} encrypted ${cards.length === 1 ? "card" : "cards"}`}
        actions={
          <Button onClick={openNew}>
            <Plus />
            New card
          </Button>
        }
      />

      <div className="relative w-full max-w-xl">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name or last 4 digits…"
          className="pl-9"
          aria-label="Search credit cards"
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
          Decrypting cards…
        </div>
      ) : filtered.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>
              {cards.length === 0 ? "No cards yet" : "No matches"}
            </EmptyTitle>
            <EmptyDescription>
              {cards.length === 0
                ? "Add the first card. The number is encrypted in this browser before it syncs; the CVV is never stored."
                : "Try a different name or the last 4 digits."}
            </EmptyDescription>
          </EmptyHeader>
          {cards.length === 0 ? (
            <Button onClick={openNew}>
              <CreditCard />
              Add card
            </Button>
          ) : null}
        </Empty>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((card) => (
            <CreditCardCard
              key={card.id}
              card={card}
              isVisible={Boolean(visible[card.id])}
              onToggleVisible={() =>
                setVisible((current) => ({
                  ...current,
                  [card.id]: !current[card.id],
                }))
              }
              onCopy={() => void copy(card)}
              onEdit={() => {
                setEditing(card);
                setDialogOpen(true);
              }}
              onDelete={() => setDeleting(card)}
            />
          ))}
        </div>
      )}

      <CreditCardDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        card={editing}
        onSave={save}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete this card?"
        description={
          deleting
            ? `"${deleting.title}" will be removed from the encrypted vault. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete card"
        onConfirm={confirmDelete}
        loading={isDeleting}
      />
    </div>
  );
}
