import Link from "next/link";
import DeleteCategoryButton from "@/components/admin/DeleteCategoryButton";
import { requireAdmin } from "@/lib/session";
import { adminListCategories } from "@/services/category.service";

export const instant = false;

const DONE_MESSAGES: Record<string, string> = {
  created: "分类已创建",
  updated: "分类已更新",
  deleted: "分类已删除",
};

type Props = {
  searchParams: Promise<{ done?: string; error?: string }>;
};

export default async function AdminCategoriesPage({ searchParams }: Props) {
  await requireAdmin();

  const params = await searchParams;
  const categories = await adminListCategories();
  const done = params.done ? DONE_MESSAGES[params.done] : undefined;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">分类管理</h1>
        <Link
          href="/admin/categories/new"
          className="rounded bg-sky-600 px-4 py-2 text-sm text-white hover:bg-sky-700"
        >
          新增分类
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

      {categories.length === 0 ? (
        <p className="text-zinc-500">还没有分类，先创建一个吧</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full text-sm">
            <thead className="border-b bg-zinc-50 text-left text-zinc-500">
              <tr>
                <th className="px-4 py-3 font-medium">名称</th>
                <th className="px-4 py-3 font-medium">slug</th>
                <th className="px-4 py-3 font-medium">描述</th>
                <th className="px-4 py-3 font-medium">商品数</th>
                <th className="px-4 py-3 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{category.name}</td>
                  <td className="px-4 py-3 text-zinc-500">{category.slug}</td>
                  <td className="px-4 py-3 text-zinc-600">{category.description ?? "—"}</td>
                  <td className="px-4 py-3">{category._count.products}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/categories/${category.id}/edit`}
                        className="rounded border border-zinc-300 px-2 py-1 text-xs hover:bg-zinc-100"
                      >
                        编辑
                      </Link>
                      <DeleteCategoryButton id={category.id} name={category.name} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-4 text-xs text-zinc-400">
        分类下存在商品时不允许删除，需先迁移或删除商品，避免前台商品失去归属。
      </p>
    </div>
  );
}