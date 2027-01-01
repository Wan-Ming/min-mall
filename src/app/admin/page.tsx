import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { getAdminStats } from "@/services/admin.service";

// 依赖 cookies() 与 DB 查询，显式声明为阻塞式路由
export const instant = false;

const CARD_CLASS = "rounded-lg border bg-white p-6";
const CARD_TITLE = "text-sm text-zinc-500";

export default async function AdminHomePage() {
  await requireAdmin();
  const stats = await getAdminStats();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">后台概览</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link href="/admin/products" className={`${CARD_CLASS} hover:shadow-sm`}>
          <p className={CARD_TITLE}>商品</p>
          <p className="mt-2 text-3xl font-bold">{stats.productTotal}</p>
          <p className="mt-1 text-xs text-zinc-400">其中已上架 {stats.productActive} 件</p>
        </Link>

        <Link href="/admin/orders" className={`${CARD_CLASS} hover:shadow-sm`}>
          <p className={CARD_TITLE}>订单</p>
          <p className="mt-2 text-3xl font-bold">{stats.orderTotal}</p>
          <p className="mt-1 text-xs text-zinc-400">
            待付款 {stats.orderPending} · 已支付 {stats.orderPaid}
          </p>
        </Link>

        <Link href="/admin/categories" className={`${CARD_CLASS} hover:shadow-sm`}>
          <p className={CARD_TITLE}>分类</p>
          <p className="mt-2 text-3xl font-bold">{stats.categoryTotal}</p>
          <p className="mt-1 text-xs text-zinc-400">商品归属的唯一分类维度</p>
        </Link>
      </div>

      <p className="mt-6 text-xs text-zinc-400">
        订单状态只能单向流转（待付款 → 已支付 → 已发货 → 已完成，待付款可取消）；
        商品下架后前台不可见，历史订单的商品快照不受影响。
      </p>
    </div>
  );
}