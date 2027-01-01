import Link from "next/link";
import ProductImage from "@/components/shop/ProductImage";
import { removeItemAction, setQuantityAction } from "@/actions/cart.actions";
import { formatCents } from "@/lib/money";
import { CART_QUANTITY_MAX } from "@/lib/validators/cart";
import type { CartLine } from "@/services/cart.service";

function statusText(line: CartLine): string | null {
  if (!line.active) return "商品已下架，不可结算";
  if (line.stock <= 0) return "已售罄，不可结算";
  if (line.stock < line.quantity) return `库存仅剩 ${line.stock} 件`;
  return null;
}

export default function CartItemRow({ line }: { line: CartLine }) {
  const warning = statusText(line);

  return (
    <div className="flex gap-4 border-b border-zinc-100 py-4 last:border-b-0">
      <ProductImage
        src={line.imageUrl}
        alt={line.name}
        className="h-20 w-20 shrink-0 rounded"
        sizes="80px"
        emojiClassName="text-2xl"
      />

      <div className="flex flex-1 flex-col gap-1">
        <Link
          href={`/products/${line.slug}`}
          className="line-clamp-1 font-medium hover:text-sky-600"
        >
          {line.name}
        </Link>
        <span className="text-sm text-zinc-500">单价 ¥{formatCents(line.unitPriceCents)}</span>
        {warning && <span className="text-xs text-rose-600">{warning}</span>}
      </div>

      <div className="flex flex-col items-end justify-between gap-2">
        <span className="font-medium text-rose-600">¥{formatCents(line.subtotalCents)}</span>

        <div className="flex items-center gap-1">
          <form action={setQuantityAction}>
            <input type="hidden" name="itemId" value={line.id} />
            <input type="hidden" name="quantity" value={line.quantity - 1} />
            <button
              type="submit"
              disabled={line.quantity <= 1}
              aria-label="减少数量"
              className="h-7 w-7 rounded border text-sm hover:bg-zinc-100 disabled:cursor-not-allowed disabled:text-zinc-300 disabled:hover:bg-white"
            >
              −
            </button>
          </form>
          <span className="w-8 text-center text-sm">{line.quantity}</span>
          <form action={setQuantityAction}>
            <input type="hidden" name="itemId" value={line.id} />
            <input type="hidden" name="quantity" value={line.quantity + 1} />
            <button
              type="submit"
              disabled={!line.active || line.quantity >= line.stock || line.quantity >= CART_QUANTITY_MAX}
              aria-label="增加数量"
              className="h-7 w-7 rounded border text-sm hover:bg-zinc-100 disabled:cursor-not-allowed disabled:text-zinc-300 disabled:hover:bg-white"
            >
              +
            </button>
          </form>
        </div>

        <form action={removeItemAction}>
          <input type="hidden" name="itemId" value={line.id} />
          <button type="submit" className="text-xs text-zinc-400 hover:text-rose-600">
            删除
          </button>
        </form>
      </div>
    </div>
  );
}