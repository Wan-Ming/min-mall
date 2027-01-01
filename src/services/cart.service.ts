import { prisma } from "@/lib/db";
import { CART_QUANTITY_MAX } from "@/lib/validators/cart";

export class CartError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CartError";
  }
}

export type CartLine = {
  id: string;
  productId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  unitPriceCents: number;
  quantity: number;
  stock: number;
  active: boolean;
  sellable: boolean;
  subtotalCents: number;
};

export type CartView = {
  lines: CartLine[];
  totalQuantity: number;
  subtotalCents: number;
  hasInvalidLines: boolean;
};

export async function getCart(userId: string): Promise<CartView> {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: { include: { product: true }, orderBy: { id: "asc" } } },
  });

  const lines: CartLine[] = (cart?.items ?? []).map((item) => {
    const active = item.product.status === "ACTIVE";
    return {
      id: item.id,
      productId: item.productId,
      slug: item.product.slug,
      name: item.product.name,
      imageUrl: item.product.imageUrl,
      unitPriceCents: item.product.priceCents,
      quantity: item.quantity,
      stock: item.product.stock,
      active,
      sellable: active && item.product.stock >= item.quantity,
      // 单价与数量都是整数（分），乘法结果仍是精确整数
      subtotalCents: item.product.priceCents * item.quantity,
    };
  });

  const sellableLines = lines.filter((line) => line.sellable);

  return {
    lines,
    totalQuantity: sellableLines.reduce((sum, line) => sum + line.quantity, 0),
    subtotalCents: sellableLines.reduce((sum, line) => sum + line.subtotalCents, 0),
    hasInvalidLines: sellableLines.length !== lines.length,
  };
}

export async function getCartCount(userId: string): Promise<number> {
  // 口径与 getCart 的 totalQuantity 一致：仅统计「上架且库存充足」的可结算件数
  const items = await prisma.cartItem.findMany({
    where: { cart: { userId } },
    select: { quantity: true, product: { select: { status: true, stock: true } } },
  });
  return items.reduce(
    (sum, item) =>
      sum +
      (item.product.status === "ACTIVE" && item.product.stock >= item.quantity
        ? item.quantity
        : 0),
    0,
  );
}

export async function addToCart(
  userId: string,
  productId: string,
  quantity: number,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    // 库存与上架状态在事务内读取，避免与后台改库存产生读后失效
    const product = await tx.product.findFirst({
      where: { id: productId, status: "ACTIVE" },
    });
    if (!product) throw new CartError("商品不存在或已下架");
    if (product.stock <= 0) throw new CartError("商品暂时缺货");

    const cart = await tx.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });

    const existing = await tx.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });
    const nextQuantity = (existing?.quantity ?? 0) + quantity;

    if (nextQuantity > product.stock) {
      throw new CartError(`库存不足，最多可购 ${product.stock} 件`);
    }
    if (nextQuantity > CART_QUANTITY_MAX) {
      throw new CartError(`单件商品最多 ${CART_QUANTITY_MAX} 件`);
    }

    await tx.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      create: { cartId: cart.id, productId, quantity },
      update: { quantity: nextQuantity },
    });
  });
}

export async function setCartItemQuantity(
  userId: string,
  itemId: string,
  quantity: number,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    // 归属校验写在 where 里：越权改别人的购物车只会命中 0 行
    const item = await tx.cartItem.findFirst({
      where: { id: itemId, cart: { userId } },
      include: { product: true },
    });
    if (!item) throw new CartError("购物车中不存在该商品");
    if (item.product.status !== "ACTIVE") throw new CartError("商品已下架");
    if (quantity > item.product.stock) {
      throw new CartError(`库存不足，最多可购 ${item.product.stock} 件`);
    }
    if (quantity > CART_QUANTITY_MAX) {
      throw new CartError(`单件商品最多 ${CART_QUANTITY_MAX} 件`);
    }

    await tx.cartItem.update({ where: { id: item.id }, data: { quantity } });
  });
}

export async function removeCartItem(userId: string, itemId: string): Promise<void> {
  // deleteMany 天然幂等：重复提交/并发点击不会抛 P2025
  await prisma.cartItem.deleteMany({ where: { id: itemId, cart: { userId } } });
}