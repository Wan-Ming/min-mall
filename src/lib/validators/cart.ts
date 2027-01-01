import { z } from "zod";

export const CART_QUANTITY_MAX = 99;

// 用字符串正则再转数字：让「abc」「-1」「1.5」都落到中文错误提示上，而不是 Zod 的默认英文类型错误
export const cartQuantitySchema = z
  .string()
  .trim()
  .regex(/^\d+$/, "数量必须是正整数")
  .transform((value) => Number(value))
  .refine((value) => value >= 1, "数量至少 1 件")
  .refine((value) => value <= CART_QUANTITY_MAX, `单件最多 ${CART_QUANTITY_MAX} 件`);

export const cartItemIdSchema = z.string().trim().min(1, "缺少购物车项");

export const addToCartSchema = z.object({
  productId: z.string().trim().min(1, "缺少商品参数"),
  quantity: cartQuantitySchema,
});

export const setQuantitySchema = z.object({
  itemId: cartItemIdSchema,
  quantity: cartQuantitySchema,
});

export const removeItemSchema = z.object({
  itemId: cartItemIdSchema,
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;
export type SetQuantityInput = z.infer<typeof setQuantitySchema>;