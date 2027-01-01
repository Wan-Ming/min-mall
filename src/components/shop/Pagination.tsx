import Link from "next/link";

type Props = {
  page: number;
  totalPages: number;
  baseQuery: string;
  // 后台复用同一分页组件，需可指定路径，默认保持前台商品列表
  basePath?: string;
};

export default function Pagination({ page, totalPages, baseQuery, basePath = "/products" }: Props) {
  if (totalPages <= 1) return null;

  const buildHref = (p: number) => {
    const params = new URLSearchParams(baseQuery);
    params.set("page", String(p));
    return `${basePath}?${params.toString()}`;
  };

  return (
    <div className="flex items-center justify-center gap-2 py-6">
      {page > 1 && (
        <Link
          href={buildHref(page - 1)}
          className="rounded border px-3 py-1 text-sm hover:bg-zinc-100"
        >
          上一页
        </Link>
      )}
      <span className="text-sm text-zinc-500">
        第 {page} / {totalPages} 页
      </span>
      {page < totalPages && (
        <Link
          href={buildHref(page + 1)}
          className="rounded border px-3 py-1 text-sm hover:bg-zinc-100"
        >
          下一页
        </Link>
      )}
    </div>
  );
}