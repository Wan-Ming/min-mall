"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/actions/auth.actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, {});

  return (
    <div className="w-full max-w-sm rounded-lg border bg-white p-6">
      <h1 className="mb-6 text-xl font-bold">登录</h1>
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
          <span className="text-zinc-600">密码</span>
          <input
            type="password"
            name="password"
            required
            autoComplete="current-password"
            className="rounded border px-3 py-2"
          />
        </label>
        {state.error && <p className="text-sm text-rose-600">{state.error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="rounded bg-sky-600 px-4 py-2 text-white hover:bg-sky-700 disabled:bg-zinc-300"
        >
          {pending ? "登录中..." : "登录"}
        </button>
      </form>
      <p className="mt-4 text-sm text-zinc-500">
        还没有账号？
        <Link href="/register" className="text-sky-600 hover:underline">
          注册
        </Link>
      </p>
      <p className="mt-2 text-xs text-zinc-400">
        测试账号：member@minmall.dev / member1234
      </p>
    </div>
  );
}