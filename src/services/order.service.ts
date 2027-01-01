import { randomInt } from "node:crypto";
import { prisma } from "@/lib/db";
import { computeDiscountCents, computePayableCents } from "@/lib/money";
import { getMemberLevel, getRateBp } from "@/lib/member";
import { orderStatusLabel } from "@/lib/order-status";
import type { ReceiverInput } from "@/lib/validators/order";
import type { Prisma } from "@prisma/client";

export class OrderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderError";
  }
}

function generateOrderNo(): string {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0"),
  ].join("");
  // 用加密级随机源替代 Math.random，进一步降低 orderNo 撞唯一约束的概率
  const rand = String(randomInt(0, 100_000_000)).padStart(8, "0");
  return `MM${stamp}${rand}`;
}

export type OrderListItem = {
  id: string;
  orderNo: string;
  status: string;
  totalCents: number;
  itemCount: number;
  createdAt: Date;
};

export async function listOrders(userId: string): Promise<OrderListItem[]> {
  const orders = await prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { items: { select: { quantity: true } } },
  });

  return orders.map((order) => ({
    id: order.id,
    orderNo: order.orderNo,
    status: order.status,
    totalCents: order.totalCents,
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    createdAt: order.createdAt,
  }));
}

export async function getOrderByNo(userId: string, orderNo: string) {
  // 归属校验写在 where 里：改 URL 越权查别人的订单只会得到 null
  return prisma.order.findFirst({
    where: { orderNo, userId },
    include: { items: true },
  });
}

export async function createOrderFromCart(userId: string, input: ReceiverInput) {
  return prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true }, orderBy: { id: "asc" } } },
    });

    if (!cart || cart.items.length === 0) throw new OrderError("购物车是空的，无法下单");

    // 先在事务内一次性挑出全部问题项，给出「具体哪个商品」的提示
    const unavailable = cart.items
      .filter((item) => item.product.status !== "ACTIVE")
      .map((item) => `「${item.product.name}」`);
    if (unavailable.length > 0) {
      throw new OrderError(`${unavailable.join("、")} 已下架，请先从购物车移除`);
    }

    const insufficient = cart.items
      .filter((item) => item.product.stock < item.quantity)
      .map(
        (item) =>
          `「${item.product.name}」库存仅剩 ${item.product.stock} 件（需 ${item.quantity} 件）`,
      );
    if (insufficient.length > 0) {
      throw new OrderError(`库存不足：${insufficient.join("；")}`);
    }

    const user = await tx.user.findUnique({ where: { id: userId } });
    if (!user) throw new OrderError("用户不存在");

    // 金额全部服务端重算，不信任何前端传值
    const subtotalCents = cart.items.reduce(
      (sum, item) => sum + item.product.priceCents * item.quantity,
      0,
    );
    const rateBp = getRateBp(user.memberLevel);
    const totalCents = computePayableCents(subtotalCents, rateBp);
    const discountCents = computeDiscountCents(subtotalCents, rateBp);

    // 防超卖：条件更新 + 受影响行数判定，禁止先查再减
    for (const item of cart.items) {
      const result = await tx.product.updateMany({
        where: { id: item.productId, status: "ACTIVE", stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (result.count === 0) {
        throw new OrderError(`「${item.product.name}」库存不足，下单失败，请刷新后重试`);
      }
    }

    const order = await tx.order.create({
      data: {
        orderNo: generateOrderNo(),
        userId,
        status: "PENDING",
        subtotalCents,
        discountCents,
        totalCents,
        // 会员快照：下单瞬间冻结，后续改规则不追溯
        memberLevelSnap: user.memberLevel,
        discountRateBp: rateBp,
        receiverName: input.receiverName,
        receiverPhone: input.receiverPhone,
        address: input.address,
        items: {
          create: cart.items.map((item) => ({
            productId: item.productId,
            nameSnapshot: item.product.name,
            imageSnap: item.product.imageUrl,
            unitPriceCents: item.product.priceCents,
            quantity: item.quantity,
          })),
        },
      },
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

    return order;
  });
}

export async function payOrder(userId: string, orderNo: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { orderNo, userId } });
    if (!order) throw new OrderError("订单不存在");
    if (order.status !== "PENDING") throw new OrderError("该订单已不是待付款状态，无需重复支付");

    // 幂等：条件更新，受影响 0 行说明并发下已被处理，直接中止不累加会员消费
    const updated = await tx.order.updateMany({
      where: { orderNo, userId, status: "PENDING" },
      data: { status: "PAID", paidAt: new Date() },
    });
    if (updated.count === 0) throw new OrderError("订单状态已变更，请刷新后重试");

    // 原子累加实付金额，再按新值重算等级（只升不降）
    const user = await tx.user.update({
      where: { id: userId },
      data: { totalSpentCents: { increment: order.totalCents } },
    });

    const nextLevel = getMemberLevel(user.totalSpentCents);
    if (nextLevel > user.memberLevel) {
      await tx.user.update({
        where: { id: userId },
        data: { memberLevel: nextLevel, memberUpgradedAt: new Date() },
      });
    }
  });
}

// 回补库存：商品可能已被物理删除（productId 为 null），用 updateMany 保证不抛错
async function restoreStock(
  tx: Prisma.TransactionClient,
  items: { productId: string | null; quantity: number }[],
) {
  for (const item of items) {
    if (!item.productId) continue;
    await tx.product.updateMany({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    });
  }
}

export async function cancelOrder(userId: string, orderNo: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { orderNo, userId },
      include: { items: true },
    });
    if (!order) throw new OrderError("订单不存在");
    // 已支付订单的取消涉及退款与会员消费回滚，按 PLAN 5.5 列为后续扩展，此处只放开 PENDING
    if (order.status !== "PENDING") {
      throw new OrderError("只有待付款订单可以取消");
    }

    const updated = await tx.order.updateMany({
      where: { orderNo, userId, status: "PENDING" },
      data: { status: "CANCELLED" },
    });
    if (updated.count === 0) throw new OrderError("订单状态已变更，请刷新后重试");

    await restoreStock(tx, order.items);
  });
}

// ---------------- 后台管理（P5）----------------

export const ADMIN_ORDER_PAGE_SIZE = 20;

// 状态机唯一事实源：禁止跳级、禁止回退
export const ADMIN_ORDER_TRANSITIONS: Record<string, string[]> = {
  PENDING: ["CANCELLED"],
  PAID: ["SHIPPED"],
  SHIPPED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function adminNextStatuses(status: string): string[] {
  return ADMIN_ORDER_TRANSITIONS[status] ?? [];
}

export type AdminOrderListItem = {
  id: string;
  orderNo: string;
  status: string;
  totalCents: number;
  itemCount: number;
  createdAt: Date;
  paidAt: Date | null;
  buyerName: string;
  buyerEmail: string;
};

export async function adminListOrders(params: {
  search?: string;
  status?: string;
  page?: number;
}) {
  const where: Prisma.OrderWhereInput = {};

  const trimmedSearch = params.search?.trim();
  if (trimmedSearch) {
    where.OR = [
      { orderNo: { contains: trimmedSearch } },
      { user: { name: { contains: trimmedSearch } } },
      { user: { email: { contains: trimmedSearch } } },
    ];
  }
  if (params.status) where.status = params.status;

  const total = await prisma.order.count({ where });
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_ORDER_PAGE_SIZE));
  const page = Math.min(Math.max(1, params.page ?? 1), totalPages);

  const orders = await prisma.order.findMany({
    where,
    include: {
      user: { select: { name: true, email: true } },
      items: { select: { quantity: true } },
    },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * ADMIN_ORDER_PAGE_SIZE,
    take: ADMIN_ORDER_PAGE_SIZE,
  });

  const items: AdminOrderListItem[] = orders.map((order) => ({
    id: order.id,
    orderNo: order.orderNo,
    status: order.status,
    totalCents: order.totalCents,
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    createdAt: order.createdAt,
    paidAt: order.paidAt,
    buyerName: order.user.name,
    buyerEmail: order.user.email,
  }));

  return { items, total, page, totalPages };
}

// 后台查看任意订单详情（无归属校验，仅供管理员）
export async function adminGetOrderByNo(orderNo: string) {
  return prisma.order.findUnique({
    where: { orderNo },
    include: {
      user: { select: { name: true, email: true } },
      items: { orderBy: { id: "asc" } },
    },
  });
}

// 后台推进订单状态：非法跃迁在 service 层拒绝，前端按钮只是提示
export async function adminUpdateOrderStatus(orderNo: string, next: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { orderNo }, include: { items: true } });
    if (!order) throw new OrderError("订单不存在");

    const allowed = adminNextStatuses(order.status);
    if (!allowed.includes(next)) {
      throw new OrderError(
        `不允许从「${orderStatusLabel(order.status)}」变更为「${orderStatusLabel(next)}」`,
      );
    }

    // 条件更新保证幂等：并发下别人已改过则 count=0
    const updated = await tx.order.updateMany({
      where: { orderNo, status: order.status },
      data: { status: next },
    });
    if (updated.count === 0) throw new OrderError("订单状态已变更，请刷新后重试");

    // 后台取消待付款订单与用户自助取消等价，必须回补库存
    if (next === "CANCELLED") await restoreStock(tx, order.items);
  });
}