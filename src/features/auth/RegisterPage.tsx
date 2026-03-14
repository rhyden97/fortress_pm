import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, UserPlus } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { useAuth } from "./useAuth";
import { useSupabaseConfigNotice } from "./useSupabaseConfigNotice";
import { registerSchema, type RegisterValues } from "./auth.schema";

export function RegisterPage() {
  const { signUp, resendConfirmation } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState("");
  useSupabaseConfigNotice();
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [isResending, setIsResending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (values: RegisterValues) => {
    setFormError("");
    try {
      const result = await signUp(values.email, values.password);
      if (result.needsConfirmation) {
        setPendingEmail(values.email);
        setNeedsConfirmation(true);
        return;
      }
      navigate("/app", { replace: true });
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "Account creation failed.",
      );
    }
  };

  const resend = async () => {
    if (!pendingEmail) return;
    setIsResending(true);
    setFormError("");
    try {
      await resendConfirmation(pendingEmail);
      toast.success("Confirmation email resent", {
        description: "Check spam or configure a custom SMTP if it still does not arrive.",
      });
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : "Could not resend the email.",
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthShell>
      <Card className="gap-0">
        <CardHeader className="border-b border-border pb-5">
          <CardTitle className="text-2xl">Create your account</CardTitle>
          <CardDescription>
            The vault needs its own master
            password, created after you sign in.
          </CardDescription>
        </CardHeader>

        <CardContent className="py-5">
          {needsConfirmation ? (
            <div className="space-y-4 text-sm">
              <p className="rounded-lg border border-success/30 bg-success/10 p-3 text-success">
                We sent a confirmation link to{" "}
                <span className="font-medium">{pendingEmail}</span>. Confirm it,
                then come back and sign in.
              </p>
              <p className="text-xs text-muted-foreground">
                If it does not arrive in a minute, check spam. Supabase's
                default mail service is rate-limited; a custom SMTP is the
                reliable option.
              </p>
              {formError ? (
                <p role="alert" className="text-sm text-destructive">
                  {formError}
                </p>
              ) : null}
              <Button
                className="w-full"
                variant="secondary"
                loading={isResending}
                onClick={() => void resend()}
              >
                <Mail />
                Resend confirmation email
              </Button>
              <Button className="w-full" onClick={() => navigate("/login")}>
                Back to sign in
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <FieldGroup>
                {formError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {formError}
                  </p>
                ) : null}

                <Field data-invalid={errors.email ? true : undefined}>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    {...register("email")}
                  />
                  <FieldError>{errors.email?.message}</FieldError>
                </Field>

                <Field data-invalid={errors.password ? true : undefined}>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="At least 10 characters"
                    {...register("password")}
                  />
                  <FieldError>{errors.password?.message}</FieldError>
                </Field>

                <Field data-invalid={errors.confirmPassword ? true : undefined}>
                  <FieldLabel htmlFor="confirmPassword">
                    Confirm password
                  </FieldLabel>
                  <Input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    {...register("confirmPassword")}
                  />
                  <FieldError>{errors.confirmPassword?.message}</FieldError>
                </Field>

                <Button type="submit" className="w-full" loading={isSubmitting}>
                  <UserPlus />
                  Create account
                </Button>
              </FieldGroup>
            </form>
          )}
        </CardContent>

        <CardFooter className="justify-between border-t border-border pt-4 text-sm text-muted-foreground">
          <span>Already have an account?</span>
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </CardFooter>
      </Card>
    </AuthShell>
  );
}
