import { z } from "zod";
import { orderNoSchema } from "@/lib/validators/order";

// 后台只允许这三个目标态，具体能否流转由 service 的状态机判定
export const ADMIN_TARGET_STATUSES = ["CANCELLED", "SHIPPED", "COMPLETED"] as const;

export const adminOrderStatusSchema = z.object({
  orderNo: orderNoSchema,
  status: z.enum(ADMIN_TARGET_STATUSES),
});

export type AdminOrderStatusInput = z.infer<typeof adminOrderStatusSchema>;