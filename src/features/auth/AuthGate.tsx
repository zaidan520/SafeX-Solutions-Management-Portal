import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { FieldError, Input, Label } from "../../components/ui/field";
import { useAuth } from "./AuthContext";
import type { ReactNode } from "react";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const bootstrapSchema = loginSchema.extend({
  name: z.string().min(2, "Name must be at least 2 characters."),
});

type LoginForm = z.infer<typeof loginSchema>;
type BootstrapForm = z.infer<typeof bootstrapSchema>;

export function AuthGate({ children }: { children: ReactNode }) {
  const { role, login, bootstrapSuperAdmin } = useAuth();
  const [mode, setMode] = useState<"login" | "bootstrap">("login");
  const [authError, setAuthError] = useState("");

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const bootstrapForm = useForm<BootstrapForm>({
    resolver: zodResolver(bootstrapSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  if (role) {
    return <>{children}</>;
  }

  const onSubmit = async (values: LoginForm | BootstrapForm) => {
    setAuthError("");

    try {
      if (mode === "bootstrap") {
        const adminValues = values as BootstrapForm;
        await bootstrapSuperAdmin(adminValues.name, adminValues.email, adminValues.password);
        return;
      }

      await login(values.email, values.password);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Authentication failed");
    }
  };

  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-md bg-white p-1 shadow-sm">
            <img src="/safex-logo.png" alt="SafeX Solutions logo" className="h-full w-full object-contain" />
          </div>
          <CardTitle className="text-xl">SafeX Solutions</CardTitle>
          <CardDescription>
            {mode === "login"
              ? "Sign in to the internship workspace."
              : "Create the first Super Admin account for this workspace."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={
              mode === "login"
                ? loginForm.handleSubmit(onSubmit)
                : bootstrapForm.handleSubmit(onSubmit)
            }
          >
            {mode === "bootstrap" ? (
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" {...bootstrapForm.register("name")} />
                <FieldError message={bootstrapForm.formState.errors.name?.message} />
              </div>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                {...(mode === "login"
                  ? loginForm.register("email")
                  : bootstrapForm.register("email"))}
              />
              <FieldError
                message={
                  mode === "login"
                    ? loginForm.formState.errors.email?.message
                    : bootstrapForm.formState.errors.email?.message
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                {...(mode === "login"
                  ? loginForm.register("password")
                  : bootstrapForm.register("password"))}
              />
              <FieldError
                message={
                  mode === "login"
                    ? loginForm.formState.errors.password?.message
                    : bootstrapForm.formState.errors.password?.message
                }
              />
            </div>
            {authError ? <p className="text-sm font-medium text-danger">{authError}</p> : null}
            <Button className="w-full" type="submit">
              {mode === "login" ? "Sign in" : "Create Super Admin"}
            </Button>
            <Button
              className="w-full"
              type="button"
              variant="ghost"
              onClick={() => {
                setAuthError("");
                setMode((current) => (current === "login" ? "bootstrap" : "login"));
              }}
            >
              {mode === "login" ? "Create first Super Admin" : "Back to sign in"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
