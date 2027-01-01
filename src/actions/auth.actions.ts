"use server";

import { redirect } from "next/navigation";
import { AuthError, authenticate, register } from "@/services/auth.service";
import { createSession, destroySession } from "@/lib/session";
import { loginSchema, registerSchema } from "@/lib/validators/auth";

export type AuthFormState = { error?: string };

export async function registerAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    name: String(formData.get("name") ?? ""),
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "输入有误" };
  }

  let userId: string;
  try {
    const user = await register(parsed.data);
    userId = user.id;
  } catch (error) {
    if (error instanceof AuthError) return { error: error.message };
    throw error;
  }

  await createSession(userId);
  redirect("/account");
}

export async function loginAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "输入有误" };
  }

  let userId: string;
  try {
    const user = await authenticate(parsed.data.email, parsed.data.password);
    userId = user.id;
  } catch (error) {
    if (error instanceof AuthError) return { error: error.message };
    throw error;
  }

  await createSession(userId);
  redirect("/account");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}