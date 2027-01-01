import Link from "next/link";
import { createProductAction } from "@/actions/admin/product.actions";
import ProductForm from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/session";
import { adminListCategories } from "@/services/category.service";

export const instant = false;

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await adminListCategories();

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">新增商品</h1>
        <Link href="/admin/products" className="text-sm text-zinc-500 hover:text-sky-600">
          返回列表
        </Link>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-lg border bg-white p-6 text-sm text-zinc-600">
          商品必须归属一个分类，请先
          <Link href="/admin/categories/new" className="text-sky-600 hover:underline">
            创建分类
          </Link>
          。
        </div>
      ) : (
        <ProductForm
          action={createProductAction}
          categories={categories.map((category) => ({ id: category.id, name: category.name }))}
          submitText="创建商品"
        />
      )}
    </div>
  );
}