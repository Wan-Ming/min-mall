import { redirect } from "next/navigation";
import CheckoutForm from "@/components/shop/CheckoutForm";
import { getRateBp, getLevelConfig } from "@/lib/member";
import { computeDiscountCents, computePayableCents, formatCents } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { getCart } from "@/services/cart.service";

// 该页依赖 cookies() 与 DB 查询，无静态外壳可预渲染，显式声明为阻塞式路由
export const instant = false;

export default async function CheckoutPage() {
  const user = await requireUser();
  const cart = await getCart(user.id);

  if (cart.lines.length === 0) redirect("/cart");
  // 有下架/库存不足的行时不允许结算，回购物车处理
  if (cart.hasInvalidLines) {
    redirect(`/cart?error=${encodeURIComponent("请先移除已下架或库存不足的商品")}`);
  }

  const subtotalCents = cart.subtotalCents;
  const rateBp = getRateBp(user.memberLevel);
  const discountCents = computeDiscountCents(subtotalCents, rateBp);
  const totalCents = computePayableCents(subtotalCents, rateBp);
  const levelConfig = getLevelConfig(user.memberLevel);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">确认订单</h1>

      <div className="rounded-lg border bg-white p-6">
        <h2 className="mb-3 text-sm font-medium text-zinc-500">商品清单</h2>
        <ul className="flex flex-col gap-2">
          {cart.lines.map((line) => (
            <li key={line.id} className="flex items-center justify-between text-sm">
              <span className="line-clamp-1">
                {line.name}
                <span className="ml-2 text-zinc-400">× {line.quantity}</span>
              </span>
              <span className="shrink-0 font-medium">¥{formatCents(line.subtotalCents)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 rounded-lg border bg-white p-6">
        <h2 className="mb-3 text-sm font-medium text-zinc-500">金额明细</h2>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-zinc-500">商品小计</dt>
            <dd>¥{formatCents(subtotalCents)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-zinc-500">
              会员优惠（{levelConfig.name}
              {rateBp < 10000 ? ` ${(rateBp / 1000).toFixed(1)} 折` : " 无折扣"}）
            </dt>
            <dd className={discountCents > 0 ? "text-emerald-600" : "text-zinc-400"}>
              {discountCents > 0 ? `-¥${formatCents(discountCents)}` : "¥0.00"}
            </dd>
          </div>
          <div className="flex items-center justify-between border-t pt-2">
            <dt className="font-medium">应付金额</dt>
            <dd className="text-xl font-bold text-rose-600">¥{formatCents(totalCents)}</dd>
          </div>
        </dl>
      </div>

      <CheckoutForm />

      <p className="mt-2 text-xs text-zinc-400">
        提交后生成待付款订单，库存将在提交时扣减。
      </p>
    </div>
  );
}