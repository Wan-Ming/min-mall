import { prisma } from "@/lib/db";
import { AdminError } from "@/lib/errors";
import type { ProductInput } from "@/lib/validators/admin/product";
import { Prisma } from "@prisma/client";

export const PRODUCT_PAGE_SIZE = 12;

export type ProductListParams = {
  search?: string;
  categorySlug?: string;
  sort?: "newest" | "price-asc" | "price-desc";
  page?: number;
};

export async function listProducts(params: ProductListParams) {
  const { search, categorySlug, sort } = params;
  const where: Prisma.ProductWhereInput = { status: "ACTIVE" };

  const trimmedSearch = search?.trim();
  if (trimmedSearch) where.name = { contains: trimmedSearch };
  if (categorySlug) where.category = { slug: categorySlug };

  const orderBy =
    sort === "price-asc"
      ? { priceCents: "asc" as const }
      : sort === "price-desc"
        ? { priceCents: "desc" as const }
        : { createdAt: "desc" as const };

  // 先查总数，再 clamp 页码，避免超大 page 返回空页
  const total = await prisma.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / PRODUCT_PAGE_SIZE));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);
  const skip = (page - 1) * PRODUCT_PAGE_SIZE;

  const items = await prisma.product.findMany({
    where,
    orderBy,
    skip,
    take: PRODUCT_PAGE_SIZE,
    include: { category: true },
  });

  return { items, total, page, totalPages };
}

export async function getProductBySlug(slug: string) {
  return prisma.product.findFirst({
    where: { slug, status: "ACTIVE" },
    include: { category: true },
  });
}

// ---------------- 后台管理（P5）----------------

// 后台列表每页条数：需求约定一页最多 10 条
export const ADMIN_PRODUCT_PAGE_SIZE = 10;

export type AdminProductListParams = {
  search?: string;
  status?: string;
  categoryId?: string;
  page?: number;
};

export async function adminListProducts(params: AdminProductListParams) {
  const where: Prisma.ProductWhereInput = {};

  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) where.name = { contains: trimmedSearch };
  if (params.status) where.status = params.status;
  if (params.categoryId) where.categoryId = params.categoryId;

  const total = await prisma.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_PRODUCT_PAGE_SIZE));
  // clamp 页码，避免超大 page 返回空页
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);

  const items = await prisma.product.findMany({
    where,
    include: { category: true },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * ADMIN_PRODUCT_PAGE_SIZE,
    take: ADMIN_PRODUCT_PAGE_SIZE,
  });

  return { items, total, page, totalPages };
}

export async function getProductById(id: string) {
  return prisma.product.findUnique({ where: { id }, include: { category: true } });
}

// slug 有唯一约束，提前查一次给出中文提示，避免裸抛 P2002
async function assertSlugAvailable(slug: string, excludeId?: string) {
  const existing = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
  if (existing && existing.id !== excludeId) {
    throw new AdminError(`slug「${slug}」已被其他商品占用`);
  }
}

async function assertCategoryExists(categoryId: string) {
  const category = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { id: true },
  });
  if (!category) throw new AdminError("所选分类不存在，请刷新后重试");
}

export async function createProduct(input: ProductInput) {
  await assertSlugAvailable(input.slug);
  await assertCategoryExists(input.categoryId);
  try {
    return await prisma.product.create({ data: input });
  } catch (error) {
    // 预检查与写入之间的并发窗口由唯一约束兜底，避免裸抛 P2002 → 500
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AdminError(`slug「${input.slug}」已被其他商品占用`);
    }
    throw error;
  }
}

export async function updateProduct(id: string, input: ProductInput) {
  await assertSlugAvailable(input.slug, id);
  await assertCategoryExists(input.categoryId);

  try {
    // 条件更新：受影响 0 行说明商品已被删除，给出业务提示而非抛 P2025
    const result = await prisma.product.updateMany({ where: { id }, data: input });
    if (result.count === 0) throw new AdminError("商品不存在或已被删除");
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new AdminError(`slug「${input.slug}」已被其他商品占用`);
    }
    throw error;
  }
}

export async function setProductStatus(id: string, status: string) {
  const result = await prisma.product.updateMany({ where: { id }, data: { status } });
  if (result.count === 0) throw new AdminError("商品不存在或已被删除");
}