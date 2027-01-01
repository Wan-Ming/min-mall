import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCartForm from "@/components/shop/AddToCartForm";
import ProductImage from "@/components/shop/ProductImage";
import { formatCents } from "@/lib/money";
import { CART_QUANTITY_MAX } from "@/lib/validators/cart";
import { getProductBySlug } from "@/services/product.service";

// 该页依赖 params 与 DB 查询，无静态外壳可预渲染，显式声明为阻塞式路由
export const instant = false;

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <nav className="mb-4 text-sm text-zinc-500">
        <Link href="/products" className="hover:text-sky-600">商品列表</Link>
        <span className="mx-2">/</span>
        <span>{product.category.name}</span>
        <span className="mx-2">/</span>
        <span>{product.name}</span>
      </nav>
      <div className="grid gap-8 md:grid-cols-2">
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          className="h-80 rounded-lg"
          sizes="(max-width: 768px) 100vw, 50vw"
          emojiClassName="text-8xl"
        />
        <div className="flex flex-col gap-4">
          <h1 className="text-2xl font-bold">{product.name}</h1>
          <p className="text-sm text-zinc-500">{product.category.name}</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-rose-600">
              ¥{formatCents(product.priceCents)}
            </span>
            <span className="text-sm text-zinc-400">
              {product.stock > 0 ? `库存 ${product.stock} 件` : "暂时缺货"}
            </span>
          </div>
          <p className="leading-7 text-zinc-700">{product.description}</p>
          <AddToCartForm
            productId={product.id}
            stock={product.stock}
            maxQuantity={Math.min(product.stock, CART_QUANTITY_MAX)}
          />
        </div>
      </div>
    </div>
  );
}