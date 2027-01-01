"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { addToCartSchema, removeItemSchema, setQuantitySchema } from "@/lib/validators/cart";
import {
  CartError,
  addToCart,
  removeCartItem,
  setCartItemQuantity,
} from "@/services/cart.service";

export type AddToCartState = { error?: string; ok?: boolean };

// 商品详情页「加入购物车」：用 useActionState 拿返回值，失败就地提示不跳转
export async function addToCartAction(
  _prevState: AddToCartState,
  formData: FormData,
): Promise<AddToCartState> {
  const user = await requireUser();

  const parsed = addToCartSchema.safeParse({
    productId: String(formData.get("productId") ?? ""),
    quantity: String(formData.get("quantity") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "输入有误" };

  try {
    await addToCart(user.id, parsed.data.productId, parsed.data.quantity);
  } catch (error) {
    if (error instanceof CartError) return { error: error.message };
    throw error;
  }

  revalidatePath("/cart");
  return { ok: true };
}

// 购物车行内改数量：设置「目标数量」而非增量，重复点击不会翻倍
export async function setQuantityAction(formData: FormData): Promise<void> {
  const user = await requireUser();

  const parsed = setQuantitySchema.safeParse({
    itemId: String(formData.get("itemId") ?? ""),
    quantity: String(formData.get("quantity") ?? ""),
  });

  let message: string | null = null;

  if (!parsed.success) {
    message = parsed.error.issues[0]?.message ?? "输入有误";
  } else {
    try {
      await setCartItemQuantity(user.id, parsed.data.itemId, parsed.data.quantity);
    } catch (error) {
      // redirect() 内部会抛控制流异常，必须只捕获 CartError，不能吞掉 NEXT_REDIRECT
      if (!(error instanceof CartError)) throw error;
      message = error.message;
    }
  }

  if (message) redirect(`/cart?error=${encodeURIComponent(message)}`);
  revalidatePath("/cart");
}

export async function removeItemAction(formData: FormData): Promise<void> {
  const user = await requireUser();

  const parsed = removeItemSchema.safeParse({
    itemId: String(formData.get("itemId") ?? ""),
  });
  if (!parsed.success) redirect(`/cart?error=${encodeURIComponent("缺少购物车项")}`);

  await removeCartItem(user.id, parsed.data.itemId);
  revalidatePath("/cart");
}