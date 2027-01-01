import Link from "next/link";
import ProductStatusButtons from "@/components/admin/ProductStatusButtons";
import Pagination from "@/components/shop/Pagination";
import { formatCents } from "@/lib/money";
import { productStatusLabel, productStatusStyle } from "@/lib/product-status";
import { requireAdmin } from "@/lib/session";
import { adminListCategories } from "@/services/category.service";
import { ADMIN_PRODUCT_PAGE_SIZE, adminListProducts } from "@/services/product.service";

// 依赖 cookies()、searchParams 与 DB 查询，显式声明为阻塞式路由
export const instant = false;

const STATUS_VALUES = ["ACTIVE", "DRAFT", "ARCHIVED"] as const;

const DONE_MESSAGES: Record<string, string> = {
  created: "商品已创建",
  updated: "商品已更新",
  status: "商品状态已更新",
};

type Props = {
  searchParams: Promise<{
    q?: string;
    status?: string;
    category?: string;
    page?: string;
    done?: string;
    error?: string;
  }>;
};

export default async function AdminProductsPage({ searchParams }: Props) {
  // 每个 action 内部都会再校验一次，此处仅做页面级拦截
  await requireAdmin();

  const params = await searchParams;
  const status = STATUS_VALUES.includes(params.status as (typeof STATUS_VALUES)[number])
    ? params.status
    : undefined;

  // 分类筛选（商品标签）：先取全部分类，同时用于筛选下拉与非法值收敛
  const categories = await adminListCategories();
  const category = categories.some((item) => item.id === params.category)
    ? params.category
    : undefined;

  const { items, total, page, totalPages } = await adminListProducts({
    search: params.q,
    status,
    categoryId: category,
    page: Number(params.page) || 1,
  });

  const baseQuery = new URLSearchParams();
  if (params.q) baseQuery.set("q", params.q);
  if (status) baseQuery.set("status", status);
  if (category) baseQuery.set("category", category);

  const done = params.done ? DONE_MESSAGES[params.done] : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">商品管理</h1>
        <Link
          href="/admin/products/new"
          className="rounded bg-sky-600 px-4 py-2 text-sm text-white hover:bg-sky-700"
        >
          新增商品
        </Link>
      </div>

      {done && (
        <p className="mb-4 rounded border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">
          {done}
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
          placeholder="按商品名称搜索"
          className="rounded border px-3 py-2 text-sm"
        />
        <select
          name="category"
          defaultValue={category ?? ""}
          className="rounded border px-3 py-2 text-sm"
        >
          <option value="">全部分类</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}（{item._count.products}）
            </option>
          ))}
        </select>
        <select name="status" defaultValue={status ?? ""} className="rounded border px-3 py-2 text-sm">
          <option value="">全部状态</option>
          {STATUS_VALUES.map((value) => (
            <option key={value} value={value}>
              {productStatusLabel(value)}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded border px-4 py-2 text-sm hover:bg-zinc-100">
          筛选
        </button>
        {(params.q || status || category) && (
          <Link href="/admin/products" className="text-sm text-zinc-500 hover:text-sky-600">
            重置
          </Link>
        )}
        <span className="text-sm text-zinc-500">
          共 {total} 件
          {items.length > 0 &&
            ` · 当前第 ${(page - 1) * ADMIN_PRODUCT_PAGE_SIZE + 1}-${
              (page - 1) * ADMIN_PRODUCT_PAGE_SIZE + items.length
            } 条`}
        </span>
      </form>

      {items.length === 0 ? (
        <p className="text-zinc-500">没有匹配的商品</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full text-sm">
            <thead className="border-b bg-zinc-50 text-left text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">商品</th>
                <th className="px-4 py-3 font-medium">分类</th>
                <th className="px-4 py-3 font-medium">价格</th>
                <th className="px-4 py-3 font-medium">库存</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((product) => (
                <tr key={product.id} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <p className="font-medium">{product.name}</p>
                    <p className="text-xs text-zinc-400">{product.slug}</p>
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{product.category.name}</td>
                  <td className="px-4 py-3">¥{formatCents(product.priceCents)}</td>
                  <td className={`px-4 py-3 ${product.stock === 0 ? "text-rose-600" : ""}`}>
                    {product.stock}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded border px-2 py-0.5 text-xs ${productStatusStyle(product.status)}`}
                    >
                      {productStatusLabel(product.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/products/${product.id}/edit`}
                        className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100"
                      >
                        编辑
                      </Link>
                      <ProductStatusButtons id={product.id} status={product.status} />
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
        basePath="/admin/products"
      />
    </div>
  );
}