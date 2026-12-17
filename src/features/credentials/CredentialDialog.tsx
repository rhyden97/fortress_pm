import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Sparkles } from "lucide-react";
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
import { PasswordGeneratorOptions } from "@/features/generator/PasswordGeneratorOptions";
import {
  generatePassword,
  type PasswordOptions,
} from "@/features/generator/password";
import { usePasswordOptions } from "@/features/generator/usePasswordOptions";
import type {
  CredentialPayload,
  DecryptedCredential,
} from "@/features/vault/vault.types";

const schema = z.object({
  title: z.string().trim().min(1, "Give the credential a name."),
  url: z.string().trim().optional(),
  username: z.string().trim().optional(),
  password: z.string().min(1, "The password cannot be empty."),
  notes: z.string().optional(),
});

type Values = z.infer<typeof schema>;

interface CredentialDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  credential: DecryptedCredential | null;
  initialPassword?: string;
  onSave: (payload: CredentialPayload, id?: string) => Promise<void>;
}

export function CredentialDialog({
  open,
  onOpenChange,
  credential,
  initialPassword,
  onSave,
}: CredentialDialogProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showGenerator, setShowGenerator] = useState(false);
  const [options, setOptions] = usePasswordOptions();
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      url: "",
      username: "",
      password: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      title: credential?.title ?? "",
      url: credential?.url ?? "",
      username: credential?.username ?? "",
      password: credential?.password ?? initialPassword ?? "",
      notes: credential?.notes ?? "",
    });
    setShowPassword(false);
    setShowGenerator(false);
    setFormError("");
  }, [open, credential, initialPassword, reset]);

  const applyGenerated = (nextOptions: PasswordOptions) => {
    setValue("password", generatePassword(nextOptions), {
      shouldValidate: true,
      shouldDirty: true,
    });
    setShowPassword(true);
  };

  const toggleGenerator = () => {
    const next = !showGenerator;
    setShowGenerator(next);
    if (next) applyGenerated(options);
  };

  const changeGeneratorOptions = (nextOptions: PasswordOptions) => {
    setOptions(nextOptions);
    applyGenerated(nextOptions);
  };

  const submit = async (values: Values) => {
    setSaving(true);
    setFormError("");
    try {
      await onSave(
        {
          title: values.title.trim(),
          url: values.url?.trim() ?? "",
          username: values.username?.trim() ?? "",
          password: values.password,
          notes: values.notes ?? "",
        },
        credential?.id,
      );
      onOpenChange(false);
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "The credential was not saved.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent fullScreenOnMobile>
        <DialogHeader>
          <DialogTitle>
            {credential ? "Edit credential" : "New credential"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)} noValidate>
          <FieldGroup>
            {formError ? (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            ) : null}

            <Field data-invalid={errors.title ? true : undefined}>
              <FieldLabel htmlFor="credential-title">Name</FieldLabel>
              <Input
                id="credential-title"
                placeholder="GitHub, bank, work email…"
                autoFocus
                {...register("title")}
              />
              <FieldError>{errors.title?.message}</FieldError>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="credential-username">Username</FieldLabel>
                <Input
                  id="credential-username"
                  autoComplete="off"
                  {...register("username")}
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="credential-url">URL</FieldLabel>
                <Input
                  id="credential-url"
                  type="url"
                  placeholder="https://"
                  autoComplete="off"
                  {...register("url")}
                />
              </Field>
            </div>

            <Field data-invalid={errors.password ? true : undefined}>
              <FieldLabel htmlFor="credential-password">Password</FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="credential-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  className="font-mono"
                  {...register("password")}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </Button>
                <Button
                  type="button"
                  variant={showGenerator ? "secondary" : "outline"}
                  size="icon"
                  onClick={toggleGenerator}
                  aria-label={
                    showGenerator
                      ? "Hide password generator"
                      : "Show password generator"
                  }
                  aria-expanded={showGenerator}
                  aria-controls="credential-generator"
                  title="Password generator"
                >
                  <Sparkles />
                </Button>
              </div>
              <FieldError>{errors.password?.message}</FieldError>
            </Field>

            {showGenerator ? (
              <div
                id="credential-generator"
                className="rounded-xl border-[length:var(--border-width)] border-border bg-muted/40 p-4"
              >
                <PasswordGeneratorOptions
                  idPrefix="credential-generator"
                  options={options}
                  onChange={changeGeneratorOptions}
                />
              </div>
            ) : null}

            <Field>
              <FieldLabel htmlFor="credential-notes">Notes</FieldLabel>
              <Textarea
                id="credential-notes"
                rows={4}
                placeholder="Recovery codes, security answers, or context…"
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
              {credential ? "Save changes" : "Save credential"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
