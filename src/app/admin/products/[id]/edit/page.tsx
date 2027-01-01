import Link from "next/link";
import { notFound } from "next/navigation";
import { updateProductAction } from "@/actions/admin/product.actions";
import ProductForm from "@/components/admin/ProductForm";
import { requireAdmin } from "@/lib/session";
import { adminListCategories } from "@/services/category.service";
import { getProductById } from "@/services/product.service";

export const instant = false;

type Props = { params: Promise<{ id: string }> };

// 整数运算把「分」还原成「元」，避免引入浮点误差
function toPriceYuan(priceCents: number): string {
  return `${Math.floor(priceCents / 100)}.${String(priceCents % 100).padStart(2, "0")}`;
}

export default async function EditProductPage({ params }: Props) {
  await requireAdmin();
  const { id } = await params;

  const [product, categories] = await Promise.all([getProductById(id), adminListCategories()]);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">编辑商品</h1>
        <Link href="/admin/products" className="text-sm text-zinc-500 hover:text-sky-600">
          返回列表
        </Link>
      </div>

      <ProductForm
        action={updateProductAction}
        categories={categories.map((category) => ({ id: category.id, name: category.name }))}
        defaults={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          description: product.description,
          priceYuan: toPriceYuan(product.priceCents),
          stock: String(product.stock),
          categoryId: product.categoryId,
          imageUrl: product.imageUrl ?? "",
          status: product.status,
        }}
        submitText="保存修改"
      />
    </div>
  );
}