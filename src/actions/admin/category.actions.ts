"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AdminError } from "@/lib/errors";
import { requireAdmin } from "@/lib/session";
import { categoryIdSchema, categorySchema } from "@/lib/validators/admin/category";
import { createCategory, removeCategory, updateCategory } from "@/services/category.service";

export type AdminCategoryState = { error?: string };

function readCategoryForm(formData: FormData) {
  return categorySchema.safeParse({
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    description: String(formData.get("description") ?? ""),
  });
}

function revalidateCategoryViews() {
  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
}

export async function createCategoryAction(
  _prevState: AdminCategoryState,
  formData: FormData,
): Promise<AdminCategoryState> {
  await requireAdmin();

  const parsed = readCategoryForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "输入有误" };

  try {
    await createCategory(parsed.data);
  } catch (error) {
    if (error instanceof AdminError) return { error: error.message };
    throw error;
  }

  revalidateCategoryViews();
  redirect("/admin/categories?done=created");
}

export async function updateCategoryAction(
  _prevState: AdminCategoryState,
  formData: FormData,
): Promise<AdminCategoryState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { error: "缺少分类 ID" };

  const parsed = readCategoryForm(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "输入有误" };

  try {
    await updateCategory(id, parsed.data);
  } catch (error) {
    if (error instanceof AdminError) return { error: error.message };
    throw error;
  }

  revalidateCategoryViews();
  redirect("/admin/categories?done=updated");
}

export async function removeCategoryAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const parsed = categoryIdSchema.safeParse({ id: String(formData.get("id") ?? "") });
  if (!parsed.success) {
    redirect(
      `/admin/categories?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "输入有误")}`,
    );
  }

  let message: string | null = null;
  try {
    await removeCategory(parsed.data.id);
  } catch (error) {
    if (!(error instanceof AdminError)) throw error;
    message = error.message;
  }

  if (message) redirect(`/admin/categories?error=${encodeURIComponent(message)}`);

  revalidateCategoryViews();
  redirect("/admin/categories?done=deleted");
}