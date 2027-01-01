import Link from "next/link";
import { requireAdmin } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // 第一道守卫：非管理员直接 404，不暴露后台存在
  const user = await requireAdmin();

  return (
    <>
      <header className="border-b bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/admin" className="text-lg font-bold">
            Mini Mall 后台
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/admin/products" className="hover:text-sky-600">
              商品管理
            </Link>
            <Link href="/admin/orders" className="hover:text-sky-600">
              订单管理
            </Link>
            <Link href="/admin/categories" className="hover:text-sky-600">
              分类管理
            </Link>
            <Link href="/admin/users" className="hover:text-sky-600">
              用户管理
            </Link>
            <Link href="/" className="text-zinc-500 hover:text-sky-600">
              返回前台
            </Link>
            <span className="text-zinc-400">{user.name}（管理员）</span>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </>
  );
}