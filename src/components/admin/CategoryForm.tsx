"use client";

import { useActionState } from "react";
import type { AdminCategoryState } from "@/actions/admin/category.actions";

type CategoryDefaults = {
  id?: string;
  name?: string;
  slug?: string;
  description?: string;
};

type Props = {
  action: (prevState: AdminCategoryState, formData: FormData) => Promise<AdminCategoryState>;
  defaults?: CategoryDefaults;
  submitText: string;
};

const initialState: AdminCategoryState = {};

const fieldClass = "rounded border px-3 py-2 text-sm disabled:bg-zinc-100";
const labelClass = "text-sm text-zinc-500";

export default function CategoryForm({ action, defaults, submitText }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-lg border bg-white p-6">
      {defaults?.id && <input type="hidden" name="id" value={defaults.id} />}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className={labelClass}>
          分类名称
        </label>
        <input
          id="name"
          name="name"
          type="text"
          maxLength={30}
          defaultValue={defaults?.name ?? ""}
          disabled={pending}
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="slug" className={labelClass}>
          slug（URL 标识，小写字母/数字/短横线）
        </label>
        <input
          id="slug"
          name="slug"
          type="text"
          maxLength={40}
          defaultValue={defaults?.slug ?? ""}
          disabled={pending}
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="description" className={labelClass}>
          分类描述（可留空）
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          maxLength={200}
          defaultValue={defaults?.description ?? ""}
          disabled={pending}
          className={fieldClass}
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-sky-600 px-6 py-3 text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
      >
        {pending ? "保存中…" : submitText}
      </button>

      {state.error && <p className="text-sm text-rose-600">{state.error}</p>}
    </form>
  );
}