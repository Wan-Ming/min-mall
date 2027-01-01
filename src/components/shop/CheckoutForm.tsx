"use client";

import { useActionState } from "react";
import { createOrderAction, type CreateOrderState } from "@/actions/order.actions";

const initialState: CreateOrderState = {};

export default function CheckoutForm() {
  const [state, formAction, pending] = useActionState(createOrderAction, initialState);

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="receiverName" className="text-sm text-zinc-500">
          收货人
        </label>
        <input
          id="receiverName"
          name="receiverName"
          type="text"
          maxLength={20}
          disabled={pending}
          className="rounded border px-3 py-2 text-sm disabled:bg-zinc-100"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="receiverPhone" className="text-sm text-zinc-500">
          手机号
        </label>
        <input
          id="receiverPhone"
          name="receiverPhone"
          type="tel"
          maxLength={11}
          disabled={pending}
          className="rounded border px-3 py-2 text-sm disabled:bg-zinc-100"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="address" className="text-sm text-zinc-500">
          收货地址
        </label>
        <textarea
          id="address"
          name="address"
          rows={3}
          maxLength={100}
          disabled={pending}
          className="rounded border px-3 py-2 text-sm disabled:bg-zinc-100"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-rose-600 px-6 py-3 text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
      >
        {pending ? "提交中…" : "提交订单"}
      </button>

      {state.error && <p className="text-sm text-rose-600">{state.error}</p>}
    </form>
  );
}