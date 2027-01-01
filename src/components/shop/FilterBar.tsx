import Link from "next/link";

type Category = { slug: string; name: string; _count: { products: number } };

type Props = {
  categories: Category[];
  currentSearch?: string;
  currentCategory?: string;
  currentSort?: string;
};

export default function FilterBar({
  categories,
  currentSearch,
  currentCategory,
  currentSort,
}: Props) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border bg-white p-4">
      <form method="GET" className="flex gap-2">
        {currentCategory && (
          <input type="hidden" name="category" value={currentCategory} />
        )}
        <input
          type="text"
          name="q"
          defaultValue={currentSearch ?? ""}
          placeholder="搜索商品..."
          className="flex-1 rounded border px-3 py-2 text-sm"
        />
        <select
          name="sort"
          defaultValue={currentSort ?? "newest"}
          className="rounded border px-3 py-2 text-sm"
        >
          <option value="newest">最新上架</option>
          <option value="price-asc">价格从低到高</option>
          <option value="price-desc">价格从高到低</option>
        </select>
        <button
          type="submit"
          className="rounded bg-sky-600 px-4 py-2 text-sm text-white hover:bg-sky-700"
        >
          筛选
        </button>
      </form>
      <div className="flex flex-wrap gap-2">
        <Link
          href="/products"
          className={`rounded-full px-3 py-1 text-xs ${
            !currentCategory
              ? "bg-sky-600 text-white"
              : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
          }`}
        >
          全部
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={`/products?category=${c.slug}`}
            className={`rounded-full px-3 py-1 text-xs ${
              currentCategory === c.slug
                ? "bg-sky-600 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
            }`}
          >
            {c.name} ({c._count.products})
          </Link>
        ))}
      </div>
    </div>
  );
}