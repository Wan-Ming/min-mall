"use client";

import { useFormStatus } from "react-dom";
import { cancelOrderAction, payOrderAction } from "@/actions/order.actions";

function SubmitButton({
  idleText,
  pendingText,
  className,
}: {
  idleText: string;
  pendingText: string;
  className: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? pendingText : idleText}
    </button>
  );
}

export default function OrderActionButtons({ orderNo }: { orderNo: string }) {
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <form action={payOrderAction}>
        <input type="hidden" name="orderNo" value={orderNo} />
        <SubmitButton
          idleText="模拟支付"
          pendingText="支付中…"
          className="rounded bg-rose-600 px-8 py-3 text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
        />
      </form>
      <form action={cancelOrderAction}>
        <input type="hidden" name="orderNo" value={orderNo} />
        <SubmitButton
          idleText="取消订单"
          pendingText="处理中…"
          className="rounded border border-zinc-300 px-6 py-3 text-sm hover:bg-zinc-100 disabled:cursor-not-allowed disabled:bg-zinc-200"
        />
      </form>
    </div>
  );
}