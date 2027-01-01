"use client";

import { useFormStatus } from "react-dom";
import { removeCategoryAction } from "@/actions/admin/category.actions";

function SubmitButton({ name }: { name: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(event) => {
        if (!window.confirm(`确认删除分类「${name}」？该操作不可撤销。`)) {
          event.preventDefault();
        }
      }}
      className="rounded border border-rose-200 px-2 py-1 text-xs text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400"
    >
      {pending ? "删除中…" : "删除"}
    </button>
  );
}

export default function DeleteCategoryButton({ id, name }: { id: string; name: string }) {
  return (
    <form action={removeCategoryAction}>
      <input type="hidden" name="id" value={id} />
      <SubmitButton name={name} />
    </form>
  );
}