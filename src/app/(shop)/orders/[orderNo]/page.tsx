import Link from "next/link";
import { notFound } from "next/navigation";
import OrderActionButtons from "@/components/shop/OrderActionButtons";
import OrderStatusBadge from "@/components/shop/OrderStatusBadge";
import { getLevelConfig } from "@/lib/member";
import { formatCents } from "@/lib/money";
import { formatDateTime } from "@/lib/order-status";
import { requireUser } from "@/lib/session";
import { getOrderByNo } from "@/services/order.service";

// 该页依赖 cookies() 与 DB 查询，无静态外壳可预渲染，显式声明为阻塞式路由
export const instant = false;

type Props = {
  params: Promise<{ orderNo: string }>;
  searchParams: Promise<{ error?: string; paid?: string; cancelled?: string }>;
};

export default async function OrderDetailPage({ params, searchParams }: Props) {
  const user = await requireUser();
  const { orderNo } = await params;
  const { error, paid, cancelled } = await searchParams;
  const order = await getOrderByNo(user.id, orderNo);

  if (!order) notFound();

  const isPending = order.status === "PENDING";
  const levelConfig = getLevelConfig(order.memberLevelSnap);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <nav className="mb-4 text-sm text-zinc-500">
        <Link href="/orders" className="hover:text-sky-600">
          我的订单
        </Link>
        <span className="mx-2">/</span>
        <span className="font-mono">{order.orderNo}</span>
      </nav>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">订单详情</h1>
          <OrderStatusBadge status={order.status} />
        </div>
        <span className="text-xs text-zinc-400">下单时间 {formatDateTime(order.createdAt)}</span>
      </div>

      {paid === "1" && (
        <p className="mb-4 rounded border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          支付成功，累计消费与会员等级已更新。
        </p>
      )}
      {cancelled === "1" && (
        <p className="mb-4 rounded border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-700">
          订单已取消，库存已回补。
        </p>
      )}
      {error && (
        <p className="mb-4 rounded border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="rounded-lg border bg-white p-6">
        <h2 className="mb-3 text-sm font-medium text-zinc-500">商品明细</h2>
        <ul className="flex flex-col gap-3">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 flex-col">
                <span className="line-clamp-1 font-medium">{item.nameSnapshot}</span>
                <span className="text-xs text-zinc-400">
                  单价 ¥{formatCents(item.unitPriceCents)} × {item.quantity}
                </span>
              </span>
              <span className="shrink-0 font-medium">
                ¥{formatCents(item.unitPriceCents * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 rounded-lg border bg-white p-6">
        <h2 className="mb-3 text-sm font-medium text-zinc-500">金额明细</h2>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-zinc-500">商品小计</dt>
            <dd>¥{formatCents(order.subtotalCents)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-zinc-500">
              会员优惠（下单时 {levelConfig.name}
              {order.discountRateBp < 10000
                ? ` ${(order.discountRateBp / 1000).toFixed(1)} 折`
                : " 无折扣"}
              ）
            </dt>
            <dd className={order.discountCents > 0 ? "text-emerald-600" : "text-zinc-400"}>
              {order.discountCents > 0 ? `-¥${formatCents(order.discountCents)}` : "¥0.00"}
            </dd>
          </div>
          <div className="flex items-center justify-between border-t pt-2">
            <dt className="font-medium">应付金额</dt>
            <dd className="text-xl font-bold text-rose-600">¥{formatCents(order.totalCents)}</dd>
          </div>
        </dl>
        {order.paidAt && (
          <p className="mt-3 text-xs text-zinc-400">支付时间 {formatDateTime(order.paidAt)}</p>
        )}
      </div>

      <div className="mt-4 rounded-lg border bg-white p-6">
        <h2 className="mb-3 text-sm font-medium text-zinc-500">收货信息</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-zinc-500">收货人</dt>
            <dd className="mt-1">{order.receiverName}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">手机号</dt>
            <dd className="mt-1">{order.receiverPhone}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-zinc-500">收货地址</dt>
            <dd className="mt-1">{order.address}</dd>
          </div>
        </dl>
      </div>

      {isPending && <OrderActionButtons orderNo={order.orderNo} />}

      <p className="mt-3 text-xs text-zinc-400">
        支付成功后计入累计消费并重算会员等级；发货与完成状态由后台在 P5 阶段处理。
      </p>
    </div>
  );
}