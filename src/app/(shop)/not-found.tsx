import Link from "next/link";

export default function ShopNotFound() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <p className="text-6xl font-bold text-zinc-300">404</p>
      <h1 className="text-xl font-medium">商品不存在或已下架</h1>
      <p className="text-sm text-zinc-500">该商品可能已被删除，或链接有误。</p>
      <div className="flex gap-3">
        <Link
          href="/products"
          className="rounded bg-sky-600 px-4 py-2 text-sm text-white hover:bg-sky-700"
        >
          浏览全部商品
        </Link>
        <Link
          href="/"
          className="rounded border px-4 py-2 text-sm hover:bg-zinc-100"
        >
          返回首页
        </Link>
      </div>
    </div>
  );
}