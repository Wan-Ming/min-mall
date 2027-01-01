import { z } from "zod";
import { isAllowedImageUrl } from "@/lib/image-hosts";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const PRODUCT_STATUSES = ["ACTIVE", "DRAFT", "ARCHIVED"] as const;

export const productSchema = z
  .object({
    name: z.string().trim().min(1, "商品名称不能为空").max(80, "商品名称最多 80 个字符"),
    slug: z
      .string()
      .trim()
      .min(1, "slug 不能为空")
      .max(80, "slug 最多 80 个字符")
      .regex(SLUG_PATTERN, "slug 只能包含小写字母、数字和短横线"),
    description: z.string().trim().min(1, "商品描述不能为空").max(500, "商品描述最多 500 个字符"),
    // 前端以「元」录入，这里统一转成整数「分」，全程不产生浮点误差
    priceYuan: z.coerce.number().min(0.01, "价格必须大于 0").max(1000000, "价格超出允许范围"),
    stock: z.coerce.number().int("库存必须是整数").min(0, "库存不能为负数").max(1000000, "库存超出允许范围"),
    categoryId: z.string().trim().min(1, "请选择分类"),
    imageUrl: z
      .string()
      .trim()
      .max(500, "图片地址最多 500 个字符")
      .refine(
        (value) => value === "" || isAllowedImageUrl(value),
        "图片地址仅支持受信任的 https 图片源（如 images.unsplash.com）",
      ),
    status: z.enum(PRODUCT_STATUSES),
  })
  .transform((input) => ({
    name: input.name,
    slug: input.slug,
    description: input.description,
    priceCents: Math.round(input.priceYuan * 100),
    stock: input.stock,
    categoryId: input.categoryId,
    imageUrl: input.imageUrl === "" ? null : input.imageUrl,
    status: input.status,
  }));

export type ProductInput = z.infer<typeof productSchema>;

export const productStatusSchema = z.object({
  id: z.string().trim().min(1, "缺少商品 ID"),
  status: z.enum(PRODUCT_STATUSES),
});