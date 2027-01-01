import { z } from "zod";

export const receiverSchema = z.object({
  receiverName: z.string().trim().min(2, "收货人姓名至少 2 个字符").max(20, "收货人姓名最多 20 个字符"),
  receiverPhone: z
    .string()
    .trim()
    .regex(/^1[3-9]\d{9}$/, "请输入正确的 11 位手机号"),
  address: z.string().trim().min(5, "收货地址至少 5 个字符").max(100, "收货地址最多 100 个字符"),
});

export const orderNoSchema = z.string().trim().min(1, "缺少订单号");

export type ReceiverInput = z.infer<typeof receiverSchema>;