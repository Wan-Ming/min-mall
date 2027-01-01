import Link from "next/link";
import CartItemRow from "@/components/shop/CartItemRow";
import { formatCents } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { getCart } from "@/services/cart.service";

type Props = {
  searchParams: Promise<{ error?: string }>;
};

// 该页依赖 cookies() 与 DB 查询，无静态外壳可预渲染，显式声明为阻塞式路由
export const instant = false;

export default async function CartPage({ searchParams }: Props) {
  const user = await requireUser();
  const { error } = await searchParams;
  const cart = await getCart(user.id);

  if (cart.lines.length === 0) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 px-4 py-24 text-center">
        <p className="text-5xl">🛒</p>
        <h1 className="text-xl font-medium">购物车是空的</h1>
        <p className="text-sm text-zinc-500">还没有加入任何商品。</p>
        <Link
          href="/products"
          className="rounded bg-sky-600 px-4 py-2 text-sm text-white hover:bg-sky-700"
        >
          去逛逛
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">购物车</h1>

      {error && (
        <p className="mb-4 rounded border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="rounded-lg border bg-white px-4">
        {cart.lines.map((line) => (
          <CartItemRow key={line.id} line={line} />
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border bg-white px-4 py-4">
        <div className="flex flex-col gap-1">
          <span className="text-sm text-zinc-500">共 {cart.totalQuantity} 件商品</span>
          <span className="text-sm text-zinc-500">
            合计
            <span className="ml-2 text-2xl font-bold text-rose-600">
              ¥{formatCents(cart.subtotalCents)}
            </span>
          </span>
          {cart.hasInvalidLines && (
            <span className="text-xs text-amber-600">
              有商品已下架或库存不足，未计入合计，请删除后再结算
            </span>
          )}
        </div>

        <Link
          href={cart.hasInvalidLines ? "/cart" : "/checkout"}
          aria-disabled={cart.hasInvalidLines}
          className={`rounded px-8 py-3 text-white ${
            cart.hasInvalidLines
              ? "cursor-not-allowed bg-zinc-300"
              : "bg-rose-600 hover:bg-rose-700"
          }`}
        >
          提交订单
        </Link>
      </div>
    </div>
  );
}