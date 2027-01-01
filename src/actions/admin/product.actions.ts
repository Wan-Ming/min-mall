"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AdminError } from "@/lib/errors";
import { requireAdmin } from "@/lib/session";
import { productSchema, productStatusSchema } from "@/lib/validators/admin/product";
import { createProduct, setProductStatus, updateProduct } from "@/services/product.service";

export type AdminProductState = { error?: string };

function readProductForm(formData: FormData) {
  return productSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    description: String(formData.get("description") ?? ""),
    priceYuan: String(formData.get("priceYuan") ?? ""),
    stock: String(formData.get("stock") ?? ""),
    categoryId: String(formData.get("categoryId") ?? ""),
    imageUrl: String(formData.get("imageUrl") ?? ""),
    status: String(formData.get("status") ?? "") || "ACTIVE",
  });
}

function revalidateProductViews() {
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
}

export async function createProductAction(
  _prevState: AdminProductState,
  formData: FormData,
): Promise<AdminProductState> {
  await requireAdmin();

  const parsed = readProductForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "输入有误" };

  try {
    await createProduct(parsed.data);
  } catch (error) {
    if (error instanceof AdminError) return { error: error.message };
    throw error;
  }

  revalidateProductViews();
  redirect("/admin/products?done=created");
}

export async function updateProductAction(
  _prevState: AdminProductState,
  formData: FormData,
): Promise<AdminProductState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { error: "缺少商品 ID" };

  const parsed = readProductForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "输入有误" };

  try {
    await updateProduct(id, parsed.data);
  } catch (error) {
    if (error instanceof AdminError) return { error: error.message };
    throw error;
  }

  revalidateProductViews();
  redirect("/admin/products?done=updated");
}

// 上架 / 下架（ARCHIVED 软删除）：不提供物理删除，OrderItem 快照依赖商品存在
export async function setProductStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const parsed = productStatusSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    status: String(formData.get("status") ?? ""),
  });
  if (!parsed.success) {
    redirect(`/admin/products?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "输入有误")}`);
  }

  let message: string | null = null;
  try {
    await setProductStatus(parsed.data.id, parsed.data.status);
  } catch (error) {
    // redirect() 内部抛的是控制流异常，必须只捕获 AdminError
    if (!(error instanceof AdminError)) throw error;
    message = error.message;
  }

  if (message) redirect(`/admin/products?error=${encodeURIComponent(message)}`);

  revalidateProductViews();
  redirect("/admin/products?done=status");
}