"use client";

import { useFormStatus } from "react-dom";
import { updateOrderStatusAction } from "@/actions/admin/order.actions";

const BUTTON_TEXT: Record<string, string> = {
  CANCELLED: "取消订单",
  SHIPPED: "标记发货",
  COMPLETED: "标记完成",
};

const BUTTON_STYLE: Record<string, string> = {
  CANCELLED: "border border-rose-200 text-rose-600 hover:bg-rose-50",
  SHIPPED: "border border-sky-200 text-sky-700 hover:bg-sky-50",
  COMPLETED: "border border-zinc-300 text-zinc-700 hover:bg-zinc-100",
};

function SubmitButton({ label, className }: { label: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={`rounded px-3 py-1 text-xs disabled:cursor-not-allowed disabled:bg-zinc-100 disabled:text-zinc-400 ${className}`}
    >
      {pending ? "处理中…" : label}
    </button>
  );
}

export default function OrderStatusButtons({
  orderNo,
  nextStatuses,
}: {
  orderNo: string;
  nextStatuses: string[];
}) {
  if (nextStatuses.length === 0) {
    return <span className="text-xs text-zinc-400">无后续操作</span>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {nextStatuses.map((status) => (
        <form key={status} action={updateOrderStatusAction}>
          <input type="hidden" name="orderNo" value={orderNo} />
          <input type="hidden" name="status" value={status} />
          <SubmitButton
            label={BUTTON_TEXT[status] ?? status}
            className={BUTTON_STYLE[status] ?? "border border-zinc-300"}
          />
        </form>
      ))}
    </div>
  );
}