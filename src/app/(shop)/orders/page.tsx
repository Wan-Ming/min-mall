import Link from "next/link";
import OrderStatusBadge from "@/components/shop/OrderStatusBadge";
import { formatDateTime } from "@/lib/order-status";
import { formatCents } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { listOrders } from "@/services/order.service";

// 该页依赖 cookies() 与 DB 查询，无静态外壳可预渲染，显式声明为阻塞式路由
export const instant = false;

export default async function OrdersPage() {
  const user = await requireUser();
  const orders = await listOrders(user.id);

  if (orders.length === 0) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 px-4 py-24 text-center">
        <p className="text-5xl">📦</p>
        <h1 className="text-xl font-medium">还没有订单</h1>
        <p className="text-sm text-zinc-500">下单后可在这里查看订单状态。</p>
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
      <h1 className="mb-6 text-2xl font-bold">我的订单</h1>

      <div className="flex flex-col gap-3">
        {orders.map((order) => (
          <Link
            key={order.id}
            href={`/orders/${order.orderNo}`}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-white px-4 py-4 hover:shadow-sm"
          >
            <div className="flex flex-col gap-1">
              <span className="font-mono text-sm text-zinc-700">{order.orderNo}</span>
              <span className="text-xs text-zinc-400">
                {formatDateTime(order.createdAt)} · 共 {order.itemCount} 件
              </span>
            </div>
            <div className="flex items-center gap-4">
              <OrderStatusBadge status={order.status} />
              <span className="font-medium text-rose-600">¥{formatCents(order.totalCents)}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}