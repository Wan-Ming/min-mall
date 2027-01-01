import { z } from "zod";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const categorySchema = z.object({
  name: z.string().trim().min(1, "分类名称不能为空").max(30, "分类名称最多 30 个字符"),
  slug: z
    .string()
    .trim()
    .min(1, "slug 不能为空")
    .max(40, "slug 最多 40 个字符")
    .regex(SLUG_PATTERN, "slug 只能包含小写字母、数字和短横线"),
  description: z
    .string()
    .trim()
    .max(200, "分类描述最多 200 个字符")
    .transform((value) => (value === "" ? null : value)),
});

export type CategoryInput = z.infer<typeof categorySchema>;

export const categoryIdSchema = z.object({
  id: z.string().trim().min(1, "缺少分类 ID"),
});