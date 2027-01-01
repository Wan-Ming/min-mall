import { prisma } from "@/lib/db";

export type AdminStats = {
  productTotal: number;
  productActive: number;
  categoryTotal: number;
  orderTotal: number;
  orderPending: number;
  orderPaid: number;
};

export async function getAdminStats(): Promise<AdminStats> {
  const [productTotal, productActive, categoryTotal, orderTotal, orderPending, orderPaid] =
    await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { status: "ACTIVE" } }),
      prisma.category.count(),
      prisma.order.count(),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: "PAID" } }),
    ]);

  return {
    productTotal,
    productActive,
    categoryTotal,
    orderTotal,
    orderPending,
    orderPaid,
  };
}