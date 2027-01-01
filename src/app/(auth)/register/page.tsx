"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAction } from "@/actions/auth.actions";

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(registerAction, {});

  return (
    <div className="w-full max-w-sm rounded-lg border bg-white p-6">
      <h1 className="mb-6 text-xl font-bold">注册</h1>
      <form action={formAction} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600">邮箱</span>
          <input
            type="email"
            name="email"
            required
            autoComplete="email"
            className="rounded border px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600">昵称</span>
          <input
            type="text"
            name="name"
            required
            minLength={2}
            maxLength={20}
            className="rounded border px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600">密码（至少 6 位）</span>
          <input
            type="password"
            name="password"
            required
            minLength={6}
            maxLength={64}
            autoComplete="new-password"
            className="rounded border px-3 py-2"
          />
        </label>
        {state.error && <p className="text-sm text-rose-600">{state.error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-sky-600 px-4 py-2 text-white hover:bg-sky-700 disabled:bg-zinc-300"
        >
          {pending ? "注册中..." : "注册"}
        </button>
      </form>
      <p className="mt-4 text-sm text-zinc-500">
        已有账号？
        <Link href="/login" className="text-sky-600 hover:underline">
          登录
        </Link>
      </p>
    </div>
  );
}