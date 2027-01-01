import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AdminError } from "@/lib/errors";
import type { CategoryInput } from "@/lib/validators/admin/category";

export async function listCategoriesWithCount() {
  return prisma.category.findMany({
    include: {
      _count: {
        select: { products: { where: { status: "ACTIVE" } } },
      },
    },
    orderBy: { name: "asc" },
  });
}

// ---------------- 后台管理（P5）----------------

// 后台列表统计全部商品（含下架），便于判断能否删除分类
export async function adminListCategories() {
  return prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });
}

export async function getCategoryById(id: string) {
  return prisma.category.findUnique({ where: { id } });
}

async function assertCategoryUnique(name: string, slug: string, excludeId?: string) {
  const conflict = await prisma.category.findFirst({
    where: {
      OR: [{ name }, { slug }],
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { name: true, slug: true },
  });
  if (!conflict) return;
  throw new AdminError(
    conflict.name === name ? `分类名称「${name}」已存在` : `slug「${slug}」已被占用`,
  );
}

export async function createCategory(input: CategoryInput) {
  await assertCategoryUnique(input.name, input.slug);
  try {
    return await prisma.category.create({ data: input });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AdminError("分类名称或 slug 已被占用");
    }
    throw error;
  }
}

export async function updateCategory(id: string, input: CategoryInput) {
  await assertCategoryUnique(input.name, input.slug, id);
  try {
    const result = await prisma.category.updateMany({ where: { id }, data: input });
    if (result.count === 0) throw new AdminError("分类不存在或已被删除");
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AdminError("分类名称或 slug 已被占用");
    }
    throw error;
  }
}

// Category → Product 是默认 Restrict 外键，直接 delete 会抛 P2003，必须先查引用
export async function removeCategory(id: string) {
  const used = await prisma.product.count({ where: { categoryId: id } });
  if (used > 0) {
    throw new AdminError(`该分类下还有 ${used} 个商品，请先迁移或删除商品后再删除分类`);
  }

  const result = await prisma.category.deleteMany({ where: { id } });
  if (result.count === 0) throw new AdminError("分类不存在或已被删除");
}