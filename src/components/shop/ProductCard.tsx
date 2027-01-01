import Link from "next/link";
import ProductImage from "@/components/shop/ProductImage";
import { formatCents } from "@/lib/money";

type Props = {
  product: {
    slug: string;
    name: string;
    description: string;
    priceCents: number;
    stock: number;
    imageUrl: string | null;
  };
};

export default function ProductCard({ product }: Props) {
  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-lg border bg-white hover:shadow-md"
    >
      <ProductImage
        src={product.imageUrl}
        alt={product.name}
        className="h-40"
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
      />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-1 font-medium group-hover:text-sky-600">
          {product.name}
        </h3>
        <p className="line-clamp-2 flex-1 text-xs text-zinc-500">
          {product.description}
        </p>
        <div className="flex items-baseline justify-between">
          <span className="text-lg font-bold text-rose-600">
            ¥{formatCents(product.priceCents)}
          </span>
          <span className="text-xs text-zinc-400">
            {product.stock > 0 ? `库存 ${product.stock}` : "缺货"}
          </span>
        </div>
      </div>
    </Link>
  );
}