"use client";

import Link from "next/link";
import { useActionState } from "react";
import { addToCartAction, type AddToCartState } from "@/actions/cart.actions";

const initialState: AddToCartState = {};

type Props = {
  productId: string;
  stock: number;
  maxQuantity: number;
};

export default function AddToCartForm({ productId, stock, maxQuantity }: Props) {
  const [state, formAction, pending] = useActionState(addToCartAction, initialState);

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-3">
      <input type="hidden" name="productId" value={productId} />
      <div className="flex items-center gap-3">
        <label htmlFor="quantity" className="text-sm text-zinc-500">
          数量
        </label>
        <input
          id="quantity"
          name="quantity"
          type="number"
          min={1}
          max={maxQuantity}
          defaultValue={1}
          disabled={stock <= 0}
          className="w-20 rounded border px-2 py-1.5 text-sm disabled:bg-zinc-100"
        />
        <span className="text-xs text-zinc-400">库存 {stock} 件</span>
      </div>
      <button
        type="submit"
        disabled={pending || stock <= 0}
        className="rounded bg-sky-600 px-6 py-3 text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
      >
        {pending ? "加入中…" : "加入购物车"}
      </button>
      {state.error && <p className="text-sm text-rose-600">{state.error}</p>}
      {state.ok && (
        <p className="text-sm text-emerald-600">
          已加入购物车 ·{" "}
          <Link href="/cart" className="underline hover:text-emerald-700">
            去购物车
          </Link>
        </p>
      )}
    </form>
  );
}