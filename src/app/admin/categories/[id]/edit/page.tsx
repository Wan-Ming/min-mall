import Link from "next/link";
import { notFound } from "next/navigation";
import { updateCategoryAction } from "@/actions/admin/category.actions";
import CategoryForm from "@/components/admin/CategoryForm";
import { requireAdmin } from "@/lib/session";
import { getCategoryById } from "@/services/category.service";

export const instant = false;

type Props = { params: Promise<{ id: string }> };

export default async function EditCategoryPage({ params }: Props) {
  await requireAdmin();
  const { id } = await params;

  const category = await getCategoryById(id);
  if (!category) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">编辑分类</h1>
        <Link href="/admin/categories" className="text-sm text-zinc-500 hover:text-sky-600">
          返回列表
        </Link>
      </div>

      <CategoryForm
        action={updateCategoryAction}
        defaults={{
          id: category.id,
          name: category.name,
          slug: category.slug,
          description: category.description ?? "",
        }}
        submitText="保存修改"
      />
    </div>
  );
}