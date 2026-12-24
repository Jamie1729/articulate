import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { authClient } from "@/lib/auth-client";
import {
  loginSearchSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validators";
import { Page } from "@/components/page";
import { TextField } from "@/components/form-fields";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  beforeLoad: async ({ context, search }) => {
    if (await context.getUser()) {
      throw redirect({ href: search.redirect });
    }
  },
  component: LoginComponent,
});

function LoginComponent() {
  const { redirect } = Route.useSearch();

  return (
    <Page homeLink="/" className="max-w-md justify-center">
      <h1 className="sr-only">Sign in to Articulate</h1>
      <Tabs defaultValue="sign-in">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="sign-in">Sign In</TabsTrigger>
          <TabsTrigger value="sign-up">Sign Up</TabsTrigger>
        </TabsList>

        <TabsContent value="sign-in">
          <Card>
            <CardHeader>
              <CardTitle>Welcome back</CardTitle>
              <CardDescription>
                Sign in to join or create a game
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SignInForm redirectTo={redirect} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sign-up">
          <Card>
            <CardHeader>
              <CardTitle>Create an account</CardTitle>
              <CardDescription>
                Pick a name your teammates will know you by
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SignUpForm redirectTo={redirect} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </Page>
  );
}

function SignInForm({ redirectTo }: { redirectTo: string }) {
  const [serverError, setServerError] = useState("");

  const form = useForm({
    defaultValues: { email: "", password: "" },
    // Check on submit, then on every change until it's fixed
    validationLogic: revalidateLogic(),
    validators: { onDynamic: signInSchema },
    onSubmit: async ({ value }) => {
      setServerError("");
      const result = await authClient.signIn.email(value);
      if (result.error) {
        setServerError(result.error.message ?? "Sign in failed");
      } else {
        window.location.href = redirectTo;
      }
    },
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <FieldGroup>
        {serverError && <FieldError>{serverError}</FieldError>}
        <form.Field name="email">
          {(field) => (
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>
        <form.Field name="password">
          {(field) => (
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>

        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              {isSubmitting ? "Signing in…" : "Sign In"}
            </Button>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  );
}

function SignUpForm({ redirectTo }: { redirectTo: string }) {
  const [serverError, setServerError] = useState("");

  const form = useForm({
    defaultValues: { name: "", email: "", password: "" },
    // Check on submit, then on every change until it's fixed
    validationLogic: revalidateLogic(),
    validators: { onDynamic: signUpSchema },
    onSubmit: async ({ value }) => {
      setServerError("");
      const result = await authClient.signUp.email(value);
      if (result.error) {
        setServerError(result.error.message ?? "Sign up failed");
      } else {
        window.location.href = redirectTo;
      }
    },
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <FieldGroup>
        {serverError && <FieldError>{serverError}</FieldError>}
        <form.Field name="name">
          {(field) => (
            <TextField
              label="Display name"
              autoComplete="nickname"
              placeholder="e.g. Jamie"
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>
        <form.Field name="email">
          {(field) => (
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>
        <form.Field name="password">
          {(field) => (
            <TextField
              label="Password"
              type="password"
              autoComplete="new-password"
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              errors={field.state.meta.errors}
            />
          )}
        </form.Field>

        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              {isSubmitting ? "Creating account…" : "Create Account"}
            </Button>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  );
}
