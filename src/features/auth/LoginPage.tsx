import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn, Mail } from "lucide-react";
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
import { loginSchema, type LoginValues } from "./auth.schema";

export function LoginPage() {
  const { signIn, resendConfirmation } = useAuth();
  const navigate = useNavigate();
  const [formError, setFormError] = useState("");
  const [unconfirmedEmail, setUnconfirmedEmail] = useState("");
  const [isResending, setIsResending] = useState(false);
  useSupabaseConfigNotice();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginValues) => {
    setFormError("");
    try {
      await signIn(values.email, values.password);
      navigate("/app/vault", { replace: true });
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "We could not sign you in.";
      setFormError(message);
      setUnconfirmedEmail(
        message.toLowerCase().includes("not confirmed") ? values.email : "",
      );
    }
  };

  const resend = async () => {
    if (!unconfirmedEmail) return;
    setIsResending(true);
    try {
      await resendConfirmation(unconfirmedEmail);
      toast.success("Confirmation email resent", {
        description: "Check spam, or configure a custom SMTP in Supabase.",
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
          <CardTitle className="text-2xl">Unlock Fortress</CardTitle>
          <CardDescription>
            Your master password is asked
            separately, on this device.
          </CardDescription>
        </CardHeader>

        <CardContent className="py-5">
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
                  autoComplete="current-password"
                  placeholder="Your Supabase password"
                  {...register("password")}
                />
                <FieldError>{errors.password?.message}</FieldError>
              </Field>

              <Button type="submit" className="w-full" loading={isSubmitting}>
                <LogIn />
                Sign in
              </Button>
            </FieldGroup>
          </form>

          {unconfirmedEmail ? (
            <div className="mt-4 space-y-2 rounded-lg border border-warning/40 bg-warning/10 p-3">
              <p className="text-xs text-warning">
                This account still needs email confirmation. Check spam or
                resend the link.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                loading={isResending}
                onClick={() => void resend()}
              >
                <Mail />
                Resend confirmation email
              </Button>
            </div>
          ) : null}
        </CardContent>

        <CardFooter className="justify-between border-t border-border pt-4 text-sm text-muted-foreground">
          <span>New to Fortress?</span>
          <Link to="/register" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </CardFooter>
      </Card>
    </AuthShell>
  );
}
