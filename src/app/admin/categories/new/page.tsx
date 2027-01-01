import Link from "next/link";
import { createCategoryAction } from "@/actions/admin/category.actions";
import CategoryForm from "@/components/admin/CategoryForm";
import { requireAdmin } from "@/lib/session";

export const instant = false;

export default async function NewCategoryPage() {
  await requireAdmin();

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">新增分类</h1>
        <Link href="/admin/categories" className="text-sm text-zinc-500 hover:text-sky-600">
          返回列表
        </Link>
      </div>

      <CategoryForm action={createCategoryAction} submitText="创建分类" />
    </div>
  );
}