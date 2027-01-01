import FilterBar from "@/components/shop/FilterBar";
import Pagination from "@/components/shop/Pagination";
import ProductCard from "@/components/shop/ProductCard";
import { listCategoriesWithCount } from "@/services/category.service";
import { listProducts } from "@/services/product.service";

const SORT_VALUES = ["newest", "price-asc", "price-desc"] as const;
type SortValue = (typeof SORT_VALUES)[number];

// 该页依赖 searchParams 与 DB 查询，无静态外壳可预渲染，显式声明为阻塞式路由
export const instant = false;

type Props = {
  searchParams: Promise<{ q?: string; category?: string; sort?: string; page?: string }>;
};

export default async function ProductsPage({ searchParams }: Props) {
  const params = await searchParams;

  const sort: SortValue = SORT_VALUES.includes(params.sort as SortValue)
    ? (params.sort as SortValue)
    : "newest";

  const [{ items, total, totalPages, page }, categories] = await Promise.all([
    listProducts({
      search: params.q,
      categorySlug: params.category,
      sort,
      page: Number(params.page) || 1,
    }),
    listCategoriesWithCount(),
  ]);

  const baseQuery = new URLSearchParams();
  if (params.q) baseQuery.set("q", params.q);
  if (params.category) baseQuery.set("category", params.category);
  if (sort !== "newest") baseQuery.set("sort", sort);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">商品列表</h1>
      <FilterBar
        categories={categories}
        currentSearch={params.q}
        currentCategory={params.category}
        currentSort={sort}
      />
      <p className="py-4 text-sm text-zinc-500">共 {total} 件商品</p>
      {items.length === 0 ? (
        <p className="text-zinc-500">没有匹配的商品</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
      <Pagination page={page} totalPages={totalPages} baseQuery={baseQuery.toString()} />
    </div>
  );
}