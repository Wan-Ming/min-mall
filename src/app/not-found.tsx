import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 py-24 text-center">
      <p className="text-6xl font-bold text-zinc-300">404</p>
      <h1 className="text-xl font-medium">页面不存在</h1>
      <p className="text-sm text-zinc-500">你访问的内容可能已删除，或链接有误。</p>
      <div className="flex gap-3">
        <Link
          href="/"
          className="rounded bg-sky-600 px-4 py-2 text-sm text-white hover:bg-sky-700"
        >
          返回首页
        </Link>
        <Link
          href="/products"
          className="rounded border px-4 py-2 text-sm hover:bg-zinc-100"
        >
          浏览商品
        </Link>
      </div>
    </main>
  );
}