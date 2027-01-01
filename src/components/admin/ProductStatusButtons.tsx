"use client";

import { useFormStatus } from "react-dom";
import { setProductStatusAction } from "@/actions/admin/product.actions";

function SubmitButton({ label, className }: { label: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`rounded px-2 py-1 text-xs disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400 ${className}`}
    >
      {pending ? "处理中…" : label}
    </button>
  );
}

export default function ProductStatusButtons({ id, status }: { id: string; status: string }) {
  // 上架 / 下架互转，不做物理删除（OrderItem 快照依赖商品存在）
  const target = status === "ACTIVE" ? "ARCHIVED" : "ACTIVE";
  const label = status === "ACTIVE" ? "下架" : "上架";

  return (
    <form action={setProductStatusAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={target} />
      <SubmitButton
        label={label}
        className={
          target === "ARCHIVED"
            ? "border border-amber-200 text-amber-700 hover:bg-amber-50"
            : "border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
        }
      />
    </form>
  );
}