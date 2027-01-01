"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { adminOrderStatusSchema } from "@/lib/validators/admin/order";
import { OrderError, adminUpdateOrderStatus } from "@/services/order.service";

export async function updateOrderStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();

  const parsed = adminOrderStatusSchema.safeParse({
    orderNo: String(formData.get("orderNo") ?? ""),
    status: String(formData.get("status") ?? ""),
  });
  if (!parsed.success) {
    redirect(`/admin/orders?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "输入有误")}`);
  }

  let message: string | null = null;
  try {
    await adminUpdateOrderStatus(parsed.data.orderNo, parsed.data.status);
  } catch (error) {
    // 订单域复用既有 OrderError，非业务错误直接上抛
    if (!(error instanceof OrderError)) throw error;
    message = error.message;
  }

  if (message) redirect(`/admin/orders?error=${encodeURIComponent(message)}`);

  // 订单状态变更会牵动前台订单页与商品库存展示
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.data.orderNo}`);
  revalidatePath("/admin");
  revalidatePath("/orders");
  revalidatePath(`/orders/${parsed.data.orderNo}`);
  revalidatePath("/products");

  redirect("/admin/orders?done=status");
}