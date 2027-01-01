import ProductCard from "@/components/shop/ProductCard";
import { listProducts } from "@/services/product.service";

// 首页位于 (shop) 布局下，布局读 cookie 取购物车角标，无静态外壳可预渲染
export const instant = false;

export default async function Home() {
  const { items } = await listProducts({ sort: "newest", page: 1 });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">最新商品</h1>
      {items.length === 0 ? (
        <p className="text-zinc-500">暂无商品</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}