import { prisma } from "@/lib/db";

export type AdminUserListItem = {
  id: string;
  email: string;
  name: string;
  role: string;
  memberLevel: number;
  totalSpentCents: number;
  orderCount: number;
  createdAt: Date;
};

// 后台用户列表（只读）：邮箱 / 等级 / 累计消费 / 订单数 / 注册时间
export async function adminListUsers(): Promise<AdminUserListItem[]> {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { orders: true } } },
  });

  return users.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    memberLevel: u.memberLevel,
    totalSpentCents: u.totalSpentCents,
    orderCount: u._count.orders,
    createdAt: u.createdAt,
  }));
}