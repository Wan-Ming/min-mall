import Link from "next/link";
import { notFound } from "next/navigation";
import OrderStatusButtons from "@/components/admin/OrderStatusButtons";
import OrderStatusBadge from "@/components/shop/OrderStatusBadge";
import { getLevelConfig } from "@/lib/member";
import { formatCents } from "@/lib/money";
import { formatDateTime } from "@/lib/order-status";
import { requireAdmin } from "@/lib/session";
import { adminGetOrderByNo, adminNextStatuses } from "@/services/order.service";

// 依赖 cookies() 与 DB 查询，显式声明为阻塞式路由
export const instant = false;

type Props = { params: Promise<{ orderNo: string }> };

export default async function AdminOrderDetailPage({ params }: Props) {
  await requireAdmin();
  const { orderNo } = await params;

  const order = await adminGetOrderByNo(orderNo);
  if (!order) notFound();

  const levelConfig = getLevelConfig(order.memberLevelSnap);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <nav className="mb-4 text-sm text-zinc-500">
        <Link href="/admin/orders" className="hover:text-sky-600">
          订单管理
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

      <div className="rounded-lg border bg-white p-6">
        <h2 className="mb-3 text-sm font-medium text-zinc-500">买家信息</h2>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-zinc-500">姓名</dt>
            <dd className="mt-1">{order.user.name}</dd>
          </div>
          <div>
            <dt className="text-zinc-500">邮箱</dt>
            <dd className="mt-1">{order.user.email}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 rounded-lg border bg-white p-6">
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

      {adminNextStatuses(order.status).length > 0 && (
        <div className="mt-4 flex items-center gap-3 rounded-lg border bg-white p-6">
          <span className="text-sm text-zinc-500">订单操作</span>
          <OrderStatusButtons orderNo={order.orderNo} nextStatuses={adminNextStatuses(order.status)} />
        </div>
      )}
    </div>
  );
}