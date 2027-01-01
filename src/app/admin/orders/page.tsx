import Link from "next/link";
import OrderStatusButtons from "@/components/admin/OrderStatusButtons";
import OrderStatusBadge from "@/components/shop/OrderStatusBadge";
import Pagination from "@/components/shop/Pagination";
import { formatCents } from "@/lib/money";
import { ORDER_STATUS_LABELS, formatDateTime } from "@/lib/order-status";
import { requireAdmin } from "@/lib/session";
import { adminListOrders, adminNextStatuses } from "@/services/order.service";

// 依赖 cookies()、searchParams 与 DB 查询，显式声明为阻塞式路由
export const instant = false;

const STATUS_VALUES = Object.keys(ORDER_STATUS_LABELS);

type Props = {
  searchParams: Promise<{
    q?: string;
    status?: string;
    page?: string;
    done?: string;
    error?: string;
  }>;
};

export default async function AdminOrdersPage({ searchParams }: Props) {
  await requireAdmin();

  const params = await searchParams;
  const status = STATUS_VALUES.includes(params.status ?? "") ? params.status : undefined;

  const { items, total, page, totalPages } = await adminListOrders({
    search: params.q,
    status,
    page: Number(params.page) || 1,
  });

  const baseQuery = new URLSearchParams();
  if (params.q) baseQuery.set("q", params.q);
  if (status) baseQuery.set("status", status);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">订单管理</h1>

      {params.done === "status" && (
        <p className="mb-4 rounded border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          订单状态已更新
        </p>
      )}
      {params.error && (
        <p className="mb-4 rounded border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-600">
          {params.error}
        </p>
      )}

      <form method="get" className="mb-4 flex flex-wrap items-center gap-2">
        <input
          type="text"
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="按订单号 / 买家搜索"
          className="rounded border px-3 py-2 text-sm"
        />
        <select name="status" defaultValue={status ?? ""} className="rounded border px-3 py-2 text-sm">
          <option value="">全部状态</option>
          {STATUS_VALUES.map((value) => (
            <option key={value} value={value}>
              {ORDER_STATUS_LABELS[value]}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded border px-4 py-2 text-sm hover:bg-zinc-100">
          筛选
        </button>
        <span className="text-sm text-zinc-500">共 {total} 单</span>
      </form>

      {items.length === 0 ? (
        <p className="text-zinc-500">没有匹配的订单</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full text-sm">
            <thead className="border-b bg-zinc-50 text-left text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">订单号</th>
                <th className="px-4 py-3 font-medium">买家</th>
                <th className="px-4 py-3 font-medium">件数</th>
                <th className="px-4 py-3 font-medium">实付</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 font-medium">下单时间</th>
                <th className="px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((order) => (
                <tr key={order.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-mono text-xs">{order.orderNo}</td>
                  <td className="px-4 py-3">
                    <p>{order.buyerName}</p>
                    <p className="text-xs text-zinc-400">{order.buyerEmail}</p>
                  </td>
                  <td className="px-4 py-3">{order.itemCount}</td>
                  <td className="px-4 py-3 font-medium">¥{formatCents(order.totalCents)}</td>
                  <td className="px-4 py-3">
                    <OrderStatusBadge status={order.status} />
                  </td>
                  <td className="px-4 py-3 text-zinc-500">{formatDateTime(order.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/orders/${order.orderNo}`}
                        className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100"
                      >
                        详情
                      </Link>
                      <OrderStatusButtons
                        orderNo={order.orderNo}
                        nextStatuses={adminNextStatuses(order.status)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        baseQuery={baseQuery.toString()}
        basePath="/admin/orders"
      />

      <p className="mt-4 text-xs text-zinc-400">
        状态只能单向流转：待付款 → 已支付 → 已发货 → 已完成；仅待付款可取消，取消后自动回补库存。
      </p>
    </div>
  );
}