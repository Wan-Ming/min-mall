"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { orderNoSchema, receiverSchema } from "@/lib/validators/order";
import {
  OrderError,
  cancelOrder,
  createOrderFromCart,
  payOrder,
} from "@/services/order.service";

export type CreateOrderState = { error?: string };

export async function createOrderAction(
  _prevState: CreateOrderState,
  formData: FormData,
): Promise<CreateOrderState> {
  const user = await requireUser();

  const parsed = receiverSchema.safeParse({
    receiverName: String(formData.get("receiverName") ?? ""),
    receiverPhone: String(formData.get("receiverPhone") ?? ""),
    address: String(formData.get("address") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "输入有误" };

  let orderNo: string;
  try {
    const order = await createOrderFromCart(user.id, parsed.data);
    orderNo = order.orderNo;
  } catch (error) {
    if (error instanceof OrderError) return { error: error.message };
    throw error;
  }

  revalidatePath("/cart");
  revalidatePath("/orders");
  redirect(`/orders/${orderNo}`);
}

export async function payOrderAction(formData: FormData): Promise<void> {
  const user = await requireUser();

  const parsed = orderNoSchema.safeParse(String(formData.get("orderNo") ?? ""));
  if (!parsed.success) redirect("/orders");

  let message: string | null = null;
  try {
    await payOrder(user.id, parsed.data);
  } catch (error) {
    // redirect() 内部抛控制流异常，必须只捕获 OrderError
    if (!(error instanceof OrderError)) throw error;
    message = error.message;
  }

  revalidatePath("/orders");
  revalidatePath(`/orders/${parsed.data}`);
  revalidatePath("/account");
  if (message) {
    redirect(`/orders/${parsed.data}?error=${encodeURIComponent(message)}`);
  }
  redirect(`/orders/${parsed.data}?paid=1`);
}

export async function cancelOrderAction(formData: FormData): Promise<void> {
  const user = await requireUser();

  const parsed = orderNoSchema.safeParse(String(formData.get("orderNo") ?? ""));
  if (!parsed.success) redirect("/orders");

  let message: string | null = null;
  try {
    await cancelOrder(user.id, parsed.data);
  } catch (error) {
    if (!(error instanceof OrderError)) throw error;
    message = error.message;
  }

  revalidatePath("/orders");
  revalidatePath(`/orders/${parsed.data}`);
  if (message) {
    redirect(`/orders/${parsed.data}?error=${encodeURIComponent(message)}`);
  }
  redirect(`/orders/${parsed.data}?cancelled=1`);
}