import { orderStatusLabel, orderStatusStyle } from "@/lib/order-status";

export default function OrderStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs ${orderStatusStyle(status)}`}
    >
      {orderStatusLabel(status)}
    </span>
  );
}