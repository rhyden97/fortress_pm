import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Paperclip } from "lucide-react";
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
  DecryptedSecurityCode,
  SecurityCodePayload,
} from "@/features/vault/vault.types";

const schema = z.object({
  title: z.string().trim().min(1, "Give the entry a name."),
  codes: z.string().trim().min(1, "Add at least one code or note."),
});

type Values = z.infer<typeof schema>;

interface SecurityCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: DecryptedSecurityCode | null;
  onSave: (payload: SecurityCodePayload, id?: string) => Promise<void>;
}

export function SecurityCodeDialog({
  open,
  onOpenChange,
  entry,
  onSave,
}: SecurityCodeDialogProps) {
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [fileData, setFileData] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileType, setFileType] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", codes: "" },
  });

  useEffect(() => {
    if (!open) return;
    reset({ title: entry?.title ?? "", codes: entry?.codes ?? "" });
    setFileData(entry?.fileData ?? "");
    setFileName(entry?.fileName ?? "");
    setFileType(entry?.fileType ?? "");
    setFormError("");
  }, [entry, open, reset]);

  const readFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setFormError("Attach a file smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFileData(String(reader.result ?? ""));
      setFileName(file.name);
      setFileType(file.type || "application/octet-stream");
    };
    reader.readAsDataURL(file);
  };

  const submit = async (values: Values) => {
    setSaving(true);
    setFormError("");
    try {
      await onSave(
        {
          title: values.title.trim(),
          codes: values.codes,
          fileName,
          fileType,
          fileData,
        },
        entry?.id,
      );
      onOpenChange(false);
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "The entry was not saved.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent fullScreenOnMobile>
        <DialogHeader>
          <DialogTitle>{entry ? "Edit codes" : "New security codes"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(submit)} noValidate>
          <FieldGroup>
            {formError ? (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            ) : null}

            <Field data-invalid={errors.title ? true : undefined}>
              <FieldLabel htmlFor="security-title">Name</FieldLabel>
              <Input
                id="security-title"
                placeholder="Bank recovery codes, software licenses…"
                autoFocus
                {...register("title")}
              />
              <FieldError>{errors.title?.message}</FieldError>
            </Field>

            <Field data-invalid={errors.codes ? true : undefined}>
              <FieldLabel htmlFor="security-codes">Codes</FieldLabel>
              <Textarea
                id="security-codes"
                rows={7}
                placeholder={"One code per line\nABCD-EFGH-IJKL\nMNOP-QRST-UVWX"}
                className="font-mono text-xs"
                {...register("codes")}
              />
              <p className="text-xs text-muted-foreground">
                One per line, or comma-separated. Each code is copied and removed
                on its own.
              </p>
              <FieldError>{errors.codes?.message}</FieldError>
            </Field>

            <Field>
              <FieldLabel htmlFor="security-file">Attachment</FieldLabel>
              <label
                htmlFor="security-file"
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted-foreground transition-colors hover:bg-accent"
              >
                <Paperclip className="size-4" />
                {fileName || "Attach an image or PDF (max 2 MB)"}
              </label>
              <input
                id="security-file"
                type="file"
                className="sr-only"
                accept="image/*,application/pdf,text/plain"
                onChange={(event) => readFile(event.target.files?.[0])}
              />
            </Field>
          </FieldGroup>

          <DialogFooter className="mt-5">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {entry ? "Save changes" : "Save codes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
