import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type {
  CreditCardPayload,
  DecryptedCreditCard,
} from "@/features/vault/vault.types";
import {
  digitsOnly,
  formatCardNumber,
  formatExpiry,
  isValidCardNumber,
  isValidExpiry,
} from "./cards";

const schema = z.object({
  title: z.string().trim().min(1, "Give the card a name."),
  number: z
    .string()
    .trim()
    .min(1, "Enter the card number.")
    .refine(isValidCardNumber, "Enter a valid card number."),
  expiry: z
    .string()
    .trim()
    .min(1, "Enter the expiry date.")
    .refine(isValidExpiry, "Use a future expiry as MM/YY."),
  notes: z.string().optional(),
});

type Values = z.infer<typeof schema>;

interface CreditCardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  card: DecryptedCreditCard | null;
  onSave: (payload: CreditCardPayload, id?: string) => Promise<void>;
}

export function CreditCardDialog({
  open,
  onOpenChange,
  card,
  onSave,
}: CreditCardDialogProps) {
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      number: "",
      expiry: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      title: card?.title ?? "",
      number: card ? formatCardNumber(card.number) : "",
      expiry: card?.expiry ?? "",
      notes: card?.notes ?? "",
    });
    setFormError("");
  }, [open, card, reset]);

  const submit = async (values: Values) => {
    setSaving(true);
    setFormError("");
    try {
      await onSave(
        {
          title: values.title.trim(),
          number: digitsOnly(values.number),
          expiry: values.expiry.trim(),
          notes: values.notes ?? "",
        },
        card?.id,
      );
      onOpenChange(false);
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "The card was not saved.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent fullScreenOnMobile>
        <DialogHeader>
          <DialogTitle>{card ? "Edit card" : "New card"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)} noValidate>
          <FieldGroup>
            {formError ? (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            ) : null}

            <Field data-invalid={errors.title ? true : undefined}>
              <FieldLabel htmlFor="card-title">Name</FieldLabel>
              <Input
                id="card-title"
                placeholder="Visa personal, travel card…"
                autoFocus
                {...register("title")}
              />
              <FieldError>{errors.title?.message}</FieldError>
            </Field>

            <Field data-invalid={errors.number ? true : undefined}>
              <FieldLabel htmlFor="card-number">Card number</FieldLabel>
              <Controller
                control={control}
                name="number"
                render={({ field }) => (
                  <Input
                    id="card-number"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    placeholder="1234 5678 9012 3456"
                    maxLength={23}
                    className="font-mono tracking-wide"
                    name={field.name}
                    ref={field.ref}
                    value={field.value}
                    onBlur={field.onBlur}
                    onChange={(event) =>
                      field.onChange(formatCardNumber(event.target.value))
                    }
                  />
                )}
              />
              <FieldError>{errors.number?.message}</FieldError>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={errors.expiry ? true : undefined}>
                <FieldLabel htmlFor="card-expiry">Expiry</FieldLabel>
                <Controller
                  control={control}
                  name="expiry"
                  render={({ field }) => (
                    <Input
                      id="card-expiry"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      placeholder="MM/YY"
                      maxLength={5}
                      className="font-mono tabular-nums"
                      name={field.name}
                      ref={field.ref}
                      value={field.value}
                      onBlur={field.onBlur}
                      onChange={(event) =>
                        field.onChange(formatExpiry(event.target.value))
                      }
                    />
                  )}
                />
                <FieldError>{errors.expiry?.message}</FieldError>
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="card-notes">Notes</FieldLabel>
              <Textarea
                id="card-notes"
                rows={4}
                placeholder="Credit limit, bank phone, or context…"
                {...register("notes")}
              />
            </Field>
          </FieldGroup>

          <DialogFooter className="mt-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {card ? "Save changes" : "Save card"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
